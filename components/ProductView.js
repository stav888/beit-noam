'use client';
import { useState } from 'react';
import Dress3D from './Dress3D';
import { img } from '../lib/data';

export default function ProductView({ item }) {
  const [view, setView] = useState('photo');
  return (
    <div className="pview">
      <div className="ptabs" role="group" aria-label="איך להציג את השמלה">
        <button type="button" aria-pressed={view === 'photo'} onClick={() => setView('photo')}>צילום</button>
        <button type="button" aria-pressed={view === '3d'} onClick={() => setView('3d')}>סיבוב 360° בתלת־ממד</button>
      </div>
      {view === 'photo'
        ? <img className="big" src={img(item.id)} alt={`${item.name} בצבע ${item.color}, תלויה על קולב`} width="812" height="1400" />
        : <><Dress3D item={item} className="big" /><p className="d3-note">דגם ממחיש של הצבע והגזרה. הצילום מדויק יותר בפרטים.</p></>}
    </div>
  );
}
