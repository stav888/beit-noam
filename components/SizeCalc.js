'use client';
import { useState } from 'react';
import { sizeFor } from '../lib/data';

export default function SizeCalc({ onChange }) {
  const [v, setV] = useState({ bust: 96, height: 163 });
  const r = sizeFor(v);
  const set = (k) => (e) => { const n = { ...v, [k]: Number(e.target.value) }; setV(n); onChange?.(n); };
  return (
    <div className="calc">
      <label>היקף חזה: <b>{v.bust} ס״מ</b><input type="range" min="80" max="116" value={v.bust} onChange={set('bust')} /></label>
      <label>גובה: <b>{v.height} ס״מ</b><input type="range" min="148" max="180" value={v.height} onChange={set('height')} /></label>
      <p className="result" aria-live="polite">מידה מוצעת <strong>{r.size}</strong> · אורך שמלה <strong>{r.length} ס״מ</strong></p>
      <p className="note">הטבלה לדוגמה. כדאי למדוד גם מותן וירכיים.</p>
    </div>
  );
}
