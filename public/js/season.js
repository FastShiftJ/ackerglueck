// Jahreszeiten: Kalender, weiche Übergänge, treibende Blüten, Blätter, Schneeflocken und Glühwürmchen
import * as THREE from '../vendor/three.min.js';
import { shared } from './terrain.js';
import { SEASON_DAYS, YEAR, SEASONS, CROPS, FAV_GROW, WINTER_PRICE } from './data.js';
import { smooth, lerp, clamp } from './util.js';

const mod = (a, b) => ((a % b) + b) % b;
// s.y0 = Tag, an dem der erste Frühling begann
export const seasonOf = (s) => Math.floor(mod(s.day - (s.y0 ?? 1), YEAR) / SEASON_DAYS);
export const dayInSeason = (s) => mod(s.day - (s.y0 ?? 1), SEASON_DAYS) + 1;
export const seasonKey = (s) => Math.floor((s.day - (s.y0 ?? 1)) / SEASON_DAYS);
export const isFestDay = (s) => dayInSeason(s) === SEASON_DAYS;
export function growMul(s) { // Tempo je Sorte; in der Einführung zählt die Jahreszeit nicht
  if (s.tut >= 0) return null; const S = SEASONS[seasonOf(s)]; return CROPS.map((_, i) => S.grow * (S.fav.includes(i) ? FAV_GROW : 1));
}
export const seasonPrice = (s, g) => (seasonOf(s) === 3 && ['wheat', 'corn', 'potato', 'sunflower', 'flour'].includes(g) ? WINTER_PRICE : 1);
export function weights(s, out = [0, 0, 0, 0]) {
  const t = mod(s.day - (s.y0 ?? 1) + s.hour / 24, YEAR) / SEASON_DAYS, b = 0.09;
  for (let i = 0; i < 4; i++) { const d = mod(t - i + 2, 4) - 2; out[i] = smooth(-b, b, d) * (1 - smooth(1 - b, 1 + b, d)); } return out;
}

const COL = { petal: ['#ffd3dc', '#fff1ee'], leaf: ['#d9742a', '#c23f1e'], snow: ['#ffffff', '#eaf2ff'], fire: ['#ffe27a', '#d6ff8a'] };
export class SeasonFx {
  constructor(scene) {
    this.w = [0, 1, 0, 0]; const N = (this.max = 900), a = new Float32Array(N * 3), r = new Float32Array(N * 4); for (let i = 0; i < N; i++) { a.set([Math.random() * 44, Math.random() * 18, Math.random() * 44], i * 3); r.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    const g = (this.g = new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4));
    this.u = { uC: { value: new THREE.Vector3() }, uT: shared.uTime, uOff: { value: new THREE.Vector3() }, uH: { value: 800 }, uSize: { value: 0.1 }, uSway: { value: 1 }, uA: { value: 0 }, uK: { value: 0 }, uL: { value: 1 }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aR; uniform vec3 uC,uOff,c0,c1; uniform float uT,uH,uSize,uSway,uA,uK; varying vec4 vC; varying float vR;
        void main(){ vec3 p = position + uOff*(0.75+0.5*aR.x); p.x += sin(uT*(0.7+aR.y)+aR.z*6.28)*uSway; p.z += cos(uT*(0.6+aR.z)+aR.y*6.28)*uSway; if(uK>2.5) p.y = position.y*0.16 + sin(uT*0.8+aR.x*6.28)*0.4;
          vec3 o = uC - vec3(22.0, uK>2.5 ? 2.5 : 6.0, 22.0); p.xz = o.xz + mod(p.xz-o.xz, 44.0); p.y = o.y + mod(p.y-o.y, 18.0);
          vec4 mv = viewMatrix*vec4(p,1.0); float d = length(p-uC); float a = smoothstep(22.0,13.0,d)*smoothstep(0.6,2.2,-mv.z);
          if(uK>2.5) a *= smoothstep(0.25,0.95,sin(uT*(1.1+aR.y)+aR.w*6.28)); vR = uT*(1.2+aR.x*2.0)+aR.w*6.28; vC = vec4(mix(c0,c1,aR.z), a*uA);
          gl_Position = projectionMatrix*mv; gl_PointSize = clamp(uSize*(0.7+0.7*aR.w)*uH/max(0.1,-mv.z), 1.5, 60.0); }`,
      fragmentShader: `varying vec4 vC; varying float vR; uniform float uK,uL; void main(){ vec2 q = gl_PointCoord*2.0-1.0; float a;
          if(uK<1.5){ float c=cos(vR), s=sin(vR); q = mat2(c,-s,s,c)*q; q.y *= 1.6+0.9*sin(vR*0.7); a = smoothstep(1.0,0.75,length(q)); } else a = uK>2.5 ? pow(max(0.0,1.0-length(q)),1.8) : smoothstep(1.0,0.25,length(q));
          a *= vC.a; if(a<0.01) discard; gl_FragColor = vec4(vC.rgb*(uK>2.5?1.25:uL), a); }` });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 12; this.mesh.visible = false; scene.add(this.mesh); this.part = 1; this.kind = '';
  }
  // s: Spielstand, demo: Hauptmenü zeigt immer den Sommer
  update(dt, s, env, cam, H, demo) {
    const w = weights(s, this.w); if (demo) { w[0] = 0.5; w[1] = 0.5; w[2] = w[3] = 0; } const q = shared.uSeason.value; q.set(w[0], w[2], w[3], 0);
    const wind = shared.uWind.value; let k = '', amt = 0; if (w[3] > 0.5) { k = 'snow'; amt = 0.16 + env.rain * 0.84; } else if (env.rain < 0.3) { if (w[2] > 0.5) { k = 'leaf'; amt = 0.12; } else if (w[0] > 0.5 && env.night < 0.6) { k = 'petal'; amt = 0.13; } else if (w[1] > 0.5 && env.night > 0.45) { k = 'fire'; amt = 0.09; } }
    if (k !== this.kind) { this.fade = (this.fade ?? 0) - dt * 1.5; if (this.fade <= 0) { this.fade = 0; this.kind = k; if (k) { this.u.c0.value.set(COL[k][0]).convertLinearToSRGB(); this.u.c1.value.set(COL[k][1]).convertLinearToSRGB(); } } } else this.fade = Math.min(1, (this.fade ?? 0) + dt * 0.8);
    this.mesh.visible = !!this.kind && this.fade > 0.01; if (!this.mesh.visible) return; const U = this.u, K = this.kind, sn = K === 'snow'; this.amt = lerp(this.amt ?? amt, amt, clamp(dt)); this.g.setDrawRange(0, Math.max(20, this.max * this.amt * this.part * (sn ? 1 : 1.2) | 0));
    U.uK.value = { petal: 0, leaf: 1, snow: 2, fire: 3 }[K]; U.uA.value = this.fade * 0.95; U.uSize.value = { petal: 0.075, leaf: 0.15, snow: 0.085, fire: 0.2 }[K]; U.uSway.value = { petal: 0.7, leaf: 1.1, snow: 0.35, fire: 0.9 }[K]; U.uH.value = H; U.uC.value.copy(cam); U.uL.value = 1 - env.night * 0.55;
    const f = { petal: 0.55, leaf: 0.95, snow: 1.35 + env.rain * 1.4, fire: 0 }[K]; U.uOff.value.x -= dt * wind * (sn ? 0.5 + env.rain * 2.2 : K === 'fire' ? 0 : 0.8); U.uOff.value.y -= dt * f; U.uOff.value.z += dt * wind * 0.2;
  }
}
