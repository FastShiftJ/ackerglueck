import * as THREE from '../vendor/three.min.js';
import { FIELDS, ROADS, SPOTS, PASTURE } from './data.js';
import { clamp, lerp, smooth, fbm, noise, segDist, rectDist, dist2, hash2 } from './util.js';

export const WORLD = 540, HALF = WORLD / 2, STEP = 3, N = WORLD / STEP + 1;
export const heights = new Float32Array(N * N);      // sichtbares Gelände (unter Feldern abgesenkt)
const ground = new Float32Array(N * N);              // tatsächliche Fahrhöhe
export const MASK = 768;
export const mask = new Uint8Array(MASK * MASK * 4); // R Gras, G Weg, B Hofplatz, A Waldboden

const segs = [];
for (const r of ROADS) for (let i = 1; i < r.p.length; i++) segs.push([r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1], r.w]);
export function roadDist(x, z) { // 0 = Mitte, 1 = Rand
  let d = 99;
  for (const s of segs) { const v = segDist(x, z, s[0], s[1], s[2], s[3]) / s[4]; if (v < d) d = v; }
  return d;
}
const radius = (x, z) => Math.hypot(x, (z - 2) * 0.98);
export function forestAt(x, z) {
  const r = radius(x, z) + (fbm(x * 0.02, z * 0.02, 3) - 0.5) * 34;
  let f = smooth(172, 192, r);
  f = Math.max(f, smooth(46, 34, dist2(x, z, -150, 14) + (noise(x * 0.06, z * 0.06) - 0.5) * 18));
  f = Math.max(f, smooth(40, 28, dist2(x, z, 128, -92) + (noise(x * 0.06, z * 0.06) - 0.5) * 18));
  f = Math.max(f, smooth(26, 16, dist2(x, z, 118, 62) + (noise(x * 0.07, z * 0.07) - 0.5) * 14));
  return f;
}
function rawHeight(x, z) {
  const r = radius(x, z);
  let h = (fbm(x * 0.011 + 5, z * 0.011 + 3, 3) - 0.5) * 6.5;
  const mh = SPOTS.millHill;
  h += 6.5 * smooth(54, 8, dist2(x, z, mh.x, mh.z));
  const rim = smooth(168, 268, r);
  h += rim * (30 + 34 * fbm(x * 0.013, z * 0.013 + 40, 3));
  const flat = (w, v) => { h = lerp(h, v, w); };
  const y = SPOTS.yard;
  flat(smooth(26, 0, rectDist(x, z, y.x0, y.z0, y.x1, y.z1 + 8)), 0);
  flat(smooth(24, 0, rectDist(x, z, -48, -134, 50, -98)), 0.8);
  flat(smooth(9, 3, dist2(x, z, mh.x, mh.z)), 6.6);
  const p = SPOTS.pond, pd = dist2(x, z, p.x, p.z) + (noise(x * 0.18, z * 0.18) - 0.5) * 4;
  flat(smooth(p.r + 12, p.r + 2, pd), 0);
  h -= 2.4 * smooth(p.r, p.r - 8, pd);
  return h;
}

