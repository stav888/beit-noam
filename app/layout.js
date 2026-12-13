import { Frank_Ruhl_Libre, Assistant } from 'next/font/google';
import Header from '../components/Header';
import { BASE, BRAND } from '../lib/data';
import './globals.css';

const head = Frank_Ruhl_Libre({ subsets: ['hebrew', 'latin'], weight: ['500', '700'], variable: '--f-head' });
const body = Assistant({ subsets: ['hebrew', 'latin'], variable: '--f-body' });

const TITLE = `${BRAND} · שמלות צנועות`;
const DESC = 'בוטיק הדגמה לשמלות צנועות ליום חול, לשבת ולשמחות: חדרים תלת־ממדיים, תקריבים, מדריך מידות ובחירת מידה.';

export const metadata = {
  metadataBase: new URL(`https://stav888.github.io${BASE}/`),
  title: { default: TITLE, template: `%s · ${BRAND}` },
  description: DESC,
  robots: { index: false, follow: false },
  icons: { icon: `${BASE}/icon.svg`, shortcut: `${BASE}/icon.svg` },
  openGraph: {
    type: 'website',
    locale: 'he_IL',
    url: './',
    siteName: BRAND,
    title: TITLE,
    description: DESC,
    images: [{ url: 'og.jpg', width: 1200, height: 630, alt: 'בית נועם: שמלות צנועות ליום חול, לשבת ולשמחות' }]
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: ['og.jpg'] }
};
export const viewport = { themeColor: '#f6f0e7' };

export default function Layout({ children }) {
  return (
    <html lang="he" dir="rtl" className={`${head.variable} ${body.variable}`}>
      <body>
        <a href="#main" className="skip">דילוג לתוכן</a>
        <Header />
        {children}
      </body>
    </html>
  );
}
