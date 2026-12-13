'use client';
import Link from 'next/link';
import { useList } from '../lib/store';
import { byId, img } from '../lib/data';

export default function MyList() {
  const { list, remove, clear } = useList();
  const items = list.filter((e) => byId[e.id]);
  if (!items.length) return (
    <div className="panelbox"><p>הרשימה ריקה כרגע.</p><Link href="/collection/weekday/" className="btn">לקולקציה</Link></div>
  );
  const total = items.reduce((s, e) => s + byId[e.id].price, 0);
  return (
    <div className="panelbox">
      <ul className="list">
        {items.map((e) => (
          <li key={e.id + e.size}>
            <img src={img(e.id)} alt="" width="72" height="96" />
            <span><Link href={`/dress/${e.id}/`}>{byId[e.id].name}</Link><em>מידה {e.size} · {byId[e.id].price} ₪</em></span>
            <button type="button" onClick={() => remove(e.id, e.size)} aria-label={`הסרת ${byId[e.id].name} מידה ${e.size}`}>הסרה</button>
          </li>
        ))}
      </ul>
      <p>סה״כ לדוגמה: <strong>{total} ₪</strong></p>
      <button type="button" className="textlink" onClick={clear}>ניקוי הרשימה</button>
    </div>
  );
}
