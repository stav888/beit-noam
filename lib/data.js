export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const BRAND = 'בית נועם';
export const img = (name) => `${BASE}/assets/${name}.webp`;

export const MODES = [
  { id: 'weekday', label: 'יום חול', title: 'שמלות ליום חול', cta: 'לכל שמלות יום החול', line: 'בדים נוחים ונושמים, לבוקר עמוס ולכל היום.', bg: 'room-weekday-wide', best: 'wk1' },
  { id: 'shabbat', label: 'שבת', title: 'שמלות לשבת', cta: 'לכל שמלות השבת', line: 'בד מכובד וגזרה רגועה, לכבוד שבת קודש.', bg: 'room-shabbat-wide', best: 'sh1' },
  { id: 'simcha', label: 'שמחות', title: 'שמלות לשמחות', cta: 'לכל שמלות השמחות', line: 'לחתונה, לאירוסין ולשבע ברכות, בעדינות ובחן.', bg: 'room-simcha-wide', best: 'ev1' }
];

const item = (id, mode, name, price, color, hex, fabric, blurb, extra = {}) => ({
  id, mode, name, price, color, hex, fabric, blurb, pattern: 'plain', belt: false, flare: 1, collar: null, cut: { cuff: true, ...CUT[id] }, ...extra
});

// the cut of each dress as seen in its photo, for the 360° form:
// neck band|mock|round, sleeve bishop (gathered into a cuff)|straight, cuff true|false, puff shoulders,
// tie = a sash with hanging tails, gather = gathered waist seam, layers = a sheer over-skirt, band = embroidered trim colour
const CUT = {
  wk1: { neck: 'round', sleeve: 'straight', cuff: false },
  wk2: { neck: 'band', sleeve: 'bishop', puff: true, gather: true },
  wk3: { neck: 'mock', sleeve: 'bishop', tie: true },
  wk4: { neck: 'mock', sleeve: 'bishop' },
  sh1: { neck: 'band', sleeve: 'bishop', puff: true, tie: true },
  sh2: { neck: 'band', sleeve: 'straight' },
  sh3: { neck: 'mock', sleeve: 'straight', band: '#f3ead8' },
  sh4: { neck: 'mock', sleeve: 'bishop', puff: true },
  ev1: { neck: 'band', sleeve: 'bishop', gather: true },
  ev2: { neck: 'mock', sleeve: 'straight', layers: true },
  ev3: { neck: 'mock', sleeve: 'straight', cuff: false, tie: true, bow: true },
  ev4: { neck: 'mock', sleeve: 'straight', cuff: false }
};

export const ITEMS = [
  item('wk1', 'weekday', 'שמלת אורנה', 289, 'ירוק מרווה', '#8b9678', 'קרפ רך', 'קו A פשוט ונקי, צווארון עגול סגור. נוחה מהבוקר עד הערב.', { flare: 0.9 }),
  item('wk2', 'weekday', 'שמלת תמר', 319, 'כחול מעושן', '#6f8bad', 'כותנה', 'כפתור קדמי, תפר מותן מכווץ וחצאית זורמת.'),
  item('wk3', 'weekday', 'שמלת הדס', 299, 'מוקה', '#8a6851', 'סריג צלעות', 'גזרה ישרה ונינוחה עם חגורת קשירה.', { pattern: 'ribbed', belt: true, flare: 0.72 }),
  item('wk4', 'weekday', 'שמלת נעמה', 339, 'כחול כהה מנוקד', '#27365c', 'ויסקוזה מודפסת', 'נקודות קטנות ושלוש קומות רכות בחצאית.', { pattern: 'dots', flare: 1.08 }),
  item('sh1', 'shabbat', 'שמלת מרים', 449, 'שזיף עמוק', '#512a45', 'קרפ כבד', 'קפלים בחצאית, חגורה מאותו בד וכפתורים מצופים.', { belt: true }),
  item('sh2', 'shabbat', 'שמלת חנה', 479, 'שחור ושמנת', '#1d1b1d', 'קרפ פליסה', 'צווארון וחפתים בגוון שמנת. קלאסית ומכובדת.', { pattern: 'ribbed', collar: '#efe6d5', flare: 0.6 }),
  item('sh3', 'shabbat', 'שמלת שרה', 495, 'שמנת', '#e6dac4', 'קרפ רקום', 'רקמה עדינה בגוון הבד בחפתים ובמותן.'),
  item('sh4', 'shabbat', 'שמלת רבקה', 529, 'ירוק יער', '#153d2f', 'קטיפה', 'קטיפה רכה עם פס סאטן עדין במותן, נהדרת לחורף.', { belt: true }),
  item('ev1', 'simcha', 'שמלת אסתר', 690, 'שמפניה', '#cdb89a', 'קרפ סאטן', 'כיווצים עדינים במותן ונפילה רכה.'),
  item('ev2', 'simcha', 'שמלת אביגיל', 720, 'ורוד עתיק', '#bf8a85', 'שיפון על בטנה אטומה', 'שכבות זורמות בשוליים, בטנה מלאה ואטומה.', { flare: 1.15 }),
  item('ev3', 'simcha', 'שמלת דבורה', 760, 'כחול מלכותי', '#1b2352', 'תחרה על בטנה אטומה', 'תחרה בגוון אחיד על בטנה מלאה, וחגורת סאטן.', { pattern: 'jacquard', belt: true }),
  item('ev4', 'simcha', 'שמלת יעל', 745, 'בורדו', '#5a1f28', 'ז׳קארד', 'דוגמת פרחים ארוגה וגזרה יציבה.', { pattern: 'jacquard' })
];

export const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const byMode = (m) => ITEMS.filter((i) => i.mode === m);
export const modeById = Object.fromEntries(MODES.map((m) => [m.id, m]));

export const LAYERS = [
  { id: 'outer', name: 'הבד החיצוני', text: 'בד אטום שנופל ברכות ואינו נצמד.' },
  { id: 'lining', name: 'בטנה', text: 'שכבה פנימית מלאה, בלי שקיפות גם מול אור.' },
  { id: 'sleeves', name: 'שרוולים', text: 'שרוול ארוך עד שורש כף היד, נוח להרמת הידיים.' },
  { id: 'collar', name: 'קו צוואר', text: 'צווארון סגור ומדויק שנשאר במקומו.' },
  { id: 'belt', name: 'חגורה', text: 'מסמנת את קו המותן בעדינות, ואפשר להסיר.' }
];

export const SIZES = [
  { size: 36, bust: 86, waist: 68, hips: 94 },
  { size: 38, bust: 90, waist: 72, hips: 98 },
  { size: 40, bust: 94, waist: 76, hips: 102 },
  { size: 42, bust: 98, waist: 80, hips: 106 },
  { size: 44, bust: 104, waist: 86, hips: 112 },
  { size: 46, bust: 110, waist: 92, hips: 118 },
  { size: 48, bust: 116, waist: 98, hips: 124 }
];

// the largest size any one measurement needs
export function sizeFor({ bust, waist = 0, hips = 0, height }) {
  const row = SIZES.find((s) => bust <= s.bust && waist <= s.waist && hips <= s.hips) || SIZES[SIZES.length - 1];
  const length = height < 159 ? 125 : height < 167 ? 132 : 138;
  return { size: row.size, length };
}
