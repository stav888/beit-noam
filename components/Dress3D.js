'use client';
import { useEffect, useRef, useState } from 'react';
import { img } from '../lib/data';

// 3D dress form. Falls back to the photograph when WebGL is missing.
export default function Dress3D({ item, measure, className = '' }) {
  const canvas = useRef(null);
  const labels = useRef(null);
  const form = useRef(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { Form3D } = await import('../lib/form3d');
        if (dead) return;
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        form.current = new Form3D(canvas.current, { still, labels: labels.current });
        if (measure) form.current.setMeasure(measure);
        form.current.setItem(item);
        form.current.loop();
        setReady(true);
      } catch (e) { console.warn(e); if (!dead) setFailed(true); }
    })();
    return () => { dead = true; form.current?.dispose(); form.current = null; };
  }, []);

  useEffect(() => { if (form.current && form.current.item !== item) form.current.setItem(item); }, [item]);
  useEffect(() => { if (form.current && measure) form.current.setMeasure(measure); }, [measure]);

  if (failed) return <div className={`d3 ${className}`}><img className="d3-photo" src={img(item.id)} alt={`${item.name} בצבע ${item.color}`} /></div>;
  return (
    <div className={`d3 ${className}`} data-ready={ready}>
      <canvas ref={canvas} role="img" aria-label={`דגם תלת־ממדי של ${item.name} על בובת תופרת. גוררים לסיבוב.`} />
      <div ref={labels} className="d3-labels" aria-hidden="true" />
      {!ready && <span className="d3-wait">טוען דגם…</span>}
      <div className="d3-turn">
        <button type="button" onClick={() => form.current?.turn(0.09)} aria-label="סיבוב ימינה">↻</button>
        <span>גוררים לסיבוב</span>
        <button type="button" onClick={() => form.current?.turn(-0.09)} aria-label="סיבוב שמאלה">↺</button>
      </div>
    </div>
  );
}
