// "Live photo": the real dress photo lifted into relief with a depth map (Depth Anything V2 Small, made offline on a CPU).
// The visitor tilts it by dragging or moving the pointer, and a soft light follows, so folds and belts catch the light.
import * as THREE from 'three';
import { BASE } from './data';

const ASPECT = 1400 / 812;
const MAX_Y = 0.5, MAX_X = 0.16;

const vert = /* glsl */`
uniform sampler2D depth; uniform float amount;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  p.z += (texture2D(depth, uv).r - 0.5) * amount;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const frag = /* glsl */`
uniform sampler2D photo; uniform sampler2D depth; uniform vec3 light; uniform vec2 texel; uniform float relief;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(photo, vUv);
  if (c.a < 0.04) discard;
  float dx = texture2D(depth, vUv + vec2(texel.x, 0.0)).r - texture2D(depth, vUv - vec2(texel.x, 0.0)).r;
  float dy = texture2D(depth, vUv + vec2(0.0, texel.y)).r - texture2D(depth, vUv - vec2(0.0, texel.y)).r;
  vec3 n = normalize(vec3(-dx * relief, -dy * relief, 1.0));
  float d = dot(n, normalize(light));
  // the photo already has its own soft light; this only adds a gentle shift, so the colour stays true
  float k = 0.9 + 0.22 * d;
  float spec = pow(max(dot(reflect(-normalize(light), n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0) * 0.06;
  gl_FragColor = vec4(c.rgb * k + spec, smoothstep(0.2, 0.8, c.a));
  #include <colorspace_fragment>
}`;

export class Photo3D {
  constructor(canvas, { still = false } = {}) {
    this.canvas = canvas;
    this.still = still;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
    this.geo = new THREE.PlaneGeometry(1, ASPECT, 140, Math.round(140 * ASPECT));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false,
      uniforms: {
        photo: { value: null }, depth: { value: null }, amount: { value: 0.16 },
        light: { value: new THREE.Vector3(0.3, 0.4, 1) }, texel: { value: new THREE.Vector2(1 / 406, 1 / 700) }, relief: { value: 9 }
      }
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.visible = false;
    this.scene.add(this.mesh);
    this.rot = { x: 0, y: 0 }; this.goal = { x: 0, y: 0 };
    this.t = 0; this.idle = 0;
    this.bind();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); });
    this.io.observe(canvas);
    this.resize();
  }

  setItem(item) {
    this.item = item;
    const load = (url) => new Promise((ok, no) => new THREE.TextureLoader().load(url, ok, undefined, no));
    const want = item;
    return Promise.all([load(`${BASE}/assets/${item.id}.webp`), load(`${BASE}/assets/depth-${item.id}.webp`)]).then(([p, d]) => {
      if (this.dead || this.item !== want) { p.dispose(); d.dispose(); return; }
      p.colorSpace = THREE.SRGBColorSpace; p.anisotropy = 4;
      const u = this.mat.uniforms;
      u.photo.value?.dispose(); u.depth.value?.dispose();
      u.photo.value = p; u.depth.value = d;
      this.mesh.visible = true;
      this.render(); this.loop();
    });
  }

  bind() {
    const c = this.canvas;
    const aim = (e) => {
      const r = c.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1, ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      return [THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1)];
    };
    this.onMove = (e) => {
      if (e.pointerType !== 'mouse' && !this.drag) return;
      const [nx, ny] = aim(e);
      this.goal.y = nx * MAX_Y; this.goal.x = ny * MAX_X;
      this.idle = 0; this.loop();
    };
    this.onDown = (e) => { this.drag = true; c.setPointerCapture?.(e.pointerId); this.onMove(e); };
    this.onUp = () => { this.drag = false; };
    this.onLeave = (e) => { if (e.pointerType === 'mouse') { this.goal.x = this.goal.y = 0; this.loop(); } };
    c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointerup', this.onUp);
    c.addEventListener('pointercancel', this.onUp);
    c.addEventListener('pointerleave', this.onLeave);
  }

  // used by the arrow buttons and the keyboard
  nudge(d) { this.goal.y = THREE.MathUtils.clamp(this.goal.y + d, -MAX_Y, MAX_Y); this.idle = 0; this.loop(); }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // fit the whole photo with a small margin, by height or by width
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const byH = (ASPECT * 1.16) / 2 / Math.tan(fov / 2);
    const byW = (1.25) / 2 / Math.tan(fov / 2) / this.camera.aspect;
    this.camera.position.set(0, -0.05, Math.max(byH, byW));
    this.camera.lookAt(0, -0.05, 0);
    this.camera.updateProjectionMatrix();
    this.render();
  }

  loop() {
    if (this.raf || this.dead || this.visible === false) return;
    const tick = () => {
      this.raf = 0;
      this.idle += 1;
      // a slow sway while nobody touches it, so it is clear the photo has depth
      if (!this.still && !this.drag && this.idle > 120) { this.t += 0.012; this.goal.y = Math.sin(this.t) * 0.28; this.goal.x = Math.sin(this.t * 0.7) * 0.05; }
      const k = this.still ? 1 : 0.08;
      this.rot.x += (this.goal.x - this.rot.x) * k;
      this.rot.y += (this.goal.y - this.rot.y) * k;
      const moving = Math.abs(this.goal.x - this.rot.x) + Math.abs(this.goal.y - this.rot.y) > 0.0005 || (!this.still && this.idle > 120);
      this.render();
      if (moving && this.visible !== false) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  render() {
    this.mesh.rotation.set(this.rot.x, this.rot.y, 0);
    this.mat.uniforms.light.value.set(0.35 - this.rot.y * 1.6, 0.45 + this.rot.x * 1.6, 1);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect(); this.io.disconnect();
    const c = this.canvas;
    c.removeEventListener('pointermove', this.onMove); c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp); c.removeEventListener('pointerleave', this.onLeave);
    this.mat.uniforms.photo.value?.dispose(); this.mat.uniforms.depth.value?.dispose();
    this.geo.dispose(); this.mat.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss();
  }
}
