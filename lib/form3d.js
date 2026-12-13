// A tailor's dress form wearing a procedural dress, built in three.js (no Blender, no model files).
// Colour, pattern, flare, belt, collar, buttons and tiers come from lib/data.js.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BASE } from './data';

const HIP = 1.2, WAIST = 1.4, BUST = 1.58;
const BASE_CM = { bust: 94, waist: 76, hips: 102 }; // size 40, the size the form is built for

const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  return k < 1 ? c.multiplyScalar(k) : c.lerp(new THREE.Color('#fff'), k - 1);
};
const dark = (hex) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l < 0.3;

// torso outline, bottom to top: [radius, height]
function profile(flare, hem, tiers) {
  const hemR = 0.2 + 0.2 * flare;
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const t = 1 - i / 26, y = HIP - (HIP - hem) * t;
    let r = 0.205 + (hemR - 0.205) * Math.pow(t, 0.85);
    for (let k = 1; k < tiers; k++) { const ty = HIP - ((HIP - hem) * k) / tiers; r += 0.012 * Math.exp(-(((y - ty) / 0.025) ** 2)) * (y < ty ? 1 : 0.4); }
    pts.push([r, y]);
  }
  pts.push([0.175, 1.3], [0.15, WAIST], [0.172, 1.5], [0.192, BUST], [0.19, 1.66], [0.175, 1.72], [0.12, 1.765], [0.072, 1.79], [0.066, 1.8]);
  return pts;
}
const ex = (y) => 1 + 0.22 * Math.exp(-(((y - 1.7) / 0.05) ** 2)); // shoulders
const ez = (y, hem) => (y >= HIP ? 0.66 : 0.66 + 0.26 * Math.min(1, (HIP - y) / (HIP - hem)));
function radiusAt(pts, y) {
  for (let i = 1; i < pts.length; i++) if (pts[i][1] >= y) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); }
  return pts[pts.length - 1][0];
}

