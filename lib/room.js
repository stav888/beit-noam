// A photographed room that behaves like a space: one full-screen quad, parallax from a
// Depth-Anything-V2 depth map (the depth-map idea comes from xikhar/playbanana3),
// relit per "hour", with a walk-through-the-doorway transition between rooms.
import * as THREE from 'three';

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const frag = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA, uDA, uB, uDB;
uniform vec2 uSizeA, uSizeB, uRes, uLook;
uniform float uMix, uWalk, uTime, uDim, uStill;
uniform vec3 uHour; // weights: morning, candles, celebration

vec2 cover(vec2 uv, vec2 img){
  float r = uRes.x / uRes.y, i = img.x / img.y;
  vec2 s = r > i ? vec2(1.0, i / r) : vec2(r / i, 1.0);
  return (uv - 0.5) * s + 0.5;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 room(sampler2D map, sampler2D dmap, vec2 size, float zoom){
  vec2 door = vec2(0.5, 0.52);
  vec2 base = door + (cover(vUv, size) - door) / (zoom * 1.06);
  vec2 uv = base;
  for (int i = 0; i < 4; i++) uv = base + uLook * (texture2D(dmap, uv).r - 0.35);
  vec3 c = texture2D(map, uv).rgb;
  // relight: a soft lamp that follows the pointer, shaped by the depth map
  float e = 0.006, d = texture2D(dmap, uv).r;
  vec3 n = normalize(vec3(d - texture2D(dmap, uv + vec2(e, 0.0)).r, d - texture2D(dmap, uv + vec2(0.0, e)).r, 0.09));
  vec3 lamp = normalize(vec3(-uLook.x * 30.0, 0.35 - uLook.y * 30.0, 0.8));
  c *= 0.86 + 0.18 * max(dot(n, lamp), 0.0);
  return c;
}

void main(){
  float w = smoothstep(0.0, 1.0, uWalk);
  vec3 c = room(uA, uDA, uSizeA, 1.0 + w * 0.9);
  if (uMix > 0.0) c = mix(c, room(uB, uDB, uSizeB, 1.0 + (1.0 - w) * 0.35), uMix);

  float t = uStill > 0.5 ? 0.0 : uTime;
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 morning = c * vec3(1.02, 1.03, 1.05) + 0.015;
  float flick = 1.0 + 0.05 * sin(t * 8.7) + 0.03 * sin(t * 21.0 + 1.3);
  float halo = smoothstep(0.85, 0.1, distance(vUv, vec2(0.78, 0.42)));
  vec3 candles = c * vec3(0.78, 0.6, 0.46) + vec3(0.30, 0.15, 0.04) * halo * flick * (0.35 + lum);
  vec3 feast = c * vec3(1.02, 0.95, 0.86) + vec3(0.16, 0.11, 0.05) * smoothstep(0.62, 1.0, lum);
  c = morning * uHour.x + candles * uHour.y + feast * uHour.z;

  // drifting dust in the light, twinkles in the celebration hour
  for (int k = 0; k < 2; k++) {
    vec2 g = vUv * vec2(uRes.x / uRes.y, 1.0) * (16.0 + float(k) * 11.0) + vec2(t * 0.06, -t * 0.1) * float(k + 1);
    vec2 id = floor(g), f = fract(g) - 0.5 - (vec2(hash(id), hash(id + 7.0)) - 0.5) * 0.7;
    float on = step(0.86, hash(id + 3.0));
    float tw = 0.55 + 0.45 * sin(t * 2.0 + hash(id) * 40.0);
    c += on * smoothstep(0.055, 0.0, length(f)) * tw * (0.16 + 0.5 * uHour.z) * vec3(1.0, 0.9, 0.7);
  }
  c *= 1.0 - 0.28 * smoothstep(0.45, 0.95, distance(vUv, vec2(0.5)));
  c *= 1.0 - uDim * 0.55;
  gl_FragColor = vec4(c, 1.0);
}`;

const HOURS = { morning: [1, 0, 0], candles: [0, 1, 0], feast: [0, 0, 1] };

export class Room {
  constructor(canvas, { base, still }) {
    this.base = base;
    this.still = still;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the photos are graded as they are
    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera();
    this.loader = new THREE.TextureLoader();
    this.cache = new Map();
    this.u = {
      uA: { value: null }, uDA: { value: null }, uB: { value: null }, uDB: { value: null },
      uSizeA: { value: new THREE.Vector2(3, 2) }, uSizeB: { value: new THREE.Vector2(3, 2) },
      uRes: { value: new THREE.Vector2(1, 1) }, uLook: { value: new THREE.Vector2() },
      uMix: { value: 0 }, uWalk: { value: 0 }, uTime: { value: 0 }, uDim: { value: 0 },
      uStill: { value: still ? 1 : 0 }, uHour: { value: new THREE.Vector3(1, 0, 0) }
    };
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: this.u })));
    this.look = new THREE.Vector2();
    this.hour = new THREE.Vector3(1, 0, 0);
    this.dim = 0;
    this.want = null;
    this.walk = null;
  }

  texture(url) {
    if (!this.cache.has(url)) {
      this.cache.set(url, this.loader.loadAsync(url).then((t) => {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        return t;
      }));
    }
    return this.cache.get(url);
  }

  async setRoom(mode, instant) {
    const name = `room-${mode}-${innerWidth / innerHeight < 0.95 ? 'tall' : 'wide'}`;
    if (name === this.want) return;
    this.want = name;
    const [map, depth] = await Promise.all([this.texture(`${this.base}/assets/${name}.webp`), this.texture(`${this.base}/assets/${name}-depth.webp`)]);
    if (this.want !== name) return;
    const size = [map.image.width, map.image.height];
    if (!this.u.uA.value || instant || this.still) {
      this.u.uA.value = map; this.u.uDA.value = depth; this.u.uSizeA.value.set(...size);
      this.u.uB.value = map; this.u.uDB.value = depth; this.u.uSizeB.value.set(...size);
      this.u.uMix.value = 0; this.u.uWalk.value = 0; this.walk = null;
      return;
    }
    if (this.walk) this.finish();
    this.u.uB.value = map; this.u.uDB.value = depth; this.u.uSizeB.value.set(...size);
    this.walk = { start: performance.now() };
  }

  finish() {
    this.u.uA.value = this.u.uB.value; this.u.uDA.value = this.u.uDB.value; this.u.uSizeA.value.copy(this.u.uSizeB.value);
    this.u.uMix.value = 0; this.u.uWalk.value = 0; this.walk = null;
  }

  frame(time, { pointer, hour, inspect }) {
    const w = this.renderer.domElement.clientWidth, h = this.renderer.domElement.clientHeight;
    if (w !== this.w || h !== this.h) {
      this.w = w; this.h = h;
      this.renderer.setSize(w, h, false);
      this.u.uRes.value.set(w, h);
    }
    if (!this.u.uA.value) return;
    const k = this.still ? 1 : 0.06;
    const breathe = this.still ? 0 : Math.sin(time * 0.35) * 0.006;
    this.look.x += ((this.still ? 0 : pointer.x * 0.028 + breathe) - this.look.x) * k;
    this.look.y += ((this.still ? 0 : pointer.y * 0.016) - this.look.y) * k;
    this.u.uLook.value.copy(this.look);
    this.hour.set(...HOURS[hour]);
    this.u.uHour.value.lerp(this.hour, k);
    this.dim += ((inspect ? 1 : 0) - this.dim) * (this.still ? 1 : 0.1);
    this.u.uDim.value = this.dim;
    this.u.uTime.value = time;
    if (this.walk) {
      const p = Math.min(1, (performance.now() - this.walk.start) / 1300);
      this.u.uWalk.value = p;
      this.u.uMix.value = THREE.MathUtils.smoothstep(p, 0.3, 0.75);
      if (p === 1) this.finish();
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.cache.forEach((p) => p.then((t) => t.dispose()).catch(() => {}));
    this.scene.children[0].geometry.dispose();
    this.scene.children[0].material.dispose();
    this.renderer.dispose();
  }
}
