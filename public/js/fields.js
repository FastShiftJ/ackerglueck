// Felder: Bodenzustand in 0,5-m-Zellen, Pflanzen in 1-m-Zellen, Boden-Shader und Instancing
import * as THREE from '../vendor/three.min.js';
import { FIELDS, CROPS, FERT_SPEED, RAIN_SPEED, FERT_YIELD } from './data.js';
import { heightAt, shared } from './terrain.js';
import { plantMaterial } from './geo.js';
import { cropGeo } from './cropgeo.js';
import { clamp, hash2, packBytes, unpackBytes } from './util.js';

export const PLOWED = 1, SOWN = 2, FERT = 4, STUBBLE = 8;
const CH = 14; // Kantenlänge eines Pflanzen-Blocks in m
const cropMat = plantMaterial({ sway: 0.085, push: true, vary: 0.16 });
const _m = new THREE.Matrix4();
export const stageOf = (g) => (g >= 1 ? 3 : g >= 0.62 ? 2 : g >= 0.24 ? 1 : 0);

export class Field {
  constructor(i, scene) {
    Object.assign(this, FIELDS[i]); this.i = i; this.owned = this.price === 0;
    this.w = this.x1 - this.x0; this.d = this.z1 - this.z0; this.area = this.w * this.d;
    this.W = this.w * 2; this.D = this.d * 2;
    this.cells = new Uint8Array(this.W * this.D);
    this.crop = new Uint8Array(this.w * this.d); this.grow = new Float32Array(this.w * this.d);
    this.tex = new Uint8Array(this.W * this.D * 4);
    this.stats = { plowed: 0, sown: 0, fert: 0, ripe: 0, growth: 0, crop: -1, stubble: 0 };
    this.lastCrop = 0; this.dirtyTex = true; this.boost = 1;
    this.cx = (this.x0 + this.x1) / 2; this.cz = (this.z0 + this.z1) / 2;
    this.makeSoil(scene); this.makeChunks(scene);
  }
  makeSoil(scene) {
    const { w, d } = this, sx = w / 1.5, sz = d / 1.5, pos = [], nor = [], idx = [], e = 0.8;
    for (let j = 0; j <= sz; j++) for (let i = 0; i <= sx; i++) {
      const x = this.x0 + i * 1.5, z = this.z0 + j * 1.5;
      pos.push(x, heightAt(x, z) + 0.02, z);
      const n = new THREE.Vector3(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); nor.push(n.x, n.y, n.z);
    }
    const S = sx + 1;
    for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) { const a = j * S + i; idx.push(a, a + S, a + 1, a + 1, a + S, a + S + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const t = (this.texture = new THREE.DataTexture(this.tex, this.W, this.D)); t.magFilter = t.minFilter = THREE.LinearFilter;
    const alongX = w >= d, mat = new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uNoise: shared.uNoise, uWet: shared.uWet, uSeason: shared.uSeason, uState: { value: t }, uRect: { value: new THREE.Vector4(this.x0, this.z0, w, d) }, uAx: { value: alongX ? 1 : 0 } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform sampler2D uNoise, uState; uniform vec4 uRect; uniform float uWet, uAx; uniform vec4 uSeason; float furrow; float fAmt;`)
        .replace('#include <color_fragment>', `
        vec2 uv = (vW.xz - uRect.xy) / uRect.zw;
        vec4 n1 = texture2D(uNoise, vW.xz*0.021), n2 = texture2D(uNoise, vW.xz*0.13), n3 = texture2D(uNoise, vW.xz*0.61);
        vec4 st = texture2D(uState, uv);
        vec4 a = smoothstep(vec4(0.34), vec4(0.66), st + (vec4(n3.g,n3.r,n3.g,n3.r)-0.5)*0.55);
        float across = mix(vW.x, vW.z, uAx), along = mix(vW.z, vW.x, uAx);
        float far = smoothstep(26.0, 90.0, length(vViewPosition));
        across += (n2.g-0.5)*0.12;
        float f1 = sin(across*6.28318/0.52), f2 = sin(across*6.28318/0.25);
        // Brache: Gras und Kräuter
        vec3 fallow = mix(vec3(0.175,0.190,0.055), vec3(0.36,0.31,0.115), n1.r*0.7+n2.r*0.3) * (0.68+0.64*n3.g);
        fallow = mix(fallow, vec3(0.30,0.215,0.115)*(0.7+0.6*n3.g), smoothstep(0.46,0.66,n2.g)*0.72);
        fallow = mix(fallow, fallow*vec3(0.80,1.12,0.85), uSeason.x); fallow = mix(fallow, fallow*vec3(1.25,0.98,0.80), uSeason.y);
        // Stoppeln
        vec3 stub = mix(vec3(0.55,0.42,0.17), vec3(0.72,0.57,0.26), n2.r) * (0.7+0.6*n3.g) * (1.0 - 0.28*(1.0-far)*smoothstep(0.1,-0.6,f2));
        // Frisch gepflügt
        vec3 soil = mix(vec3(0.145,0.078,0.040), vec3(0.235,0.135,0.072), n2.r*0.6+n3.g*0.4);
        soil *= 1.0 + (1.0-far)*(f1*0.30 + (n3.g-0.5)*0.75);
        // Saatbett: feiner und heller
        vec3 bed = mix(vec3(0.26,0.160,0.090), vec3(0.345,0.225,0.130), n2.r) * (0.86+0.3*n3.g) * (1.0 + (1.0-far)*0.17*f2);
        vec3 col = mix(fallow, stub, a.a);
        col = mix(col, soil, a.r); col = mix(col, bed, a.g);
        float grain = smoothstep(0.80,0.88, texture2D(uNoise, vW.xz*1.9).b) ;
        col = mix(col, vec3(0.86,0.90,0.92), a.b * grain * 0.85);
        col = mix(col, col*vec3(0.80,0.85,0.90), a.b*0.35);
        float worked = max(a.r, a.g);
        col *= mix(1.0, 0.56, uWet*(0.55+0.45*worked));
        furrow = worked * (1.0-far) * (1.0-a.g*0.72); fAmt = cos(across*6.28318/mix(0.52,0.25,a.g));
        float snow = smoothstep(0.0, 0.42, uSeason.z * 1.4 - (n2.g*0.55 + n3.g*0.30 + n1.g*0.15) * 1.05);
        snow *= mix(0.95, 0.42 + 0.38*(1.0-far)*smoothstep(-0.2,0.9,mix(f1,f2,a.g)), worked);
        col = mix(col, vec3(0.47,0.53,0.62) * (0.86 + 0.24*n3.g), snow);
        diffuseColor.rgb = col;`)
        .replace('#include <normal_fragment_maps>', `
        vec3 ax = mix(vec3(1.,0.,0.), vec3(0.,0.,1.), uAx);
        normal = normalize(normal - (viewMatrix * vec4(ax,0.)).xyz * fAmt * furrow * 0.62);`);
    };
    const mesh = (this.mesh = new THREE.Mesh(g, mat)); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh);
  }
  makeChunks(scene) {
    this.chunks = []; this.scene = scene;
    this.cw = Math.ceil(this.w / CH);
    for (let j = 0; j < this.d; j += CH) for (let i = 0; i < this.w; i += CH) {
      const c = { i0: i, j0: j, i1: Math.min(i + CH, this.w), j1: Math.min(j + CH, this.d), meshes: new Map(), dirty: false, lo: false, t: Math.random() * 3 };
      c.x = this.x0 + (c.i0 + c.i1) / 2; c.z = this.z0 + (c.j0 + c.j1) / 2; c.y = heightAt(c.x, c.z); this.chunks.push(c);
    }
  }
  chunkAt(ci, cj) { return this.chunks[((cj / CH) | 0) * this.cw + ((ci / CH) | 0)]; }
  inside(x, z, m = 0) { return x > this.x0 - m && x < this.x1 + m && z > this.z0 - m && z < this.z1 + m; }
  cellAt(x, z) { return ((z - this.z0) * 2 | 0) * this.W + ((x - this.x0) * 2 | 0); }

  // Bearbeitet genau eine Bodenzelle. Rückgabe: 0 = nichts, sonst Ertrag bzw. 1
  work(tool, x, z, crop) {
    if (x <= this.x0 || x >= this.x1 || z <= this.z0 || z >= this.z1) return 0;
    const i = (x - this.x0) * 2 | 0, j = (z - this.z0) * 2 | 0, k = j * this.W + i, s = this.cells[k], ci = i >> 1, cj = j >> 1, c = cj * this.w + ci;
    if (tool === 'plow') {
      if (s & (PLOWED | SOWN)) return 0;
      this.set(k, PLOWED); return 1;
    }
    if (tool === 'sow') {
      if (!(s & PLOWED) || s & SOWN) return 0;
      if (!this.sownCount(ci, cj)) { this.crop[c] = crop; this.grow[c] = 0; }
      this.set(k, s | SOWN); this.lastCrop = crop; this.chunkAt(ci, cj).dirty = true; return 1;
    }
    if (tool === 'fert') {
      if (!(s & (PLOWED | SOWN)) || s & FERT || (s & SOWN && this.grow[c] >= 0.8)) return 0;
      this.set(k, s | FERT); return 1;
    }
    if (tool === 'harvest') {
      if (!(s & SOWN) || this.grow[c] < 1) return 0;
      const cr = this.crop[c];
      this.set(k, STUBBLE); this.chunkAt(ci, cj).dirty = true; this.harvested = cr;
      return CROPS[cr].yield * 0.25 * (s & FERT ? FERT_YIELD : 1);
    }
    return 0;
  }
  sownCount(ci, cj) {
    const a = cj * 2 * this.W + ci * 2, C = this.cells, W = this.W;
    return ((C[a] & 2) + (C[a + 1] & 2) + (C[a + W] & 2) + (C[a + W + 1] & 2)) >> 1;
  }
  set(k, v) {
    this.cells[k] = v; const t = k * 4, T = this.tex;
    T[t] = v & PLOWED ? 255 : 0; T[t + 1] = v & SOWN ? 255 : 0; T[t + 2] = v & FERT ? 255 : 0; T[t + 3] = v & STUBBLE ? 255 : 0;
    this.dirtyTex = true; this.dirtyStats = true;
  }
  growTick(dt, rain, mul) { // mul: Tempo je Sorte (Jahreszeit)
    const { w, d, W } = this; let any = false;
    for (let cj = 0; cj < d; cj++) for (let ci = 0; ci < w; ci++) {
      const c = cj * w + ci, a = cj * 2 * W + ci * 2, C = this.cells, o = C[a] | C[a + 1] | C[a + W] | C[a + W + 1];
      if (!(o & SOWN)) continue; const g = this.grow[c]; if (g >= 1) continue;
      const v = 0.92 + 0.16 * hash2(ci + this.i * 97, cj);
      const n = Math.min(1, g + dt / CROPS[this.crop[c]].grow * (o & FERT ? FERT_SPEED : 1) * (1 + (RAIN_SPEED - 1) * rain) * v * this.boost * (mul ? mul[this.crop[c]] : 1));
      this.grow[c] = n; any = true; if (stageOf(n) !== stageOf(g)) this.chunkAt(ci, cj).dirty = true;
    }
    this.growing = any; if (any) this.dirtyStats = true;
  }
  computeStats() {
    const { cells, w, W } = this, s = this.stats; let p = 0, so = 0, f = 0, r = 0, st = 0, gr = 0; const cnt = [0, 0, 0, 0];
    for (let k = 0; k < cells.length; k++) {
      const v = cells[k]; if (!v) continue;
      if (v & (PLOWED | SOWN)) p++; if (v & FERT) f++; if (v & STUBBLE) st++;
      if (v & SOWN) { so++; const c = (((k / W) | 0) >> 1) * w + ((k % W) >> 1); gr += this.grow[c]; cnt[this.crop[c]]++; if (this.grow[c] >= 1) r++; }
    }
    const n = cells.length; s.plowed = p / n; s.sown = so / n; s.fert = f / n; s.ripe = r / n; s.stubble = st / n; s.growth = so ? gr / so : 0;
    s.crop = so ? cnt.indexOf(Math.max(...cnt)) : -1; this.dirtyStats = false; return s;
  }
  rebuildChunk(c) {
    const lists = new Map();
    for (let cj = c.j0; cj < c.j1; cj++) for (let ci = c.i0; ci < c.i1; ci++) {
      if (this.sownCount(ci, cj) < 2) continue;
      const k = cj * this.w + ci, key = this.crop[k] * 4 + stageOf(this.grow[k]); let l = lists.get(key); if (!l) lists.set(key, (l = [])); l.push(ci, cj);
    }
    for (const [key, m] of c.meshes) if (!lists.has(key)) { m.count = 0; m.visible = false; }
    const alongX = this.w >= this.d;
    for (const [key, l] of lists) {
      let m = c.meshes.get(key); const crop = key >> 2, st = key & 3, n = l.length / 2;
      if (!m) {
        m = new THREE.InstancedMesh(cropGeo(crop, st, c.lo), cropMat, CH * CH); m.frustumCulled = true; m.receiveShadow = true;
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.x, c.y + 1, c.z), CH * 0.78 + 1); m.userData = { crop, st }; c.meshes.set(key, m); this.scene.add(m);
      }
      m.castShadow = Field.castShadow && st > 0; m.count = n; m.visible = true;
      const A = m.instanceMatrix.array;
      for (let q = 0; q < n; q++) {
        const ci = l[q * 2], cj = l[q * 2 + 1], g = this.grow[cj * this.w + ci], h = hash2(ci + 31 * this.i, cj), h3 = hash2(cj + 7, ci + 3);
        const row = crop === 1 || crop === 3, x = this.x0 + ci + 0.5 + (h - 0.5) * (row ? 0.16 : 0.3), z = this.z0 + cj + 0.5 + (h3 - 0.5) * (row ? 0.16 : 0.3);
        // innerhalb einer Stufe wachsen die Pflanzen stufenlos weiter
        const lo = [0, 0.24, 0.62, 1][st], hi = [0.24, 0.62, 1, 2][st], u = st === 3 ? 1 : clamp((g - lo) / (hi - lo));
        const s = (st === 3 ? 1 : [0.55, 0.62, 0.72][st] + u * [0.6, 0.55, 0.36][st]) * (0.9 + h * 0.2);
        let r = crop === 3 ? (h3 - 0.5) * 0.3 : row ? (alongX ? Math.PI / 2 : 0) + (h > 0.5 ? Math.PI : 0) : ((h * 4) | 0) * Math.PI / 2;
        const cs = Math.cos(r) * s, sn = Math.sin(r) * s, o = q * 16;
        A[o] = cs; A[o + 1] = 0; A[o + 2] = -sn; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = s; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = sn; A[o + 9] = 0; A[o + 10] = cs; A[o + 11] = 0;
        A[o + 12] = x; A[o + 13] = heightAt(x, z) - 0.01; A[o + 14] = z; A[o + 15] = 1;
      }
      m.instanceMatrix.needsUpdate = true;
    }
    c.dirty = false;
  }
  updateVisual(dt, cam, lodDist, budget) {
    if (this.dirtyTex) { this.texture.needsUpdate = true; this.dirtyTex = false; }
    for (const c of this.chunks) {
      c.t -= dt;
      if (this.growing && c.t <= 0 && c.meshes.size) { c.dirty = true; c.t = 2.5 + Math.random(); }
      const d = Math.hypot(cam.x - c.x, cam.z - c.z), lo = c.lo ? d > lodDist - 4 : d > lodDist;
      if (lo !== c.lo) { c.lo = lo; for (const m of c.meshes.values()) m.geometry = cropGeo(m.userData.crop, m.userData.st, lo); }
      if (c.dirty && budget.n > 0) { this.rebuildChunk(c); budget.n--; }
    }
  }
  redraw() { for (let k = 0; k < this.cells.length; k++) this.set(k, this.cells[k]); for (const c of this.chunks) c.dirty = true; this.computeStats(); }
  reset() { this.cells.fill(0); this.crop.fill(0); this.grow.fill(0); this.owned = this.price === 0; this.boost = 1; this.lastCrop = 0; this.growing = false; this.redraw(); }
  save() { const g = new Uint8Array(this.grow.length); for (let i = 0; i < g.length; i++) g[i] = this.grow[i] >= 1 ? 255 : this.grow[i] * 254; return { o: this.owned, c: packBytes(this.cells), k: packBytes(this.crop), g: packBytes(g), b: this.boost, l: this.lastCrop }; }
  load(s) {
    this.owned = s.o; this.boost = s.b || 1; this.lastCrop = s.l || 0; unpackBytes(s.c, this.cells); unpackBytes(s.k, this.crop);
    const g = unpackBytes(s.g, new Uint8Array(this.grow.length)); for (let i = 0; i < g.length; i++) this.grow[i] = g[i] === 255 ? 1 : g[i] / 254;
    this.growing = true; this.redraw();
  }
}
Field.castShadow = false;
