'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { img } from '../lib/data';

// A real clothing rail: hangers turn to face you, swing on their hooks, and follow the finger.
// Right-to-left: the first dress hangs on the right, dragging right brings the next one in.
export default function Rail({ items, index, onIndex, onOpen }) {
  const root = useRef(null);
  const s = useRef({ pos: 0, target: 0, vel: 0, swing: 0, swingV: 0, drag: null });
  s.current.target = index;

  useEffect(() => {
    const el = root.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = () => {
      const st = s.current;
      const before = st.pos;
      if (!st.drag?.moved) st.pos += (st.target - st.pos) * (reduced ? 1 : 0.11);
      st.vel = st.pos - before;
      st.swingV += -st.swing * 0.05 - st.swingV * 0.09 + (reduced ? 0 : st.vel * 14);
      st.swing = reduced ? 0 : st.swing + st.swingV;
      const h = el.clientHeight;
      const step = Math.min(h * 0.4, el.clientWidth * 0.3);
      const hangers = el.querySelectorAll('.hanger');
      hangers.forEach((node, i) => {
        const d = i - st.pos, a = Math.min(Math.abs(d), 1), side = Math.max(-1, Math.min(1, d));
        const x = -(d * step + side * h * 0.09);
        node.style.transform = `translateX(${x}px) rotateY(${side * (reduced ? 40 : 56)}deg) scale(${1 - a * 0.12})`;
        node.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
        node.style.filter = `brightness(${1 - a * 0.22})`;
        node.firstChild.style.transform = `rotate(${Math.max(-9, Math.min(9, st.swing * (1 + (i % 2) * 0.25)))}deg)`;
      });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [items]);

  const down = (e) => {
    if (e.button > 0) return;
    const st = s.current;
    st.drag = { x: e.clientX, from: st.pos, id: e.target.closest('.hanger')?.dataset.i, moved: false, last: e.clientX, v: 0 };
    root.current.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const st = s.current, d = st.drag;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 8) d.moved = true;
    if (!d.moved) return;
    d.v = e.clientX - d.last;
    d.last = e.clientX;
    const step = Math.min(root.current.clientHeight * 0.4, root.current.clientWidth * 0.3);
    st.pos = Math.max(-0.35, Math.min(items.length - 0.65, d.from + dx / step));
  };
  const up = (e) => {
    const st = s.current, d = st.drag;
    if (!d) return;
    st.drag = null;
    const clamp = (n) => Math.max(0, Math.min(items.length - 1, n));
    if (d.moved) {
      const n = clamp(Math.round(st.pos + d.v * 0.035));
      st.target = n;
      onIndex(n);
    } else if (e.type === 'pointerup' && d.id !== undefined) {
      const i = Number(d.id);
      if (i === index) onOpen(); else onIndex(i);
    }
  };
  const wheel = (e) => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const st = s.current;
    if (Math.abs(delta) < 12 || performance.now() - (st.wheeled || 0) < 320) return;
    st.wheeled = performance.now();
    onIndex(Math.max(0, Math.min(items.length - 1, index + Math.sign(delta))));
  };
  const key = (e) => {
    const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (d) { e.preventDefault(); onIndex(Math.max(0, Math.min(items.length - 1, index + d))); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); }
  };

  return (
    <div
      ref={root} className="rail" tabIndex={0} role="group" onKeyDown={key} onWheel={wheel}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      aria-label={`מתלה השמלות. חצים למעבר, Enter לצפייה מקרוב. עכשיו: ${items[index].name}`}
    >
      <div className="pole" />
      {items.map((it, i) => (
        <div key={it.id} className="hanger" data-i={i} data-id={it.id}>
          <div className="swing"><img src={img(it.id)} alt={`${it.name}, ${it.color}`} width="812" height="1400" draggable="false" /></div>
        </div>
      ))}
    </div>
  );
}
