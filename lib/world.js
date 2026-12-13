import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Dress } from './dress';
import { MODES, img } from './data';

const FRAG = `
uniform sampler2D a, b; uniform float mixv, screen, imgAspect, zoom, studio, time; uniform vec2 off;
varying vec2 vUv;
void main(){
  vec2 s = vec2(1.0);
  if (screen > imgAspect) s.y = imgAspect / screen; else s.x = screen / imgAspect;
  vec2 uv = (vUv - 0.5) * s / zoom + 0.5 + off * (1.0 - s) + vec2(sin(time*0.12)*0.002, 0.0);
  vec3 c = mix(texture2D(a, uv).rgb, texture2D(b, uv).rgb, mixv);
  float d = distance(vUv, vec2(0.45, 0.55));
  vec3 st = mix(vec3(0.075,0.045,0.066), vec3(0.012,0.007,0.011), smoothstep(0.0, 0.85, d));
  gl_FragColor = vec4(mix(c, st, studio), 1.0);
  #include <colorspace_fragment>
}`;

export class World {
  constructor(canvas, reduced) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    this.camera.position.set(0, 0, 10);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.32;
    pm.dispose();
    const sun = new THREE.DirectionalLight('#fff1dc', 1.3); sun.position.set(-4, 4, 5);
    const rim = new THREE.DirectionalLight('#ffe9c8', 0.45); rim.position.set(4, 2, -3);
    this.scene.add(sun, rim, new THREE.HemisphereLight('#fffaf2', '#6a5a4c', 0.3));

    const loader = new THREE.TextureLoader();
    this.tex = {};
    for (const m of MODES) {
      this.tex[m.id] = loader.load(img(m.bg));
      this.tex[m.id].colorSpace = THREE.SRGBColorSpace;
    }
    this.u = {
      a: { value: this.tex.weekday }, b: { value: this.tex.weekday }, mixv: { value: 1 }, screen: { value: 1 },
      imgAspect: { value: 1.5 }, zoom: { value: 1.04 }, studio: { value: 0 }, time: { value: 0 }, off: { value: new THREE.Vector2() }
    };
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.u, fragmentShader: FRAG, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
    }));
    this.bg.renderOrder = -1;
    this.bg.frustumCulled = false;
    this.scene.add(this.bg);

    // soft shadow of the dress on the wall behind it
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(60,40,25,.34)'); gr.addColorStop(1, 'rgba(60,40,25,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(3, 5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.shadow.position.set(0.45, -0.4, -1);

    this.dress = new Dress();
    this.holder = new THREE.Group();
    this.holder.add(this.shadow, this.dress.group);
    this.scene.add(this.holder);

    this.cur = null; this.spin = 1; this.next = null; this.mode = 'weekday'; this.last = 0;
    this.resize = () => {
      this.w = this.canvas.clientWidth || innerWidth;
      this.h = this.canvas.clientHeight || innerHeight;
      this.renderer.setSize(this.w, this.h, false);
      this.camera.aspect = this.w / this.h;
      this.camera.updateProjectionMatrix();
      this.u.screen.value = this.w / this.h;
    };
    addEventListener('resize', this.resize);
    this.resize();
  }

  target({ chapter, p, size }) {
    const H = 2 * 10 * Math.tan((15 * Math.PI) / 180), W = H * this.camera.aspect;
    const phone = this.camera.aspect < 0.85;
    let t = { x: -W * 0.22, y: -0.1, s: 1, sx: 1, sy: 1, rot: 0.28, explode: 0, studio: 0, zoom: 1.04, ox: 0, gone: 0 };
    if (phone) {
      // fit the dress between the top bar and the card, which takes the lower part
      const unit = H / innerHeight;
      const card = document.querySelector('#' + chapter + ' .panel');
      const cardTop = card ? Math.min(innerHeight - 100, Math.max(innerHeight * 0.34, card.getBoundingClientRect().top)) : innerHeight * 0.5;
      const top = H / 2 - 100 * unit;
      const bottom = H / 2 - (cardTop - 8) * unit;
      const s = Math.max(0.2, Math.min(1, (top - bottom) / 4.2, (W * 0.9) / 2.2));
      t = { ...t, x: 0, s, y: (top + bottom) / 2 - 0.07 * s, ox: -0.35 };
    }
    if (chapter === 'hero') { t.rot = 0.3 - p * 0.6; t.zoom = 1.04 + p * 0.05; }
    if (chapter === 'collection') t.rot = 0.25 - ((p * 4) % 1) * 0.5;
    if (chapter === 'inside') {
      t.explode = Math.min(1, p / 0.28);
      t.studio = Math.min(1, p / 0.18 + 0.35);
      t.rot = 0.12;
      if (!phone) t.x = -W * 0.2;
      t.s *= phone ? Math.min(0.8, (W * 0.95) / (4.3 * t.s)) : Math.min(0.88, (W * 0.5) / 4.3);
    }
    if (chapter === 'sizing') { t.sy = 1 + (size.height - 163) / 300; t.sx = 1 + (size.bust - 96) / 170; t.rot = -0.1; t.zoom = 1.08; }
    if (chapter === 'pair') { t.gone = 1; t.zoom = 1.1; }
    return t;
  }

  frame(time, data) {
    const dt = Math.min(0.05, time - this.last || 0.016);
    this.last = time;
    if (document.hidden) return;
    if (this.canvas.clientWidth !== this.w || this.canvas.clientHeight !== this.h) this.resize();
    const t = this.target(data);
    if (!this.dress.spec) this.dress.build(data.item);
    else if (data.item.id !== (this.next || this.dress.spec).id) {
      this.next = data.item;
      if (this.spin >= 1) this.spin = 0;
    }
    if (data.mode !== this.mode) {
      this.u.a.value = this.u.mixv.value > 0.5 ? this.u.b.value : this.u.a.value;
      this.u.b.value = this.tex[data.mode];
      this.u.mixv.value = 0;
      this.mode = data.mode;
    }
    this.u.mixv.value = this.reduced ? 1 : Math.min(1, this.u.mixv.value + dt / 1.4);

    let turn = 0;
    if (this.spin < 1 || this.next) {
      this.spin = this.reduced ? 1 : Math.min(1, this.spin + dt / 0.9);
      const e = this.spin * this.spin * (3 - 2 * this.spin);
      turn = e * Math.PI * 2;
      if (this.next && this.spin >= 0.5) { this.dress.build(this.next); this.next = null; }
    }

    const k = this.reduced || !this.cur ? 1 : 1 - Math.exp(-dt * 5);
    if (!this.cur) this.cur = { ...t };
    for (const key of Object.keys(t)) this.cur[key] += (t[key] - this.cur[key]) * k;
    const c = this.cur;
    const float = this.reduced ? 0 : Math.sin(time * 0.9) * 0.012;
    this.holder.position.set(c.x, c.y + float + c.gone * 7, 0);
    this.holder.scale.set(c.s * c.sx, c.s * c.sy, c.s);
    this.dress.group.rotation.y = c.rot + turn + (this.reduced ? 0 : Math.sin(time * 0.5) * 0.06);
    this.shadow.material.opacity = (1 - c.studio) * (1 - c.gone);
    this.dress.apply(c.explode, data.chapter === 'inside' ? data.layer : null);
    this.u.zoom.value = c.zoom;
    this.u.off.value.set(c.ox, 0);
    this.u.studio.value = c.studio;
    this.u.time.value = this.reduced ? 0 : time;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    removeEventListener('resize', this.resize);
    this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    Object.values(this.tex).forEach((t) => t.dispose());
    this.env.dispose();
    this.renderer.dispose();
  }
}
