// Schafstall, Schweinestall, Festplatz mit vier Gesichtern, Renntore und Ballon
import * as THREE from '../vendor/three.min.js';
import { Builder, MATS } from './geo.js';
import { heightAt } from './terrain.js';
import { addBox, addCircle } from './colliders.js';
import { fence, windowAt } from './buildings.js';
import { person } from './models.js';
import { SHEEP_PEN, PIG_PEN, FEST_SPOT, RACE, PAINTS } from './data.js';
import { dist2, rng } from './util.js';

const WOOD = '#7a5234', DARK = '#4b3324', CREAM = '#f1e6cd', STONE = '#a59a8a';
const loop = (B, P, cols, o) => { for (const [a, b, c, d] of [[P.x0, P.z0, P.x1, P.z0], [P.x1, P.z0, P.x1, P.z1], [P.x1, P.z1, P.x0, P.z1], [P.x0, P.z1, P.x0, P.z0]]) fence(B, a, b, c, d, { ...o, cols }); };
function trough(B, x, z, w, fill) { const y = heightAt(x, z); B.box(w, 0.42, 0.7, WOOD, x, y + 0.28, z); B.box(w - 0.2, 0.1, 0.5, fill, x, y + 0.5, z); for (const s of [-1, 1]) B.box(0.12, 0.6, 0.8, DARK, x + s * (w / 2 - 0.1), y + 0.25, z); }