export function buildTerrain() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * STEP - HALF, z = j * STEP - HALF, h = rawHeight(x, z);
    ground[j * N + i] = h;
    let v = h;
    for (const f of FIELDS) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) v = h - 0.45;
    heights[j * N + i] = v;
  }
  for (let j = 0; j < MASK; j++) for (let i = 0; i < MASK; i++) {
    const x = (i + 0.5) / MASK * WORLD - HALF, z = (j + 0.5) / MASK * WORLD - HALF, k = (j * MASK + i) * 4;
    const rd = roadDist(x, z), wob = (noise(x * 0.5, z * 0.5) - 0.5) * 0.35;
    const road = clamp(1 - rd * 0.5);                      // 1 Mitte … 0.5 Rand … 0 doppelte Breite
    const Y = SPOTS.yard;
    let yard = smooth(2.2, -0.2, rectDist(x, z, Y.x0 + 3, Y.z0 + 9, Y.x1 - 2, Y.z1 - 3) + wob * 5);
    yard = Math.max(yard, smooth(2.2, 0, rectDist(x, z, -9, 24, 11, 37) + wob * 6));
    yard = Math.max(yard, smooth(2.5, 0, rectDist(x, z, 2, -119, 34, -99) + wob * 6));
    yard = Math.max(yard, smooth(2.5, 0, dist2(x, z, SPOTS.mill.x, SPOTS.mill.z) - 6 + wob * 6));
    yard = Math.max(yard, smooth(2, 0, dist2(x, z, -46, 13) - 4 + wob * 6));
    const forest = forestAt(x, z);
    let field = 0;
    for (const f of FIELDS) field = Math.max(field, smooth(0.6, 0, rectDist(x, z, f.x0, f.z0, f.x1, f.z1)));
    const p = SPOTS.pond, water = smooth(p.r + 0.5, p.r - 2, dist2(x, z, p.x, p.z));
    let grass = 1 - Math.max(smooth(1.25, 0.95, rd + wob), yard, field, water);
    grass *= 0.55 + 0.45 * smooth(0.3, 0.6, noise(x * 0.09 + 9, z * 0.09));
    grass *= 1 - forest * 0.55;
    if (x > PASTURE.x0 && x < PASTURE.x1 && z > PASTURE.z0 && z < PASTURE.z1) grass *= 0.45;
    mask[k] = grass * 255; mask[k + 1] = road * 255; mask[k + 2] = yard * 255; mask[k + 3] = forest * 255;
  }
}

