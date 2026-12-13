'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useList } from '../lib/store';
import { BRAND } from '../lib/data';

const LINKS = [
  ['/collection/weekday/', 'יום חול'],
  ['/collection/shabbat/', 'שבת'],
  ['/collection/simcha/', 'שמחות'],
  ['/sizes/', 'מידות']
];

export default function Header() {
  const path = usePathname();
  const { list } = useList();
  return (
    <header className="bar">
      <Link href="/" className="logo">{BRAND}<small>שמלות צנועות</small></Link>
      <nav aria-label="ניווט ראשי">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
      <Link href="/list/" className="listlink">הרשימה שלי <b>{list.length}</b></Link>
    </header>
  );
}
