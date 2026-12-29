// Hof, Dorf, Mühle, Zäune, Schilder
import * as THREE from '../vendor/three.min.js';
import { Builder, MATS, blob, leafCards, snowy } from './geo.js';
import { heightAt } from './terrain.js';
import { addBox, addCircle } from './colliders.js';
import { SPOTS, PASTURE, COOP_PEN, FIELDS } from './data.js';
import { rng } from './util.js';

const snowM = snowy(MATS.m);
const WOOD = '#7a5234', DARK = '#4b3324', CREAM = '#f1e6cd', STONE = '#a59a8a';

export function windowAt(B, x, y, z, ry, w = 0.9, h = 1.1, shutter = '#3f6b52', flowers = true) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c], o = { ry };
  B.use('w').box(w, h, 0.06, '#6d8794', ...P(0, 0, 0.03), o); B.use('m');
  B.box(w + 0.16, 0.09, 0.14, CREAM, ...P(0, h / 2 + 0.03, 0.05), o); B.box(w + 0.22, 0.1, 0.22, CREAM, ...P(0, -h / 2 - 0.04, 0.08), o);
  B.box(0.05, h, 0.1, CREAM, ...P(0, 0, 0.05), o); B.box(w, 0.05, 0.1, CREAM, ...P(0, 0.12, 0.05), o);
  for (const k of [-1, 1]) { B.box(0.08, h, 0.12, CREAM, ...P(k * w / 2, 0, 0.05), o); if (shutter) B.box(w * 0.46, h, 0.06, shutter, ...P(k * (w * 0.75 + 0.05), 0, 0.05), o); }
  if (flowers) { B.box(w, 0.2, 0.24, WOOD, ...P(0, -h / 2 - 0.16, 0.18), o); for (let i = 0; i < 5; i++) B.ball(0.12, ['#d8412f', '#f0b429', '#e46a8c', '#5f9236', '#d8412f'][i], ...P((i - 2) * w * 0.2, -h / 2 + 0.0, 0.2), {}, 5, 4); }
}
function door(B, x, y, z, ry, w, h, col, trim = CREAM) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c], o = { ry };
  B.box(w, h, 0.1, col, ...P(0, h / 2, 0.04), o);
  for (let i = 1; i < Math.round(w / 0.32); i++) B.box(0.025, h, 0.11, DARK, ...P(-w / 2 + i * 0.32, h / 2, 0.045), o);
  B.box(w + 0.24, 0.14, 0.18, trim, ...P(0, h + 0.05, 0.05), o); for (const k of [-1, 1]) B.box(0.13, h, 0.18, trim, ...P(k * (w / 2 + 0.06), h / 2, 0.05), o);
}
// Wohnhaus mit Fachwerk; First entlang x
function house(B, o) {
  const { w = 8, d = 6.5, h = 3, rh = 3, wall = CREAM, roof = '#b4553a', timber = '#6b4630', shutter = '#3f6b52', frame = true, two = false, door: dc = '#7b3f2c', sign } = o, H = two ? h * 1.85 : h;
  B.box(w + 0.2, 0.7, d + 0.2, STONE, 0, 0.1, 0, { ao: 0.3 }); B.box(w, H, d, wall, 0, 0.35 + H / 2, 0, { ao: 0.22 });
  const top = 0.35 + H;
  B.wedge(d, rh - 0.15, w - 0.02, wall, 0, top, 0, { ry: Math.PI / 2 });
  B.gable(d + 1.3, rh + 0.25, w + 1.1, roof, 0, top - 0.15, 0, { ry: Math.PI / 2, t: 0.22 });
  B.box(w + 1.15, 0.16, 0.3, '#8f3f2b', 0, top + rh + 0.1, 0);
  for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const t = i / 5; B.box(w + 1.08, 0.05, 0.08, '#9c452f', 0, top - 0.02 + (rh + 0.1) * (1 - t) + 0.05, s * (d + 1.3) / 2 * t); }
  if (frame) {
    const zf = d / 2 + 0.02, xf = w / 2 + 0.02, lv = two ? [0.42, 0.35 + h * 0.98, top - 0.1] : [0.42, top - 0.1];
    for (const y of lv) for (const s of [-1, 1]) { B.box(w + 0.1, 0.2, 0.1, timber, 0, y, s * zf); B.box(0.1, 0.2, d + 0.1, timber, s * xf, y, 0); }
    const n = Math.round(w / 2);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) B.box(0.18, H, 0.1, timber, -w / 2 + 0.05 + i * (w - 0.1) / n, 0.35 + H / 2, s * zf);
    for (const s of [-1, 1]) { for (let i = 0; i <= 3; i++) B.box(0.1, H, 0.18, timber, s * xf, 0.35 + H / 2, -d / 2 + 0.05 + i * (d - 0.1) / 3);
      B.box(0.1, rh - 0.6, 0.18, timber, s * xf, top + (rh - 0.6) / 2, 0); B.box(0.1, 0.16, d * 0.55, timber, s * xf, top + rh * 0.42, 0);
      for (const k of [-1, 1]) B.box(0.09, 0.15, h * 1.02, timber, s * (xf - 0.005), 0.35 + h * 0.5, k * d * 0.33, { rx: k * 0.95 }); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < Math.round(w / 2.6); i++) for (let f = 0; f < (two ? 2 : 1); f++) {
    const x = -w / 2 + (i + 0.5) * w / Math.round(w / 2.6); if (s === 1 && f === 0 && Math.abs(x) < 0.9) continue;
    windowAt(B, x, 0.35 + h * 0.56 + f * h * 0.9, s * d / 2, s > 0 ? 0 : Math.PI, 0.85, 1.05, shutter, s > 0);
  }
  for (const s of [-1, 1]) windowAt(B, s * w / 2, top + rh * 0.24, 0, s * Math.PI / 2, 0.7, 0.8, null, false);
  door(B, 0, 0.35, d / 2, 0, 1.15, 2.15, dc); B.box(1.7, 0.18, 0.8, STONE, 0, 0.18, d / 2 + 0.4); B.box(2.1, 0.12, 1.1, roof, 0, 2.85, d / 2 + 0.45, { rx: 0.3 });
  B.box(0.75, 2, 0.75, '#a8705a', w * 0.28, top + rh * 0.75, -d * 0.14); B.box(0.9, 0.16, 0.9, STONE, w * 0.28, top + rh * 0.75 + 1.02, -d * 0.14);
  if (sign) { B.box(0.08, 0.08, 1.1, DARK, -w / 2 + 0.6, 3, d / 2 + 0.55); B.rbox(0.9, 0.75, 0.08, 0.04, sign, -w / 2 + 0.6, 2.5, d / 2 + 0.75, { ry: Math.PI / 2 }); }
}
function barn(B) { // Scheune / Hoflager, First entlang z, Tor nach Süden
  const w = 11, d = 14, h = 4.6, rh = 3.6, red = '#9c3f2e';
  B.box(w + 0.3, 0.6, d + 0.3, STONE, 0, 0.1, 0); B.box(w, h, d, red, 0, 0.3 + h / 2, 0, { ao: 0.25 }); B.wedge(w, rh, d - 0.04, red, 0, 0.3 + h, 0);
  B.gable(w + 1.5, rh + 0.4, d + 1.4, '#5d5550', 0, 0.12 + h, 0, { t: 0.25 });
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) B.box(0.05, h, 0.04, '#83321f', -w / 2 + 0.3 + i * 0.61, 0.3 + h / 2, s * (d / 2 + 0.01));
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) B.box(0.14, h, 0.2, CREAM, s * (w / 2 + 0.02), 0.3 + h / 2, -d / 2 + 0.1 + i * (d - 0.2) / 5); }
  B.box(w + 0.1, 0.22, 0.14, CREAM, 0, 0.3 + h, d / 2 + 0.03);
  B.box(4.8, 4.1, 0.12, '#30241c', 0, 2.3, d / 2 + 0.02);
  for (const s of [-1, 1]) { B.box(2.4, 4.05, 0.14, '#b55a3e', s * 3.65, 2.3, d / 2 + 0.14); for (const k of [-1, 1]) B.box(0.16, 4.5, 0.06, CREAM, s * 3.65, 2.3, d / 2 + 0.24, { rz: k * 0.5 }); for (const y of [0.4, 2.3, 4.2]) B.box(2.4, 0.16, 0.06, CREAM, s * 3.65, y, d / 2 + 0.23); }
  B.box(5.2, 0.25, 0.3, CREAM, 0, 4.5, d / 2 + 0.1);
  B.use('w').box(1.5, 1.3, 0.1, '#5a4a3a', 0, 0.3 + h + 1.3, d / 2 + 0.03).use('m'); B.box(1.8, 0.14, 0.16, CREAM, 0, 0.3 + h + 2, d / 2 + 0.06); B.box(1.8, 0.14, 0.16, CREAM, 0, 0.3 + h + 0.6, d / 2 + 0.06);
  // Strohballen im Tor
  for (const [x, y] of [[-1.4, 0.95], [0, 0.95], [1.4, 0.95], [-0.7, 2.1], [0.7, 2.1]]) B.cyl(0.62, 0.62, 1.2, 12, '#d9b45a', x, y, d / 2 - 0.2, { rx: Math.PI / 2 });
}
function siloG(B, r = 2.1, h = 8) {
  B.cyl(r + 0.25, r + 0.35, 0.6, 20, STONE, 0, 0.2, 0); B.use('k').cyl(r, r, h, 20, '#c9ced0', 0, 0.4 + h / 2, 0); for (let i = 0; i < 7; i++) B.torus(r + 0.01, 0.04, '#9aa1a5', 0, 1 + i * (h - 1) / 6, 0, { rx: Math.PI / 2 }, 4, 20);
  B.cone(r + 0.2, 1.6, 20, '#aab1b5', 0, 0.4 + h + 0.8, 0); B.use('m').box(0.5, h, 0.08, '#6f7579', 0, h / 2 + 0.5, r + 0.1); for (let i = 0; i < 16; i++) B.box(0.5, 0.05, 0.14, '#50565a', 0, 0.8 + i * 0.5, r + 0.16);
}
function shed(B) { // Maschinenhalle, offen nach Westen
  const w = 8, d = 20, h = 4.4;
  B.box(0.2, h, d, '#8b6a4a', w / 2, h / 2, 0, { ao: 0.2 }); for (const s of [-1, 1]) B.box(w, h, 0.2, '#8b6a4a', 0, h / 2, s * d / 2, { ao: 0.2 });
  for (let i = 0; i <= 3; i++) B.box(0.32, h - 0.2, 0.32, DARK, -w / 2 + 0.2, h / 2, -d / 2 + 0.2 + i * (d - 0.4) / 3);
  for (let i = 0; i < 26; i++) B.box(0.04, h, 0.06, '#6f5238', w / 2 + 0.1, h / 2, -d / 2 + 0.4 + i * 0.77);
  B.box(w + 1.6, 0.2, d + 1, '#6c7b74', -0.2, h + 0.55, 0, { rz: -0.12 }); for (let i = 0; i < 14; i++) B.box(w + 1.6, 0.08, 0.1, '#5a6862', -0.2, h + 0.68, -d / 2 + i * d / 13, { rz: -0.12 });
  B.box(0.3, 0.35, d, DARK, -w / 2 + 0.2, h - 0.05, 0);
}
function coop(B) {
  for (const x of [-1.5, 1.5]) for (const z of [-0.9, 0.9]) B.box(0.18, 1, 0.18, DARK, x, 0.4, z);
  B.box(3.8, 2, 2.6, '#c98a45', 0, 1.8, 0, { ao: 0.2 }); B.wedge(2.6, 1.1, 3.78, '#c98a45', 0, 2.8, 0, { ry: Math.PI / 2 }); B.gable(3.4, 1.3, 4.5, '#4f7a5c', 0, 2.68, 0, { ry: Math.PI / 2, t: 0.14 });
  for (let i = 0; i < 9; i++) B.box(0.03, 2, 0.03, '#a86f33', -1.8 + i * 0.45, 1.8, 1.31); B.box(0.7, 0.9, 0.08, '#3b281c', 0.9, 1.35, 1.32); windowAt(B, -0.8, 2, 1.3, 0, 0.7, 0.6, null, false);
  B.box(0.6, 0.07, 2.1, WOOD, 0.9, 0.45, 2.2, { rx: 0.43 }); for (let i = 0; i < 5; i++) B.box(0.6, 0.05, 0.06, DARK, 0.9, 0.12 + i * 0.17, 2.95 - i * 0.37);
  B.box(1.2, 0.7, 0.6, '#a86f33', -2.4, 1.3, 0); B.box(1.3, 0.08, 0.8, '#4f7a5c', -2.4, 1.72, 0, { rz: 0.15 }); // Legenest
  B.box(1.9, 0.25, 0.45, WOOD, -1.2, 0.18, 4.2); B.box(1.7, 0.08, 0.3, '#e0b655', -1.2, 0.3, 4.2);
}
function cowshed(B) {
  const w = 7, d = 13, h = 3.4, rh = 2.6;
  B.box(w, h, d, '#e9dcc0', 0, h / 2, 0, { ao: 0.25 }); B.box(w + 0.1, 1.1, d + 0.1, '#a5735a', 0, 0.5, 0); B.wedge(w, rh, d - 0.04, '#8a6040', 0, h, 0); B.gable(w + 1.4, rh + 0.35, d + 1.2, '#a5523a', 0, h - 0.18, 0, { t: 0.22 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) windowAt(B, s * w / 2, 2.2, -4.6 + i * 3.05, s * Math.PI / 2, 1, 0.8, null, false);
  B.box(3, 2.8, 0.12, '#30241c', 0, 1.4, -d / 2 - 0.02); B.box(3.3, 0.2, 0.2, CREAM, 0, 2.9, -d / 2 - 0.05);
}
export function fence(B, x0, z0, x1, z1, { gap, col = '#a07a50', h = 1.1, collide = true, cols } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (gap && t > gap[0] - 0.001 && t < gap[1] + 0.001 && !(Math.abs(t - gap[0]) < 0.03 || Math.abs(t - gap[1]) < 0.03)) continue;
    B.box(0.14, h + 0.45, 0.14, col, x, heightAt(x, z) + h / 2 - 0.12, z, { ry: i * 1.7 });
    if (i < n && !(gap && t >= gap[0] - 0.001 && t < gap[1] - 0.001)) {
      const u = (i + 1) / n, bx = x0 + (x1 - x0) * u, bz = z0 + (z1 - z0) * u, ya = heightAt(x, z), yb = heightAt(bx, bz);
      for (const k of [0.45, 0.9]) B.tube([x, ya + h * k, z], [bx, yb + h * k, bz], 0.045, col, 4);
    }
  }
  if (!collide) return;
  const seg = (a, b) => { const mx = x0 + (x1 - x0) * (a + b) / 2, mz = z0 + (z1 - z0) * (a + b) / 2; const c = addBox(mx, mz, 0.2, L * (b - a), yaw, 1.2); cols?.push(c); };
  if (gap) { if (gap[0] > 0) seg(0, gap[0]); if (gap[1] < 1) seg(gap[1], 1); } else seg(0, 1);
}
export function lamp(B, x, z, lamps) { const y = heightAt(x, z); B.cyl(0.07, 0.1, 3.4, 6, '#2f3a35', x, y + 1.7, z); B.cyl(0.28, 0.2, 0.12, 6, '#2f3a35', x, y + 3.85, z); B.use('w').cyl(0.2, 0.14, 0.38, 6, '#e9dcb0', x, y + 3.6, z).use('m'); lamps.push([x, y + 3.6, z]); addCircle(x, z, 0.12, 3); }

