import Link from 'next/link';
import { img } from '../lib/data';

export default function Card({ item, priority }) {
  return (
    <Link href={`/dress/${item.id}/`} className="card">
      <img src={img(item.id)} alt={`${item.name} בצבע ${item.color}, תלויה על קולב`} width="864" height="1152" loading={priority ? 'eager' : 'lazy'} />
      <span className="meta">
        <strong>{item.name}</strong>
        <em>{item.color} · {item.fabric}</em>
        <b>{item.price} ₪</b>
      </span>
    </Link>
  );
}
