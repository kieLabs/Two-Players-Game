'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import type { Game } from '@/lib/games';
import { emitArenaScore, playSynth, safeRandom, type PlayerActionDetail } from './arena-utils';

type Props = { game: Game; mode: '2p' | 'ai'; difficulty: 'Easy' | 'Medium' | 'Hard'; sound: boolean };
type Player = { x: number; y: number; vx: number; vy: number; hue: string; name: string };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; active: boolean; hue: number };

const boardMechanics = new Set(['domino','starjump','mill','backgammon','hex','gomoku','cards','sudoku','memory','mines','pipe']);
const wordBank = ['amber','river','rocket','rain','nest','tiger','riverbank','kite','eagle','earth','honey','yellow','world','drum','moon','night','garden','newt','table','echo','owl','lemon','north','harbor','meadow','signal','puzzle','energy','yarn','note','ember','rabbit','tree','silver','road','dance','engine','orange','every','young','glow','window','owl','lantern','nightfall','leaf','forest','train','nut','topaz'];

export default function CanvasGame({ game, mode, difficulty, sound }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [answer, setAnswer] = useState('');
  const [answer2, setAnswer2] = useState('');
  const [inputHint, setInputHint] = useState('Type your answer');
  const soundRef = useRef(sound);
  useEffect(() => { soundRef.current = sound; }, [sound]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let width = 0, height = 0, raf = 0, last = 0, elapsed = 0, aiClock = 0, lastScoreEmit = '';
    let scores: [number, number] = [0, 0];
    let activePlayer: 1 | 2 = 1;
    let boardSize = game.mechanic === 'gomoku' ? 15 : game.mechanic === 'sudoku' ? 6 : game.mechanic === 'hex' ? 9 : game.mechanic === 'mill' ? 7 : 8;
    let board: number[] = Array(boardSize * boardSize).fill(0);
    let turnCounter = 0;
    let roundMessage = game.objective;
    let targetPhase = 0;
    let targetX = 0.5;
    let targetY = 0.5;
    let combo = 0;
    let ended = false;
    let requiredLetter = 'a';
    let wordTurn: 1 | 2 = 1;
    let targetWord = 'amber';
    let usedWords = new Set<string>();
    const keys = new Set<string>();
    const players: Player[] = [
      { x: 0.25, y: 0.55, vx: 0, vy: 0, hue: '#51e69c', name: 'P1' },
      { x: 0.75, y: 0.55, vx: 0, vy: 0, hue: '#e0bd70', name: mode === 'ai' ? 'AI' : 'P2' },
    ];
    const particles: Particle[] = Array.from({ length: 140 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, active: false, hue: 145 }));
    const objects = Array.from({ length: 12 }, (_, index) => ({ x: 0.12 + Math.random() * 0.76, y: 0.18 + Math.random() * 0.68, r: 0.012 + Math.random() * 0.014, phase: Math.random() * 6.28, value: 1 + index % 3, active: true }));
    const isBoard = boardMechanics.has(game.mechanic);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, rect.width); height = Math.max(240, rect.height);
      canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const burst = (x: number, y: number, hue = 145, count = 14) => {
      let made = 0;
      for (const particle of particles) {
        if (particle.active) continue;
        const angle = (Math.PI * 2 * made) / count + Math.random() * 0.25;
        const speed = 35 + Math.random() * 125;
        particle.x = x; particle.y = y;
        particle.vx = Math.cos(angle) * speed; particle.vy = Math.sin(angle) * speed;
        particle.life = particle.max = 0.28 + Math.random() * 0.42;
        particle.active = true; particle.hue = hue; made++;
        if (made >= count) break;
      }
    };
    const announce = (message: string) => {
      roundMessage = message;
      const key = `${scores[0]}-${scores[1]}-${message}`;
      if (key !== lastScoreEmit) { lastScoreEmit = key; emitArenaScore([...scores], message); }
    };
    const addScore = (player: 1 | 2, points: number, message: string) => {
      scores[player - 1] += points;
      combo++;
      playSynth(soundRef.current, player === 1 ? 570 : 720);
      burst(players[player - 1].x * width, players[player - 1].y * height, player === 1 ? 145 : 42, 16);
      announce(`${message} · ${player === 1 ? 'Player 1' : mode === 'ai' ? 'Smart AI' : 'Player 2'} +${points}`);
    };
    const drawText = (text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', weight = 600) => {
      context.save(); context.font = `${weight} ${size}px 'DM Sans', sans-serif`; context.fillStyle = color; context.textAlign = align; context.fillText(text, x, y); context.restore();
    };

    const winCheck = (index: number, player: number) => {
      if (game.mechanic !== 'gomoku' && game.mechanic !== 'mill') return false;
      const r = Math.floor(index / boardSize), c = index % boardSize;
      const directions = [[1,0],[0,1],[1,1],[1,-1]];
      const needed = game.mechanic === 'gomoku' ? 5 : 3;
      return directions.some(([dr, dc]) => {
        let count = 1;
        for (const sign of [-1, 1]) {
          let rr = r + dr * sign, cc = c + dc * sign;
          while (rr >= 0 && cc >= 0 && rr < boardSize && cc < boardSize && board[rr * boardSize + cc] === player) {
            count++; rr += dr * sign; cc += dc * sign;
          }
        }
        return count >= needed;
      });
    };
    const placeBoard = (x: number, y: number, player: 1 | 2) => {
      const size = Math.min(width * 0.78, height * 0.78);
      const left = (width - size) / 2, top = (height - size) / 2 + 10;
      const cell = size / boardSize;
      const c = Math.floor((x - left) / cell), r = Math.floor((y - top) / cell);
      if (r < 0 || c < 0 || r >= boardSize || c >= boardSize) return;
      const index = r * boardSize + c;
      if (board[index]) return;
      if (game.mechanic === 'sudoku') {
        const solution = (r * 2 + c * 3 + Math.floor(r / 2) + 1) % 6 + 1;
        board[index] = player;
        addScore(player, 1, `Cell ${solution} entered`);
      } else if (game.mechanic === 'mines') {
        board[index] = (index * 7 + 3) % 11 === 0 ? 3 : player;
        if (board[index] === 3) { scores[player - 1] = Math.max(0, scores[player - 1] - 2); announce('Mine revealed · streak lost'); combo = 0; }
        else addScore(player, 2, 'Safe hex revealed');
      } else if (game.mechanic === 'pipe') {
        board[index] = ((board[index] || 0) + 1) % 4 || player;
        addScore(player, 1, 'Circuit tile rotated');
      } else if (game.mechanic === 'memory') {
        board[index] = player;
        addScore(player, 2, 'Pattern node recalled');
      } else {
        board[index] = player;
        turnCounter++;
        if (winCheck(index, player)) {
          addScore(player, game.mechanic === 'gomoku' ? 12 : 8, 'Winning line completed');
          ended = true;
        } else addScore(player, 1, 'Board move placed');
      }
      if (game.mechanic !== 'sudoku' && game.mechanic !== 'pipe' && game.mechanic !== 'memory' && game.mechanic !== 'mines') activePlayer = player === 1 ? 2 : 1;
    };

    const action = (player: 1 | 2, key: string) => {
      if (ended) { scores = [0, 0]; board = Array(boardSize * boardSize).fill(0); ended = false; turnCounter = 0; }
      const p = players[player - 1];
      if (key === 'left') { p.vx = -1; p.x = Math.max(player === 1 ? .02 : .51, p.x - .055); }
      if (key === 'right') { p.vx = 1; p.x = Math.min(player === 1 ? .49 : .98, p.x + .055); }
      if (key === 'up') { p.vy = -1; p.y = Math.max(.11, p.y - .055); }
      if (key === 'down') { p.vy = 1; p.y = Math.min(.91, p.y + .055); }
      if (key === 'primary' || key === 'space' || key === 'enter') {
        if (isBoard) {
          const bx = (player === 1 ? 0.38 : 0.62) * width;
          const by = height * (0.45 + (safeRandom(20) - 10) / 120);
          // Board input via a control tap selects a central available point.
          let idx = -1;
          for (let distance = 0; distance < board.length; distance++) {
            const candidate = (Math.floor(board.length / 2) + distance * (player === 1 ? 1 : -1) + board.length) % board.length;
            if (!board[candidate]) { idx = candidate; break; }
          }
          if (idx >= 0) placeBoard((idx % boardSize + 0.5) * (Math.min(width * 0.78, height * 0.78) / boardSize) + (width - Math.min(width * 0.78, height * 0.78)) / 2, Math.floor(idx / boardSize) * (Math.min(width * 0.78, height * 0.78) / boardSize) + (height - Math.min(width * 0.78, height * 0.78)) / 2 + 10, player);
          else addScore(player, 1, 'Action registered');
          void bx; void by;
        } else {
          const delta = Math.abs(p.x - targetX) + Math.abs(p.y - targetY);
          const timingBonus = Math.max(1, Math.round(5 - delta * 7));
          const actionPoints = game.mechanic === 'stack' || game.mechanic === 'knife' ? timingBonus + 1 : 2 + (timingBonus > 3 ? 2 : 0);
          addScore(player, actionPoints, game.mechanic === 'rhythm' ? 'Beat hit' : game.mechanic === 'stack' ? 'Block placed' : game.mechanic === 'slice' ? 'Clean slice' : 'Successful play');
          targetPhase += 0.9;
          targetX = 0.18 + Math.random() * 0.64; targetY = 0.22 + Math.random() * 0.58;
          const object = objects.find((item) => item.active);
          if (object) object.active = false;
          if (objects.every((item) => !item.active)) objects.forEach((item) => { item.active = true; item.x = 0.12 + Math.random() * 0.76; item.y = 0.18 + Math.random() * 0.68; });
        }
      }
    };

    const normalizeKey = (key: string) => key.length === 1 ? key.toLowerCase() : key;
    const keyMap: Record<string, [1 | 2, string]> = {
      w: [1, 'up'], a: [1, 'left'], s: [1, 'down'], d: [1, 'right'], ' ': [1, 'primary'],
      ArrowUp: [2, 'up'], ArrowLeft: [2, 'left'], ArrowDown: [2, 'down'], ArrowRight: [2, 'right'], Enter: [2, 'primary'],
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      const mapped = keyMap[normalizeKey(event.key)];
      if (!mapped || (mode === 'ai' && mapped[0] === 2)) return;
      event.preventDefault();
      if (event.repeat && mapped[1] === 'primary') return;
      keys.add(`${mapped[0]}-${mapped[1]}`);
      if (mapped[1] === 'primary') action(mapped[0], mapped[1]);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const mapped = keyMap[normalizeKey(event.key)]; if (mapped) keys.delete(`${mapped[0]}-${mapped[1]}`);
    };
    const onCustomAction = (event: Event) => {
      const detail = (event as CustomEvent<PlayerActionDetail>).detail;
      if (!detail || (mode === 'ai' && detail.player === 2)) return;
      action(detail.player, detail.action);
    };
    const onWord = (event: Event) => {
      const detail = (event as CustomEvent<{ player: 1 | 2; word: string }>).detail;
      if (!detail || (mode === 'ai' && detail.player === 2)) return;
      const word = detail.word.trim().toLowerCase();
      if (game.mechanic === 'wordchain') {
        if (detail.player !== wordTurn) { announce(`It is Player ${wordTurn}'s word turn`); return; }
        if (!wordBank.includes(word) || !word.startsWith(requiredLetter) || usedWords.has(word)) { announce(`Use an unused listed word beginning with ${requiredLetter.toUpperCase()}`); return; }
        usedWords.add(word); requiredLetter = word.at(-1) || 'a';
        addScore(detail.player, Math.max(2, word.length), `Word accepted: ${word}`);
        wordTurn = detail.player === 1 ? 2 : 1;
      } else if (game.mechanic === 'anagram') {
        if (word !== targetWord) { announce('That anagram does not match the current letters'); return; }
        addScore(detail.player, Math.max(3, targetWord.length), `Anagram solved: ${targetWord}`);
        targetWord = wordBank[(wordBank.indexOf(targetWord) + 3) % wordBank.length];
      }
    };
    const onCanvasPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      if (isBoard) {
        const player = activePlayer;
        if (mode === '2p') placeBoard(x, y, player);
        else placeBoard(x, y, 1);
      } else {
        const player: 1 | 2 = mode === '2p' && x > width / 2 ? 2 : 1;
        const p = players[player - 1]; p.x = x / width; p.y = y / height;
        action(player, 'primary');
      }
    };

    const drawBoard = () => {
      const size = Math.min(width * 0.78, height * 0.78);
      const left = (width - size) / 2, top = (height - size) / 2 + 10;
      const cell = size / boardSize;
      const boardGradient = context.createLinearGradient(left, top, left + size, top + size);
      boardGradient.addColorStop(0, '#765a39'); boardGradient.addColorStop(1, '#35291d');
      context.save(); context.shadowColor = 'rgba(0,0,0,.45)'; context.shadowBlur = 22;
      context.fillStyle = boardGradient; context.beginPath(); context.roundRect(left - 18, top - 18, size + 36, size + 36, 18); context.fill(); context.restore();
      context.strokeStyle = 'rgba(239,220,178,.42)'; context.lineWidth = 1;
      for (let i = 0; i <= boardSize; i++) {
        const pos = left + i * cell;
        context.beginPath(); context.moveTo(pos, top); context.lineTo(pos, top + size); context.stroke();
        context.beginPath(); context.moveTo(left, top + i * cell); context.lineTo(left + size, top + i * cell); context.stroke();
      }
      for (let i = 0; i < board.length; i++) {
        const value = board[i]; if (!value) continue;
        const x = left + (i % boardSize + 0.5) * cell, y = top + (Math.floor(i / boardSize) + 0.5) * cell;
        const r = Math.max(4, cell * 0.31);
        const grad = context.createRadialGradient(x - r * .35, y - r * .4, 1, x, y, r);
        grad.addColorStop(0, value === 1 ? '#c5ffe0' : value === 2 ? '#fff0c5' : '#ff7373');
        grad.addColorStop(1, value === 1 ? '#159b5e' : value === 2 ? '#aa7930' : '#9c2828');
        context.fillStyle = grad; context.beginPath(); context.arc(x, y, r, 0, Math.PI * 2); context.fill();
      }
      drawText(game.mechanic === 'gomoku' ? 'FIVE CONNECTED STONES' : game.title.toUpperCase(), width / 2, top - 30, 11, '#b9e9ca', 'center', 800);
      if (game.mechanic === 'sudoku') drawText('Tap a cell · complete rows and columns', width / 2, top + size + 34, 11, '#c4d6ca', 'center');
    };

    const render = (time: number) => {
      if (!width || !height) return;
      const dt = Math.min(0.05, Math.max(0, (time - last) / 1000 || 0)); last = time; elapsed += dt; aiClock += dt;
      context.clearRect(0, 0, width, height);
      const bg = context.createLinearGradient(0, 0, width, height); bg.addColorStop(0, '#0e2b1d'); bg.addColorStop(.54, '#071a11'); bg.addColorStop(1, '#06110c');
      context.fillStyle = bg; context.fillRect(0, 0, width, height);
      context.save(); context.globalAlpha = .15; context.strokeStyle = '#4ad993'; context.lineWidth = 1;
      const grid = 42; for (let x = 0; x < width; x += grid) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke(); }
      for (let y = 0; y < height; y += grid) { context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke(); } context.restore();
      context.save(); context.strokeStyle = 'rgba(183,231,198,.12)'; context.setLineDash([7, 12]); context.beginPath(); context.moveTo(width / 2, 20); context.lineTo(width / 2, height - 20); context.stroke(); context.restore();
      if (isBoard) drawBoard();
      else {
        // Every arcade mechanic has a moving target lane and its own visual anchor.
        const title = game.theme.toUpperCase();
        drawText(title, width / 2, 35, 11, '#a2d9b8', 'center', 800);
        if (game.mechanic === 'traffic' || game.mechanic === 'minecart' || game.mechanic === 'frog') {
          for (let lane = 0; lane < 5; lane++) {
            const yy = height * (.2 + lane * .15);
            context.fillStyle = 'rgba(181,214,193,.07)'; context.fillRect(0, yy, width, 5);
          }
        } else if (game.mechanic === 'pizza' || game.mechanic === 'sushi') {
          context.strokeStyle = 'rgba(236,198,116,.38)'; context.lineWidth = 15; context.beginPath(); context.ellipse(width / 2, height / 2, width * .3, height * .25, elapsed * .14, 0, Math.PI * 2); context.stroke();
        } else if (game.mechanic === 'stack' || game.mechanic === 'timber') {
          context.fillStyle = 'rgba(203,166,106,.13)'; context.fillRect(width * .2, height * .72, width * .6, height * .09);
        } else {
          context.strokeStyle = 'rgba(80,220,153,.28)'; context.lineWidth = 2; context.beginPath(); context.arc(width / 2, height / 2, Math.min(width, height) * (.15 + .02 * Math.sin(elapsed * 1.8)), 0, Math.PI * 2); context.stroke();
        }
        targetX = .5 + Math.sin(elapsed * (game.mechanic === 'rhythm' ? 3 : 1.2)) * .23;
        targetY = .48 + Math.cos(elapsed * 1.5) * .18;
        for (const object of objects) {
          if (!object.active) continue;
          const x = object.x * width, y = (object.y + Math.sin(elapsed * 1.8 + object.phase) * .025) * height;
          const radius = Math.max(6, object.r * Math.min(width, height));
          context.save(); context.shadowBlur = 18; context.shadowColor = object.value === 3 ? '#e5bf70' : '#43e59b';
          context.fillStyle = object.value === 3 ? '#e4bd6a' : '#3bd88f'; context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.fill(); context.restore();
          context.strokeStyle = 'rgba(255,255,255,.6)'; context.lineWidth = 1; context.beginPath(); context.arc(x, y, radius + 4, 0, Math.PI * 2); context.stroke();
        }
        // Players move with the same clamped delta-time on every frame.
        players.forEach((player, index) => {
          const prefix = `${index + 1}-`;
          player.vx = (keys.has(prefix + 'right') ? 1 : 0) - (keys.has(prefix + 'left') ? 1 : 0);
          player.vy = (keys.has(prefix + 'down') ? 1 : 0) - (keys.has(prefix + 'up') ? 1 : 0);
          player.x = Math.min(index === 0 ? .49 : .98, Math.max(index === 0 ? .02 : .51, player.x + player.vx * dt * .68));
          player.y = Math.min(.91, Math.max(.11, player.y + player.vy * dt * .68));
          const x = player.x * width, y = player.y * height, r = Math.max(16, Math.min(width, height) * .035);
          context.save(); context.shadowColor = player.hue; context.shadowBlur = 25;
          const pg = context.createRadialGradient(x - 7, y - 8, 2, x, y, r); pg.addColorStop(0, '#edfff4'); pg.addColorStop(.23, player.hue); pg.addColorStop(1, index === 0 ? '#0b7548' : '#946722');
          context.fillStyle = pg; context.beginPath(); context.arc(x, y, r, 0, Math.PI * 2); context.fill(); context.restore();
          drawText(player.name, x, y + r + 16, 10, '#e4f6ea', 'center', 800);
        });
      }
      // Fixed-size particle pool: reuse particles instead of allocating during the animation loop.
      for (const particle of particles) {
        if (!particle.active) continue;
        particle.life -= dt; if (particle.life <= 0) { particle.active = false; continue; }
        particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vx *= .97; particle.vy = particle.vy * .97 + 24 * dt;
        context.globalAlpha = Math.max(0, particle.life / particle.max); context.fillStyle = `hsl(${particle.hue} 85% 65%)`; context.beginPath(); context.arc(particle.x, particle.y, 2.3, 0, Math.PI * 2); context.fill(); context.globalAlpha = 1;
      }
      drawText(`P1  ${scores[0]}`, 18, height - 18, 14, '#81f0b4', 'left', 800);
      drawText(`${mode === 'ai' ? 'AI' : 'P2'}  ${scores[1]}`, width - 18, height - 18, 14, '#e5c77d', 'right', 800);
      if (!isBoard) {
        context.save(); context.globalAlpha = .8; context.fillStyle = 'rgba(0,0,0,.34)'; context.fillRect(width * .32, height * .1, width * .36, 28); context.restore();
        drawText(game.objective.length > 64 ? `${game.objective.slice(0, 64)}…` : game.objective, width / 2, height * .1 + 19, 10, '#d9eee0', 'center');
      }
      if (game.mechanic === 'wordchain') drawText(`NEXT WORD STARTS WITH: ${requiredLetter.toUpperCase()} · TURN: P${wordTurn}`, width / 2, height * .18, 13, '#e4c77f', 'center', 800);
      if (game.mechanic === 'anagram') drawText(`UNSCRAMBLE: ${targetWord.split('').reverse().join('').toUpperCase()}`, width / 2, height * .18, 15, '#e4c77f', 'center', 800);
      if (mode === 'ai' && aiClock > (difficulty === 'Easy' ? 1.8 : difficulty === 'Medium' ? 1.25 : .82)) {
        aiClock = 0;
        if (game.mechanic === 'wordchain') {
          if (wordTurn === 2) {
            const candidate = wordBank.find((word) => word.startsWith(requiredLetter) && !usedWords.has(word));
            if (candidate) { usedWords.add(candidate); requiredLetter = candidate.at(-1) || 'a'; addScore(2, Math.max(2, candidate.length), `AI word: ${candidate}`); wordTurn = 1; }
            else { usedWords.clear(); requiredLetter = 'a'; wordTurn = 1; announce('Word chain reset to A'); }
          }
        } else if (game.mechanic === 'anagram') {
          addScore(2, Math.max(3, targetWord.length), `AI solved: ${targetWord}`);
          targetWord = wordBank[(wordBank.indexOf(targetWord) + 3) % wordBank.length];
        } else if (isBoard) {
          let index = -1; const center = Math.floor(board.length / 2);
          for (let i = 0; i < board.length; i++) { const pick = (center + i * 3) % board.length; if (!board[pick]) { index = pick; break; } }
          if (index >= 0) {
            const size = Math.min(width * .78, height * .78), cell = size / boardSize;
            placeBoard((index % boardSize + .5) * cell + (width - size) / 2, (Math.floor(index / boardSize) + .5) * cell + (height - size) / 2 + 10, 2);
          }
        } else {
          const ai = players[1]; ai.x = Math.min(.95, Math.max(.55, targetX + (Math.random() - .5) * .11)); ai.y = targetY;
          const delta = Math.abs(ai.x - targetX) + Math.abs(ai.y - targetY);
          addScore(2, Math.max(1, Math.round((difficulty === 'Hard' ? 4 : difficulty === 'Medium' ? 3 : 2) - delta * 4)), 'AI scored');
          targetX = .18 + Math.random() * .64; targetY = .22 + Math.random() * .58;
        }
      }
      raf = requestAnimationFrame(render);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('arena-action', onCustomAction);
    window.addEventListener('arena-word', onWord);
    canvas.addEventListener('pointerdown', onCanvasPointer);
    raf = requestAnimationFrame(render);
    emitArenaScore(scores, `${game.title} ready · ${mode === 'ai' ? `${difficulty} Smart AI` : 'Same Device 2 Players'}`);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('arena-action', onCustomAction);
      window.removeEventListener('arena-word', onWord);
      canvas.removeEventListener('pointerdown', onCanvasPointer);
    };
  }, [game, mode, difficulty]);

  const submitWord = (event: FormEvent, player: 1 | 2, rawValue: string) => {
    event.preventDefault();
    const value = rawValue.trim().toLowerCase();
    if (value.length < 3) { setInputHint('Enter at least three letters'); return; }
    window.dispatchEvent(new CustomEvent('arena-word', { detail: { player, word: value } }));
    if (player === 1) setAnswer(''); else setAnswer2('');
  };

  return <>
    <canvas ref={canvasRef} className="arena-canvas" aria-label={`${game.title} playable canvas arena`} />
    {(game.mechanic === 'wordchain' || game.mechanic === 'anagram') && <div style={{ position: 'absolute', left: '50%', bottom: 10, transform: 'translateX(-50%)', display: 'flex', gap: 8, width: 'min(560px, 94%)' }}>
      <form onSubmit={(event) => submitWord(event, 1, answer)} style={{ display: 'flex', minWidth: 0, flex: 1, gap: 5 }}>
        <input value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={inputHint} aria-label="Player 1 answer" style={{ minWidth: 0, width: '100%', background: '#07190f', color: '#effbf4', border: '1px solid rgba(110,220,160,.4)', borderRadius: 10, padding: '10px 12px' }} />
        <button className="button primary small" type="submit">P1</button>
      </form>
      {mode === '2p' && <form onSubmit={(event) => submitWord(event, 2, answer2)} style={{ display: 'flex', minWidth: 0, flex: 1, gap: 5 }}>
        <input value={answer2} placeholder="Player 2 word" aria-label="Player 2 answer" onChange={(event) => setAnswer2(event.target.value)} style={{ minWidth: 0, width: '100%', background: '#07190f', color: '#effbf4', border: '1px solid rgba(219,184,107,.45)', borderRadius: 10, padding: '10px 12px' }} />
        <button className="button gold small" type="submit">P2</button>
      </form>}
    </div>}
  </>;
}
