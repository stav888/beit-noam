'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AddToList from './AddToList';
import Dress3D from './Dress3D';
import { img } from '../lib/data';

// Close-ups are the same photograph, enlarged: what you see is the dress itself.
const SPOTS = [
  { id: 'all', label: 'כל השמלה', x: 50, y: 50, z: 1 },
  { id: 'neck', label: 'צווארון', x: 50, y: 15, z: 3 },
  { id: 'cuff', label: 'שרוול', x: 24, y: 47, z: 3 },
  { id: 'fabric', label: 'הבד', x: 50, y: 62, z: 4 },
  { id: 'hem', label: 'שוליים', x: 50, y: 92, z: 2.6 },
  { id: '3d', label: 'סיבוב 3D', x: 50, y: 50, z: 1 }
];

export default function Inspect({ item, onClose, onStep }) {
  const dialog = useRef(null);
  const stage = useRef(null);
  const [spot, setSpot] = useState(SPOTS[0]);
  const [lens, setLens] = useState(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d.open) d.showModal();
  }, []);
  useEffect(() => { setSpot((s) => (s.id === '3d' ? s : SPOTS[0])); setLens(null); }, [item.id]);

  const move = (e) => {
    const r = stage.current.querySelector('.figure').getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    stage.current.style.setProperty('--tilt', `${((e.clientX - r.left - r.width / 2) / r.width) * 14}deg`);
    if (spot.id !== 'all' || x < 0 || x > 1 || y < 0 || y > 1) return setLens(null);
    setLens({ x: x * 100, y: y * 100 });
  };

  return (
    <dialog ref={dialog} className="inspect" onClose={onClose} aria-labelledby="inspect-name">
      <button type="button" className="close" onClick={() => dialog.current.close()} aria-label="חזרה למתלה">✕</button>
      <div ref={stage} className="stage" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setLens(null)}>
        {spot.id === '3d' ? <Dress3D item={item} className="figure f3d" /> : <div className="figure">
          <img
            key={item.id} src={img(item.id)} alt={`${item.name} בצבע ${item.color}, תקריב: ${spot.label}`} width="812" height="1400" draggable="false"
            style={{ transformOrigin: `${spot.x}% ${spot.y}%`, transform: `translate(${50 - spot.x}%, ${spot.z === 1 ? 0 : 50 - spot.y}%) scale(${spot.z})` }}
          />
          {lens && <span className="lens" aria-hidden="true" style={{ left: `${lens.x}%`, top: `${lens.y}%`, backgroundImage: `url(${img(item.id)})`, backgroundPosition: `${lens.x}% ${lens.y}%` }} />}
        </div>}
        <div className="spots" role="group" aria-label="תקריבים">
          {SPOTS.map((s) => <button key={s.id} type="button" aria-pressed={s.id === spot.id} onClick={() => { setSpot(s); setLens(null); }}>{s.label}</button>)}
        </div>
      </div>
      <div className="info">
        <h2 id="inspect-name">{item.name}</h2>
        <p className="sub">{item.color} · {item.fabric}</p>
        <p className="price">{item.price} ₪ <small>מחיר לדוגמה</small></p>
        <p className="blurb">{item.blurb}</p>
        <AddToList key={item.id} id={item.id} />
        <div className="steps">
          <button type="button" onClick={() => onStep(-1)}>→ הקודמת</button>
          <Link href={`/dress/${item.id}/`} className="textlink">לעמוד השמלה</Link>
          <button type="button" onClick={() => onStep(1)}>הבאה ←</button>
        </div>
      </div>
    </dialog>
  );
}