function fabric(item) {
  const s = 256, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const base = new THREE.Color(item.hex), hi = shade(item.hex, dark(item.hex) ? 1.25 : 1.12), lo = shade(item.hex, 0.84);
  g.fillStyle = `#${base.getHexString()}`;
  g.fillRect(0, 0, s, s);
  if (item.pattern === 'ribbed') {
    for (let x = 0; x < s; x += 16) { g.fillStyle = `#${lo.getHexString()}`; g.fillRect(x, 0, 5, s); g.fillStyle = `#${hi.getHexString()}`; g.fillRect(x + 8, 0, 3, s); }
  } else if (item.pattern === 'dots') {
    g.fillStyle = '#ece4d4';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 8, 3.2, 0, 7); g.fill(); }
  } else if (item.pattern === 'jacquard') {
    g.globalAlpha = 0.5; g.strokeStyle = `#${hi.getHexString()}`; g.fillStyle = `#${hi.getHexString()}`; g.lineWidth = 2;
    [[64, 64], [192, 192], [192, 64], [64, 192]].forEach(([cx, cy], n) => {
      const big = n < 2;
      for (let p = 0; p < 6; p++) { const a = (p / 6) * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * (big ? 18 : 10), cy + Math.sin(a) * (big ? 18 : 10), big ? 12 : 6, big ? 6 : 3, a, 0, 7); g.stroke(); }
      g.beginPath(); g.arc(cx, cy, big ? 6 : 3, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
  }
  // a faint uneven grain, so plain fabric does not look like plastic
  for (let i = 0; i < 1400; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 3, 1); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(item.pattern === 'ribbed' ? 14 : 9, item.pattern === 'dots' ? 9 : 7);
  t.anisotropy = 4;
  return t;
}

// small parts keep the same weave size as the body, instead of squeezing the whole swatch around a sleeve
function uvScale(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

function tape() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#efcf4f'; g.fillRect(0, 0, 1024, 32);
  g.fillStyle = '#2b2118';
  for (let i = 0; i < 128; i++) g.fillRect(i * 8, 0, 1.5, i % 5 ? 9 : 16);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(40,20,30,.45)'); r.addColorStop(1, 'rgba(40,20,30,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export class Form3D {
  constructor(canvas, { still = false, labels = null, onTurn = null } = {}) {
    this.canvas = canvas;
    this.still = still;
    this.labelBox = labels;
    this.onTurn = onTurn;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    pm.dispose();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
    this.scene.add(new THREE.HemisphereLight('#fff8ef', '#6b5a50', 1.5));
    const key = new THREE.DirectionalLight('#fff3e2', 2.4); key.position.set(2, 3, 3.5); this.scene.add(key);
    const rim = new THREE.DirectionalLight('#ffd9c4', 1.4); rim.position.set(-3, 2, -2.5); this.scene.add(rim);

    this.turntable = new THREE.Group();
    this.scene.add(this.turntable);
    this.stand();
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: shadow(), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002;
    this.scene.add(sh);

    this.rot = this.still ? 0 : -0.5; this.vel = 0; this.twist = 0; this.twistVel = 0; this.idle = 0; this.hem = 0.14;
    this.bindDrag();
    this.resize = this.resize.bind(this);
    this.ro = new ResizeObserver(this.resize);
    this.ro.observe(canvas);
    this.visible = true;
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); });
    this.io.observe(canvas);
    this.resize();
  }

  stand() {
    const wood = new THREE.MeshStandardMaterial({ color: '#7a4c31', roughness: 0.55 });
    const brass = new THREE.MeshStandardMaterial({ color: '#b8925a', roughness: 0.3, metalness: 0.8 });
    const linen = new THREE.MeshStandardMaterial({ color: '#e9dfcc', roughness: 0.9 });
    const add = (geo, mat, y, parent = this.turntable) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; parent.add(m); return m; };
    add(new THREE.CylinderGeometry(0.25, 0.27, 0.035, 48), wood, 0.018);
    add(new THREE.CylinderGeometry(0.035, 0.045, 0.05, 24), brass, 0.06);
    add(new THREE.CylinderGeometry(0.016, 0.016, 1.2, 12), brass, 0.65);
    add(new THREE.CylinderGeometry(0.06, 0.064, 0.08, 32), linen, 1.83);
    add(new THREE.CylinderGeometry(0.068, 0.068, 0.014, 32), wood, 1.875);
    add(new THREE.SphereGeometry(0.022, 16, 12), brass, 1.895);
  }

  setItem(item) {
    this.item = item;
    this.build();
  }

  build() {
    const item = this.item;
    if (this.dress) { this.turntable.remove(this.dress); this.dress.traverse((o) => { o.geometry?.dispose(); }); this.mat?.map.dispose(); this.mat?.dispose(); }
    const velvet = /קטיפה/.test(item.fabric), satin = /סאטן/.test(item.fabric) && !/שיפון/.test(item.fabric);
    this.mat = new THREE.MeshPhysicalMaterial({
      map: fabric(item), roughness: satin ? 0.42 : velvet ? 0.75 : 0.86, sheen: velvet ? 1 : satin ? 0.5 : 0.25,
      sheenRoughness: velvet ? 0.35 : 0.6, sheenColor: shade(item.hex, 1.4), side: THREE.DoubleSide
    });
    // the real woven swatch (made with GPT) replaces the drawn pattern once it arrives; the drawn one stays as a fallback
    const mat = this.mat;
    new THREE.TextureLoader().load(`${BASE}/assets/fab-${item.id}.webp`, (t) => {
      if (this.mat !== mat || this.dead) { t.dispose(); return; }
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3, 3.5);
      t.anisotropy = 8;
      mat.map.dispose();
      mat.map = t;
      mat.needsUpdate = true;
      this.render();
    });
    const trimHex = item.collar || `#${shade(item.hex, dark(item.hex) ? 1.18 : 0.72).getHexString()}`;
    const trim = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.55 });
    const g = (this.dress = new THREE.Group());

    const tiers = /שלוש קומות/.test(item.blurb) ? 3 : 1;
    this.pts = profile(item.flare, this.hem, tiers);
    const lathe = new THREE.LatheGeometry(this.pts.map(([r, y]) => new THREE.Vector2(r, y)), 112);
    const cut = item.cut || {};
    const p = lathe.attributes.position, folds = cut.gather ? 26 : 13 + Math.round(item.flare * 4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const t = y < HIP ? (HIP - y) / (HIP - this.hem) : 0;
      // a gathered waist starts its small folds right at the seam; a plain skirt only folds lower down
      const amp = cut.gather ? (y < WAIST ? 0.022 + 0.03 * Math.pow(t, 1.1) : 0) : 0.04 * item.flare * Math.pow(t, 1.3);
      const f = 1 + amp * Math.sin(Math.atan2(x, z) * folds);
      p.setXYZ(i, x * ex(y) * f, y, z * ez(y, this.hem) * f);
    }
    lathe.computeVertexNormals();
    this.base = Float32Array.from(p.array);
    this.shape = Float32Array.from(p.array);
    this.body = new THREE.Mesh(lathe, this.mat);
    g.add(this.body);

    // collar and cuffs are cut from the dress fabric, unless the dress has a contrast colour (or embroidery)
    const edge = item.collar ? trim : cut.band ? new THREE.MeshStandardMaterial({ color: cut.band, roughness: 0.8 }) : this.mat;

    // long sleeves from the shoulders: straight, or full and gathered into a cuff (bishop)
    const bishop = cut.sleeve === 'bishop';
    this.sleeves = [-1, 1].map((s) => {
      const arm = new THREE.Group();
      arm.position.set(0.225 * s, 1.7, 0);
      arm.rotation.z = 0.13 * s;
      const len = cut.cuff ? 0.57 : 0.6;
      const geo = new THREE.CylinderGeometry(0.05, bishop ? 0.078 : 0.054, len, 28, 8, true);
      if (bishop) {
        // the full sleeve narrows again into the cuff
        const sp = geo.attributes.position;
        for (let i = 0; i < sp.count; i++) {
          const v = 0.5 - sp.getY(i) / len; // 0 at the shoulder, 1 at the wrist
          const k = v > 0.82 ? 1 - ((v - 0.82) / 0.18) * 0.32 : 1;
          sp.setX(i, sp.getX(i) * k); sp.setZ(i, sp.getZ(i) * k);
        }
        geo.computeVertexNormals();
      }
      const sl = new THREE.Mesh(uvScale(geo, 0.27, 0.43), this.mat);
      sl.position.y = -len / 2; arm.add(sl);
      const cap = new THREE.Mesh(uvScale(new THREE.SphereGeometry(0.052, 20, 12), 0.25, 0.12), this.mat);
      if (cut.puff) cap.scale.set(1.1, 1.04, 1.1);
      arm.add(cap);
      if (cut.cuff) {
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(bishop ? 0.054 : 0.058, bishop ? 0.054 : 0.058, item.collar ? 0.07 : 0.045, 28), edge);
        cuff.position.y = -len - 0.02; arm.add(cuff);
      }
      g.add(arm);
      return arm;
    });

    const ring = (r, tube, y, mat) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 80), mat); m.rotation.x = Math.PI / 2; m.scale.y = ez(y, this.hem); m.position.y = y; g.add(m); return m; };
    // neckline: a round neck, a low band collar, or a higher standing (mock) collar
    if (cut.neck === 'round') ring(0.082, 0.008, 1.786, this.mat);
    else {
      const h = cut.neck === 'mock' ? 0.06 : 0.036;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.074, h, 40, 1, true), edge);
      neck.position.y = 1.79 + h / 2 - 0.005; neck.scale.z = 0.93; g.add(neck); // a little wider than the linen neck, so it never pokes through
      ring(0.071, 0.005, 1.79 + h - 0.005, edge).scale.y = 0.93;
    }
    const waistR = radiusAt(this.pts, WAIST) * ex(WAIST);
    const front = radiusAt(this.pts, WAIST) * ez(WAIST, this.hem);
    if (cut.gather) ring(waistR + 0.002, 0.007, WAIST, this.mat); // the gathered seam
    if (cut.band) ring(waistR + 0.004, 0.022, WAIST, edge).scale.z = 0.7;
    if (item.belt) {
      // a sash in the same fabric, or a thin satin band; a tie belt knots in front and lets two tails hang
      const sash = new THREE.MeshStandardMaterial({ color: item.hex, roughness: /סאטן|קטיפה|תחרה/.test(item.fabric + item.blurb) ? 0.32 : 0.75 });
      ring(waistR + 0.004, cut.tie ? 0.016 : 0.009, WAIST, sash);
      if (cut.tie) {
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 10), sash);
        knot.scale.set(1, 0.9, 0.6); knot.position.set(0.01, WAIST, front + 0.02); g.add(knot);
        if (cut.bow) [-1, 1].forEach((s) => {
          const loop = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 8, 24), sash);
          loop.scale.set(1.15, 0.6, 1); loop.rotation.z = s * 0.25; loop.position.set(0.01 + s * 0.05, WAIST + 0.004, front + 0.018); g.add(loop);
        });
        [[-1, 0.34], [1, 0.27]].forEach(([s, l]) => {
          const tail = new THREE.Mesh(new THREE.BoxGeometry(0.036, l, 0.006), sash);
          // the tail lies on the skirt, so it leans out as the skirt widens
          const y0 = WAIST - 0.01, y1 = y0 - l;
          const z0 = front + 0.024, z1 = radiusAt(this.pts, y1) * ez(y1, this.hem) + 0.012;
          tail.position.set(0.01 + s * 0.014, (y0 + y1) / 2, (z0 + z1) / 2);
          tail.rotation.order = 'ZXY'; tail.rotation.x = -Math.atan2(z1 - z0, l); tail.rotation.z = s * 0.06; g.add(tail);
        });
      }
    }
    if (cut.layers) {
      // a sheer chiffon over-skirt, a little shorter than the lining
      const over = this.pts.filter(([, y]) => y <= HIP + 0.001).map(([r, y]) => new THREE.Vector2(r * 1.035, Math.max(y, this.hem + 0.04)));
      const sheer = new THREE.MeshStandardMaterial({ color: item.hex, roughness: 0.6, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
      const og = new THREE.LatheGeometry(over, 112), op = og.attributes.position;
      for (let i = 0; i < op.count; i++) { const y = op.getY(i); op.setXYZ(i, op.getX(i) * ex(y), y, op.getZ(i) * ez(y, this.hem)); }
      og.computeVertexNormals();
      g.add(new THREE.Mesh(og, sheer));
    }
    if (/כפתור/.test(item.blurb)) {
      const btn = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.3, metalness: 0.2 });
      for (let i = 0; i < 6; i++) {
        const y = 1.74 - i * 0.065, b = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 16), btn);
        b.rotation.x = Math.PI / 2; b.position.set(0, y, radiusAt(this.pts, y) * ez(y, this.hem) + 0.004); g.add(b);
      }
    }
    this.turntable.add(g);
    if (this.measure) this.setMeasure(this.measure);
    this.render();
  }

  setMeasure(m) {
    this.measure = m;
    if (!m) return;
    const hem = 0.14 + (138 - m.length) * 0.012;
    if (Math.abs(hem - this.hem) > 1e-3) { this.hem = hem; if (this.item) return this.build(); }
    if (!this.rings) {
      const map = tape();
      this.rings = ['bust', 'waist', 'hips'].map((k) => {
        const y = { bust: BUST, waist: WAIST, hips: HIP }[k];
        const mat = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.6, emissive: '#5a3a00', emissiveIntensity: 0 });
        const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.024, 96, 1, true), mat);
        band.position.y = y;
        this.turntable.add(band);
        const label = this.labelBox && document.createElement('span');
        if (label) this.labelBox.append(label);
        return { k, y, band, mat, label };
      });
    }
    // the form takes the visitor's measurements, so each tape sits snug on the dress
    const k = (key) => THREE.MathUtils.clamp(m[key] / BASE_CM[key], 0.8, 1.3);
    this.k = { bust: k('bust'), waist: k('waist'), hips: k('hips') };
    this.reshape();
    this.rings.forEach((r) => {
      const base = this.pts ? radiusAt(this.pts, r.y) : 0.18;
      r.target = base * ex(r.y) * this.kAt(r.y) + 0.01;
      r.active = m.active === r.k;
      if (r.label) { r.label.textContent = `${{ bust: 'חזה', waist: 'מותן', hips: 'ירכיים' }[r.k]} ${m[r.k]}`; r.label.dataset.active = r.active; }
    });
    this.loop();
  }

  kAt(y) {
    const k = this.k;
    if (!k) return 1;
    const L = THREE.MathUtils.lerp, S = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b);
    if (y >= BUST) return L(k.bust, 1, S(1.64, 1.78, y));
    if (y >= WAIST) return L(k.waist, k.bust, S(WAIST, BUST, y));
    if (y >= HIP) return L(k.hips, k.waist, S(HIP, WAIST, y));
    return L(k.hips, 1 + (k.hips - 1) * 0.5, (HIP - y) / (HIP - this.hem));
  }

  reshape() {
    if (!this.body) return;
    const b = this.base, s = this.shape, p = this.body.geometry.attributes.position;
    for (let i = 0; i < b.length; i += 3) { const f = this.kAt(b[i + 1]); s[i] = b[i] * f; s[i + 1] = b[i + 1]; s[i + 2] = b[i + 2] * f; }
    p.array.set(s); p.needsUpdate = true;
    this.body.geometry.computeVertexNormals();
    this.sleeves.forEach((arm, n) => { arm.position.x = (n ? 0.225 : -0.225) * this.kAt(1.62); });
  }

  turn(d) { this.vel += d; this.idle = 0; this.loop(); }

  bindDrag() {
    let last = null;
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => { last = e.clientX; c.setPointerCapture(e.pointerId); this.idle = 0; });
    c.addEventListener('pointermove', (e) => {
      if (last == null) return;
      const d = (e.clientX - last) * 0.012; last = e.clientX;
      this.rot += d; this.vel = d; this.idle = 0; this.loop();
    });
    const up = () => { last = null; };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    const a = w / h, tan = Math.tan(THREE.MathUtils.degToRad(15));
    this.camera.aspect = a;
    const d = Math.max(1.06 / tan, 0.62 / (tan * a));
    this.camera.position.set(0, 1.12, d);
    this.camera.lookAt(0, 0.98, 0);
    this.camera.updateProjectionMatrix();
    this.render();
  }

  loop() {
    if (this.raf || this.dead) return;
    const tick = (now) => {
      this.raf = 0;
      if (this.dead || !this.visible || document.hidden) return;
      const moving = this.frame(now / 1000);
      if (moving) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  frame(time) {
    const dt = 1 / 60;
    this.idle += dt;
    if (!this.still && this.idle > 2.5) this.vel += (0.004 - this.vel) * 0.02; // slow turntable when idle
    else this.vel *= 0.92;
    this.rot += this.vel;
    this.turntable.rotation.y = this.rot;
    if (Math.abs(this.vel) > 0.001) this.onTurn?.(this.rot);

    // the skirt lags behind the turn, like fabric
    if (this.body && !this.still) {
      const target = THREE.MathUtils.clamp(-this.vel * 9, -0.45, 0.45);
      this.twistVel += (target - this.twist) * 0.07; this.twistVel *= 0.86; this.twist += this.twistVel;
      const breeze = Math.sin(time * 1.3) * 0.006;
      const p = this.body.geometry.attributes.position, b = this.shape;
      for (let i = 0; i < p.count; i++) {
        const y = b[i * 3 + 1];
        if (y >= HIP) continue;
        const t = (HIP - y) / (HIP - this.hem), a = this.twist * Math.pow(t, 1.6), c = Math.cos(a), s = Math.sin(a);
        const x = b[i * 3], z = b[i * 3 + 2];
        p.setXYZ(i, x * c - z * s + breeze * t * t, y, x * s + z * c);
      }
      p.needsUpdate = true;
      this.body.geometry.computeVertexNormals();
      this.sleeves.forEach((arm, n) => { arm.rotation.x = this.twist * 0.25 + breeze * 2; arm.rotation.z = (n ? 0.13 : -0.13) - this.twist * 0.06; });
    }

    let settling = false;
    this.rings?.forEach((r) => {
      const cur = r.band.scale.x || 0.001, next = this.still ? r.target : cur + (r.target - cur) * 0.15;
      r.band.scale.x = next; r.band.scale.z = next * ez(r.y, this.hem);
      r.mat.emissiveIntensity = r.active ? 0.45 + (this.still ? 0 : Math.sin(time * 5) * 0.2) : 0;
      if (Math.abs(r.target - next) > 1e-4) settling = true;
      if (r.label) {
        const v = new THREE.Vector3(-next * 1.02, r.y, 0).applyMatrix4(this.turntable.matrixWorld).project(this.camera);
        r.label.style.transform = `translate(${(v.x * 0.5 + 0.5) * this.canvas.clientWidth}px, ${(-v.y * 0.5 + 0.5) * this.canvas.clientHeight}px)`;
      }
    });
    this.render();
    return !this.still || Math.abs(this.vel) > 0.0005 || Math.abs(this.twist) > 0.002 || settling || (this.rings && this.rings.some((r) => r.active));
  }

  render() { this.turntable.updateMatrixWorld(); this.renderer.render(this.scene, this.camera); }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect(); this.io.disconnect();
    this.scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
    this.rings?.forEach((r) => r.label?.remove());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
