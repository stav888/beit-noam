'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import InquiryForm from './InquiryForm';
import SizeCalc from './SizeCalc';
import Footer from './Footer';
import { MODES, LAYERS, byId, byMode, modeById, img } from '../lib/data';

function Switch({ mode, onChange, className, label }) {
  const key = (e) => {
    const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (MODES.findIndex((m) => m.id === mode) + d + MODES.length) % MODES.length;
    onChange(MODES[n].id);
    e.currentTarget.children[n].focus();
  };
  return (
    <div className={`switch ${className}`} role="radiogroup" aria-label={label} onKeyDown={key}>
      {MODES.map((m) => (
        <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} tabIndex={mode === m.id ? 0 : -1} onClick={() => onChange(m.id)}>{m.label}</button>
      ))}
    </div>
  );
}

export default function Experience() {
  const canvas = useRef(null);
  const state = useRef({ mode: 'weekday', index: 0, size: { bust: 96, height: 163 } });
  const [mode, setMode] = useState('weekday');
  const [index, setIndex] = useState(0);
  const [layer, setLayer] = useState(0);
  const [chapter, setChapter] = useState('hero');
  const [no3d, setNo3d] = useState(false);
  const list = byMode(mode);
  const m = modeById[mode];
  const cur = list[index];

  state.current.mode = mode;
  state.current.index = index;

  useEffect(() => {
    let dead = false, lenis, world;
    const last = {};
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    (async () => {
      try {
        const { World } = await import('../lib/world');
        if (dead) return;
        world = new World(canvas.current, reduced);
      } catch (e) { console.warn(e); setNo3d(true); }
      if (!reduced && matchMedia('(pointer: fine)').matches) {
        const { default: Lenis } = await import('lenis');
        if (!dead) lenis = new Lenis();
      }
    })();
    const sections = [...document.querySelectorAll('[data-chapter]')];
    const tick = (time) => {
      lenis?.raf(time * 1000);
      const mid = innerHeight / 2;
      let el = sections[0];
      for (const s of sections) if (s.getBoundingClientRect().top <= mid) el = s;
      const r = el.getBoundingClientRect();
      const span = r.height - innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      const id = el.id;
      if (id !== last.id) { last.id = id; setChapter(id); }
      if (id === 'collection') {
        const i = Math.min(3, Math.floor(p * 4));
        if (i !== last.i) { last.i = i; setIndex(i); }
      }
      const li = id === 'inside' ? (p < 0.3 ? 0 : Math.min(LAYERS.length - 1, Math.floor(((p - 0.3) / 0.7) * LAYERS.length))) : 0;
      if (li !== last.l) { last.l = li; setLayer(li); }
      const s = state.current;
      const item = id === 'collection' ? byMode(s.mode)[s.index] : byId[modeById[s.mode].best];
      world?.frame(time, { chapter: id, p, layer: LAYERS[li].id, item, mode: s.mode, size: s.size });
    };
    gsap.ticker.add(tick);
    if (!reduced) gsap.from('.hero h1 span', { y: 30, opacity: 0, stagger: 0.09, duration: 0.8, ease: 'power3.out' });
    return () => { dead = true; gsap.ticker.remove(tick); lenis?.destroy(); world?.dispose(); };
  }, []);

  const jump = useCallback((i) => {
    const el = document.getElementById('collection');
    const span = el.offsetHeight - innerHeight;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + span * ((i + 0.5) / 4), behavior: 'smooth' });
  }, []);

  return (
    <main id="main" className="home" data-at={chapter}>
      <canvas ref={canvas} aria-hidden="true" />
      {no3d && <div className="fallback" style={{ backgroundImage: `url(${img(m.bg)})` }}><img src={img(cur.id)} alt="" /></div>}
      <div className="veil" />

      <section id="hero" data-chapter="" className="ch">
        <div className="stick">
          <div className="hero panel">
            <h1 aria-label="צנוע, נעים ויפה"><span>צנוע,</span> <span>נעים</span> <span>ויפה</span></h1>
            <p className="lead" aria-live="polite">{m.line}</p>
            <Switch mode={mode} onChange={setMode} className="big" label="לאיזה זמן השמלה?" />
            <Link href={`/collection/${mode}/`} className="btn">{m.cta}</Link>
          </div>
        </div>
      </section>

      <section id="collection" data-chapter="" className="ch">
        <div className="stick">
          <div className="glass panel">
            <Switch mode={mode} onChange={setMode} className="small" label="החלפת קולקציה" />
            <div className="tabs" role="group" aria-label="שמלות בקולקציה">
              {list.map((x, i) => <button key={x.id} type="button" aria-pressed={i === index} onClick={() => jump(i)}>{x.name.replace('שמלת ', '')}</button>)}
            </div>
            <img className="mini" src={img(cur.id)} alt={`${cur.name}, ${cur.color}`} width="864" height="1152" />
            <h2>{cur.name}</h2>
            <p className="sub">{cur.color} · {cur.fabric} · <b>{cur.price} ₪</b></p>
            <p>{cur.blurb}</p>
            <Link href={`/dress/${cur.id}/`} className="btn">לפרטים ולמידות</Link>
          </div>
        </div>
      </section>

      <section id="inside" data-chapter="" className="ch">
        <div className="stick">
          <div className="glass panel">
            <h2>מה יש בשמלה</h2>
            <ol className="layers">
              {LAYERS.map((l, i) => <li key={l.id} className={i === layer ? 'on' : ''}><strong>{l.name}</strong><span>{l.text}</span></li>)}
            </ol>
          </div>
        </div>
      </section>

      <section id="sizing" data-chapter="" className="ch">
        <div className="stick">
          <div className="glass panel">
            <h2>איזו מידה שלי?</h2>
            <SizeCalc onChange={(v) => { state.current.size = v; }} />
            <Link href="/sizes/" className="textlink">לטבלת המידות המלאה</Link>
          </div>
        </div>
      </section>

      <section id="pair" data-chapter="" className="ch last">
        <div className="glass panel">
          <h2>נשמח לעזור לך לבחור</h2>
          <InquiryForm compact />
        </div>
        <Footer />
      </section>
    </main>
  );
}
