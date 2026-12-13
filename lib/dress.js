import * as THREE from 'three';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function interp(keys, t) {
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb] = keys[i];
    return va + (vb - va) * smooth(a, b, t);
  }
  return keys[keys.length - 1][1];
}

/* Closed ring mesh from a function (angle, t down) -> [x,y,z] */
function ring(fn, nu = 144, nv = 90) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    pos.push(...fn((i / nu) * Math.PI * 2, j / nv));
    uv.push(i / nu, 1 - j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function body(spec, shrink = 1) {
  const f = spec.flare;
  const W = [[0, 0.17], [0.022, 0.4], [0.05, 0.56], [0.13, 0.52], [0.24, 0.5], [0.38, 0.47], [0.55, 0.54], [0.75, 0.66 * f], [1, 0.82 * f]];
  return ring((a, t) => {
    const w = interp(W, t) * shrink;
    const fold = 1 + 0.085 * smooth(0.4, 0.95, t) * Math.sin(a * 13 + Math.sin(a * 3)) + 0.018 * smooth(0.12, 0.4, t) * Math.sin(a * 17);
    const c = Math.cos(a), s = Math.sin(a);
    const x = c * w * fold;
    const z = s * w * (0.24 + 0.24 * smooth(0.4, 1, t)) * fold;
    const y = 1.6 - t * 3.6 - Math.abs(c) * 0.04 * smooth(0, 0.07, t) * (1 - smooth(0.07, 0.2, t)) + (t === 1 ? Math.sin(a * 13) * 0.02 : 0);
    return [x, y, z];
  });
}

function sleeve(side) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.34, 1.4, 0), new THREE.Vector3(side * 0.56, 1.28, 0.01), new THREE.Vector3(side * 0.69, 0.9, 0.02),
    new THREE.Vector3(side * 0.77, 0.4, 0.04), new THREE.Vector3(side * 0.83, -0.2, 0.05)
  ]);
  const frames = curve.computeFrenetFrames(40, false);
  return ring((a, t) => {
    const i = Math.round(t * 40);
    const p = curve.getPointAt(t);
    const r = interp([[0, 0.11], [0.14, 0.158], [0.35, 0.15], [0.8, 0.125], [0.92, 0.115], [1, 0.085]], t) * (1 + 0.03 * Math.sin(a * 5 + t * 9));
    p.addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r);
    return [p.x, p.y, p.z];
  }, 48, 40);
}

function texture(hex, pattern) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = hex; g.fillRect(0, 0, 1024, 1024);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)';
    g.fillRect(rnd() * 1024, rnd() * 1024, 2, 3);
  }
  if (pattern === 'ribbed') { g.fillStyle = 'rgba(0,0,0,.16)'; for (let x = 0; x < 1024; x += 12) g.fillRect(x, 0, 4, 1024); }
  if (pattern === 'dots') {
    g.fillStyle = '#e9e2d3';
    for (let y = 0, row = 0; y < 1024; y += 24, row++) for (let x = (row % 2) * 12; x < 1024; x += 24) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); }
  }
  if (pattern === 'jacquard') {
    g.fillStyle = 'rgba(255,255,255,.11)';
    for (let y = 0, row = 0; y < 1024; y += 48, row++) for (let x = (row % 2) * 24; x < 1024; x += 48) for (let k = 0; k < 5; k++) {
      g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 7, y + Math.sin(k * 1.257) * 7, 5, 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

const fabric = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.82, sheen: 0.25, sheenRoughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.3, transparent: true, ...o });

