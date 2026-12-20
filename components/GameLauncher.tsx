'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { Game } from '@/lib/games';

const CanvasGame = dynamic(() => import('./CanvasGame'), { ssr: false, loading: () => <div className="arena-loading">Loading 2D arena…</div> });
const ThreeGame = dynamic(() => import('./ThreeGame'), { ssr: false, loading: () => <div className="arena-loading">Preparing 3D arena…</div> });

type Mode = '2p' | 'ai';
type Difficulty = 'Easy' | 'Medium' | 'Hard';

type ScoreDetail = { scores?: [number, number]; message?: string };

function sendAction(player: 1 | 2, action: string) {
  window.dispatchEvent(new CustomEvent('arena-action', { detail: { player, action } }));
}

function TouchSide({ player, disabled }: { player: 1 | 2; disabled?: boolean }) {
  const button = (label: string, action: string, primary = false) => (
    <button
      key={action}
      type="button"
      className={`touch-pad${primary ? ' action' : ''}`}
      disabled={disabled}
      aria-label={`Player ${player} ${label}`}
      onPointerDown={(event) => { event.preventDefault(); sendAction(player, action); }}
    >{label}</button>
  );
  return <div className="touch-side"><span className="touch-label">P{player}</span>{button('◀', 'left')}{button('▲', 'up')}{button('▼', 'down')}{button('▶', 'right')}{button(player === 1 ? 'GO' : 'HIT', 'primary', true)}</div>;
}

