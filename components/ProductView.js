'use client';
import { useState } from 'react';
import Dress3D from './Dress3D';
import LivePhoto from './LivePhoto';
import { img } from '../lib/data';

export default function ProductView({ item }) {
  const [view, setView] = useState('photo');
  return (
    <div className="pview">
      <div className="ptabs" role="group" aria-label="איך להציג את השמלה">
        <button type="button" aria-pressed={view === 'photo'} onClick={() => setView('photo')}>צילום</button>
        <button type="button" aria-pressed={view === 'live'} onClick={() => setView('live')}>צילום בעומק</button>
        <button type="button" aria-pressed={view === '3d'} onClick={() => setView('3d')}>סיבוב 360°</button>
      </div>
      {view === 'photo' && <img className="big" src={img(item.id)} alt={`${item.name} בצבע ${item.color}, תלויה על קולב`} width="812" height="1400" />}
      {view === 'live' && <><LivePhoto item={item} className="big" /><p className="d3-note">הצילום עצמו, עם עומק. מזיזים את העכבר או גוררים באצבע.</p></>}
      {view === '3d' && <><Dress3D item={item} className="big" /><p className="d3-note">דגם ממחיש של הצבע והגזרה. הצילום מדויק יותר בפרטים.</p></>}
    </div>
  );
}
