'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { categories, games, type GameCategory } from '@/lib/games';
import AdSlot from './AdSlot';

const symbols = ['✦','◈','◎','⬡','✧','◉','◇','✳','✺','⬢','◌','✥','◍','⬟','✣'];

export default function HomeHub() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<GameCategory | 'All'>('All');
  const [view, setView] = useState<'grid-2'|'grid-3'|'list'>('grid-3');
  const [mode, setMode] = useState<'2p'|'ai'>('2p');
  const [difficulty, setDifficulty] = useState('Medium');

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('gamerkie:mode');
      const savedDifficulty = localStorage.getItem('gamerkie:difficulty');
      if (savedMode === '2p' || savedMode === 'ai') setMode(savedMode);
      if (savedDifficulty === 'Easy' || savedDifficulty === 'Medium' || savedDifficulty === 'Hard') setDifficulty(savedDifficulty);
    } catch { /* optional preference */ }
  }, []);
  const updateMode = (next: '2p'|'ai') => { setMode(next); try { localStorage.setItem('gamerkie:mode', next); } catch {} };
  const updateDifficulty = (next: string) => { setDifficulty(next); try { localStorage.setItem('gamerkie:difficulty', next); } catch {} };
  const filtered = useMemo(() => games.filter((game) => {
    const matchesCategory = category === 'All' || game.category === category;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || `${game.title} ${game.category} ${game.objective} ${game.theme}`.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  }), [category, search]);
  const spotlight = games.filter((game) => game.engine === 'three');

  return <>
    <section className="hero"><div className="container hero-grid">
      <div><div className="eyebrow">Gamerkie Present · Volume 02</div><h1>Two Players Game <span>— Volume 2</span><br/>50 New Games</h1>
        <p>Enter a premium emerald-glass arcade with fifty original head-to-head challenges. Play together on one device or switch to Smart AI with adjustable difficulty. Every game launches directly in your browser.</p>
        <div className="hero-actions"><a href="#all-games" className="button primary">Explore all 50 games</a><a href="#hub-guide" className="button">Read the game guide</a></div>
        <div style={{display:'flex',gap:18,flexWrap:'wrap',marginTop:25,color:'#8db9a0',fontSize:12}}><span><b style={{color:'#b3ffd0'}}>50</b> original games</span><span><b style={{color:'#b3ffd0'}}>15</b> procedural 3D arenas</span><span><b style={{color:'#b3ffd0'}}>2</b> play modes</span></div>
      </div>
      <div className="hero-art"><div className="orb">G</div><div className="hero-stat"><div><strong>50</strong>New challenges</div><div><strong>2P / AI</strong>Choose your rival</div><div><strong>Free</strong>Browser play</div></div></div>
    </div></section>

    <section className="container" aria-label="Play mode settings"><div className="toolbar">
      <div><div className="eyebrow">Match setup</div><strong style={{fontFamily:'Space Grotesk'}}>Choose your opponent</strong></div>
      <div className="toolbar-group"><button className={`pill ${mode==='2p'?'active':''}`} onClick={()=>updateMode('2p')}>Same Device · 2 Players</button><button className={`pill ${mode==='ai'?'active':''}`} onClick={()=>updateMode('ai')}>Smart AI</button>
      <select className="hud-select" value={difficulty} onChange={(e)=>updateDifficulty(e.target.value)} disabled={mode!=='ai'} aria-label="Default AI difficulty"><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
      <span style={{color:'#a4bdb0',fontSize:11}}>Your choice is remembered in this browser.</span>
    </div></section>

    <section className="section"><div className="container"><div className="section-heading"><div><div className="eyebrow">Spotlight collection</div><h2>15 Procedural 3D Arenas</h2></div><p>Real-time lighting · Generated materials · No external 3D downloads</p></div>
      <div className="spotlight-grid">{spotlight.map((game,index)=><Link className="spotlight" href={`/games/${game.slug}/`} key={game.slug}><span className="spotlight-icon">{symbols[index]}</span><strong>{game.title}</strong><small>3D SPORTS & SIMULATION</small></Link>)}</div>
    </div></section>

    <section className="section" id="all-games"><div className="container">
      <div className="section-heading"><div><div className="eyebrow">The full arcade</div><h2>Choose Your Next Challenge</h2></div><p>{filtered.length} of 50 games</p></div>
      <div className="toolbar" style={{marginBottom:16}}>
        <input className="search" type="search" value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search games, genres or gameplay…" aria-label="Search games" />
        <div className="toolbar-group"><button className={`pill ${category==='All'?'active':''}`} onClick={()=>setCategory('All')}>All</button>{categories.map((item)=><button key={item} className={`pill ${category===item?'active':''}`} onClick={()=>setCategory(item)}>{item.replace(' & Simulation','').replace(' & Rhythm','').replace(' & Physics','').replace(' & Card','').replace(' & Puzzle','')}</button>)}</div>
        <div className="toolbar-group"><span style={{fontSize:10,color:'#8eac9a'}}>View</span><button className={`pill ${view==='grid-2'?'active':''}`} onClick={()=>setView('grid-2')}>2×2</button><button className={`pill ${view==='grid-3'?'active':''}`} onClick={()=>setView('grid-3')}>3×3</button><button className={`pill ${view==='list'?'active':''}`} onClick={()=>setView('list')}>List</button></div>
      </div>
      {filtered.length ? <div className={`game-grid ${view}`}>
        {filtered.map((game,index)=><article className="game-card" key={game.slug}>
          <Link href={`/games/${game.slug}/`} className="card-art" aria-label={`Read about ${game.title}`}><span className="card-tag">{game.engine==='three'?'3D Arena':game.category.split(' & ')[0]}</span><span className="card-orb">{symbols[(game.id-1)%symbols.length]}</span></Link>
          <div className="card-body"><h3><Link href={`/games/${game.slug}/`}>{game.title}</Link></h3><p>{game.objective}</p><div className="card-meta"><span>{game.category}</span><span>{game.engine==='three'?'3D':'2D'} · 2P / AI</span></div><div className="card-actions"><Link className="button primary small" href={`/games/${game.slug}/`}>Game Details</Link><Link className="button small" href={`/games/${game.slug}/#play`}>Play Now</Link></div></div>
        </article>)}
      </div> : <div className="empty-state">No games match that search. Try a different title or category.</div>}
      <AdSlot placement="homepage-game-grid" />
    </div></section>

    <section className="section" id="hub-guide"><div className="container"><div className="section-heading"><div><div className="eyebrow">Play better together</div><h2>Two-Player Hub Strategy Guide</h2></div></div>
      <div className="content-panel"><h2>How to get the best from the Volume 2 arcade</h2>
        <p>Start by choosing a game that matches the kind of contest you enjoy. The 3D sports and simulation collection rewards timing, positioning and measured movement. Arcade and rhythm challenges favour fast pattern recognition. Action games reward movement and resource control, while board, card and puzzle titles focus on planning and deduction.</p>
        <h3>Playing on one device</h3><p>Choose Same Device · 2 Players before launching a game. Player 1 uses WASD and Space; Player 2 uses the arrow keys and Enter. On a touch screen, use the separate left and right control pads at the bottom of the arena. Keep the device on a stable surface and give each player enough room to reach their own controls.</p>
        <h3>Practising against Smart AI</h3><p>Switch to Smart AI and select Easy, Medium or Hard. Easy is a relaxed introduction, Medium gives a more active opponent, and Hard responds more quickly and consistently. You can change the mode or difficulty from the top game HUD without returning to the homepage.</p>
        <h3>Performance and saved preferences</h3><p>The arena uses requestAnimationFrame with a clamped frame delta, high-DPI canvas sizing and pooled visual effects. The 3D spotlight games create their materials from local canvas textures and dispose of scene resources when the arena closes. Sound preferences and match statistics are stored locally in your browser. Clearing site data can remove those local preferences.</p>
        <h3>Fair play and safe sessions</h3><p>Take breaks between rounds, keep the browser updated and avoid sharing personal details in any on-screen name or message. These games are designed for quick casual sessions; no account is needed to start a match.</p>
      </div>
    </div></section>

    <section className="section"><div className="container"><div className="section-heading"><div><div className="eyebrow">Common questions</div><h2>Volume 2 FAQ</h2></div></div>
      <div className="faq-grid"><div className="faq-item"><strong>Are all 50 games free?</strong><p>Yes. Every game in this collection is offered free to play on Gamerkie Present.</p></div><div className="faq-item"><strong>Can two players share one phone or computer?</strong><p>Yes. The shared arena provides separate control zones for two local players. Touch controls are available on mobile and tablet screens.</p></div><div className="faq-item"><strong>Can I play without a second person?</strong><p>Yes. Switch to Smart AI and choose Easy, Medium or Hard before or during a match.</p></div><div className="faq-item"><strong>Do I need to install an app?</strong><p>No app installation is required. Open a game page in a modern browser and launch the arena.</p></div><div className="faq-item"><strong>Are my sound and match preferences saved?</strong><p>Sound preferences, selected play mode and simple match statistics are stored in local browser storage.</p></div><div className="faq-item"><strong>How do I report a problem?</strong><p>Email <a href="mailto:support@gamerkie.com" style={{color:'var(--mint2)'}}>support@gamerkie.com</a> with the game title, browser and a short description of the issue.</p></div></div>
    </div></section>
  </>;
}