export class Dress {
  constructor() {
    this.group = new THREE.Group();
    this.parts = {};
    this.spec = null;
    this.amount = 0;
    const wood = new THREE.MeshStandardMaterial({ color: '#9a6a3f', roughness: 0.5 });
    const brass = new THREE.MeshStandardMaterial({ color: '#b8965a', roughness: 0.3, metalness: 0.9 });
    const hanger = new THREE.Group();
    const bar = new THREE.CatmullRomCurve3([[-0.48, 1.4, 0], [-0.28, 1.52, 0], [0, 1.69, 0], [0.28, 1.52, 0], [0.48, 1.4, 0]].map((p) => new THREE.Vector3(...p)));
    hanger.add(new THREE.Mesh(new THREE.TubeGeometry(bar, 40, 0.035, 12), wood));
    const hook = new THREE.CatmullRomCurve3([[0, 1.69, 0], [0, 1.93, 0], [0.09, 2.02, 0], [0.05, 2.12, 0], [-0.07, 2.1, 0]].map((p) => new THREE.Vector3(...p)));
    hanger.add(new THREE.Mesh(new THREE.TubeGeometry(hook, 40, 0.016, 8), brass));
    this.group.add(hanger);
  }

  build(spec) {
    if (this.spec?.id === spec.id) return;
    this.spec = spec;
    for (const p of Object.values(this.parts)) {
      this.group.remove(p);
      p.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    }
    const map = texture(spec.hex, spec.pattern);
    const main = () => fabric({ map, sheenColor: new THREE.Color(spec.hex).lerp(new THREE.Color('#fff'), 0.3) });
    const P = (this.parts = { outer: new THREE.Group(), lining: new THREE.Group(), sleeves: new THREE.Group(), collar: new THREE.Group(), belt: new THREE.Group() });
    P.outer.add(new THREE.Mesh(body(spec), main()));
    P.lining.add(new THREE.Mesh(body(spec, 0.9), fabric({ color: '#efe4d2' })));
    P.lining.scale.y = 0.985;
    for (const side of [-1, 1]) {
      const s = new THREE.Group();
      s.add(new THREE.Mesh(sleeve(side), main()));
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.09, 0.13, 32, 1, true), spec.collar ? fabric({ color: spec.collar }) : main());
      cuff.position.set(side * 0.825, -0.16, 0.048);
      cuff.rotation.z = side * 0.1;
      s.add(cuff);
      s.userData.side = side;
      P.sleeves.add(s);
    }
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.18, 0.11, 48, 1, true), spec.collar ? fabric({ color: spec.collar }) : main());
    collar.position.y = 1.625;
    collar.scale.z = 0.45;
    P.collar.add(collar);
    const beltColor = new THREE.Color(spec.hex).multiplyScalar(0.72);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.474, 0.035, 12, 80), fabric({ color: beltColor, roughness: 0.5 }));
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.015, 0.27, 1.4);
    belt.position.y = 0.23;
    P.belt.add(belt);
    Object.values(P).forEach((p) => this.group.add(p));
    this.apply(this.amount, null);
  }

  /* amount 0..1 separates the layers, focus highlights one of them */
  apply(amount, focus) {
    this.amount = amount;
    const P = this.parts;
    if (!P.outer) return;
    const e = amount;
    P.outer.position.x = -0.55 * e;
    P.lining.position.set(0.95 * e, 0, -0.1 * e);
    P.lining.visible = e > 0.02;
    P.sleeves.children.forEach((s) => s.position.set(s.userData.side * 0.45 * e - 0.55 * e, 0.12 * e, 0.2 * e));
    P.collar.position.set(-0.55 * e, 0.5 * e, 0);
    P.belt.position.set(-0.55 * e, 0, 0.75 * e);
    P.belt.visible = this.spec.belt || e > 0.05;
    for (const [id, p] of Object.entries(P)) p.traverse((o) => {
      if (!o.material) return;
      const dimmed = focus && e > 0.5 && id !== focus;
      o.material.opacity = dimmed ? 0.3 : 1;
      o.material.depthWrite = !dimmed;
      o.material.emissive.set(focus === id && e > 0.5 ? '#6b4a22' : '#000000');
      o.material.emissiveIntensity = 0.55;
    });
  }
}