export function addPens(b) {
  const make = (k, fn) => { const B = new Builder(), cols = []; fn(B, cols); const g = B.build(); b.scene.add(g); b.freeze(g); g.userData.cols = cols; b.opt[k] = g; };
  make('sheepfold', (B, cols) => {
    const P = SHEEP_PEN, x = -83, z = -34, y = heightAt(x, z) - 0.1; loop(B, P, cols, { col: '#b08a5c' }); const w = 9, d = 5.4, h = 2.6;
    B.box(w, h, 0.2, '#b98d5b', x, y + h / 2, z - d / 2, { ao: 0.25 }); for (const s of [-1, 1]) { B.box(0.2, h, d, '#b98d5b', x + s * w / 2, y + h / 2, z, { ao: 0.25 }); B.wedge(d, 1.9, 0.22, '#d9c08c', x + s * w / 2, y + h, z, { ry: Math.PI / 2 }); }
    for (let i = 0; i < 4; i++) B.box(0.22, h, 0.22, DARK, x - w / 2 + i * w / 3, y + h / 2, z + d / 2); B.box(w, 0.22, 0.22, DARK, x, y + h, z + d / 2); B.box(w - 0.3, 0.14, d - 0.3, '#d9b45a', x, y + 0.1, z);
    B.gable(d + 1.5, 2.15, w + 1.2, '#77906a', x, y + h - 0.12, z, { ry: Math.PI / 2, t: 0.22 }); B.box(w + 1.25, 0.14, 0.26, '#5f7655', x, y + h + 2.12, z); for (let i = 0; i < 20; i++) B.box(0.04, h, 0.06, '#9a7446', x - w / 2 + 0.3 + i * 0.44, y + h / 2, z - d / 2 - 0.1);
    cols.push(addBox(x, z - d / 2, w + 0.4, 0.5, 0, 5), addBox(x - w / 2, z, 0.5, d, 0, 5), addBox(x + w / 2, z, 0.5, d, 0, 5));
    trough(B, x, P.z1 - 1.1, 4.4, '#d9c06a'); const bx = x + 7.4, by = heightAt(bx, -11.4); B.rbox(1.1, 0.75, 0.9, 0.2, '#efe6d4', bx, by + 0.4, -11.4, { ry: 0.3 }); B.rbox(0.9, 0.6, 0.8, 0.2, '#e4d8c2', bx - 0.1, by + 1.0, -11.4, { ry: -0.2 }); B.box(1.5, 0.12, 1.2, WOOD, bx, by + 0.06, -11.4); cols.push(addCircle(bx, -11.4, 0.7, 1.4));
  });
  make('pigsty', (B, cols) => {
    const P = PIG_PEN, x = 40.5, z = 20.4, y = heightAt(x, z) - 0.05, w = 8.6, d = 3.8, h = 2.3; loop(B, P, cols, { col: '#8a6a48' });
    B.box(w, h, d, '#dcb79a', x, y + h / 2, z, { ao: 0.25 }); B.box(w + 0.12, 0.8, d + 0.12, STONE, x, y + 0.35, z); B.wedge(d, 1.5, w - 0.04, '#8a6040', x, y + h, z, { ry: Math.PI / 2 }); B.gable(d + 1.2, 1.75, w + 1, '#9c5540', x, y + h - 0.12, z, { ry: Math.PI / 2, t: 0.2 });
    for (const s of [-1, 1]) { B.box(1.3, 1.4, 0.1, '#30241c', x + s * 2.3, y + 0.8, z - d / 2 - 0.08); B.box(1.6, 0.16, 0.16, CREAM, x + s * 2.3, y + 1.55, z - d / 2 - 0.1); } windowAt(B, x, y + 1.45, z - d / 2, Math.PI, 0.8, 0.6, null, false); cols.push(addBox(x, z, w + 0.4, d + 0.4, 0, 4));
    trough(B, x, P.z0 + 1.1, 4.6, '#b98f5a'); for (const [a, c] of [[36.8, 6.9], [37.7, 6.6]]) { const yy = heightAt(a, c); B.cyl(0.33, 0.28, 0.62, 10, '#8f6a45', a, yy + 0.32, c); for (let i = 0; i < 6; i++) B.ball(0.13, '#c69a62', a + Math.cos(i) * 0.16, yy + 0.65, c + Math.sin(i) * 0.16, {}, 5, 4); cols.push(addCircle(a, c, 0.35, 1)); }
  });
  { // Suhle: folgt dem Gelände
    const P = PIG_PEN, n = 16, R = rng(5), pos = [], col = [], idx = [], cx = 40.5, cz = 13.6, c = new THREE.Color(); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = P.x0 + 0.4 + (P.x1 - P.x0 - 0.8) * i / n, z = P.z0 + 0.4 + (P.z1 - P.z0 - 4.4) * j / n; pos.push(x, heightAt(x, z) + 0.05 + Math.sin(x * 2.1) * Math.sin(z * 1.8) * 0.02, z); const m = Math.max(0, 1 - Math.hypot((x - cx - 1.6) / 2.4, (z - cz) / 2)), k = 0.85 + R() * 0.3; c.set('#6b4a31').lerp(new THREE.Color('#3e2a1c'), Math.min(1, m * 2.4)).multiplyScalar(k); col.push(c.r, c.g, c.b); if (i < n && j < n) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, MATS.m); m.receiveShadow = true; b.opt.pigsty.add(m); b.freeze(b.opt.pigsty); }
  for (const k of ['sheepfold', 'pigsty']) b.setBuilt(k, false);
}

