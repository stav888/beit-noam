import { Frank_Ruhl_Libre, Assistant } from 'next/font/google';
import Header from '../components/Header';
import './globals.css';

const head = Frank_Ruhl_Libre({ subsets: ['hebrew', 'latin'], weight: ['500', '700'], variable: '--f-head' });
const body = Assistant({ subsets: ['hebrew', 'latin'], variable: '--f-body' });

export const metadata = {
  title: { default: 'בית נועם · שמלות צנועות', template: '%s · בית נועם' },
  description: 'שמלות צנועות ליום חול, לשבת ולשמחות. אתר להדגמה.',
  robots: { index: false, follow: false },
  icons: { icon: 'data:,' }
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
