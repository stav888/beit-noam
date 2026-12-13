// Floating sewing-table objects (thread spool, buttons, thimble, pincushion, needle and thread).
// All procedural three.js geometry. They drift, turn toward the mouse and spin a little with scroll.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PALETTE = {
  weekday: { thread: '#8b9678', button: '#6f8bad', cushion: '#b45a4a' },
  shabbat: { thread: '#512a45', button: '#e6dac4', cushion: '#153d2f' },
  simcha: { thread: '#cdb89a', button: '#bf8a85', cushion: '#1b2352' }
};

function threadTexture(hex) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = hex; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) { g.fillStyle = y % 6 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.16)'; g.fillRect(0, y, 64, 1); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  return t;
}

function spool(hex) {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#c9a477', roughness: 0.6 });
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.62, 48), new THREE.MeshStandardMaterial({ map: threadTexture(hex), roughness: 0.8 }));
  g.add(thread);
  [-0.34, 0.34].forEach((y) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 48), wood); f.position.y = y; g.add(f); });
  // loose end of thread
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.3, 0.1, 0), new THREE.Vector3(0.55, -0.1, 0.1), new THREE.Vector3(0.7, -0.5, -0.05), new THREE.Vector3(0.95, -0.7, 0.1)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.012, 6), new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8 })));
  return g;
}

function button(hex) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.22, 0, Math.PI * 2);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { const h = new THREE.Path(); h.absarc(x * 0.055, y * 0.055, 0.028, 0, Math.PI * 2, true); shape.holes.push(h); });
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 40 });
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2 }));
}

function thimble() {
  const pts = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector2(0.2 - 0.04 * t - 0.12 * Math.pow(t, 6), t * 0.42)); }
  pts.push(new THREE.Vector2(0, 0.43));
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#9a9aa0'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#5d5d63';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { g.beginPath(); g.arc(x * 11 + (y % 2) * 5 + 4, y * 11 + 4, 2.2, 0, 7); g.fill(); }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 1.4);
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshStandardMaterial({ color: '#fff', map: tex, bumpMap: tex, bumpScale: 3, metalness: 0.9, roughness: 0.35 }));
  m.geometry.translate(0, -0.21, 0);
  return m;
}

function cushion(hex) {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 40, 24), new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9 }));
  ball.scale.y = 0.62; g.add(ball);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 10, 48), new THREE.MeshStandardMaterial({ color: '#c9a477', roughness: 0.6 }));
  band.rotation.x = Math.PI / 2; band.position.y = -0.05; g.add(band);
  const steel = new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: 1, roughness: 0.25 });
  const heads = ['#e8c547', '#f6f0e7', '#6b2d55', '#8b9678', '#e8c547'];
  heads.forEach((h, i) => {
    const pin = new THREE.Group(), a = (i / heads.length) * Math.PI * 2, tilt = 0.5;
    pin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), steel));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshPhysicalMaterial({ color: h, roughness: 0.2, clearcoat: 1 }));
    head.position.y = 0.15; pin.add(head);
    pin.position.set(Math.cos(a) * 0.14, 0.24, Math.sin(a) * 0.14);
    pin.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    g.add(pin);
  });
  return g;
}

function needle(hex) {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#e1e1e6', metalness: 1, roughness: 0.2 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.001, 0.9, 10), steel);
  g.add(shaft);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 16), steel);
  eye.position.y = 0.44; eye.scale.y = 2; g.add(eye);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.46, 0), new THREE.Vector3(0.25, 0.6, 0.1), new THREE.Vector3(0.4, 0.3, -0.1), new THREE.Vector3(0.3, -0.1, 0.05), new THREE.Vector3(0.5, -0.4, 0)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.01, 6), new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8 })));
  return g;
}

export class Atelier {
  constructor(canvas, { mode = 'weekday', still = false } = {}) {
    this.canvas = canvas; this.still = still;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.6;
    pm.dispose();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
    this.camera.position.set(0, 0, 6);
    this.scene.add(new THREE.HemisphereLight('#fff6ea', '#5b4553', 1.6));
    const key = new THREE.DirectionalLight('#fff1dc', 2.6); key.position.set(3, 4, 5); this.scene.add(key);
    const rim = new THREE.DirectionalLight('#ffd0c0', 1.2); rim.position.set(-4, 1, -3); this.scene.add(rim);
    const p = PALETTE[mode] || PALETTE.weekday;
    // [object, x, y, z, scale, spin speed]
    this.items = [
      [spool(p.thread), -1.2, 0.35, 0, 1, 0.35],
      [button(p.button), 0.55, 0.95, 0.4, 1, 0.6],
      [button(p.button), 1.25, -0.55, -0.4, 0.75, -0.5],
      [button('#e8c547'), -0.1, -0.9, 0.6, 0.6, 0.7],
      [thimble(), 1.45, 0.55, 0.2, 1, 0.45],
      [cushion(p.cushion), 0.3, -0.05, -0.6, 1.05, 0.25],
      [needle(p.thread), -0.35, 1.05, 0.3, 0.9, -0.3]
    ].map(([obj, x, y, z, s, spin], i) => {
      obj.position.set(x, y, z); obj.scale.setScalar(s);
      obj.rotation.set(0.5 + i, i * 0.9, 0.3 * i);
      this.scene.add(obj);
      return { obj, x, y, z, spin, phase: i * 1.7 };
    });
    this.pointer = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.scroll = 0;
    this.onMove = (e) => { this.pointer.x = (e.clientX / innerWidth) * 2 - 1; this.pointer.y = (e.clientY / innerHeight) * 2 - 1; };
    this.onScroll = () => { this.scroll = scrollY; };
    addEventListener('pointermove', this.onMove, { passive: true });
    addEventListener('scroll', this.onScroll, { passive: true });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); });
    this.io.observe(canvas);
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.position.z = Math.max(5.2, 4.4 / (w / h)); // keep the cluster in frame on narrow screens
    this.camera.updateProjectionMatrix();
    this.frame(0);
  }

  loop() {
    if (this.raf || this.dead || this.still) return;
    const tick = (now) => {
      this.raf = 0;
      if (this.dead || !this.visible) return;
      if (!document.hidden) this.frame(now / 1000);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  frame(t) {
    this.look.x += (this.pointer.x - this.look.x) * 0.05;
    this.look.y += (this.pointer.y - this.look.y) * 0.05;
    const sc = this.scroll * 0.004;
    this.items.forEach((it) => {
      it.obj.position.y = it.y + Math.sin(t * 0.8 + it.phase) * 0.08;
      it.obj.position.x = it.x - this.look.x * 0.12 * (1 + it.z);
      it.obj.rotation.y = it.phase + t * it.spin * 0.4 + sc * it.spin + this.look.x * 0.4;
      it.obj.rotation.x = 0.5 + it.phase * 0.3 + this.look.y * 0.3 + Math.sin(t * 0.5 + it.phase) * 0.1;
    });
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    removeEventListener('pointermove', this.onMove);
    removeEventListener('scroll', this.onScroll);
    this.ro.disconnect(); this.io.disconnect();
    this.scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
