# בית נועם: בוטיק אינטראקטיבי לשמלות צנועות (הדגמה)

המותג, השמלות, המחירים וטבלת המידות בדויים. אין מכירה ואין שליחת פרטים.

## הרצה
- `npm install`
- `npm run build`
- `python -m http.server 4502 --directory out`

## מה יש בדף הבית
- שלושה חדרים מצולמים עם עומק (חול, שבת, שמחות) ומעבר "דרך הדלת"
- מתלה שמלות שגוררים, עם קולבים שמתנדנדים
- צפייה מקרוב עם תקריבים, זכוכית מגדלת ובחירת מידה
- שלושה מצבי תאורה

## טכנולוגיות
- **Next.js** (ייצוא סטטי) ו-**React**
- **three.js**: החדרים, העומק והתאורה (shader)
- **Depth-Anything-V2 Small** (Apache-2.0): מפות העומק, נוצרו מראש במחשב
- **GSAP**: לולאת הפריימים
- רעיון התמונה עם מפת עומק: [xikhar/playbanana3](https://github.com/xikhar/playbanana3) (הקוד כאן נכתב מחדש)

## מבנה
- `lib/room.js` החדר, `lib/data.js` תוכן ומוצרים
- `components/Boutique.js`, `Rail.js`, `Inspect.js`
- `public/assets/` תמונות שנוצרו ב-GitHub Copilot (מודל GPT Luna). קבצי המקור ב-`../gen2/out`, ועיבודם ב-`../gen2/process.py`
