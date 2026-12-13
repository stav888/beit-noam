import Link from 'next/link';
import { BRAND } from '../lib/data';

export default function Footer() {
  return (
    <footer className="foot">
      <strong>{BRAND}</strong>
      <p>אתר להדגמה: המותג, השמלות, המחירים והמידות הם לדוגמה בלבד. לא מתבצעות מכירות, ושום פרט לא נשלח.</p>
      <p>התמונות נוצרו בבינה מלאכותית, ללא דמויות.</p>
      <p><Link href="/sizes/">מדריך מידות</Link> · <Link href="/list/">הרשימה שלי</Link></p>
    </footer>
  );
}
