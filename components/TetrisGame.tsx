'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { act, newGame, step, landingY, grounded, gravityTicks, LOCK_DELAY_TICKS, RULES_VERSION, WIDTH, HEIGHT, type Action, type Game, type Move } from '@/lib/tetris';

const COLORS = ['transparent', '#00c9fb', '#ffd400', '#b688ff', '#51de96', '#ff6879', '#488eff', '#ff8a42'];
type Rankings = { authenticated: boolean; best: number; leaders: { name: string; score: number }[] };
type Submission = { action: 'finish'; id: string; moves: Move[]; ticks: number };
type Hud = { score: number; lines: number; next: number[][]; over: boolean; lastClear: string };

// The rules run on a fixed 60 ms tick that the server replays; only drawing and
// key handling below are tuned for feel.
const TICK_MS = 60;
const DAS_MS = 150; // hold ← → this long before auto-repeat starts
const ARR_MS = 40; // sideways auto-repeat interval
const SOFT_DROP_MS = 35; // ↓ repeat interval while held
const MAX_CATCH_UP = 5; // ticks simulated in one frame after a hitch
const FLASH_MS = 280;
const REPEATABLE = new Set<Action>(['left', 'right', 'down']);
const KEYS: Record<string, Action> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', ArrowDown: 'down', ' ': 'drop', z: 'rotateCCW', Z: 'rotateCCW', x: 'rotate', X: 'rotate', Control: 'rotateCCW' };

const hudOf = (g: Game): Hud => ({ score: g.score, lines: g.lines, next: g.next, over: g.over, lastClear: g.lastClear });

/** Rows that would be full if the current piece locked at row y (for the clear flash). */
function fullRowsAt(g: Game, y: number): number[] {
  const rows: number[] = [];
  for (let r = 0; r < HEIGHT; r++) {
    if (g.board[r].every((cell, c) => cell || g.piece.some((row, dy) => y + dy === r && !!row[c - g.x]))) rows.push(r);
  }
  return rows;
}

