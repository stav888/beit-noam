'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useList } from '../lib/store';
import { SIZES } from '../lib/data';

export default function AddToList({ id }) {
  const [size, setSize] = useState(null);
  const [hint, setHint] = useState(false);
  const { has, add } = useList();
  const added = size && has(id, size);
  return (
    <div>
      <div className="sizes" role="radiogroup" aria-label="בחירת מידה">
        {SIZES.map((s) => (
          <button key={s.size} type="button" role="radio" aria-checked={size === s.size} onClick={() => { setSize(s.size); setHint(false); }}>{s.size}</button>
        ))}
      </div>
      <p><Link href="/sizes/" className="textlink">איזו מידה מתאימה לי?</Link></p>
      <button type="button" className="btn" onClick={() => (size ? add(id, size) : setHint(true))}>{added ? 'נוספה לרשימה ✓' : 'הוספה לרשימה שלי'}</button>
      <p className="note" aria-live="polite">{hint ? 'בחרי קודם מידה.' : added ? <Link href="/list/" className="textlink">לצפייה ברשימה</Link> : ''}</p>
    </div>
  );
}
