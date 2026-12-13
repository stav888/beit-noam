import Link from 'next/link';

export default function NotFound() {
  return <main id="main" className="page narrow"><h1>העמוד לא נמצא</h1><p><Link href="/" className="btn">חזרה לדף הבית</Link></p></main>;
}
