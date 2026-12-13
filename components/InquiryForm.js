'use client';
import { useState } from 'react';

export default function InquiryForm({ compact }) {
  const [sent, setSent] = useState(false);
  if (sent) return (
    <div role="status">
      <strong>זו הדגמה: הפנייה לא נשלחה.</strong>
      <p>באתר פעיל, כאן יופיע אישור קבלה. שום פרט לא נשמר.</p>
      <button type="button" className="btn ghost" onClick={() => setSent(false)}>חזרה לטופס</button>
    </div>
  );
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
      <label>שם<input name="name" required autoComplete="name" /></label>
      <label>טלפון<input name="tel" type="tel" required autoComplete="tel" dir="ltr" pattern={"\\+?[0-9][0-9 \\-]{7,16}"} title="מספר טלפון, 8 תווים לפחות. אפשר +972, רווח או מקף" /></label>
      <label className="wide">במה נוכל לעזור?<textarea name="msg" rows={compact ? 2 : 4} /></label>
      <button className="btn wide" type="submit">שליחת פנייה (הדגמה)</button>
      <p className="note wide">הטופס להדגמה בלבד ואינו שולח דבר.</p>
    </form>
  );
}