export class Buildings {
  constructor(scene) {
    this.scene = scene; this.lamps = []; this.opt = {}; const R = rng(21);
    const put = (fn, x, z, yaw, w, d, h, o) => { const B = new Builder(); fn(B, o); const g = B.build(); g.position.set(x, heightAt(x, z), z); g.rotation.y = yaw; scene.add(g); g.userData.col = addBox(x, z, w, d, yaw, h); this.freeze(g); return g; };
    // Hof
    put(house, -18, -16, 0, 10, 7.4, 8, { w: 9.6, d: 7, h: 3.1, rh: 3.3, two: false, roof: '#b9573a', shutter: '#2f6a57' });
    put(barn, 9.5, -22, 0, 11.4, 14.4, 9);
    const sh = put(shed, 25, 10, 0, 0.1, 0.1, 0); sh.userData.col.on = false; addBox(29, 10, 0.6, 20.4, 0, 5); addBox(25, 0, 8, 0.5, 0, 5); addBox(25, 20, 8, 0.5, 0, 5);
    put(siloG, 18.5, -20, 0, 4.4, 4.4, 9); put(siloG, 23.3, -22, 0, 4.4, 4.4, 9);
    this.opt.silo = put((B) => { siloG(B, 3.3, 12); }, 30, -14.5, 0, 6.8, 6.8, 14);
    put(coop, -24, 9, 0, 4.2, 2.8, 4);
    this.opt.cowshed = put(cowshed, -54, 4 - 3.6, Math.PI / 2, 7.2, 13.2, 6);
    this.opt.helper = put(house, -34, -8 + 0, Math.PI / 2, 6.4, 5.4, 6, { w: 6, d: 5, h: 2.6, rh: 2.4, roof: '#5f7f8c', wall: '#f4ead6', timber: '#4d5f66', shutter: '#c56b3d' });
    // Dorf
    const V = [
      [-34, -127, 0.05, { w: 9, d: 7, two: true, roof: '#a94d35', wall: '#f3e3bf' }], [-20, -126, -0.04, { w: 8, d: 6.5, roof: '#8f4a3a', wall: '#f5ede0', shutter: '#9c4a3a', sign: '#d6b24a' }],
      [-38, -108, Math.PI + 0.05, { w: 8.5, d: 6.5, roof: '#b86442', wall: '#e9d3a8', shutter: '#4c5d8a' }], [-22, -106.5, Math.PI, { w: 7.5, d: 6.5, two: true, roof: '#97452f', wall: '#f0dfc0', timber: '#59392a' }],
      [16, -124, 0, { w: 9.5, d: 7, two: true, roof: '#a34a33', wall: '#f7ecd2', sign: '#3f6b52', door: '#2f5d4a' }], [42, -128, -0.12, { w: 8.5, d: 6.5, roof: '#b25c3d', wall: '#efd9b4', shutter: '#6a4a7a' }],
      [48, -114, -Math.PI / 2, { w: 8, d: 6.5, two: true, roof: '#8d4532', wall: '#f3e6cb' }],
    ];
    for (const [x, z, y, o] of V) put(house, x, z, y, o.w + 0.4, o.d + 0.6, 9, o);
    put((B) => this.church(B), -6, -138, 0, 8, 15, 14);
    put((B) => this.market(B), 25, -97.2, Math.PI, 14, 7, 7);
    this.shopSign(25, -97.2); this.mill(scene); this.props(R);
    for (const k in this.opt) this.setBuilt(k, false);
  }
  shopSign(x, z) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 116; const c = cv.getContext('2d'); c.fillStyle = '#23503d'; c.fillRect(0, 0, 1024, 116); c.fillStyle = '#f2dfa8'; c.font = '800 84px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.fillText('Landhandel im Tal', 512, 88);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.657), new THREE.MeshLambertMaterial({ map: t })); m.position.set(x, heightAt(x, z) + 4.75, z - 4.2); m.rotation.y = Math.PI; this.scene.add(m);
  }
  freeze(g) { g.updateMatrixWorld(true); g.matrixAutoUpdate = false; g.traverse((o) => { o.matrixAutoUpdate = false; if (o.material === MATS.m) o.material = snowM; }); }
  setBuilt(k, v) { const g = this.opt[k]; g.visible = v; for (const c of g.userData.cols || [g.userData.col]) c.on = v; if (k === 'cowshed' && this.pastureFence) this.pastureFence.visible = true; if (this.plots?.[k]) this.plots[k].visible = !v; }
  church(B) {
    B.box(7, 5, 11, '#f0e6d2', 0, 2.5, -1.5, { ao: 0.25 }); B.wedge(7, 3.8, 10.96, '#f0e6d2', 0, 5, -1.5); B.gable(8.2, 4.1, 12, '#8c4a38', 0, 4.8, -1.5, { t: 0.25 });
    B.box(3.8, 10, 3.8, '#e9dcc4', 0, 5, 5, { ao: 0.2 }); B.box(4.1, 0.3, 4.1, STONE, 0, 10, 5); B.add(new THREE.ConeGeometry(3, 5.4, 4), '#7c4132', 0, 12.8, 5, { ry: Math.PI / 4 }); B.use('k').ball(0.25, '#e2b53a', 0, 15.7, 5).box(0.09, 1, 0.09, '#e2b53a', 0, 16.3, 5).use('m');
    door(B, 0, 0, 6.9, 0, 1.6, 2.7, '#6b3a28', STONE); for (const s of [-1, 1]) { B.cyl(0.95, 0.95, 0.12, 20, '#fbf6ea', 0, 8.4, 5 + s * 1.93, { rx: Math.PI / 2 }); B.box(0.08, 0.7, 0.05, DARK, 0, 8.65, 5 + s * 2.02); B.box(0.5, 0.08, 0.05, DARK, 0.2, 8.4, 5 + s * 2.02); for (let i = 0; i < 3; i++) windowAt(B, s * 3.5, 2.8, -5 + i * 3.4, s * Math.PI / 2, 0.9, 2, null, false); }
  }
  market(B) { // Landhandel: offene Halle, Front nach Süden (lokal +z)
    const w = 13, d = 6.5;
    B.box(w, 4, 3.2, '#efe2c4', 0, 2, -1.6, { ao: 0.25 }); B.wedge(d + 0.2, 2.2, w - 0.1, '#5f7d5c', 0, 4.1, 0, { ry: Math.PI / 2 }); B.gable(d + 1.6, 2.5, w + 1.2, '#3f6b52', 0, 4, 0, { ry: Math.PI / 2, t: 0.24 });
    for (let i = 0; i < 5; i++) B.box(0.26, 4, 0.26, WOOD, -w / 2 + 0.3 + i * (w - 0.6) / 4, 2, 3.1); B.box(w, 0.3, 0.3, WOOD, 0, 3.9, 3.1); B.box(w, 0.12, 3.2, '#b49a78', 0, 0.06, 1.6);
    B.rbox(6.4, 1.1, 0.14, 0.05, '#23503d', 0, 4.75, 4.1); B.rbox(6.1, 0.85, 0.16, 0.04, '#f2dfa8', 0, 4.75, 4.1); B.rbox(5.9, 0.66, 0.18, 0.04, '#23503d', 0, 4.75, 4.1);
    door(B, -3.6, 0.1, 0, 0, 1.3, 2.4, '#8a4a32'); windowAt(B, 1, 2.2, 0, 0, 1.6, 1.2, null, false); windowAt(B, 4, 2.2, 0, 0, 1.6, 1.2, null, false);
    const cs = ['#d8412f', '#e8a92c', '#7fa53a', '#c69a62', '#e07b2f'];
    for (let i = 0; i < 6; i++) { const x = -0.6 + (i % 3) * 1.5, z = i < 3 ? 1.1 : 2.1, y = i < 3 ? 0.75 : 0.4; B.box(1.2, 0.5, 0.8, WOOD, x, y, z); for (let k = 0; k < 9; k++) B.ball(0.14, cs[(i + (k % 5 === 0 ? 1 : 0)) % 5], x - 0.4 + (k % 3) * 0.4, y + 0.28, z - 0.25 + ((k / 3) | 0) * 0.25, {}, 5, 4); }
    for (const [x, z] of [[4.6, 1.6], [5.4, 2.2], [5.2, 1.1]]) { B.rbox(0.75, 1, 0.55, 0.2, '#d9c49a', x, 0.6, z, { ry: x }); }
  }
  mill(scene) {
    const { x, z } = SPOTS.millHill, y = heightAt(x, z), B = new Builder();
    B.cyl(3.9, 4.5, 1.2, 16, STONE, 0, 0.3, 0); B.cyl(2.5, 3.9, 9, 16, '#f2e8d4', 0, 5.2, 0, { ao: 0.2 }); B.cyl(2.75, 2.75, 0.3, 16, WOOD, 0, 9.7, 0); B.add(new THREE.SphereGeometry(2.7, 16, 8, 0, 6.3, 0, 1.6), '#7d4a35', 0, 9.8, 0, { sy: 1.1 });
    B.cyl(5, 5, 0.18, 16, WOOD, 0, 3, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; B.box(0.09, 1, 0.09, WOOD, Math.cos(a) * 4.9, 3.5, Math.sin(a) * 4.9); const b = (i + 1) / 16 * 6.283; B.tube([Math.cos(a) * 4.9, 3.95, Math.sin(a) * 4.9], [Math.cos(b) * 4.9, 3.95, Math.sin(b) * 4.9], 0.05, WOOD, 4); }
    door(B, 0, 0.6, 4.05, 0, 1.4, 2.1, '#3f6b52'); windowAt(B, 0, 5.6, 3.2, 0, 0.8, 1, null, false); windowAt(B, 0, 8, 2.75, 0, 0.6, 0.8, null, false);
    B.cyl(0.22, 0.22, 2.4, 8, DARK, 0, 10.2, 2.6, { rx: Math.PI / 2 }); for (const [a, b] of [[2.8, 3.6], [3.5, 3.2], [3.1, 4.2]]) B.rbox(0.7, 0.9, 0.5, 0.18, '#e4d6b4', a, 0.45, b, { ry: a * 3 });
    const g = B.build(); g.position.set(x, y, z); g.rotation.y = 0.75; scene.add(g); this.freeze(g); addCircle(x, z, 4.6, 12);
    const S = new Builder();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (u, v) => [u * c - v * s, u * s + v * c]; const bar = (u0, v0, u1, v1, r, col) => { const p = P(u0, v0), q = P(u1, v1); S.tube([p[0], p[1], 0], [q[0], q[1], 0], r, col, 4); };
      bar(0, 0, 0, 6.6, 0.1, DARK); bar(1.15, 1.3, 1.15, 6.5, 0.04, WOOD); for (let k = 0; k < 9; k++) bar(0, 1.4 + k * 0.63, 1.15, 1.4 + k * 0.63, 0.03, WOOD);
      const [cx, cy] = P(0.6, 3.9); S.box(1.0, 4.9, 0.03, '#f4ecd8', cx, cy, -0.03, { rz: a }); }
    S.ball(0.4, DARK, 0, 0, 0.1);
    const sg = S.build(); const sp = (this.sails = new THREE.Group()); sp.add(sg); g.add(sp); sp.position.set(0, 10.2, 3.8); sp.matrixAutoUpdate = true; g.userData.k = 1; this.millG = g;
  }
  props(R) {
    const B = new Builder(), P = PASTURE, C = COOP_PEN; B.use('m');
    fence(B, P.x0, P.z0, P.x1, P.z0); fence(B, P.x1, P.z0, P.x1, P.z1); fence(B, P.x1, P.z1, P.x0, P.z1); fence(B, P.x0, P.z1, P.x0, P.z0);
    const cc = '#c9a877'; fence(B, C.x0, C.z0, C.x1, C.z0, { col: cc, h: 0.9 }); fence(B, C.x1, C.z0, C.x1, C.z1, { col: cc, h: 0.9 }); fence(B, C.x1, C.z1, C.x0, C.z1, { col: cc, h: 0.9 }); fence(B, C.x0, C.z1, C.x0, C.z0, { col: cc, h: 0.9 });
    // Hofzaun mit Torpfosten
    fence(B, -33, -26, -4, -26, { col: '#efe6d2', h: 1 }); fence(B, 16, -29.5, 32, -29.5, { col: '#efe6d2', h: 1, collide: true });
    for (const s of [-1, 1]) { B.box(0.6, 2, 0.6, STONE, s * 4 - (s > 0 ? 0 : 0), 1, -32); B.ball(0.35, STONE, s * 4, 2.2, -32); addCircle(s * 4, -32, 0.45, 2); }
    for (const [x, z] of [[-6, -9], [17, -12], [-12, 14], [14, 24], [-8, -106], [14, -115], [34, -106], [-16, -119], [-32, -115], [4, -128], [40, -119]]) lamp(B, x, z, this.lamps);
    // Brunnen auf dem Dorfplatz
    const by = heightAt(8, -118); B.cyl(1.5, 1.6, 0.8, 14, STONE, 8, by + 0.4, -118.5); B.cyl(1.25, 1.25, 0.06, 14, '#4d8f93', 8, by + 0.78, -118.5); B.cyl(0.16, 0.22, 1.7, 8, STONE, 8, by + 1, -118.5); B.ball(0.3, STONE, 8, by + 1.95, -118.5); addCircle(8, -118.5, 1.7, 1);
    // Aufträge-Brett
    const bx = SPOTS.board.x - 1, bz = -103.6, y0 = heightAt(bx, bz); for (const s of [-1, 1]) B.box(0.14, 2.3, 0.14, WOOD, bx + s * 1, y0 + 1.1, bz); B.box(2.2, 1.3, 0.08, '#c69a62', bx, y0 + 1.6, bz); B.gable(0.8, 0.35, 2.6, '#8f4a3a', bx, y0 + 2.3, bz, { ry: Math.PI / 2, t: 0.08 });
    for (const [a, b, r] of [[-0.6, 1.8, 0.05], [0.1, 1.65, -0.08], [0.65, 1.85, 0.1], [-0.35, 1.3, -0.05], [0.5, 1.3, 0.06]]) B.box(0.42, 0.45, 0.02, '#fbf4e2', bx + a, y0 + b, bz - 0.06, { rz: r }); addBox(bx, bz, 2.4, 0.3, 0, 2);
    // Marktstände und Kisten
    for (const [x, z, c, yaw] of [[-6, -108.6, '#d8412f', 0.1], [-13, -109.5, '#e8a92c', -0.08]]) { const y = heightAt(x, z); for (const a of [-1.2, 1.2]) for (const b of [-0.8, 0.8]) B.box(0.09, 2.3, 0.09, WOOD, x + a, y + 1.15, z + b); B.box(2.5, 0.12, 1.3, WOOD, x, y + 0.9, z); for (let i = 0; i < 6; i++) B.box(0.5, 0.06, 2.2, i % 2 ? '#f6efe0' : c, x - 1.25 + i * 0.5, y + 2.4, z, { rx: 0.18 }); for (let i = 0; i < 12; i++) B.ball(0.13, R.pick(['#d8412f', '#7fa53a', '#e8a92c', '#c69a62']), x - 1 + (i % 6) * 0.4, y + 1.05, z - 0.3 + ((i / 6) | 0) * 0.5, {}, 5, 4); addBox(x, z, 2.6, 1.8, 0, 2); }
    // Hof-Deko: Ballen, Holzstapel, Bank, Fässer, Milchkannen
    for (const [x, z, r] of [[-8.5, -24, 0], [-7.1, -24.4, 0.4], [16.8, -14.2, 1], [-29, 27, 0.3], [-27.4, 27.6, 1.2]]) { const y = heightAt(x, z); B.cyl(0.75, 0.75, 1.3, 14, '#d9b45a', x, y + 0.72, z, { rx: Math.PI / 2, ry: r }); B.cyl(0.35, 0.35, 1.32, 10, '#c39a45', x, y + 0.72, z, { rx: Math.PI / 2, ry: r }); addCircle(x, z, 0.8, 1.5); }
    for (let i = 0; i < 18; i++) B.cyl(0.13, 0.13, 1.4, 7, i % 3 ? '#8f6a45' : '#a37c52', -25.5 + (i % 6) * 0.28 + ((i / 6) | 0) * 0.14, 0.15 + ((i / 6) | 0) * 0.24, -15, { rx: Math.PI / 2 });
    B.box(1.8, 0.1, 0.5, WOOD, -21.5, 0.5, -11.9); B.box(1.8, 0.5, 0.08, WOOD, -21.5, 0.85, -12.15); for (const s of [-1, 1]) B.box(0.1, 0.5, 0.45, DARK, -21.5 + s * 0.75, 0.25, -11.9);
    for (const [x, z] of [[-12.4, -13], [-11.8, -12.4]]) { B.cyl(0.32, 0.32, 0.9, 10, '#7b5334', x, 0.45, z); B.torus(0.33, 0.025, '#4a4a48', x, 0.25, z, { rx: Math.PI / 2 }, 4, 12); B.torus(0.33, 0.025, '#4a4a48', x, 0.65, z, { rx: Math.PI / 2 }, 4, 12); addCircle(x, z, 0.35, 1); }
    { const x = SPOTS.cows.x - 1.2, z = SPOTS.cows.z - 1.4, y = heightAt(x, z); B.use('k'); for (let i = 0; i < 3; i++) { B.cyl(0.2, 0.22, 0.55, 10, '#c4c9cb', x + i * 0.55, y + 0.3, z); B.cyl(0.12, 0.2, 0.2, 10, '#c4c9cb', x + i * 0.55, y + 0.67, z); B.cyl(0.14, 0.14, 0.07, 10, '#9ea5a8', x + i * 0.55, y + 0.8, z); } B.use('m'); }
    { const x = PASTURE.x1 - 1.6, z = 15, y = heightAt(x, z); B.box(0.9, 0.5, 4, WOOD, x, y + 0.3, z); B.box(0.7, 0.1, 3.8, '#dfb955', x, y + 0.55, z); }
    // Rosenbeete am Haus
    const RB = rng(6); for (let i = 0; i < 7; i++) { const x = -22.6 + i * 1.5; if (Math.abs(x + 18) < 1.4) continue; B.box(1.3, 0.18, 0.7, '#5a3a26', x, 0.08, -11.95 - 0.1); blob(B, RB, 0.36, '#4f7f2c', x, 0.38, -12.05, 1, 0.8); leafCards(B, RB, 16, 0.38, ['#e0526e', '#f3d35a', '#f6efe4', '#6a9836'], x, 0.4, -12.05, 0.12, 0.8); }
    const g = B.build(); this.scene.add(g); this.freeze(g);
    // Feldschilder und Eckpfosten
    this.signs = FIELDS.map((f) => {
      const S = new Builder(); for (const [x, z] of [[f.x0, f.z0], [f.x1, f.z0], [f.x0, f.z1], [f.x1, f.z1]]) { const y = heightAt(x, z); S.box(0.14, 1, 0.14, '#f2ead8', x, y + 0.4, z); S.box(0.15, 0.2, 0.15, '#c8402f', x, y + 0.75, z); }
      const gg = S.build(); this.scene.add(gg); this.freeze(gg);
      const sx = Math.min(f.x1 - 3, Math.max(f.x0 + 3, 0)), near = f.z0 > 0, sz = near ? f.z0 - 0.9 : f.z1 + 0.9, y = heightAt(sx, sz), T = new Builder(); T.box(0.12, 1.7, 0.12, WOOD, 0, 0.8, 0); T.rbox(1.7, 0.8, 0.09, 0.04, WOOD, 0, 1.55, 0.05); const tg = T.build(); tg.position.set(sx, y, sz); tg.rotation.y = near ? Math.PI : 0;
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.72), new THREE.MeshLambertMaterial({ map: tx })); pl.position.set(0, 1.55, 0.105); tg.add(pl); this.scene.add(tg); return { cv, tx, f };
    });
    // Bauplätze für kaufbare Gebäude
    this.plots = {}; for (const [k, x, z] of [['silo', 30, -14.5], ['cowshed', -54, 0.4], ['helper', -34, -8], ['sheepfold', -83, -15], ['pigsty', 40.5, 12]]) { const S = new Builder(), y = heightAt(x, z); for (const [a, b] of [[-2.6, -2.2], [2.6, -2.2], [-2.6, 2.2], [2.6, 2.2]]) { const yy = heightAt(x + a, z + b); S.box(0.1, 0.8, 0.1, WOOD, x + a, yy + 0.3, z + b); } for (const s of [-1, 1]) S.tube([x - 2.6, y + 0.6, z + s * 2.2], [x + 2.6, y + 0.6, z + s * 2.2], 0.02, '#e8c34a', 4); S.box(2.2, 0.4, 0.9, WOOD, x, y + 0.2, z, { ry: 0.3 }); S.box(2.2, 0.3, 0.9, '#a37c52', x + 0.2, y + 0.55, z, { ry: 0.5 }); const pg = S.build(); this.scene.add(pg); this.freeze(pg); this.plots[k] = pg; }
  }
  drawSigns(fields) {
    this.signs.forEach((s, i) => { const c = s.cv.getContext('2d'), own = fields[i].owned; c.fillStyle = own ? '#23503d' : '#f2dfa8'; c.fillRect(0, 0, 256, 128); c.strokeStyle = own ? '#f2dfa8' : '#23503d'; c.lineWidth = 6; c.strokeRect(9, 9, 238, 110); c.fillStyle = c.strokeStyle; c.textAlign = 'center'; c.font = '800 34px "Baloo 2", sans-serif'; c.fillText(s.f.name, 128, 58, 220); c.font = '700 27px "Baloo 2", sans-serif'; c.fillText(own ? 'Feld ' + (i + 1) : s.f.price.toLocaleString('de-DE') + ' €', 128, 97, 220); s.tx.needsUpdate = true; });
  }
  update(dt, wind) { this.sails.rotation.z -= dt * (0.35 + wind * 0.45); }
}
