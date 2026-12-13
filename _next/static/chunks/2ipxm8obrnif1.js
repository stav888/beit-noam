(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,5256,a=>{"use strict";var b=a.i(8560),c=a.i(90072);let d=`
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
}`,e={morning:[1,0,0],candles:[0,1,0],feast:[0,0,1]};a.s(["Room",0,class{constructor(a,{base:e,still:f}){this.base=e,this.still=f,this.renderer=new b.T({canvas:a,antialias:!1,powerPreference:"high-performance"}),this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)),this.renderer.outputColorSpace=c.Rg,this.scene=new c.P6,this.camera=new c.VT,this.loader=new c.H5,this.cache=new Map,this.u={uA:{value:null},uDA:{value:null},uB:{value:null},uDB:{value:null},uSizeA:{value:new c.wq(3,2)},uSizeB:{value:new c.wq(3,2)},uRes:{value:new c.wq(1,1)},uLook:{value:new c.wq},uMix:{value:0},uWalk:{value:0},uTime:{value:0},uDim:{value:0},uStill:{value:+!!f},uHour:{value:new c.cE(1,0,0)}},this.scene.add(new c.kE(new c.CQ(2,2),new c.Zg({vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",fragmentShader:d,uniforms:this.u}))),this.look=new c.wq,this.hour=new c.cE(1,0,0),this.dim=0,this.want=null,this.walk=null}texture(a){return this.cache.has(a)||this.cache.set(a,this.loader.loadAsync(a).then(a=>(a.generateMipmaps=!1,a.minFilter=c.VV,a))),this.cache.get(a)}async setRoom(a,b){let c=`room-${a}-${innerWidth/innerHeight<.95?"tall":"wide"}`;if(c===this.want)return;this.want=c;let[d,e]=await Promise.all([this.texture(`${this.base}/assets/${c}.webp`),this.texture(`${this.base}/assets/${c}-depth.webp`)]);if(this.want!==c)return;let f=[d.image.width,d.image.height];if(!this.u.uA.value||b||this.still){this.u.uA.value=d,this.u.uDA.value=e,this.u.uSizeA.value.set(...f),this.u.uB.value=d,this.u.uDB.value=e,this.u.uSizeB.value.set(...f),this.u.uMix.value=0,this.u.uWalk.value=0,this.walk=null;return}this.walk&&this.finish(),this.u.uB.value=d,this.u.uDB.value=e,this.u.uSizeB.value.set(...f),this.walk={start:performance.now()}}finish(){this.u.uA.value=this.u.uB.value,this.u.uDA.value=this.u.uDB.value,this.u.uSizeA.value.copy(this.u.uSizeB.value),this.u.uMix.value=0,this.u.uWalk.value=0,this.walk=null}frame(a,{pointer:b,hour:d,inspect:f}){let g=this.renderer.domElement.clientWidth,h=this.renderer.domElement.clientHeight;if((g!==this.w||h!==this.h)&&(this.w=g,this.h=h,this.renderer.setSize(g,h,!1),this.u.uRes.value.set(g,h)),!this.u.uA.value)return;let i=this.still?1:.06,j=this.still?0:.006*Math.sin(.35*a);if(this.look.x+=((this.still?0:.028*b.x+j)-this.look.x)*i,this.look.y+=((this.still?0:.016*b.y)-this.look.y)*i,this.u.uLook.value.copy(this.look),this.hour.set(...e[d]),this.u.uHour.value.lerp(this.hour,i),this.dim+=(!!f-this.dim)*(this.still?1:.1),this.u.uDim.value=this.dim,this.u.uTime.value=a,this.walk){let a=Math.min(1,(performance.now()-this.walk.start)/1300);this.u.uWalk.value=a,this.u.uMix.value=c.rA.smoothstep(a,.3,.75),1===a&&this.finish()}this.renderer.render(this.scene,this.camera)}dispose(){this.cache.forEach(a=>a.then(a=>a.dispose()).catch(()=>{})),this.scene.children[0].geometry.dispose(),this.scene.children[0].material.dispose(),this.renderer.dispose()}}])}]);