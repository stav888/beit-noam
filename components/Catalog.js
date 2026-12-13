'use client';
import { useState } from 'react';
import Card from './Card';
import Grid from './Grid';

export default function Catalog({ items }) {
  const [sort, setSort] = useState('featured');
  const list = sort === 'featured' ? items : [...items].sort((a, b) => (sort === 'up' ? a.price - b.price : b.price - a.price));
  return (
    <>
      <label className="sort">מיון
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="featured">מומלצות</option>
          <option value="up">מחיר: מהנמוך לגבוה</option>
          <option value="down">מחיר: מהגבוה לנמוך</option>
        </select>
      </label>
      <Grid>{list.map((i, n) => <Card key={i.id} item={i} priority={n < 4} />)}</Grid>
    </>
  );
}
