'use client';

import { useEffect, useRef, useState } from 'react';
import type { Game } from '@/lib/games';
import { emitArenaScore, playSynth, type PlayerActionDetail } from './arena-utils';

type Props = { game: Game; mode: '2p' | 'ai'; difficulty: 'Easy' | 'Medium' | 'Hard'; sound: boolean };

type ThreeModule = typeof import('three');

function proceduralTexture(THREE: ThreeModule, kind: string) {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 1024;
  const ctx = canvas.getContext('2d'); if (!ctx) return new THREE.CanvasTexture(canvas);
  const palettes: Record<string, [string,string,string]> = {
    wood: ['#986a43','#c99b68','#60452d'], turf: ['#155a36','#2d8b50','#0c3d28'], ice: ['#b2e8f4','#efffff','#71aeba'],
    water: ['#06465a','#13829a','#45d2c1'], asphalt: ['#202a2a','#3e4b48','#111a19'], clay: ['#75452c','#b9784c','#4b2b20'],
    metal: ['#4f6666','#a7b9b4','#263638'], timber: ['#794b2c','#c48b51','#432b1c'],
  };
  const colors = palettes[kind] || palettes.turf;
  const gradient = ctx.createLinearGradient(0, 0, 1024, 1024); gradient.addColorStop(0, colors[0]); gradient.addColorStop(.48, colors[1]); gradient.addColorStop(1, colors[2]); ctx.fillStyle = gradient; ctx.fillRect(0,0,1024,1024);
  // Procedural grain, turf flecks, ice fractures and water ripples; no downloaded textures.
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 1024, y = Math.random() * 1024;
    ctx.globalAlpha = .035 + Math.random() * .11; ctx.fillStyle = i % 2 ? '#ffffff' : '#06140d';
    if (kind === 'turf') { ctx.beginPath(); ctx.ellipse(x,y,1 + Math.random()*2,5 + Math.random()*11,Math.random(),0,Math.PI*2); ctx.fill(); }
    else if (kind === 'ice' || kind === 'water') { ctx.beginPath(); ctx.ellipse(x,y,14 + Math.random()*55,1 + Math.random()*3,Math.random()*.3,0,Math.PI*2); ctx.fill(); }
    else { ctx.fillRect(x,y,1 + Math.random()*2,kind === 'wood' || kind === 'timber' ? 14 + Math.random()*80 : 2 + Math.random()*14); }
  }
  ctx.globalAlpha = 1;
  if (kind === 'wood' || kind === 'timber') {
    ctx.strokeStyle = 'rgba(38,21,10,.18)'; ctx.lineWidth = 3;
    for (let y=30; y<1024; y+=70) { ctx.beginPath(); ctx.moveTo(0,y); ctx.bezierCurveTo(270,y-12,640,y+18,1024,y-4); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,226,180,.09)'; ctx.lineWidth = 1;
    for (let y=0; y<1024; y+=9) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(1024,y+Math.sin(y)*5); ctx.stroke(); }
  }
  if (kind === 'asphalt') {
    ctx.strokeStyle = 'rgba(239,232,192,.8)'; ctx.lineWidth = 12; ctx.setLineDash([58,38]); ctx.beginPath(); ctx.moveTo(512,0); ctx.lineTo(512,1024); ctx.stroke(); ctx.setLineDash([]);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 8; return texture;
}

