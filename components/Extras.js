'use client';
import { useEffect, useRef } from 'react';

// 3D sewing objects floating over the collection banner
export function AtelierCanvas({ mode }) {
  const canvas = useRef(null);
  useEffect(() => {
    let a, dead = false;
    import('../lib/atelier').then(({ Atelier }) => {
      if (dead) return;
      try { a = new Atelier(canvas.current, { mode, still: matchMedia('(prefers-reduced-motion: reduce)').matches }); a.loop(); }
      catch (e) { console.warn(e); canvas.current?.remove(); }
    });
    return () => { dead = true; a?.dispose(); };
  }, [mode]);
  return <canvas ref={canvas} className="atelier" aria-hidden="true" />;
}

// fabric names running along a strip, like a selvedge
export function Marquee({ words }) {
  const row = (dup) => words.map((w, i) => <span key={i} className={dup ? 'dup' : undefined}>{w}<i aria-hidden="true">✂</i></span>);
  return (
    <div className="marquee" role="note" aria-label={`הבדים שלנו: ${words.join(', ')}`}>
      <div className="track" aria-hidden="true">{row(false)}{row(true)}</div>
    </div>
  );
}

// words light up one after another as the paragraph scrolls into view
export function ScrollLit({ text }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current, words = [...el.querySelectorAll('span')];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { words.forEach((w) => w.classList.add('on')); return; }
    let raf = 0;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * 0.9 - r.top) / (innerHeight * 0.55 + r.height * 0.5)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(paint); };
    addEventListener('scroll', on, { passive: true });
    paint();
    return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, []);
  return <p ref={box} className="lit">{text.split(' ').map((w, i) => <span key={i}>{w} </span>)}</p>;
}
