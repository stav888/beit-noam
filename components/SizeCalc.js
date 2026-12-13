'use client';
import { useEffect, useRef, useState } from 'react';
import Dress3D from './Dress3D';
import { byId, sizeFor } from '../lib/data';

const FIELDS = [
  { k: 'bust', label: 'היקף חזה', min: 80, max: 120 },
  { k: 'waist', label: 'היקף מותן', min: 62, max: 102 },
  { k: 'hips', label: 'היקף ירכיים', min: 88, max: 128 },
  { k: 'height', label: 'גובה', min: 148, max: 180 }
];

// tailor's chalk circle around the suggested size, drawn again whenever it changes
function Chalk({ value }) {
  const svg = useRef(null);
  useEffect(() => {
    let dead = false;
    import('roughjs').then(({ default: rough }) => {
      const s = svg.current;
      if (dead || !s) return;
      s.replaceChildren();
      const rc = rough.svg(s);
      s.append(rc.ellipse(32, 24, 58, 40, { stroke: '#6b2d55', strokeWidth: 1.6, roughness: 1.6, bowing: 2, seed: value }));
    });
    return () => { dead = true; };
  }, [value]);
  return <svg ref={svg} className="chalk" viewBox="0 0 64 48" aria-hidden="true" />;
}

export default function SizeCalc() {
  const [v, setV] = useState({ bust: 96, waist: 78, hips: 104, height: 163 });
  const [active, setActive] = useState(null);
  const r = sizeFor(v);
  const measure = { ...v, length: r.length, active };
  return (
    <div className="sizer">
      <div className="calc">
        {FIELDS.map((f) => (
          <label key={f.k}>{f.label}: <b>{v[f.k]} ס״מ</b>
            <input
              type="range" min={f.min} max={f.max} value={v[f.k]}
              onChange={(e) => { setV({ ...v, [f.k]: Number(e.target.value) }); setActive(f.k === 'height' ? null : f.k); }}
              onFocus={() => setActive(f.k === 'height' ? null : f.k)} onBlur={() => setActive(null)}
              onPointerUp={() => setActive(null)}
            />
          </label>
        ))}
        <p className="result" aria-live="polite">מידה מוצעת <span className="circled"><strong>{r.size}</strong><Chalk value={r.size} /></span> · אורך שמלה <strong>{r.length} ס״מ</strong></p>
        <p className="note">הטבלה לדוגמה. המידה נקבעת לפי המדידה שצריכה את המידה הגדולה ביותר.</p>
      </div>
      <Dress3D item={byId.wk1} measure={measure} className="sizer-3d" />
    </div>
  );
}
