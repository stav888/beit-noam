'use client';
import { useEffect, useState } from 'react';

const KEY = 'beit-noam-list';
const read = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; }
};

export function useList() {
  const [list, setList] = useState([]);
  useEffect(() => {
    const sync = () => setList(read());
    sync();
    window.addEventListener('noam-list', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('noam-list', sync); window.removeEventListener('storage', sync); };
  }, []);
  const save = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    setList(next);
    window.dispatchEvent(new Event('noam-list'));
  };
  const has = (id, size) => list.some((e) => e.id === id && e.size === size);
  const add = (id, size) => { const cur = read(); if (!cur.some((e) => e.id === id && e.size === size)) save([...cur, { id, size }]); };
  const remove = (id, size) => save(read().filter((e) => !(e.id === id && e.size === size)));
  return { list, has, add, remove, clear: () => save([]) };
}
