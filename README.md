# בית נועם: אתר תדמית וקטלוג לשמלות צנועות (הדגמה)

המותג, השמלות, המחירים וטבלת המידות בדויים. אין מכירה ואין שליחת פרטים.

## הרצה
- `npm install`
- `npm run build`
- `python -m http.server 4502 --directory out`

## טכנולוגיות
- **Next.js** (ייצוא סטטי) ו-**React**: העמודים
- **three.js**: השמלה בתלת ממד
- **GSAP**: לולאת הפריימים והכניסות
- **Lenis**: גלילה חלקה במחשב

## מבנה
- `lib/data.js` תוכן ומוצרים
- `lib/world.js`, `lib/dress.js` הסצנה והשמלה
- `components/`, `app/` עמודים
- `public/assets/` תמונות שנוצרו ב-Grok CLI (קבצי המקור ב-`../originals`)