export default function ThreeGame({ game, mode, difficulty, sound }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState('');
  const soundRef = useRef(sound);
  useEffect(() => { soundRef.current = sound; }, [sound]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    let cancelled = false;
    let renderer: import('three').WebGLRenderer | null = null;
    let frame = 0;
    let THREE: ThreeModule;
    let scene: import('three').Scene | null = null;
    let camera: import('three').PerspectiveCamera | null = null;
    let resizeObserver: ResizeObserver | null = null;
    const keys = new Set<string>();
    const resources = new Set<{ dispose: () => void }>();
    const playerGroups: import('three').Group[] = [];
    const targets: import('three').Object3D[] = [];
    const particleMeshes: { mesh: import('three').Mesh; velocity: import('three').Vector3; life: number; max: number; active: boolean }[] = [];
    const scores: [number, number] = [0,0];
    let last = 0, aiClock = 0, clock = 0;
    const announce = (message: string) => emitArenaScore([...scores], message);

    const disposeScene = () => {
      if (scene) scene.traverse((object) => {
        const mesh = object as import('three').Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((mat) => {
            const values = mat as unknown as Record<string, unknown>;
            Object.values(values).forEach((value) => {
              if (value && typeof value === 'object' && 'dispose' in value && typeof (value as { dispose?: unknown }).dispose === 'function') (value as { dispose: () => void }).dispose();
            });
            mat.dispose();
          });
        }
      });
      resources.forEach((item) => item.dispose()); resources.clear();
      if (renderer) { renderer.renderLists.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.width = 1; renderer.domElement.height = 1; renderer = null; }
      scene = null; camera = null;
    };

    const init = async () => {
      try {
        THREE = await import('three');
        if (cancelled) return;
        scene = new THREE.Scene(); scene.background = new THREE.Color('#07150f'); scene.fog = new THREE.Fog('#07150f', 18, 70);
        camera = new THREE.PerspectiveCamera(42, 1, .1, 140); camera.position.set(0, 9.5, 18); camera.lookAt(0, 1, 0);
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const hemi = new THREE.HemisphereLight('#d3ffe4','#183426',2.1); scene.add(hemi);
        const keyLight = new THREE.DirectionalLight('#fff1ce',3.3); keyLight.position.set(-7,13,8); keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048,2048); keyLight.shadow.camera.left=-22; keyLight.shadow.camera.right=22; keyLight.shadow.camera.top=22; keyLight.shadow.camera.bottom=-22; keyLight.shadow.bias=-.0003; scene.add(keyLight);
        const rim = new THREE.PointLight('#54f5a6',45,35,2); rim.position.set(8,7,-8); scene.add(rim);
        const goldRim = new THREE.PointLight('#e7bd68',25,30,2); goldRim.position.set(-8,5,2); scene.add(goldRim);

        const textureKind = game.mechanic === 'cricket' || game.mechanic === 'badminton' ? 'turf'
          : game.mechanic === 'curling' ? 'ice' : game.mechanic === 'jetski' ? 'water'
          : game.mechanic === 'drag' ? 'asphalt' : game.mechanic === 'horseshoe' || game.mechanic === 'derby' ? 'clay'
          : game.mechanic === 'boxing' || game.mechanic === 'joust' ? 'metal'
          : game.mechanic === 'claw' ? 'metal' : game.mechanic === 'skate' ? 'timber' : 'wood';
        const floorTexture = proceduralTexture(THREE, textureKind); resources.add(floorTexture);
        const floorMaterial = new THREE.MeshStandardMaterial({ map: floorTexture, roughness: textureKind === 'ice' ? .19 : textureKind === 'metal' ? .35 : .78, metalness: textureKind === 'metal' || textureKind === 'ice' ? .5 : .08 });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(38,26), floorMaterial); floor.rotation.x = -Math.PI/2; floor.position.y=-.08; floor.receiveShadow=true; scene.add(floor);
        const accentMat = new THREE.MeshStandardMaterial({ color:'#36d98a', roughness:.32, metalness:.4, emissive:'#082b19', emissiveIntensity:.5 });
        const goldMat = new THREE.MeshStandardMaterial({ color:'#d8b66e', roughness:.25, metalness:.72, emissive:'#48300c', emissiveIntensity:.22 });
        const darkMat = new THREE.MeshStandardMaterial({ color:'#10261b', roughness:.68, metalness:.25 });
        const whiteMat = new THREE.MeshStandardMaterial({ color:'#e9f5ec', roughness:.35, metalness:.1 });
        const addBox = (x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:import('three').Material, shadow=true) => { const mesh=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat); mesh.position.set(x,y,z); mesh.castShadow=shadow; mesh.receiveShadow=true; scene!.add(mesh); return mesh; };
        const addSphere = (x:number,y:number,z:number,r:number,mat:import('three').Material) => { const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,32,24),mat); mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; scene!.add(mesh); return mesh; };
        const addRing = (x:number,y:number,z:number,inner:number,outer:number,mat:import('three').Material, horizontal=true) => { const mesh=new THREE.Mesh(new THREE.RingGeometry(inner,outer,64),mat); if(horizontal) mesh.rotation.x=-Math.PI/2; mesh.position.set(x,y,z); mesh.castShadow=true; scene!.add(mesh); return mesh; };

        // Stage dressing varies by game mechanic while every texture is generated in-browser.
        if (game.mechanic === 'badminton' || game.mechanic === 'cricket' || game.mechanic === 'boxing' || game.mechanic === 'joust') {
          addBox(0,.18,0,14,.25,9, darkMat); addBox(0,.34,0,13.5,.08,8.5, accentMat);
          for (const x of [-6.4,6.4]) for (const z of [-4,4]) addBox(x,1.2,z,.14,2.2,.14,goldMat);
          if (game.mechanic === 'badminton') { addBox(0,1.1,0,.08,1.7,9,whiteMat); addBox(-.1,.18,0,.1,.35,9,goldMat); }
          if (game.mechanic === 'boxing') { for (const y of [.65,1.1,1.55]) { addBox(0,y,-4.2,13,.06,.06,goldMat,false); addBox(0,y,4.2,13,.06,.06,goldMat,false); } }
          if (game.mechanic === 'cricket') { for(let i=-1;i<=1;i++) addBox(0,.75,i*.18,.07,1.1,.07,whiteMat); addBox(-4,.08,0,1,.04,.18,goldMat,false); }
          if (game.mechanic === 'joust') { addBox(-5,.8,0,6,.12,.12,goldMat); addBox(5,.8,0,6,.12,.12,goldMat); }
        } else if (game.mechanic === 'curling' || game.mechanic === 'shuffleboard') {
          addBox(0,.18,0,18,.25,9,darkMat); if(game.mechanic==='curling'){ [1.0,1.7,2.4].forEach((r,i)=>addRing(0,.33, -7,r-.18,r,i===1?goldMat:accentMat)); }
          else { for(let i=0;i<5;i++) addBox(0,.34, -6+i*2.8,16,.025,.045,i%2?goldMat:accentMat,false); }
        } else if (game.mechanic === 'drag') {
          addBox(0,.05,0,7,.16,25,darkMat); for(let z=-11;z<12;z+=2.4){addBox(0,.15,z,.18,.02,1.15,goldMat,false);}
        } else if (game.mechanic === 'jetski') {
          for(let i=0;i<12;i++){const buoy=addSphere((i%4-1.5)*3,.35,-9+Math.floor(i/4)*7,.28,i%2?goldMat:accentMat);targets.push(buoy);}
        } else if (game.mechanic === 'horseshoe' || game.mechanic === 'cornhole') {
          addBox(0,.08,0,17,.12,11,darkMat); if(game.mechanic==='horseshoe') addBox(0,.7,-5,.13,1.2,.13,goldMat); else { const board=addBox(0,.75,-3.7,5,.22,7,whiteMat); board.rotation.x=-.13; addRing(0,.88,-5.8,.24,.4,darkMat,false); }
        } else if (game.mechanic === 'glider') {
          for(let i=0;i<6;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.08,12,64),goldMat);ring.position.set((i%3-1)*4,2.6,-8+Math.floor(i/3)*9);scene.add(ring);targets.push(ring);}
          for(let i=0;i<7;i++) addBox((i-3)*4,.7,-11,.8,1.4,.8,darkMat);
        } else if (game.mechanic === 'derby') {
          for(let i=0;i<18;i++){const barrier=new THREE.Mesh(new THREE.CylinderGeometry(.22,.25,.9,12),i%2?goldMat:darkMat);barrier.position.set(Math.cos(i/18*Math.PI*2)*8,.45,Math.sin(i/18*Math.PI*2)*5);barrier.castShadow=true;scene.add(barrier);}
        } else if (game.mechanic === 'skate') {
          for(const s of [-1,1]){const ramp=addBox(0,1.0,s*4.8,14,.2,4.4,whiteMat);ramp.rotation.x=s*.3;} addBox(0,.3,0,14,.35,5,darkMat);
        } else if (game.mechanic === 'claw') {
          addBox(0,3,-1,13,.22,.22,goldMat);addBox(-6.2,1.8,0,.18,3.7,.18,whiteMat);addBox(6.2,1.8,0,.18,3.7,.18,whiteMat);
          for(let i=0;i<16;i++) addSphere((i%4-1.5)*2.4,.35,-4+Math.floor(i/4)*2.1,.28,i%3?accentMat:goldMat);
          const claw=addBox(0,2.4,0,.12,1.2,.12,goldMat);targets.push(claw);
        }

        const createPlayer = (x:number, color:string) => {
          const group=new THREE.Group(); const bodyMat=new THREE.MeshStandardMaterial({color,roughness:.28,metalness:.45,emissive:color,emissiveIntensity:.12});
          const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,5,12),bodyMat);body.position.y=.85;body.castShadow=true;group.add(body);
          const head=new THREE.Mesh(new THREE.SphereGeometry(.28,24,18),whiteMat);head.position.y=1.65;head.castShadow=true;group.add(head);
          const shoulder=new THREE.Mesh(new THREE.TorusGeometry(.42,.07,10,28),goldMat);shoulder.rotation.x=Math.PI/2;shoulder.position.y=1.25;group.add(shoulder);
          const marker=new THREE.Mesh(new THREE.ConeGeometry(.18,.4,18),bodyMat);marker.position.y=2.08;marker.castShadow=true;group.add(marker);
          group.position.set(x,0,0);scene!.add(group);playerGroups.push(group);return group;
        };
        const p1=createPlayer(-3,'#25cf83'), p2=createPlayer(3,'#d5a94e');
        const objectMat = game.mechanic === 'curling' ? whiteMat : game.mechanic === 'cricket' || game.mechanic === 'badminton' ? goldMat : accentMat;
        const ball = addSphere(0,.65,-1,.34,objectMat); targets.push(ball);
        for(let i=0;i<9;i++){
          const ring=new THREE.Mesh(new THREE.TorusGeometry(.35+(i%3)*.08,.045,8,24),i%2?goldMat:accentMat);
          ring.position.set((i%3-1)*3,.3+(i%2)*.22,-7+Math.floor(i/3)*6);scene.add(ring);ring.castShadow=true;targets.push(ring);
        }
        // Reusable sparkle pool. Meshes stay allocated and are toggled for each hit.
        const particleGeo=new THREE.SphereGeometry(.045,8,6);
        for(let i=0;i<56;i++) { const mat=new THREE.MeshBasicMaterial({color:i%2?'#d8b46a':'#60efa5',transparent:true,opacity:0}); const mesh=new THREE.Mesh(particleGeo,mat);mesh.visible=false;scene.add(mesh);particleMeshes.push({mesh,velocity:new THREE.Vector3(),life:0,max:0,active:false}); }

        const trigger = (player:1|2) => {
          const group=playerGroups[player-1]; const target=targets[Math.floor(Math.random()*targets.length)];
          const distance=group.position.distanceTo(target.position);
          const bonus=Math.max(1,Math.round(5-Math.min(4,distance)*.7));
          scores[player-1]+=bonus; playSynth(soundRef.current,player===1?590:730);
          let count=0; for(const particle of particleMeshes){if(particle.active)continue;particle.active=true;particle.life=particle.max=.35+Math.random()*.35;particle.mesh.visible=true;particle.mesh.position.copy(target.position);particle.velocity.set((Math.random()-.5)*4,Math.random()*4,(Math.random()-.5)*4);(particle.mesh.material as import('three').MeshBasicMaterial).opacity=.95;if(++count>=15)break;}
          announce(`${player===1?'Player 1':mode==='ai'?'Smart AI':'Player 2'} completed a ${game.mechanic} action · +${bonus}`);
        };
        const customAction=(event:Event)=>{const detail=(event as CustomEvent<PlayerActionDetail>).detail;if(!detail||(mode==='ai'&&detail.player===2))return;const group=playerGroups[detail.player-1];if(detail.action==='left')group.position.x-=.7;if(detail.action==='right')group.position.x+=.7;if(detail.action==='up')group.position.z-=.7;if(detail.action==='down')group.position.z+=.7;if(detail.action==='primary')trigger(detail.player);};
        const normalizeKey=(key:string)=>key.length===1?key.toLowerCase():key;
        const keyMap:Record<string,[1|2,string]>={w:[1,'up'],a:[1,'left'],s:[1,'down'],d:[1,'right'],' ':[1,'primary'],ArrowUp:[2,'up'],ArrowDown:[2,'down'],ArrowLeft:[2,'left'],ArrowRight:[2,'right'],Enter:[2,'primary']};
        const down=(event:KeyboardEvent)=>{if(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement||event.target instanceof HTMLSelectElement)return;const mapped=keyMap[normalizeKey(event.key)];if(!mapped||(mode==='ai'&&mapped[0]===2))return;event.preventDefault();if(mapped[1]==='primary'){trigger(mapped[0]);return;}keys.add(`${mapped[0]}-${mapped[1]}`);};
        const up=(event:KeyboardEvent)=>{const mapped=keyMap[normalizeKey(event.key)];if(mapped)keys.delete(`${mapped[0]}-${mapped[1]}`);};
        window.addEventListener('arena-action',customAction);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
        const onResize=()=>{if(!renderer||!camera)return;const w=canvas.clientWidth,h=canvas.clientHeight;camera.aspect=Math.max(.2,w/Math.max(h,1));camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(w,h,false);};
        resizeObserver=new ResizeObserver(onResize);resizeObserver.observe(canvas);onResize();

        const animate=(time:number)=>{
          if(cancelled||!renderer||!scene||!camera)return;
          const dt=Math.min(.05,Math.max(0,(time-last)/1000||0));last=time;clock+=dt;aiClock+=dt;
          playerGroups.forEach((group,index)=>{const prefix=`${index+1}-`;const direction=(keys.has(prefix+'right')?1:0)-(keys.has(prefix+'left')?1:0);const depth=(keys.has(prefix+'down')?1:0)-(keys.has(prefix+'up')?1:0);group.position.x+=direction*dt*6;group.position.z+=depth*dt*6;group.position.x=THREE.MathUtils.clamp(group.position.x,index===0?-8:0,index===0?0:8);group.position.z=THREE.MathUtils.clamp(group.position.z,-7,7);group.rotation.y=Math.sin(clock*2+index)*.08;});
          targets.forEach((target,index)=>{target.rotation.y+=dt*(.4+index*.02);target.position.y+=Math.sin(clock*1.7+index)*dt*.12;});
          ball.position.x=Math.sin(clock*1.4)*2.1;ball.position.z=Math.cos(clock*1.2)*3;ball.position.y=.55+Math.abs(Math.sin(clock*2.6))*.9;
          particleMeshes.forEach((p)=>{if(!p.active)return;p.life-=dt;if(p.life<=0){p.active=false;p.mesh.visible=false;return;}p.mesh.position.addScaledVector(p.velocity,dt);p.velocity.y-=5*dt;(p.mesh.material as import('three').MeshBasicMaterial).opacity=.95*p.life/p.max;});
          if(mode==='ai'&&aiClock>(difficulty==='Easy'?2.0:difficulty==='Medium'?1.35:.9)){aiClock=0;playerGroups[1].position.x=THREE.MathUtils.clamp(playerGroups[1].position.x+(Math.random()-.5)*2,0,8);playerGroups[1].position.z=THREE.MathUtils.clamp(playerGroups[1].position.z+(Math.random()-.5)*2,-7,7);trigger(2);}
          renderer.render(scene,camera);frame=requestAnimationFrame(animate);
        };
        frame=requestAnimationFrame(animate);
        announce(`${game.title} 3D arena ready · Procedural materials enabled`);
        return () => { window.removeEventListener('arena-action',customAction);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up); };
      } catch (error) {
        console.error('Three.js arena initialisation failed',error);
        if(!cancelled)setFallback('WebGL is unavailable in this browser. Try enabling hardware acceleration or use a supported desktop/mobile browser.');
      }
    };

    let removeListeners: (()=>void) | undefined;
    void init().then((cleanup)=>{removeListeners=cleanup||undefined;});
    return ()=>{
      cancelled=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();removeListeners?.();disposeScene();
    };
  }, [game, mode, difficulty]);

  return <>
    <canvas ref={canvasRef} className="arena-canvas" aria-label={`${game.title} procedural Three.js arena`} />
    {fallback && <div className="arena-fallback"><div><strong>3D rendering unavailable</strong><p>{fallback}</p></div></div>}
  </>;
}
