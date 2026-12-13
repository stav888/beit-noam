'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import Rail from './Rail';
import Inspect from './Inspect';
import { BASE, MODES, byMode, modeById, img } from '../lib/data';

const HOURS = [
  { id: 'morning', label: 'בוקר' },
  { id: 'candles', label: 'אור נרות' },
  { id: 'feast', label: 'אור אולם' }
];
const ROOM_HOUR = { weekday: 'morning', shabbat: 'candles', simcha: 'feast' };

function Radios({ items, value, onChange, label, className }) {
  const key = (e) => {
    const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (items.findIndex((m) => m.id === value) + d + items.length) % items.length;
    onChange(items[n].id);
    e.currentTarget.children[n].focus();
  };
  return (
    <div className={className} role="radiogroup" aria-label={label} onKeyDown={key}>
      {items.map((m) => (
        <button key={m.id} type="button" role="radio" data-id={m.id} aria-checked={value === m.id} tabIndex={value === m.id ? 0 : -1} onClick={() => onChange(m.id)}>{m.label}</button>
      ))}
    </div>
  );
}

export default function Boutique() {
  const canvas = useRef(null);
  const room = useRef(null);
  const [mode, setMode] = useState('weekday');
  const [hour, setHour] = useState('morning');
  const [at, setAt] = useState({ weekday: 0, shabbat: 0, simcha: 0 });
  const [open, setOpen] = useState(false);
  const [no3d, setNo3d] = useState(false);
  const [wide, setWide] = useState(true);
  const list = byMode(mode);
  const index = at[mode];
  const item = list[index];
  const state = useRef({});
  state.current = { mode, hour, inspect: open };

  const setIndex = (i) => setAt((a) => ({ ...a, [mode]: i }));
  const enter = (m) => { setMode(m); setHour(ROOM_HOUR[m]); };

  useEffect(() => {
    // remember the room the visitor came from
    const saved = sessionStorage.getItem('noam-room');
    if (modeById[saved]) enter(saved);
    let dead = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: 0, y: 0 };
    const track = (e) => {
      if (e.target.closest?.('.rail, dialog')) return;
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = 1 - (e.clientY / innerHeight) * 2;
    };
    const resize = () => { setWide(innerWidth / innerHeight >= 0.95); room.current?.setRoom(state.current.mode, true); };
    addEventListener('pointermove', track, { passive: true });
    addEventListener('resize', resize);
    resize();
    const tick = (time) => { if (!document.hidden) room.current?.frame(time, { pointer, hour: state.current.hour, inspect: state.current.inspect }); };
    (async () => {
      try {
        const { Room } = await import('../lib/room');
        if (dead) return;
        room.current = new Room(canvas.current, { base: BASE, still: reduced });
        await room.current.setRoom(state.current.mode, true);
        if (!dead) gsap.ticker.add(tick);
      } catch (e) { console.warn(e); if (!dead) setNo3d(true); }
    })();
    return () => {
      dead = true;
      gsap.ticker.remove(tick);
      removeEventListener('pointermove', track);
      removeEventListener('resize', resize);
      room.current?.dispose();
      room.current = null;
    };
  }, []);

  useEffect(() => {
    sessionStorage.setItem('noam-room', mode);
    room.current?.setRoom(mode).catch(() => setNo3d(true));
  }, [mode]);

  const step = (d) => setIndex((index + d + list.length) % list.length);

  return (
    <main id="main" className="boutique" data-hour={hour}>
      <canvas ref={canvas} aria-hidden="true" />
      {no3d && <div className="fallback" style={{ backgroundImage: `url(${img(`room-${mode}-${wide ? 'wide' : 'tall'}`)})` }} />}

      <div className="top">
        <h1 className="sr">בוטיק בית נועם: שמלות צנועות ליום חול, לשבת ולשמחות</h1>
        <Radios className="doors" items={MODES} value={mode} onChange={enter} label="לאיזה חדר להיכנס?" />
        <p className="line" aria-live="polite">{modeById[mode].line}</p>
      </div>

      <Rail key={mode} items={list} index={index} onIndex={setIndex} onOpen={() => setOpen(true)} />

      <div className="dock">
        <div className="now" aria-live="polite">
          <h2>{item.name}</h2>
          <p>{item.color} · {item.fabric} · <b>{item.price} ₪</b></p>
        </div>
        <div className="acts">
          <button type="button" className="arrow" onClick={() => step(-1)} aria-label="השמלה הקודמת">→</button>
          <button type="button" className="btn" onClick={() => setOpen(true)}>לראות מקרוב</button>
          <button type="button" className="arrow" onClick={() => step(1)} aria-label="השמלה הבאה">←</button>
        </div>
        <div className="under">
          <Radios className="hours" items={HOURS} value={hour} onChange={setHour} label="איך השמלה נראית באור אחר?" />
          <Link href={`/collection/${mode}/`} className="textlink">{modeById[mode].cta}</Link>
        </div>
        <p className="demo">אתר להדגמה. התמונות נוצרו בבינה מלאכותית והמחירים לדוגמה.</p>
      </div>

      {open && <Inspect item={item} onClose={() => setOpen(false)} onStep={step} />}
    </main>
  );
}
