'use client';

// Cards tilt toward the mouse and a soft spotlight follows it. Mouse only, never on touch.
export default function Grid({ children }) {
  const fine = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
  const move = (e) => {
    const card = e.target.closest?.('.card');
    if (!card || !fine()) return;
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--rx', `${(0.5 - y) * 9}deg`);
    card.style.setProperty('--ry', `${(x - 0.5) * 11}deg`);
    card.style.setProperty('--mx', `${x * 100}%`);
    card.style.setProperty('--my', `${y * 100}%`);
    card.dataset.tilt = '';
  };
  const out = (e) => {
    const card = e.target.closest?.('.card');
    if (card && !card.contains(e.relatedTarget)) { delete card.dataset.tilt; card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); }
  };
  return <div className="grid tilt" onPointerMove={move} onPointerOut={out}>{children}</div>;
}
