import Link from 'next/link';
import AddToList from '../../../components/AddToList';
import Card from '../../../components/Card';
import Footer from '../../../components/Footer';
import Grid from '../../../components/Grid';
import ProductView from '../../../components/ProductView';
import { ITEMS, byId, byMode, modeById, img } from '../../../lib/data';

export const dynamicParams = false;
export const generateStaticParams = () => ITEMS.map((i) => ({ id: i.id }));
export async function generateMetadata({ params }) {
  const item = byId[(await params).id];
  return { title: item.name, description: `${item.name} בצבע ${item.color}, ${item.fabric}. ${item.blurb}` };
}

export default async function Page({ params }) {
  const item = byId[(await params).id];
  const m = modeById[item.mode];
  const n = ITEMS.indexOf(item);
  const prev = ITEMS[(n + ITEMS.length - 1) % ITEMS.length];
  const next = ITEMS[(n + 1) % ITEMS.length];
  return (
    <>
      <main id="main" className="page">
        <p className="crumbs"><Link href="/">בית</Link> ‹ <Link href={`/collection/${m.id}/`}>{m.title}</Link> ‹ <span>{item.name}</span></p>
        <article className="product">
          <ProductView item={item} />
          <div>
            <h1>{item.name}</h1>
            <p className="price">{item.price} ₪ <small>מחיר לדוגמה</small></p>
            <p>{item.blurb}</p>
            <dl>
              <dt>צבע</dt><dd><i className="dot" style={{ background: item.hex }} />{item.color}</dd>
              <dt>בד</dt><dd>{item.fabric}</dd>
              <dt>שרוול</dt><dd>ארוך</dd>
              <dt>אורך</dt><dd>מקסי, 125 עד 138 ס״מ</dd>
            </dl>
            <AddToList key={item.id} id={item.id} />
          </div>
        </article>
        <nav className="pager" aria-label="מעבר בין שמלות">
          <Link href={`/dress/${prev.id}/`}>→ {prev.name}</Link>
          <span>{n + 1} מתוך {ITEMS.length}</span>
          <Link href={`/dress/${next.id}/`}>{next.name} ←</Link>
        </nav>
        <h2>עוד {m.title}</h2>
        <Grid>{byMode(m.id).filter((x) => x.id !== item.id).map((x) => <Card key={x.id} item={x} />)}</Grid>
      </main>
      <Footer />
    </>
  );
}
