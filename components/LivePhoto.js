'use client';
import { useEffect, useRef, useState } from 'react';
import { img } from '../lib/data';

// The real photo with depth. Falls back to the plain photo when WebGL is missing.
export default function LivePhoto({ item, className = '' }) {
  const canvas = useRef(null);
  const view = useRef(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { Photo3D } = await import('../lib/photo3d');
        if (dead) return;
        view.current = new Photo3D(canvas.current, { still: matchMedia('(prefers-reduced-motion: reduce)').matches });
        await view.current.setItem(item);
        if (!dead) setReady(true);
      } catch (e) { console.warn(e); if (!dead) setFailed(true); }
    })();
    return () => { dead = true; view.current?.dispose(); view.current = null; };
  }, []);

  useEffect(() => { if (view.current && view.current.item !== item) view.current.setItem(item); }, [item]);

  if (failed) return <div className={`d3 ${className}`}><img className="d3-photo" src={img(item.id)} alt={`${item.name} בצבע ${item.color}`} /></div>;
  return (
    <div className={`d3 live ${className}`} data-ready={ready}>
      <canvas ref={canvas} role="img" aria-label={`הצילום של ${item.name} בעומק. מזיזים את העכבר או גוררים כדי להטות.`} />
      {!ready && <span className="d3-wait">טוען צילום…</span>}
      <div className="d3-turn">
        <button type="button" onClick={() => view.current?.nudge(0.18)} aria-label="הטיה ימינה">↻</button>
        <span>מזיזים להטיה</span>
        <button type="button" onClick={() => view.current?.nudge(-0.18)} aria-label="הטיה שמאלה">↺</button>
      </div>
    </div>
  );
}
