import Link from 'next/link';
import Catalog from '../../../components/Catalog';
import Footer from '../../../components/Footer';
import { AtelierCanvas, Marquee, ScrollLit } from '../../../components/Extras';
import { MODES, modeById, byMode, img } from '../../../lib/data';

export const dynamicParams = false;
export const generateStaticParams = () => MODES.map((m) => ({ mode: m.id }));
export async function generateMetadata({ params }) {
  const m = modeById[(await params).mode];
  return { title: m.title, description: `${m.title} בבית נועם: ${m.line}` };
}

export default async function Page({ params }) {
  const { mode } = await params;
  const i = MODES.findIndex((m) => m.id === mode);
  const m = MODES[i];
  return (
    <>
      <main id="main" className="page">
        <div className="banner" style={{ backgroundImage: `url(${img(m.bg)})` }}>
          <div><h1>{m.title}</h1><p>{m.line}</p></div>
          <AtelierCanvas mode={m.id} />
        </div>
        <Catalog key={m.id} items={byMode(m.id)} />
        <nav className="pager" aria-label="עמודי הקולקציה">
          {i > 0 ? <Link href={`/collection/${MODES[i - 1].id}/`}>→ הקודם</Link> : <span aria-disabled="true">→ הקודם</span>}
          {MODES.map((x, n) => (
            <Link key={x.id} href={`/collection/${x.id}/`} aria-current={n === i ? 'page' : undefined} aria-label={`עמוד ${n + 1}: ${x.label}`}>{n + 1}</Link>
          ))}
          {i < MODES.length - 1 ? <Link href={`/collection/${MODES[i + 1].id}/`}>הבא ←</Link> : <span aria-disabled="true">הבא ←</span>}
        </nav>
        <Marquee words={[...new Set(byMode(m.id).map((x) => x.fabric)), 'בטנה מלאה', 'שרוול ארוך', 'אורך מקסי']} />
        <section className="atelier-story" aria-labelledby="story">
          <h2 id="story">מהסדנה</h2>
          <ScrollLit text="כל שמלה מתחילה בגליל בד ובסליל חוט. בוחרים בד אטום שנופל ברכות, מוסיפים בטנה מלאה, ותופרים שרוול ארוך וצווארון שנשאר במקומו. כך נוצרת שמלה שנוח ללבוש מהבוקר ועד הערב." />
        </section>
      </main>
      <Footer />
    </>
  );
}