function block(ctx: CanvasRenderingContext2D, px: number, py: number, size: number, color: string) {
  const pad = Math.max(1, size * 0.06);
  const s = size - pad * 2;
  const edge = Math.max(1, Math.round(size * 0.12));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(px + pad, py + pad, s, s, size * 0.14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(px + pad + 1, py + pad, s - 2, edge);
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.fillRect(px + pad + 1, py + pad + s - edge, s - 2, edge);
}

export function TetrisGame() {
  const [hud, setHud] = useState<Hud>(() => hudOf(newGame(1)));
  const [showGhost, setShowGhost] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [rankings, setRankings] = useState<Rankings>({ authenticated: false, best: 0, leaders: [] });
  const [loaded, setLoaded] = useState(false);
  const [retry, setRetry] = useState<Submission | null>(null);
  const live = useRef<Game>(newGame(1));
  const moves = useRef<Move[]>([]);
  const runId = useRef<string | null>(null);
  const active = useRef(false);
  const pausedRef = useRef(false);
  const ghostRef = useRef(true);
  const hudRef = useRef(hud);
  const boardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lockBarRef = useRef<HTMLSpanElement>(null);
  const lockMeterRef = useRef<HTMLDivElement>(null);
  const acc = useRef(0); // time since the last tick, in ms
  const held = useRef(new Map<Action, { next: number; order: number }>());
  const pressOrder = useRef(0);
  const flash = useRef<{ rows: number[]; until: number } | null>(null);
  // Drawn position eases toward the real one; the falling piece glides between rows.
  const visual = useRef({ board: null as number[][] | null, x: 0, y: 0, t: 0 });

  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { ghostRef.current = showGhost; }, [showGhost]);

  const sync = useCallback(() => {
    const g = live.current;
    const h = hudRef.current;
    if (g.score !== h.score || g.lines !== h.lines || g.next !== h.next || g.over !== h.over || g.lastClear !== h.lastClear) {
      const next = hudOf(g);
      hudRef.current = next;
      setHud(next);
    }
  }, []);

  const draw = useCallback((now: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !canvas.width) return;
    const g = live.current;
    const v = visual.current;
    const size = canvas.width / WIDTH;
    const running = active.current && !pausedRef.current;

    if (v.board !== g.board) { v.board = g.board; v.x = g.x; v.y = g.y; } // new piece: no glide
    const dt = v.t ? Math.min(64, now - v.t) : 64;
    v.t = now;
    const ease = 1 - Math.exp(-dt / 26);
    // Sideways moves ease in; vertical position follows the gravity glide below
    // (easing y as well would jump back up by a row every time gravity moves the piece).
    v.x += (g.x - v.x) * ease;
    if (Math.abs(g.x - v.x) < 0.01) v.x = g.x;
    v.y = g.y;
    const isGrounded = !g.over && grounded(g);
    const gravity = gravityTicks(g.lines);
    const fall = running && !isGrounded ? Math.min(0.98, ((g.tick % gravity) + acc.current / TICK_MS) / gravity) : 0;

    // Board and guides.
    ctx.fillStyle = '#0b1524';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(64,89,119,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < WIDTH; c++) { ctx.moveTo(Math.round(c * size) + 0.5, 0); ctx.lineTo(Math.round(c * size) + 0.5, canvas.height); }
    for (let r = 1; r < HEIGHT; r++) { ctx.moveTo(0, Math.round(r * size) + 0.5); ctx.lineTo(canvas.width, Math.round(r * size) + 0.5); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(169,195,223,0.45)';
    ctx.beginPath();
    ctx.moveTo(Math.round(5 * size) + 0.5, 0);
    ctx.lineTo(Math.round(5 * size) + 0.5, canvas.height);
    ctx.stroke();

    g.board.forEach((row, r) => row.forEach((cell, c) => { if (cell) block(ctx, c * size, r * size, size, COLORS[cell]); }));

    if (!g.over && g.piece.length) {
      if (ghostRef.current) {
        const gy = landingY(g);
        ctx.setLineDash([Math.max(2, size * 0.16), Math.max(2, size * 0.12)]);
        ctx.lineWidth = Math.max(1, size * 0.07);
        g.piece.forEach((row, dy) => row.forEach((cell, dx) => {
          if (!cell) return;
          const px = (v.x + dx) * size;
          const py = (gy + dy) * size;
          ctx.fillStyle = 'rgba(184,213,255,0.1)';
          ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
          ctx.strokeStyle = 'rgba(196,220,255,0.75)';
          ctx.strokeRect(px + 2.5, py + 2.5, size - 5, size - 5);
        }));
        ctx.setLineDash([]);
      }
      ctx.save();
      ctx.shadowColor = 'rgba(255,255,255,0.35)';
      ctx.shadowBlur = size * 0.35;
      g.piece.forEach((row, dy) => row.forEach((cell, dx) => {
        if (cell) block(ctx, (v.x + dx) * size, (v.y + fall + dy) * size, size, COLORS[cell]);
      }));
      ctx.restore();
    }

    const f = flash.current;
    if (f) {
      const left = f.until - now;
      if (left <= 0) flash.current = null;
      else {
        const t = left / FLASH_MS;
        ctx.fillStyle = `rgba(255,248,214,${0.85 * t})`;
        f.rows.forEach((r) => {
          const shrink = (1 - t) * size * 0.45;
          ctx.fillRect(0, r * size + shrink, canvas.width, size - shrink * 2);
        });
      }
    }

    boardRef.current?.classList.toggle('landing', running && isGrounded);
    const lockShare = running && isGrounded ? g.lockTicks / LOCK_DELAY_TICKS : 0;
    if (lockBarRef.current) lockBarRef.current.style.width = `${lockShare * 100}%`;
    lockMeterRef.current?.setAttribute('aria-valuenow', String(running && isGrounded ? g.lockTicks : 0));
  }, []);

  // Match the canvas to its box (and the screen's pixel density).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const width = Math.round(canvas.clientWidth * dpr / WIDTH) * WIDTH;
      if (width && canvas.width !== width) { canvas.width = width; canvas.height = width * 2; }
      draw(performance.now());
    };
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    fit();
    return () => observer.disconnect();
  }, [draw]);

  const refresh = useCallback(async () => {
    const response = await fetch('/api/tetris', { cache: 'no-store' });
    const data = await response.json() as Rankings & { error?: string };
    if (!response.ok) throw new Error(data.error);
    setRankings(data); setLoaded(true);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/tetris', { cache: 'no-store', signal: controller.signal }).then(async response => {
      const data = await response.json() as Rankings & { error?: string };
      if (!response.ok) throw new Error(data.error);
      setRankings(data); setLoaded(true);
    }).catch(error => { if (error.name !== 'AbortError') { setMessage('Онооны самбарыг ачаалж чадсангүй. Зочноор тоглож болно.'); setLoaded(true); } });
    return () => controller.abort();
  }, []);

  const save = useCallback(async (payload: Submission) => {
    setBusy(true);
    try {
      const response = await fetch('/api/tetris', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json() as { score: number; error?: string };
      if (!response.ok) throw new Error(data.error);
      setRetry(null); setMessage(`Тоглолт хадгалагдлаа. ${data.score} оноо!`);
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Хадгалж чадсангүй.'); setRetry(payload); }
    finally { setBusy(false); }
  }, [refresh]);

  const finish = useCallback(() => {
    if (!active.current) return;
    active.current = false; held.current.clear(); setPlaying(false); setPaused(false);
    sync(); draw(performance.now());
    if (runId.current) {
      const payload: Submission = { action: 'finish', id: runId.current, moves: moves.current.slice(), ticks: live.current.tick };
      void save(payload);
    } else setMessage(`Тоглолт дууслаа. ${live.current.score} оноо. Нэвтэрч тогловол оноо хадгалагдана.`);
  }, [save, sync, draw]);

  const command = useCallback((action: Action) => {
    if (!active.current || pausedRef.current) return;
    const g = live.current;
    if (moves.current.length >= 12000) { finish(); return; }
    const before = { x: g.x, y: g.y, lines: g.lines };
    const rows = action === 'drop' ? fullRowsAt(g, landingY(g)) : null;
    moves.current.push({ tick: g.tick, action });
    act(g, action);
    // A blocked move changes nothing, so it is not recorded (held keys would fill the move list).
    if (REPEATABLE.has(action) && g.x === before.x && g.y === before.y) moves.current.pop();
    if (rows && g.lines > before.lines) flash.current = { rows, until: performance.now() + FLASH_MS };
    sync();
    if (g.over) finish();
  }, [finish, sync]);

  const press = useCallback((action: Action) => {
    if (!REPEATABLE.has(action)) { command(action); return; }
    if (held.current.has(action)) return;
    command(action);
    held.current.set(action, { next: performance.now() + (action === 'down' ? SOFT_DROP_MS : DAS_MS), order: ++pressOrder.current });
  }, [command]);
  const release = useCallback((action: Action) => { held.current.delete(action); }, []);

  const repeatHeld = useCallback((now: number) => {
    const map = held.current;
    const down = map.get('down');
    for (let i = 0; down && down.next <= now && i < 8; i++) { command('down'); down.next += SOFT_DROP_MS; }
    const left = map.get('left');
    const right = map.get('right');
    const side = left && right ? (left.order > right.order ? 'left' : 'right') : left ? 'left' : right ? 'right' : null;
    const hold = side ? map.get(side) : undefined;
    for (let i = 0; side && hold && hold.next <= now && i < 8; i++) { command(side); hold.next += ARR_MS; }
  }, [command]);

  // Fixed-step simulation on the display's frame clock: accurate timing, smooth drawing.
  useEffect(() => {
    if (!playing || paused) { draw(performance.now()); return; }
    let raf = 0;
    let last = performance.now();
    acc.current = 0;
    const frame = (now: number) => {
      acc.current += Math.min(now - last, 250);
      last = now;
      repeatHeld(now);
      let n = 0;
      while (active.current && acc.current >= TICK_MS && n < MAX_CATCH_UP) {
        const g = live.current;
        const lines = g.lines;
        const rows = grounded(g) && g.lockTicks + 1 >= LOCK_DELAY_TICKS ? fullRowsAt(g, g.y) : null;
        step(g);
        if (rows && g.lines > lines) flash.current = { rows, until: now + FLASH_MS };
        acc.current -= TICK_MS;
        n++;
        if (g.over) { finish(); break; }
      }
      if (n === MAX_CATCH_UP) acc.current = Math.min(acc.current, TICK_MS - 1);
      sync();
      draw(now);
      if (active.current) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, paused, draw, finish, repeatHeld, sync]);

  useEffect(() => { if (!playing || paused) draw(performance.now()); }, [hud, showGhost, playing, paused, draw]);

  useEffect(() => {
    const hide = () => { if (document.hidden && active.current) { held.current.clear(); setPaused(true); } };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  async function start() {
    setBusy(true); setMessage(''); setRetry(null);
    try {
      let seed = crypto.getRandomValues(new Uint32Array(1))[0];
      runId.current = null;
      if (rankings.authenticated) {
        const response = await fetch('/api/tetris', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'start', rulesVersion: RULES_VERSION }) });
        const data = await response.json() as { id: string; seed: number; rulesVersion: number; error?: string };
        if (!response.ok) throw new Error(data.error);
        if (data.rulesVersion !== RULES_VERSION) throw new Error('Тоглоомоо дахин ачаална уу.');
        runId.current = data.id; seed = data.seed;
      }
      live.current = newGame(seed); moves.current = []; held.current.clear(); flash.current = null; active.current = true;
      sync(); setPlaying(true); setPaused(false);
      boardRef.current?.focus();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Тоглолт эхлүүлэхэд алдаа гарлаа.'); }
    finally { setBusy(false); }
  }

  const togglePause = () => { held.current.clear(); setPaused(p => !p); };
  const controls: [Action, string, string][] = [['left', '←', 'Зүүн'], ['rotateCCW', '↶', 'Зүүн эргүүлэх'], ['rotate', '↻', 'Баруун эргүүлэх'], ['right', '→', 'Баруун'], ['down', '↓', 'Зөөлөн буулгах'], ['drop', '⤓', 'Шууд түгжих']];

  return (
    <div className="tetris-layout">
      <div className="tetris-panel community-panel">
        <div className="tetris-stats"><div><span>ОНОО</span><strong key={hud.score} className="tetris-pop">{hud.score.toLocaleString()}</strong></div><div><span>МӨР</span><strong>{hud.lines}</strong></div><div><span>ТҮВШИН</span><strong>{Math.floor(hud.lines / 10) + 1}</strong></div></div>
        <div className="community-actions">{playing ? <><button className="live-button" onClick={togglePause}>{paused ? 'Үргэлжлүүлэх' : 'Түр зогсоох'}</button><button className="ghost-button" onClick={finish}>Дуусгах ба хадгалах</button></> : <button className="live-button" disabled={busy || !loaded || !!retry} onClick={start}>{busy ? 'Хүлээнэ үү…' : 'Тоглож эхлэх'}</button>}{retry && <button className="ghost-button" disabled={busy} onClick={() => void save(retry)}>Оноо дахин хадгалах</button>}</div>
        <div className="tetris-play-area">
          <div className="tetris-board" ref={boardRef} tabIndex={0} role="group" aria-label="Тетрис тоглох талбар. Сумнуудаар удирдана. Z зүүн, X эсвэл ↑ баруун эргүүлнэ. Space шууд түгжинэ."
            onKeyDown={event => {
              const action = KEYS[event.key];
              if (action) { event.preventDefault(); if (!event.repeat) press(action); }
              if (event.key.toLowerCase() === 'p' && playing) { event.preventDefault(); togglePause(); }
            }}
            onKeyUp={event => { const action = KEYS[event.key]; if (action) release(action); }}
            onBlur={() => held.current.clear()}>
            <canvas ref={canvasRef} className="tetris-canvas" aria-hidden="true" />
            {(!playing || paused) && <div className="tetris-overlay"><strong>{paused ? 'ТҮР ЗОГССОН' : hud.over ? 'ТОГЛОЛТ ДУУСЛАА' : 'BANTAN BLOCKS'}</strong><span>{paused ? 'Үргэлжлүүлэх товчийг дарна уу' : 'Нэг мөр. Нэг боломж. Шинэ рекорд.'}</span></div>}
          </div>
          <div className="tetris-next"><p className="eyebrow">ДАРААГИЙН</p><div className="next-piece" style={{ gridTemplateColumns: `repeat(${hud.next[0].length}, 20px)` }}>{hud.next.flatMap((row, y) => row.map((cell, x) => <span key={`${y}-${x}`} style={{ background: COLORS[cell] }} />))}</div><p>← → шилжүүлэх<br />↑ / X баруун эргүүлэх<br />Z / Ctrl зүүн эргүүлэх<br />↓ зөөлөн буулгах<br />Space шууд түгжих<br />P түр зогсоох</p><label className="tetris-ghost-toggle"><input type="checkbox" checked={showGhost} onChange={event => setShowGhost(event.target.checked)} /> Буулгах сүүдэр</label></div>
        </div>
        <div className="tetris-controls" aria-label="Тоглоомын удирдлага">{controls.map(([action, label, name]) => <button type="button" className="ghost-button" key={action} aria-label={name} disabled={!playing || paused}
          onPointerDown={event => { event.preventDefault(); press(action); boardRef.current?.focus({ preventScroll: true }); }}
          onPointerUp={() => release(action)} onPointerLeave={() => release(action)} onPointerCancel={() => release(action)}
          onClick={event => { if (event.detail === 0) command(action); }}>{label}</button>)}</div>
        <div className="tetris-lock-meter" ref={lockMeterRef} role="progressbar" aria-label="Газардсан блокийн түгжих хугацаа" aria-valuemin={0} aria-valuemax={LOCK_DELAY_TICKS} aria-valuenow={0}><span ref={lockBarRef} style={{ width: '0%' }} /></div><p className="tetris-lock-instructions">Газардсаны дараа 0.54 секунд шилжүүлэх, эргүүлэх боломжтой. Space / ⤓ шууд түгжинэ.</p><p key={hud.lastClear + hud.lines} className={`tetris-clear-notice${hud.lastClear ? ' is-new' : ''}`} role="status">{hud.lastClear || 'Сүүдрээр байрлалаа тааруулаарай · Space шууд түгжинэ'}</p>
        <p className="community-status" role="status">{message}</p>
        {!rankings.authenticated && <p className="community-muted">Зочноор тоглож болно. <Link href="/login?next=/games">Нэвтэрч</Link> хувийн рекордоо хадгалаарай.</p>}
      </div>
      <aside className="community-panel leaderboard"><p className="eyebrow">HALL OF FAME</p><h2>Шилдэг тоглогчид</h2><div className="personal-best"><span>Таны дээд оноо</span><strong>{rankings.best.toLocaleString()}</strong></div>{rankings.leaders.length ? <ol>{rankings.leaders.map((leader, i) => <li key={`${leader.name}-${i}`}><span className="rank-number">{String(i + 1).padStart(2, '0')}</span><span>{leader.name}</span><strong>{leader.score.toLocaleString()}</strong></li>)}</ol> : <p className="community-muted">Анхны рекордын эзэн болоорой.</p>}<p className="community-muted">Хүн бүрийн хамгийн өндөр оноог харуулна.</p></aside>
    </div>
  );
}
