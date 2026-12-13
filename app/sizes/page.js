import SizeCalc from '../../components/SizeCalc';
import Footer from '../../components/Footer';
import { SIZES } from '../../lib/data';

export const metadata = { title: 'מדריך מידות', description: 'איך מודדים היקף חזה וגובה, איזו מידה מתאימה ואורך שמלה: מדריך וטבלת מידות.' };

export default function Page() {
  return (
    <>
      <main id="main" className="page narrow">
        <h1>מדריך מידות</h1>
        <p>מודדים בסרט מדידה רפוי, מעל בגד דק. כל המידות בס״מ.</p>
        <div className="panelbox"><SizeCalc /></div>
        <table>
          <thead><tr><th scope="col">מידה</th><th scope="col">חזה</th><th scope="col">מותן</th><th scope="col">ירכיים</th></tr></thead>
          <tbody>{SIZES.map((s) => <tr key={s.size}><th scope="row">{s.size}</th><td>{s.bust}</td><td>{s.waist}</td><td>{s.hips}</td></tr>)}</tbody>
        </table>
      </main>
      <Footer />
    </>
  );
}