const X = FEST_SPOT.x, Z = FEST_SPOT.z, FLAGS = ['#d8412f', '#f6bb2f', '#3f8f8b', '#e46a8c', '#5f9236', '#f6efe0'];
export class Fest { // steht nur am Festtag
  constructor(scene) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.cols = []; this.kinds = []; this.lamps = []; const B = new Builder(), R = rng(33), y = (x, z) => heightAt(x, z), posts = [[-6, -4.6], [6, -4.6], [6.4, 4.8], [-6.4, 4.8]];
    for (const [a, c] of posts) { const x = X + a, z = Z + c; B.cyl(0.07, 0.09, 4.4, 7, CREAM, x, y(x, z) + 2.1, z); B.ball(0.14, '#e2b53a', x, y(x, z) + 4.35, z, {}, 7, 6); this.cols.push(addCircle(x, z, 0.15, 3)); }
    const line = (p, q, sag = 0.7) => { let last; const n = 12; for (let i = 0; i <= n; i++) { const t = i / n, v = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * sag, p[2] + (q[2] - p[2]) * t]; if (last) B.tube(last, v, 0.014, DARK, 3); if (i && i < n) { const yaw = Math.atan2(q[0] - p[0], q[2] - p[2]); if (i % 3) B.add(new THREE.ConeGeometry(0.2, 0.42, 3), FLAGS[(i + (p[0] | 0) + 60) % 6], v[0], v[1] - 0.2, v[2], { rx: Math.PI, ry: yaw, sx: 0.12 }); else { B.use('w').ball(0.12, '#ffe2a0', v[0], v[1] - 0.12, v[2], {}, 6, 5).use('m'); this.lamps.push(v); } } last = v; } };
    const top = ([a, c]) => [X + a, y(X + a, Z + c) + 4.2, Z + c], mid = [X, y(X, Z) + 5.6, Z]; posts.forEach((p, i) => { line(top(p), top(posts[(i + 1) % 4]), 0.5); line(top(p), mid, 0.35); });
    for (const s of [-1, 1]) { const x = X + s * 4.7, z = Z + 1.6, h = y(x, z); B.box(1, 0.08, 3.2, WOOD, x, h + 0.8, z); for (const q of [-1.2, 1.2]) B.box(0.8, 0.75, 0.1, DARK, x, h + 0.4, z + q); for (const q of [-0.85, 0.85]) B.box(0.34, 0.07, 3.2, WOOD, x + q, h + 0.46, z), B.box(0.3, 0.42, 0.1, DARK, x + q, h + 0.22, z - 1.2), B.box(0.3, 0.42, 0.1, DARK, x + q, h + 0.22, z + 1.2); for (let i = 0; i < 5; i++) { B.cyl(0.07, 0.06, 0.16, 7, i % 2 ? '#e8b532' : '#c9685a', x + (R() - 0.5) * 0.6, h + 0.92, z - 1.2 + i * 0.6); } B.cyl(0.2, 0.22, 0.12, 12, '#e8c98a', x, h + 0.9, z + 0.3); B.cyl(0.17, 0.17, 0.06, 12, '#d8412f', x, h + 0.98, z + 0.3); this.cols.push(addBox(x, z, 2, 3.2, 0, 1)); }
    for (const s of [-1, 1]) { const x = X + s * 3.1, z = Z - 5.2, h = y(x, z); for (const a of [-1.1, 1.1]) for (const c of [-0.7, 0.7]) B.box(0.09, 2.3, 0.09, WOOD, x + a, h + 1.1, z + c); B.box(2.4, 0.9, 0.9, '#b98d5b', x, h + 0.45, z + 0.2); for (let i = 0; i < 6; i++) B.box(0.45, 0.07, 2, i % 2 ? '#f6efe0' : s > 0 ? '#3f8f8b' : '#d8412f', x - 1.13 + i * 0.45, h + 2.35, z, { rx: 0.2 }); for (let i = 0; i < 8; i++) B.ball(0.12, s > 0 ? '#e8b15a' : FLAGS[i % 5], x - 0.9 + i * 0.26, h + 0.97, z + 0.25, { sy: 0.7 }, 6, 5); this.cols.push(addBox(x, z, 2.5, 1.7, 0, 1.2)); }
    const g = B.build(); this.g.add(g);
    // Frühling: Maibaum
    this.kind((B, h) => { B.cyl(0.11, 0.15, 7.4, 9, CREAM, X, h + 3.6, Z); for (let i = 0; i < 14; i++) B.cyl(0.155 - i * 0.002, 0.158 - i * 0.002, 0.18, 9, '#d8412f', X, h + 0.5 + i * 0.5, Z); B.torus(1.05, 0.14, '#4f8a35', X, h + 6.1, Z, { rx: Math.PI / 2 }, 6, 20); B.torus(0.6, 0.11, '#4f8a35', X, h + 6.9, Z, { rx: Math.PI / 2 }, 6, 16); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.ball(0.1, FLAGS[i % 6], X + Math.cos(a) * 1.08, h + 6.15, Z + Math.sin(a) * 1.08, {}, 5, 4); B.tube([X + Math.cos(a) * 1.05, h + 6.05, Z + Math.sin(a) * 1.05], [X + Math.cos(a) * 1.5, h + 3.4 + (i % 3) * 0.3, Z + Math.sin(a) * 1.5], 0.022, FLAGS[i % 6], 4); } B.add(new THREE.ConeGeometry(0.55, 1.3, 7), '#3f7a35', X, h + 7.7, Z); });
    // Sommer: Feuerstelle
    this.kind((B, h) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.ball(0.27, STONE, X + Math.cos(a) * 1.35, h + 0.12, Z + Math.sin(a) * 1.35, { sy: 0.75 }, 6, 5); } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; B.tube([X + Math.cos(a) * 0.85, h + 0.1, Z + Math.sin(a) * 0.85], [X + Math.cos(a + 0.4) * 0.12, h + 1.5, Z + Math.sin(a + 0.4) * 0.12], 0.11, i % 2 ? '#5c4030' : '#7a5234', 6); } });
    // Herbst: Erntekrone mit Kürbissen
    this.kind((B, h) => { B.cyl(0.1, 0.14, 4.6, 8, WOOD, X, h + 2.3, Z); B.torus(0.95, 0.17, '#dcae4c', X, h + 3.7, Z, { rx: Math.PI / 2 }, 6, 20); for (let i = 0; i < 4; i++) B.torus(0.95, 0.09, '#c9963c', X, h + 3.7, Z, { ry: i * 0.785 }, 5, 20); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; B.ball(0.1, ['#d8412f', '#e07b2f', '#8a5f9c'][i % 3], X + Math.cos(a) * 1.02, h + 3.75, Z + Math.sin(a) * 1.02, {}, 5, 4); } for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 1.1 + (i % 3) * 0.28, s = 0.24 + (i % 4) * 0.06, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; B.ball(s, i % 3 ? '#e07b2f' : '#e8a92c', x, h + s * 0.7, z, { sy: 0.78 }, 9, 7); B.cyl(0.03, 0.04, 0.12, 5, '#5f6b35', x, h + s * 1.5, z); } for (const [a, c] of [[-1.7, -1.5], [1.6, -1.6]]) B.rbox(1.2, 0.6, 0.7, 0.08, '#d9b45a', X + a, h + 0.3, Z + c, { ry: a }); });
    // Winter: Lichterbaum mit Schneemann
    this.kind((B, h) => { B.cyl(0.16, 0.2, 1, 8, DARK, X, h + 0.5, Z); for (let i = 0; i < 6; i++) B.add(new THREE.ConeGeometry(1.75 - i * 0.26, 1.5, 11), i % 2 ? '#2f5f3d' : '#35694a', X, h + 1.5 + i * 0.85, Z, { ao: 0.3 }); B.use('w'); for (let i = 0; i < 46; i++) { const t = i / 46, a = i * 2.4, r = 1.62 * (1 - t) + 0.08; B.ball(0.085, '#ffe2a0', X + Math.cos(a) * r, h + 1.05 + t * 5.1, Z + Math.sin(a) * r, {}, 5, 4); } B.add(new THREE.OctahedronGeometry(0.32), '#ffd24a', X, h + 6.75, Z); B.use('m'); for (let i = 0; i < 9; i++) { const a = i * 2.1, r = 1.7 * (1 - i / 11); B.ball(0.13, '#c9402c', X + Math.cos(a) * r, h + 1.1 + i * 0.5, Z + Math.sin(a) * r, {}, 7, 6); } const sx = X + 2.7, sz = Z + 1.5; [[0.5, 0.42], [0.36, 1.13], [0.25, 1.64]].forEach(([r, q]) => B.ball(r, '#f4f7fa', sx, h + q, sz, {}, 11, 8)); B.add(new THREE.ConeGeometry(0.05, 0.3, 6), '#e07b2f', sx, h + 1.65, sz + 0.36, { rx: Math.PI / 2 }); B.cyl(0.17, 0.17, 0.26, 10, '#23282a', sx, h + 1.98, sz); B.cyl(0.28, 0.28, 0.04, 10, '#23282a', sx, h + 1.85, sz); B.torus(0.25, 0.06, '#c9402c', sx, h + 1.42, sz, { rx: Math.PI / 2 }, 5, 12); for (const s of [-1, 1]) { B.ball(0.03, '#23282a', sx + s * 0.09, h + 1.72, sz + 0.23, {}, 5, 4); B.tube([sx + s * 0.3, h + 1.2, sz], [sx + s * 0.75, h + 1.5, sz], 0.025, DARK, 4); } });
    this.cols.push(addCircle(X, Z, 1.6, 2)); for (const c of this.cols) c.on = false; this.on = false; this.z = -1; this.g.traverse((o) => { o.updateMatrixWorld(true); o.matrixAutoUpdate = false; });
    this.dancers = [{ shirt: '#d8412f', pants: '#f3e9d6', skirt: true, straw: false, hair: '#6b4630' }, { shirt: '#f3e9d6', pants: '#4a5a3a', hat: '#5f7655' }, { shirt: '#3f8f8b', pants: '#e8dcc0', skirt: true, straw: false, hair: '#d9b45a' }, { shirt: '#e8a92c', pants: '#54463a', hat: '#7b5334' }, { shirt: '#8a5f9c', pants: '#e8dcc0', skirt: true, straw: false, hair: '#2f2621' }].map((o) => { const p = person(o); p.g.visible = false; scene.add(p.g); return p; });
  }
  kind(fn) { const B = new Builder(); fn(B, heightAt(X, Z)); const g = B.build(); this.kinds.push(g); this.g.add(g); }
  update(dt, t, on, season, cam, hour, P) {
    if (on !== this.on || season !== this.z) { this.on = on; this.z = season; this.g.visible = on; for (const c of this.cols) c.on = on; this.kinds.forEach((k, i) => { k.visible = i === season; }); if (!on) for (const p of this.dancers) p.g.visible = false; } if (!on) return;
    const near = dist2(cam.x, cam.z, X, Z) < 95, spin = season === 0 ? 0.55 : season === 1 ? 0.3 : 0; this.dancers.forEach((p, i) => {
      p.g.visible = near; if (!near) return; const a = i / 5 * 6.283 + t * spin, r = 2.75, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, b = t * 6.2 + i * 1.3; p.g.position.set(x, heightAt(x, z) + Math.abs(Math.sin(b * 0.5)) * 0.13, z); p.g.rotation.y = spin ? -a + Math.sin(b * 0.25) * 0.4 : Math.atan2(X - x, Z - z) + Math.sin(b * 0.12) * 0.5; p.legs[0].rotation.x = Math.sin(b * 0.5) * 0.45; p.legs[1].rotation.x = -p.legs[0].rotation.x; const up = -2.5 + Math.sin(b * 0.5) * 0.35; p.arms[0].rotation.x = i % 2 ? up : -0.5 + Math.sin(b) * 0.4; p.arms[1].rotation.x = i % 2 ? -0.5 : up;
    });
    if (season === 1 && near && hour > 18) { this.f = (this.f || 0) - dt; if (this.f < 0) { this.f = 0.035; const q = Math.random, h = heightAt(X, Z); P.add(X + (q() - 0.5) * 0.8, h + 0.5, Z + (q() - 0.5) * 0.8, (q() - 0.5) * 0.4, 1.7 + q(), (q() - 0.5) * 0.4, q() < 0.6 ? '#ff8a2a' : '#ffc24a', 0.75, 0.75, { grow: -0.6, alpha: 0.85, solid: 2 }); if (q() < 0.2) P.add(X, h + 2, Z, (q() - 0.5) * 1.4, 2.4 + q() * 1.5, (q() - 0.5) * 1.4, '#ffb347', 0.09, 1.8, { alpha: 1, solid: 2 }); if (q() < 0.15) P.add(X, h + 2.4, Z, 0.3, 1.4, 0, '#8b8480', 0.8, 2.6, { grow: 0.8, alpha: 0.14 }); } }
  }
}
export class Gates { // nur im Rennen sichtbar
  constructor(scene) {
    this.l = RACE.map((p, i) => { const n = RACE[Math.min(i + 1, RACE.length - 1)], m = RACE[Math.max(i - 1, 0)], yaw = Math.atan2(n[0] - m[0], n[1] - m[1]), end = i === RACE.length - 1, B = new Builder(), w = 3.5; for (const s of [-1, 1]) { const x = p[0] + Math.cos(yaw) * w * s, z = p[1] - Math.sin(yaw) * w * s, y = heightAt(x, z); for (let k = 0; k < 5; k++) B.cyl(0.09, 0.09, 0.9, 7, k % 2 ? CREAM : '#d8412f', x, y + 0.4 + k * 0.9, z); B.rbox(0.8, 0.5, 0.8, 0.1, '#d9b45a', x, y + 0.2, z, { ry: yaw }); }
      const y = heightAt(p[0], p[1]) + 4.3, c = Math.cos(yaw), q = Math.sin(yaw); if (end || !i) for (let k = 0; k < 14; k++) for (const r of [0, 1]) B.box(0.5, 0.36, 0.06, (k + r) % 2 ? '#23282a' : '#f6efe0', p[0] + c * (k - 6.5) * 0.5, y + r * 0.36 - 0.1, p[1] - q * (k - 6.5) * 0.5, { ry: yaw }); else for (let k = 0; k < 9; k++) B.add(new THREE.ConeGeometry(0.28, 0.6, 3), FLAGS[k % 6], p[0] + c * (k - 4) * 0.78, y - 0.2, p[1] - q * (k - 4) * 0.78, { rx: Math.PI, ry: yaw + Math.PI / 2, sx: 0.12 }); const g = B.build(); g.visible = false; scene.add(g); return g; });
  }
  update(race) { this.l.forEach((g, i) => { g.visible = !!race && i >= race.i - 1; }); }
}
export class Balloon {
  constructor(scene) { this.scene = scene; this.g = null; this.c = ''; }
  update(t, on, paint) {
    if (on && (!this.g || this.c !== paint)) { if (this.g) { this.scene.remove(this.g); this.g.traverse((o) => o.geometry?.dispose()); } this.c = paint; const col = PAINTS.find((p) => p.id === paint)?.c?.[0] || '#3f8f8b', B = new Builder(), n = 14; for (let i = 0; i < n; i++) { const c = i % 2 ? '#f6efe0' : col; B.add(new THREE.SphereGeometry(4.4, 3, 12, i / n * 6.2832, 6.2832 / n + 0.01, 0, 2.05), c, 0, 0, 0); B.add(new THREE.CylinderGeometry(3.9, 1.1, 3.4, 3, 1, true, i / n * 6.2832 - Math.PI / 2, 6.2832 / n + 0.01), i % 2 ? '#e8dcc0' : col, 0, -3.7, 0); } B.rbox(1.5, 1.1, 1.5, 0.12, '#9a6f42', 0, -8.1, 0); B.rbox(1.65, 0.16, 1.65, 0.06, DARK, 0, -7.55, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) B.tube([a * 0.65, -7.6, b * 0.65], [a * 0.8, -5.3, b * 0.8], 0.03, DARK, 4); this.g = B.build(); this.scene.add(this.g); }
    if (!this.g) return; this.g.visible = on; if (!on) return; const a = t * 0.012; this.g.position.set(Math.cos(a) * 92, 44 + Math.sin(t * 0.2) * 1.8, Math.sin(a) * 92 - 18); this.g.rotation.y = t * 0.05;
  }
}