function sample(arr, x, z) { // exakt wie die Dreiecke des Netzes
  const fx = clamp((x + HALF) / STEP, 0, N - 1.001), fz = clamp((z + HALF) / STEP, 0, N - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i;
  const a = arr[k], b = arr[k + 1], c = arr[k + N], d = arr[k + N + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export const heightAt = (x, z) => sample(ground, x, z);
export function maskAt(x, z, ch) {
  const i = clamp(Math.floor((x + HALF) / WORLD * MASK), 0, MASK - 1), j = clamp(Math.floor((z + HALF) / WORLD * MASK), 0, MASK - 1);
  return mask[(j * MASK + i) * 4 + ch] / 255;
}
export function normalAt(x, z, out) {
  const e = 1.2;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}
// Rand der spielbaren Welt
export const EDGE = 176;
export function clampToValley(o) {
  const r = radius(o.x, o.z);
  if (r > EDGE) { const s = EDGE / r; o.x *= s; o.z = 2 + (o.z - 2) * s; return true; }
  return false;
}

// Gemeinsame Texturen und Uniforms aller Shader
export const shared = {
  uTime: { value: 0 }, uSeason: { value: new THREE.Vector4(0, 0, 0, 0) }, uWet: { value: 0 }, uWind: { value: 1 }, uNoise: { value: null }, uMask: { value: null }, uHeight: { value: null },
  uPush: { value: new THREE.Vector4(0, 0, 0, 0) }, uPush2: { value: new THREE.Vector4(0, 0, 0, 0) },
};
export function buildSharedTextures(aniso) {
  const S = 256, d = new Uint8Array(S * S * 4);
  const tile = (x, y, f, seed) => { // kachelbares Rauschen
    const g = S / f, xi = Math.floor(x / g), yi = Math.floor(y / g); let u = x / g - xi, v = y / g - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const h = (a, b) => hash2((a % f) + seed * 91, (b % f) + seed * 57);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const k = (y * S + x) * 4;
    d[k] = 255 * (tile(x, y, 8, 1) * 0.5 + tile(x, y, 16, 2) * 0.28 + tile(x, y, 32, 3) * 0.14 + tile(x, y, 64, 4) * 0.08);
    d[k + 1] = 255 * (tile(x, y, 32, 5) * 0.55 + tile(x, y, 64, 6) * 0.3 + tile(x, y, 128, 7) * 0.15);
    d[k + 2] = 255 * tile(x, y, 128, 8);
    d[k + 3] = 255 * hash2(x + 7, y + 13);
  }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  shared.uNoise.value = t;
  const m = new THREE.DataTexture(mask, MASK, MASK); m.magFilter = THREE.LinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter; m.generateMipmaps = true; m.anisotropy = aniso; m.needsUpdate = true;
  shared.uMask.value = m;
  const hf = new Uint16Array(N * N); for (let i = 0; i < hf.length; i++) hf[i] = THREE.DataUtils.toHalfFloat(ground[i]);
  const h = new THREE.DataTexture(hf, N, N, THREE.RedFormat, THREE.HalfFloatType); h.magFilter = h.minFilter = THREE.LinearFilter; h.needsUpdate = true;
  shared.uHeight.value = h;
}

export function terrainMesh() {
  const pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), idx = new Uint32Array((N - 1) * (N - 1) * 6);
  const H = (i, j) => ground[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i;
    pos[k * 3] = i * STEP - HALF; pos[k * 3 + 1] = heights[k]; pos[k * 3 + 2] = j * STEP - HALF;
    const nx = H(i - 1, j) - H(i + 1, j), nz = H(i, j - 1) - H(i, j + 1), l = Math.hypot(nx, 2 * STEP, nz);
    nor[k * 3] = nx / l; nor[k * 3 + 1] = 2 * STEP / l; nor[k * 3 + 2] = nz / l;
  }
  let q = 0;
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
    idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNoise: shared.uNoise, uMask: shared.uMask, uWet: shared.uWet, uSeason: shared.uSeason });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D uNoise, uMask; uniform float uWet; uniform vec4 uSeason;`)
      .replace('#include <color_fragment>', `
      vec4 m = texture2D(uMask, vW.xz / ${WORLD}.0 + 0.5);
      vec4 n1 = texture2D(uNoise, vW.xz * 0.013), n2 = texture2D(uNoise, vW.xz * 0.11), n3 = texture2D(uNoise, vW.xz * 0.47);
      vec3 grass = mix(vec3(0.095,0.185,0.030), vec3(0.215,0.305,0.052), n1.r);
      grass = mix(grass, vec3(0.34,0.32,0.075), smoothstep(0.52,0.8,n1.g*0.6+n2.r*0.4) * 0.55);
      grass = mix(grass, grass * vec3(0.80,1.16,0.85), uSeason.x);
      grass = mix(grass, mix(vec3(0.215,0.185,0.052), vec3(0.33,0.245,0.070), n1.r), uSeason.y * 0.78);
      grass *= 0.72 + 0.56 * n3.g;
      vec3 floorC = mix(vec3(0.085,0.105,0.03), vec3(0.19,0.13,0.055), n2.r) * (0.7 + 0.6*n3.g);
      floorC = mix(floorC, mix(vec3(0.36,0.135,0.030), vec3(0.42,0.255,0.040), n3.r) * (0.6 + 0.8*n3.g), uSeason.y * smoothstep(0.36,0.60,n2.g) * 0.85);
      vec3 col = mix(grass, floorC, m.a * 0.85);
      float d = (1.0 - m.g) * 2.0 + (n2.g - 0.5) * 0.32;
      float road = smoothstep(1.12, 0.9, d);
      vec3 dirt = mix(vec3(0.27,0.175,0.095), vec3(0.40,0.280,0.160), n2.r) * (0.75 + 0.5*n3.g);
      float rut = smoothstep(0.28,0.0,abs(d-0.52));
      float mid = smoothstep(0.26,0.04,d + (n3.r-0.5)*0.25);
      dirt = mix(dirt, dirt*0.72, rut*0.7);
      dirt = mix(dirt, grass*1.05, mid*0.8);
      col = mix(col, dirt, road);
      vec3 yardC = mix(vec3(0.285,0.205,0.125), vec3(0.40,0.300,0.190), n2.r) * (0.72 + 0.56*n3.g);
      yardC = mix(yardC, grass, smoothstep(0.62,0.78,n2.g)*0.45);
      col = mix(col, yardC, smoothstep(0.3,0.7,m.b + (n2.g-0.5)*0.3));
      col *= mix(1.0, 0.62, uWet * (0.5 + 0.5*max(road, m.b)));
      float snow = smoothstep(0.0, 0.42, uSeason.z * 1.45 - (n2.g*0.55 + n3.g*0.30 + n1.g*0.15) * 1.02);
      snow *= 1.0 - max(road * (0.42 + 0.5*rut) , smoothstep(0.3,0.7,m.b) * (0.35 + 0.5*smoothstep(0.42,0.6,n2.g)));
      col = mix(col, vec3(0.47,0.53,0.62) * (0.86 + 0.24*n3.g), snow * 0.96);
      diffuseColor.rgb = col;`);
  };
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
  return mesh;
}