export default function GameLauncher({ game }: { game: Game }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('2p');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [sound, setSound] = useState(true);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [message, setMessage] = useState('Ready when you are');
  const [restart, setRestart] = useState(0);
  const startedRef = useRef(false);
  const lastTotalRef = useRef(0);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('gamerkie:mode');
      const savedDifficulty = localStorage.getItem('gamerkie:difficulty');
      const savedSound = localStorage.getItem('gamerkie:sound');
      if (savedMode === 'ai' || savedMode === '2p') setMode(savedMode);
      if (savedDifficulty === 'Easy' || savedDifficulty === 'Medium' || savedDifficulty === 'Hard') setDifficulty(savedDifficulty);
      if (savedSound !== null) setSound(savedSound !== 'off');
    } catch { /* Storage may be unavailable in private browsing. */ }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (!startedRef.current) {
      startedRef.current = true;
      try {
        const key = 'gamerkie:match-stats';
        const data = JSON.parse(localStorage.getItem(key) || '{}') as Record<string, { played: number; points: number }> ;
        const current = data[game.slug] || { played: 0, points: 0 };
        data[game.slug] = { ...current, played: current.played + 1 };
        localStorage.setItem(key, JSON.stringify(data));
      } catch { /* Match stats are optional. */ }
    }
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    const onScore = (event: Event) => {
      const detail = (event as CustomEvent<ScoreDetail>).detail;
      if (detail?.scores) {
        setScores(detail.scores);
        try {
          const key = 'gamerkie:match-stats';
          const data = JSON.parse(localStorage.getItem(key) || '{}') as Record<string, { played: number; points: number }>;
          const current = data[game.slug] || { played: 0, points: 0 };
          const total = detail.scores[0] + detail.scores[1];
          const gained = Math.max(0, total - lastTotalRef.current);
          lastTotalRef.current = total;
          data[game.slug] = { played: current.played, points: current.points + gained };
          localStorage.setItem(key, JSON.stringify(data));
        } catch { /* Match play remains available if storage is full or disabled. */ }
      }
      if (detail?.message) setMessage(detail.message);
    };
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('arena-score', onScore as EventListener);
    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('arena-score', onScore as EventListener);
    };
  }, [open, game.slug]);

  const changeMode = (next: Mode) => {
    setMode(next);
    lastTotalRef.current = 0; setScores([0, 0]);
    try { localStorage.setItem('gamerkie:mode', next); } catch { /* optional preference */ }
    setRestart((value) => value + 1);
  };
  const changeDifficulty = (next: Difficulty) => {
    setDifficulty(next);
    lastTotalRef.current = 0; setScores([0, 0]);
    try { localStorage.setItem('gamerkie:difficulty', next); } catch { /* optional preference */ }
    setRestart((value) => value + 1);
  };
  const changeSound = () => {
    const next = !sound;
    setSound(next);
    try { localStorage.setItem('gamerkie:sound', next ? 'on' : 'off'); } catch { /* optional preference */ }
    window.dispatchEvent(new CustomEvent('arena-sound', { detail: { enabled: next } }));
  };
  const restartMatch = () => { lastTotalRef.current = 0; setScores([0, 0]); setMessage('New round started'); setRestart((value) => value + 1); };
  const launch = () => { startedRef.current = false; lastTotalRef.current = 0; setScores([0, 0]); setMessage('Match started'); setOpen(true); setRestart((value) => value + 1); };
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await overlayRef.current?.requestFullscreen?.();
      else await document.exitFullscreen?.();
    } catch { setMessage('Fullscreen is not available in this browser; the arena still fills the screen.'); }
  };

  return <>
    <div className="launcher-card">
      <div className="launcher-emblem">{game.engine === 'three' ? '3D' : '2P'}</div>
      <div style={{ flex: 1, minWidth: 190 }}><div className="eyebrow">Instant browser arena</div><h2>Ready to play?</h2><p>Local two-player match or Smart AI · no app installation</p></div>
      <div className="launcher-action"><button className="button primary" onClick={launch}>▶ Play Now</button><button className="button" onClick={() => { setMode('ai'); launch(); }}>Play vs AI</button></div>
    </div>
    {open && <div className="arena-overlay" ref={overlayRef} role="dialog" aria-modal="true" aria-label={`${game.title} game arena`}>
      <header className="arena-hud">
        <div className="arena-title">{game.title}<small>Gamerkie Present · Live Arena</small></div>
        <div className="hud-group">
          <span className="hud-score">P1 {scores[0]} : {scores[1]} P2</span>
          <button className={`hud-btn ${mode === '2p' ? 'active' : ''}`} onClick={() => changeMode('2p')}>2 Players</button>
          <button className={`hud-btn ${mode === 'ai' ? 'active' : ''}`} onClick={() => changeMode('ai')}>Smart AI</button>
          <select className="hud-select" aria-label="AI difficulty" value={difficulty} onChange={(event) => changeDifficulty(event.target.value as Difficulty)} disabled={mode !== 'ai'}>
            <option>Easy</option><option>Medium</option><option>Hard</option>
          </select>
        </div>
        <div className="hud-group">
          <button className="hud-btn" onClick={changeSound}>{sound ? '♫ Sound On' : '♪ Sound Off'}</button>
          <button className="hud-btn" onClick={restartMatch}>↻ Restart</button>
          <button className="hud-btn" onClick={toggleFullscreen}>⛶ Fullscreen</button>
          <button className="hud-btn modal-close" onClick={() => setOpen(false)}>✕ Exit</button>
        </div>
      </header>
      <main className="arena-stage">
        {game.engine === 'three'
          ? <ThreeGame key={`${game.slug}-${restart}`} game={game} mode={mode} difficulty={difficulty} sound={sound} />
          : <CanvasGame key={`${game.slug}-${restart}`} game={game} mode={mode} difficulty={difficulty} sound={sound} />}
        <div className="arena-message">{message}</div>
      </main>
      <footer className="arena-footer">
        <TouchSide player={1} />
        {mode === '2p' ? <TouchSide player={2} /> : <div className="touch-side" style={{ justifyContent: 'center' }}><span className="touch-label">SMART AI · {difficulty.toUpperCase()}</span><span style={{ color: '#8ac6a4', fontSize: 11 }}>Opponent controls itself</span></div>}
      </footer>
    </div>}
  </>;
}
