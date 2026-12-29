// Fahrzeuge, Geräte, Figuren und Tiere (vorne = +z, Ursprung = Boden unter der festen Achse)
import * as THREE from '../vendor/three.min.js';
import { Builder } from './geo.js';

const BLK = '#1f2123', GREY = '#4b4f52', STEEL = '#aeb4b6', RUB = '#232425';

function wheel(r, w, rim, lugs = 18, hub = '#d8d2c4') {
  const B = new Builder(), pts = [[r * 0.58, -w / 2], [r * 0.84, -w / 2], [r * 0.95, -w * 0.42], [r * 0.97, -w * 0.2], [r * 0.97, w * 0.2], [r * 0.95, w * 0.42], [r * 0.84, w / 2], [r * 0.58, w / 2]].map((p) => new THREE.Vector2(...p));
  B.add(new THREE.LatheGeometry(pts, 24), RUB, 0, 0, 0, { rz: Math.PI / 2 });
  for (let i = 0; i < lugs; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / lugs * 6.2832; B.box(w * 0.54, r * 0.075, r * 0.1, '#2b2c2d', s * w * 0.23, Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97, { rx: a, ry: s * 0.5, order: 'XYZ' }); }
  B.use('p').cyl(r * 0.6, r * 0.6, w * 0.7, 20, rim, 0, 0, 0, { rz: Math.PI / 2 }); B.cyl(r * 0.44, r * 0.52, w * 0.78, 18, rim, 0, 0, 0, { rz: Math.PI / 2 });
  B.cyl(r * 0.17, r * 0.17, w * 0.95, 10, hub, 0, 0, 0, { rz: Math.PI / 2 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i * 1.047; B.cyl(0.022, 0.022, 0.05, 5, STEEL, s * w * 0.4, Math.cos(a) * r * 0.31, Math.sin(a) * r * 0.31, { rz: Math.PI / 2 }); }
  const g = B.build(); return g;
}
function addWheels(M, list) { // [x,z,r,w,rim,steer]
  M.wheels = list.map(([x, z, r, w, rim, steer, lugs]) => { const piv = new THREE.Group(), spin = new THREE.Group(), g = wheel(r, w, rim, lugs); spin.add(g); piv.add(spin); piv.position.set(x, r, z); M.root.add(piv); return { piv, spin, x, z, r, w, steer }; });
}
function seatWheel(B, y, z, col) { // Lenkrad + Säule separat, damit es sich dreht
  B.rbox(0.52, 0.16, 0.5, 0.07, col, 0, y, z); B.rbox(0.5, 0.55, 0.14, 0.06, col, 0, y + 0.32, z - 0.27, { rx: -0.12 });
}
function steeringWheel(M, y, z) { const B = new Builder(); B.torus(0.21, 0.022, BLK, 0, 0, 0, {}, 6, 20); for (let i = 0; i < 3; i++) B.box(0.03, 0.2, 0.015, GREY, Math.sin(i * 2.09) * 0.1, Math.cos(i * 2.09) * 0.1, 0, { rz: -i * 2.09 }); B.cyl(0.04, 0.04, 0.03, 8, GREY, 0, 0, 0, { rx: Math.PI / 2 }); const h = new THREE.Group(); h.position.set(0, y, z); h.rotation.x = 0.85; const g = B.build(false); h.add(g); M.body.add(h); M.steerWheel = g; }
const newModel = () => { const M = { root: new THREE.Group(), body: new THREE.Group() }; M.root.add(M.body); return M; };

function tractorOld(C = '#3f8f8b', C2 = '#2f6f70') { // Brummel B28: rundliche Haube, offener Sitz
  const M = newModel(), B = new Builder(), R = '#c9502f', L = 2.15;
  B.use('m').rbox(0.5, 0.42, 2.7, 0.08, '#3c3f3e', 0, 0.78, 0.95); B.box(1.35, 0.16, 0.2, '#35383a', 0, 0.52, L); B.cyl(0.13, 0.13, 1.5, 8, '#35383a', 0, 0.68, 0, { rz: Math.PI / 2 }); B.rbox(0.62, 0.55, 0.7, 0.12, '#45484a', 0, 0.8, 0.05);
  B.use('p').rbox(0.74, 0.62, 1.75, 0.24, C, 0, 1.18, 1.42); B.cyl(0.35, 0.35, 0.16, 18, C2, 0, 1.17, 2.27, { rx: Math.PI / 2, sy: 1 }); B.rbox(0.66, 0.78, 0.2, 0.09, C, 0, 1.1, 2.26);
  B.box(0.06, 0.05, 1.7, '#e8dfc6', 0.375, 1.3, 1.42); B.box(0.06, 0.05, 1.7, '#e8dfc6', -0.375, 1.3, 1.42);
  B.use('m'); for (let i = 0; i < 6; i++) B.box(0.46, 0.035, 0.04, '#23302f', 0, 0.84 + i * 0.1, 2.37); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) B.box(0.02, 0.16, 0.07, '#23403f', s * 0.375, 1.06, 1.1 + i * 0.16); B.rbox(0.09, 0.32, 0.72, 0.03, '#55585a', s * 0.33, 0.86, 1.35); }
  // Kotflügel
  B.use('p'); fender(B, C, 0.79, 0.74, 0, 0.84, 0.42, 0.14, 0.9); for (const s of [-1, 1]) B.extrude([[-0.82, 0.86], [-0.6, 1.33], [0, 1.57], [0.6, 1.33], [0.82, 0.86]], 0.05, C2, s * 0.56, 0, 0);
  B.use('m').box(1.1, 0.06, 0.75, '#3a3d3e', 0, 0.98, 0.42); seatWheel(B, 1.25, -0.12, '#7b4a2c'); B.rbox(0.6, 0.42, 0.2, 0.08, C2, 0, 1.42, 0.62); B.cyl(0.03, 0.03, 0.6, 6, BLK, 0, 1.6, 0.52, { rx: 0.7 });
  for (let i = 0; i < 3; i++) B.cyl(0.055, 0.055, 0.02, 12, ['#efe8d6', '#efe8d6', '#c8402f'][i], -0.15 + i * 0.15, 1.52, 0.515, { rx: Math.PI / 2 });
  B.tube([0.3, 1.2, 0.35], [0.33, 1.42, 0.3], 0.018, BLK); B.ball(0.035, '#c8402f', 0.33, 1.44, 0.3, {}, 6, 5);
  B.use('k').cyl(0.055, 0.055, 0.95, 10, '#777b7c', 0.24, 1.85, 1.75); B.cyl(0.075, 0.075, 0.45, 10, '#8b8f90', 0.24, 1.75, 1.75); B.use('m').cyl(0.09, 0.09, 0.02, 8, BLK, 0.24, 2.34, 1.72, { rx: 0.5 });
  for (const s of [-1, 1]) { B.use('p').cyl(0.13, 0.09, 0.14, 12, C2, s * 0.5, 1.35, 2.12, { rx: Math.PI / 2 }); B.use('l').cyl(0.115, 0.115, 0.03, 12, '#fff3d2', s * 0.5, 1.35, 2.2, { rx: Math.PI / 2 }); B.use('m').tube([s * 0.34, 1.3, 2.1], [s * 0.45, 1.34, 2.1], 0.02, BLK); B.box(0.12, 0.08, 0.04, '#d23a28', s * 0.79, 1.36, -0.66); }
  // Überrollbügel mit Sonnendach
  for (const s of [-1, 1]) { B.tube([s * 0.5, 1.0, -0.55], [s * 0.5, 2.55, -0.45], 0.035, '#3a3d3e'); B.tube([s * 0.5, 2.55, -0.45], [s * 0.5, 2.5, 0.65], 0.03, '#3a3d3e'); B.tube([s * 0.5, 2.5, 0.65], [s * 0.36, 1.4, 0.75], 0.025, '#3a3d3e'); } B.use('p').rbox(1.35, 0.07, 1.55, 0.03, '#e6d9b8', 0, 2.6, 0.08);
  B.use('m').box(0.1, 0.12, 0.4, GREY, 0, 0.55, -0.6); for (const s of [-1, 1]) B.tube([s * 0.3, 0.55, -0.3], [s * 0.34, 0.5, -0.95], 0.04, GREY); // Dreipunkt
  B.box(0.34, 0.24, 0.26, '#6b4a30', -0.43, 1.12, 0.78); // Werkzeugkiste
  M.body.add(B.build()); steeringWheel(M, 1.72, 0.4); addWheels(M, [[0.78, 0, 0.72, 0.36, R, 0, 16], [-0.78, 0, 0.72, 0.36, R, 0, 16], [0.66, L, 0.42, 0.2, R, 1, 12], [-0.66, L, 0.42, 0.2, R, 1, 12]]);
  return Object.assign(M, { eye: [0, 2.08, -0.05], look: 0.12, exhaust: [0.24, 2.4, 1.72], hitch: [0, 0.5, -0.95], lamp: [0, 1.4, 2.3], seat: [0, 1.0, -0.12], len: 3, circles: [[0.1, 1.05], [1.9, 0.85]], cam: 7.5, openCab: true, tw: [0.78, 0.36] });
}
function cabin(B, C, { w = 1.5, h = 1.45, d = 1.45, y = 1.5, z = 0.1, roof = '#efe7d3', post = '#26292a' }) {
  const hw = w / 2, hd = d / 2, T = 0.86;
  B.use('m'); for (const s of [-1, 1]) { B.tube([s * hw, y, z + hd], [s * hw * T, y + h, z + hd * 0.72], 0.045, post, 6); B.tube([s * hw, y, z - hd], [s * hw * T, y + h, z - hd * 0.95], 0.05, post, 6); B.tube([s * hw * 1.0, y, z - hd * 0.25], [s * hw * T, y + h, z - hd * 0.2], 0.03, post, 6); B.box(0.07, 0.07, d, post, s * hw, y, z); }
  B.box(w, 0.07, 0.07, post, 0, y, z + hd); B.box(w, 0.07, 0.07, post, 0, y, z - hd);
  B.use('p').rbox(w * 1.02, 0.2, d * 1.08, 0.09, roof, 0, y + h + 0.08, z - 0.04); B.use('m').box(w * 0.8, 0.03, d * 0.85, '#8d8778', 0, y + h - 0.035, z - 0.03);
  B.use('g'); const q = (a, b, c, dd) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...dd], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); B.add(g, '#a9cfd2', 0, 0, 0); };
  q([-hw, y, z + hd], [hw, y, z + hd], [hw * T, y + h, z + hd * 0.72], [-hw * T, y + h, z + hd * 0.72]); q([hw, y, z - hd], [-hw, y, z - hd], [-hw * T, y + h, z - hd * 0.95], [hw * T, y + h, z - hd * 0.95]);
  for (const s of [-1, 1]) q([s * hw, y, z + hd], [s * hw, y, z - hd], [s * hw * T, y + h, z - hd * 0.95], [s * hw * T, y + h, z + hd * 0.72]);
  B.use('m'); for (const s of [-1, 1]) { B.tube([s * hw * 0.95, y + h * 0.75, z + hd * 0.75], [s * (hw + 0.38), y + h * 0.72, z + hd * 0.95], 0.02, post, 5); B.rbox(0.2, 0.36, 0.05, 0.02, post, s * (hw + 0.42), y + h * 0.62, z + hd * 0.95); B.use('k').box(0.16, 0.3, 0.01, '#cfdde0', s * (hw + 0.42), y + h * 0.62, z + hd * 0.95 - 0.032).use('m'); }
}
function dash(B, y, z, C) { B.use('m').rbox(0.72, 0.3, 0.24, 0.07, '#2c2f30', 0, y, z); B.rbox(0.5, 0.16, 0.03, 0.01, '#16302c', 0, y + 0.07, z - 0.125); for (let i = 0; i < 4; i++) B.box(0.07, 0.07, 0.01, ['#9fd37a', '#ffd15c', '#ff8a5c', '#9fd37a'][i], -0.16 + i * 0.105, y + 0.07, z - 0.145); B.rbox(0.14, 0.42, 0.7, 0.05, '#34373a', -0.45, y - 0.12, z - 0.62); B.tube([-0.45, y + 0.05, z - 0.4], [-0.45, y + 0.24, z - 0.35], 0.018, BLK); B.ball(0.04, C, -0.45, y + 0.26, z - 0.35, {}, 6, 5); }
function fender(B, C, x, y, z, r, w, a0 = 0.1, a1 = 0.95) { for (const s of [-1, 1]) { const pts = [], n = 10; for (let i = 0; i <= n; i++) { const a = Math.PI * (a0 + (a1 - a0) * i / n); pts.push([z + Math.cos(a) * r, y + Math.sin(a) * r]); } for (let i = n; i >= 0; i--) { const a = Math.PI * (a0 + (a1 - a0) * i / n); pts.push([z + Math.cos(a) * (r - 0.06), y + Math.sin(a) * (r - 0.06)]); } B.extrude(pts, w, C, s * x, 0, 0); } }
function tractorMid(C = '#b9382c', C2 = '#7d2a26') { // Kornfried K95
  const M = newModel(), B = new Builder(), W = '#efe7d3', L = 2.55;
  B.use('m').rbox(0.6, 0.5, 3.1, 0.08, '#35383a', 0, 0.92, 1.15); B.box(1.5, 0.2, 0.26, '#35383a', 0, 0.66, L); B.cyl(0.17, 0.17, 1.7, 8, '#35383a', 0, 0.9, 0, { rz: Math.PI / 2 }); B.rbox(0.8, 0.7, 0.9, 0.1, '#404446', 0, 1, 0);
  B.use('p').rbox(0.92, 0.74, 2.0, 0.16, C, 0, 1.52, 1.95, { taper: [0.9, 1] }); B.rbox(0.86, 0.6, 0.26, 0.1, C2, 0, 1.44, 2.93); B.box(0.95, 0.09, 1.7, W, 0, 1.5, 1.95); B.rbox(0.5, 0.34, 0.35, 0.05, '#2f3234', 0, 0.95, 3.0);
  B.use('m'); B.rbox(0.62, 0.42, 0.08, 0.04, '#1d1f20', 0, 1.42, 3.05); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.box(0.03, 0.2, 0.09, '#2a1715', s * 0.455, 1.36, 1.5 + i * 0.17);
  for (const s of [-1, 1]) { B.use('l').rbox(0.2, 0.13, 0.06, 0.03, '#fff3d2', s * 0.27, 1.7, 3.04); B.use('m').box(0.2, 0.1, 0.05, '#d23a28', s * 0.95, 1.72, -0.78); }
  B.use('p'); fender(B, C, 0.93, 0.92, 0, 0.99, 0.5, 0.12, 0.92); fender(B, '#2c2f30', 0.86, 0.6, L, 0.68, 0.32, 0.25, 0.85);
  B.use('m').box(1.35, 0.08, 1.35, '#3a3d3e', 0, 1.24, 0.15); B.box(1.3, 0.4, 0.08, C2, 0, 1.44, -0.62); for (const s of [-1, 1]) { B.box(0.28, 0.05, 0.4, GREY, s * 0.78, 0.62, 0.95); B.box(0.28, 0.05, 0.4, GREY, s * 0.78, 0.92, 0.95); }
  cabin(B, C, { w: 1.45, h: 1.35, d: 1.5, y: 1.52, z: 0.16, roof: W }); seatWheel(B, 1.62, -0.12, '#3b3f42'); dash(B, 1.78, 0.75, C); B.cyl(0.035, 0.035, 0.45, 6, BLK, 0, 1.78, 0.62, { rx: 0.7 });
  B.use('k').cyl(0.065, 0.065, 1.35, 10, '#83888a', -0.52, 2.35, 1.05); B.cyl(0.09, 0.09, 0.7, 10, '#6d7274', -0.52, 2.2, 1.05); B.use('b').cyl(0.08, 0.09, 0.14, 10, '#ffad33', 0.5, 3.12, -0.4);
  B.use('m').box(0.12, 0.14, 0.5, GREY, 0, 0.62, -0.75); for (const s of [-1, 1]) B.tube([s * 0.36, 0.7, -0.4], [s * 0.38, 0.55, -1.15], 0.05, GREY);
  M.body.add(B.build()); steeringWheel(M, 1.98, 0.5); addWheels(M, [[0.93, 0, 0.9, 0.46, W, 0, 20], [-0.93, 0, 0.9, 0.46, W, 0, 20], [0.84, L, 0.6, 0.34, W, 1, 16], [-0.84, L, 0.6, 0.34, W, 1, 16]]);
  return Object.assign(M, { eye: [0, 2.42, -0.02], look: 0.14, exhaust: [-0.52, 3.05, 1.05], hitch: [0, 0.55, -1.15], lamp: [0, 1.7, 3.1], seat: [0, 1.4, -0.12], len: 3.8, circles: [[0.1, 1.25], [2.3, 1.05]], cam: 8.8, tw: [0.93, 0.46] });
}
function tractorBig(C = '#26436e', C2 = '#182c4a') { // Talwerk Titan 240
  const M = newModel(), B = new Builder(), O = '#ef8f2c', L = 2.95;
  B.use('m').rbox(0.8, 0.62, 3.8, 0.08, '#2f3234', 0, 1.1, 1.4); B.box(1.9, 0.26, 0.34, '#2f3234', 0, 0.85, L); B.cyl(0.22, 0.22, 2, 8, '#2f3234', 0, 1.08, 0, { rz: Math.PI / 2 }); B.rbox(1, 0.9, 1.1, 0.1, '#3a3e40', 0, 1.2, 0);
  B.use('p').rbox(1.12, 0.95, 2.45, 0.2, C, 0, 1.95, 2.35, { taper: [0.82, 1], shear: -0.12 }); B.rbox(1.06, 0.8, 0.3, 0.12, C2, 0, 1.84, 3.52); B.box(1.15, 0.12, 2.1, O, 0, 1.78, 2.3); B.rbox(1.1, 0.42, 0.7, 0.08, '#33373a', 0, 1.0, 3.75); for (let i = 0; i < 5; i++) B.rbox(0.16, 0.5, 0.42, 0.04, O, -0.36 + i * 0.18, 1.0, 3.98);
  B.use('m').rbox(0.8, 0.6, 0.08, 0.04, '#111314', 0, 1.8, 3.65); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) B.box(0.03, 0.3, 0.12, '#0f1c30', s * 0.545, 1.72, 1.65 + i * 0.22);
  for (const s of [-1, 1]) { B.use('l').box(0.28, 0.09, 0.06, '#fff3d2', s * 0.33, 2.14, 3.64, { rz: s * 0.2 }); B.rbox(0.2, 0.12, 0.08, 0.03, '#fff3d2', s * 0.55, 3.62, 1.0); B.use('m').box(0.26, 0.12, 0.05, '#d23a28', s * 1.15, 2.1, -0.95); }
  B.use('p'); fender(B, C, 1.13, 1.1, 0, 1.18, 0.62, 0.12, 0.92); fender(B, '#26292b', 1.06, 0.78, L, 0.87, 0.44, 0.25, 0.85);
  B.use('m').box(1.6, 0.1, 1.55, '#34373a', 0, 1.55, 0.15); B.box(1.55, 0.5, 0.08, C2, 0, 1.8, -0.72); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B.box(0.34, 0.05, 0.45, GREY, s * 0.95, 0.65 + i * 0.32, 1.2);
  cabin(B, C, { w: 1.7, h: 1.55, d: 1.7, y: 1.88, z: 0.16, roof: C2 }); seatWheel(B, 2.0, -0.12, '#2f3336'); dash(B, 2.18, 0.84, O); B.rbox(0.05, 0.34, 0.26, 0.02, '#17292a', -0.62, 2.55, 0.5, { ry: 0.5 }); B.cyl(0.035, 0.035, 0.45, 6, BLK, 0, 2.16, 0.68, { rx: 0.7 });
  B.use('k').cyl(0.09, 0.09, 1.7, 12, '#8d9294', -0.68, 2.95, 1.25); B.cyl(0.13, 0.13, 0.9, 12, '#74797b', -0.68, 2.7, 1.25); B.use('b').cyl(0.09, 0.1, 0.16, 10, '#ffad33', 0.6, 3.68, -0.5); B.cyl(0.09, 0.1, 0.16, 10, '#ffad33', -0.6, 3.68, -0.5);
  B.use('m').box(0.14, 0.16, 0.5, GREY, 0, 0.7, -0.95); for (const s of [-1, 1]) B.tube([s * 0.42, 0.85, -0.5], [s * 0.42, 0.58, -1.35], 0.06, GREY);
  M.body.add(B.build()); steeringWheel(M, 2.38, 0.55); addWheels(M, [[1.13, 0, 1.08, 0.58, O, 0, 22], [-1.13, 0, 1.08, 0.58, O, 0, 22], [1.05, L, 0.78, 0.46, O, 1, 18], [-1.05, L, 0.78, 0.46, O, 1, 18]]);
  return Object.assign(M, { eye: [0, 2.85, -0.02], look: 0.15, exhaust: [-0.68, 3.85, 1.25], hitch: [0, 0.6, -1.35], lamp: [0, 2.15, 3.7], seat: [0, 1.75, -0.12], len: 4.6, circles: [[0.1, 1.5], [2.6, 1.3]], cam: 10.5, tw: [1.13, 0.58] });
}
export function combine(C = '#e0a025', C2 = '#5a3a1d') { // Goldmaul 500: feste Achse vorne, Lenkung hinten
  const M = newModel(), B = new Builder(), L = 3.3;
  B.use('m').box(1.5, 0.3, 4.4, '#33363a', 0, 1.15, -1.6); B.cyl(0.2, 0.2, 2.4, 8, '#33363a', 0, 0.98, 0, { rz: Math.PI / 2 }); B.box(1.9, 0.22, 0.26, '#33363a', 0, 0.65, -L);
  B.use('p').rbox(2.35, 1.75, 4.5, 0.22, C, 0, 2.15, -1.85); B.rbox(2.42, 0.3, 4.3, 0.08, C2, 0, 1.7, -1.8); B.rbox(2.2, 0.9, 1.1, 0.2, C, 0, 1.75, -4.25, { shear: -0.4 }); B.rbox(2.6, 0.55, 2.4, 0.1, C2, 0, 3.2, -1.7, { taper: [1.12, 1.08] });
  B.use('m').box(2.3, 0.1, 2.1, '#caa24a', 0, 3.42, -1.7); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) B.box(0.03, 0.5, 0.12, C2, s * 1.18, 2.4, -3.6 + i * 0.25); B.box(0.24, 0.14, 0.05, '#d23a28', s * 0.95, 2.2, -4.85); } B.box(1.6, 0.5, 0.05, '#23282a', 0, 1.35, -4.75);
  B.use('m').box(1.6, 0.1, 1.5, '#34373a', 0, 1.95, 0.75); B.rbox(1.7, 0.7, 0.3, 0.08, C2, 0, 1.75, 0.35);
  cabin(B, C, { w: 1.75, h: 1.55, d: 1.55, y: 2.05, z: 0.85, roof: C2 }); seatWheel(B, 2.2, 0.5, '#33373a'); dash(B, 2.3, 1.4, C2); B.cyl(0.035, 0.035, 0.45, 6, BLK, 0, 2.34, 1.26, { rx: 0.7 });
  B.use('b').cyl(0.09, 0.1, 0.16, 10, '#ffad33', 0.7, 3.85, 0.4); for (const s of [-1, 1]) { B.use('l').rbox(0.24, 0.13, 0.08, 0.03, '#fff3d2', s * 0.6, 3.72, 1.62); B.rbox(0.24, 0.13, 0.08, 0.03, '#fff3d2', s * 0.95, 1.95, 1.0); }
  B.use('m'); B.tube([1.35, 0.7, 0.9], [1.35, 2, 0.5], 0.03, GREY); B.tube([1.35, 0.7, 1.3], [1.35, 2, 0.9], 0.03, GREY); for (let i = 0; i < 5; i++) B.box(0.05, 0.04, 0.42, GREY, 1.35, 0.8 + i * 0.27, 1.05 - i * 0.08);
  B.use('k').cyl(0.08, 0.08, 0.8, 10, '#8d9294', -0.9, 3.8, -3.3); B.use('m').add(new THREE.BoxGeometry(0.9, 0.7, 2.2), '#3a3f42', 0, 1.0, 1.35, { rx: 0.28 });
  M.body.add(B.build());
  // Auslaufrohr
  const pip = new THREE.Group(), PB = new Builder(); PB.use('p').cyl(0.16, 0.16, 3.6, 10, C2, 0, 0, -1.8, { rx: Math.PI / 2 }); PB.cyl(0.18, 0.16, 0.6, 10, C2, 0, -0.18, -3.65, { rx: 0.5 }); PB.cyl(0.2, 0.2, 0.7, 10, C2, 0, -0.2, 0); pip.add(PB.build()); pip.position.set(1.15, 3.62, -0.5); M.body.add(pip); M.pipe = pip;
  // Schneidwerk mit Haspel
  const hd = new THREE.Group(), H = new Builder(), w = 4.6; H.use('p').box(w, 0.9, 0.12, C, 0, 0.6, 0); H.box(w, 0.1, 1.1, C2, 0, 0.16, 0.5); for (const s of [-1, 1]) { H.extrude([[-0.1, 0.05], [1.5, 0.05], [1.05, 0.5], [-0.1, 1.1]], 0.1, C, s * w / 2, 0, 0); H.add(new THREE.ConeGeometry(0.16, 0.8, 8), C2, s * w / 2, 0.2, 1.7, { rx: Math.PI / 2 }); }
  H.use('k').cyl(0.16, 0.16, w - 0.1, 10, STEEL, 0, 0.42, 0.35, { rz: Math.PI / 2 }); for (let i = 0; i < 30; i++) H.box(0.03, 0.05, 0.22, '#d8dcdc', -w / 2 + 0.1 + i * (w - 0.2) / 29, 0.14, 1.12);
  hd.add(H.build()); const rl = new THREE.Group(), RB = new Builder(); RB.use('m'); for (let i = 0; i < 6; i++) { const a = i * 1.0472, y = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5; RB.box(w - 0.3, 0.05, 0.05, '#d8432f', 0, y, z); for (let k = 0; k < 16; k++) RB.box(0.02, 0.2, 0.02, STEEL, -w / 2 + 0.3 + k * (w - 0.6) / 15, y - 0.1, z); for (const s of [-1, 0, 1]) RB.tube([s * (w / 2 - 0.2), 0, 0], [s * (w / 2 - 0.2), y, z], 0.02, GREY, 4); } RB.cyl(0.05, 0.05, w - 0.2, 8, GREY, 0, 0, 0, { rz: Math.PI / 2 });
  rl.add(RB.build()); rl.position.set(0, 0.88, 0.95); hd.add(rl); hd.position.set(0, 0, 2.35); M.body.add(hd); M.header = hd; M.reel = rl;
  M.fill = fillMesh(2.1, 1.9, '#dfae48'); M.fill.position.set(0, 3.42, -1.7); M.body.add(M.fill);
  steeringWheel(M, 2.56, 1.12); addWheels(M, [[1.25, 0, 0.98, 0.62, '#efe7d3', 0, 20], [-1.25, 0, 0.98, 0.62, '#efe7d3', 0, 20], [1.0, -L, 0.6, 0.36, '#efe7d3', -1, 16], [-1.0, -L, 0.6, 0.36, '#efe7d3', -1, 16]]);
  return Object.assign(M, { eye: [0, 3.02, 0.72], look: 0.32, exhaust: [-0.9, 4.25, -3.3], hitch: null, lamp: [0, 2.6, 1.7], seat: [0, 2.0, 0.55], len: 6, circles: [[1.6, 1.7], [-0.6, 1.5], [-3.2, 1.3]], cam: 12.5, workZ: 3.4, tw: [1.25, 0.62] });
}
function fillMesh(w, d, color) { // Füllstand: leicht gewölbter Haufen
  const g = new THREE.PlaneGeometry(w, d, 10, 10); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getZ(i) / d * 2; p.setY(i, 0.34 * Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v) + Math.sin(i * 7.3) * 0.015); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color })); m.visible = false; m.receiveShadow = true; return m;
}
export function trailer(big) { // Ursprung = Achse, Deichsel nach +z
  const M = newModel(), B = new Builder(), C = '#3f7a4f', w = 2.2, d = 4.4, h = big ? 1.5 : 0.95, y = 1.05;
  B.use('m').box(0.9, 0.18, 4.2, '#3a3d3e', 0, 0.85, 0.2); B.tube([0.35, 0.85, 2.2], [0, 0.55, 3.75], 0.06, GREY); B.tube([-0.35, 0.85, 2.2], [0, 0.55, 3.75], 0.06, GREY); B.torus(0.1, 0.035, GREY, 0, 0.55, 3.85, { rx: Math.PI / 2 }, 6, 12); B.cyl(0.1, 0.1, 2, 8, '#3a3d3e', 0, 0.55, 0, { rz: Math.PI / 2 }); B.tube([0.2, 0.75, 2.7], [0.2, 0.08, 2.7], 0.05, GREY);
  B.use('p').box(w, 0.1, d, '#8b6a4a', 0, y, 0); for (const s of [-1, 1]) { B.box(0.07, h, d, C, s * w / 2, y + h / 2, 0); B.box(w, h, 0.07, C, 0, y + h / 2, s * d / 2); B.box(0.1, 0.09, d + 0.1, '#e6d9b8', s * w / 2, y + h, 0); B.box(w + 0.1, 0.09, 0.1, '#e6d9b8', 0, y + h, s * d / 2); if (big) { B.box(0.09, 0.06, d, '#e6d9b8', s * w / 2, y + 0.92, 0); } }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.box(0.1, h, 0.09, '#2f5f3d', s * (w / 2 + 0.03), y + h / 2, -d / 2 + 0.05 + i * (d - 0.1) / 3); B.use('m'); for (const s of [-1, 1]) { B.box(0.24, 0.12, 0.05, '#d23a28', s * 0.9, 0.9, -d / 2 - 0.05); B.box(0.5, 0.06, 1.1, '#2f3234', s * 1.0, 1.18 - 0.05, 0); }
  M.body.add(B.build()); M.fill = fillMesh(w - 0.1, d - 0.1, '#dfae48'); M.body.add(M.fill); M.fillY = [y + 0.06, y + h - 0.12];
  addWheels(M, [[0.98, 0, 0.55, 0.34, '#e6d9b8', 0, 14], [-0.98, 0, 0.55, 0.34, '#e6d9b8', 0, 14]]); M.hitchLen = 3.85; return M;
}
// Dreipunkt-Geräte: Ursprung = Koppelpunkt (0,0.55,0), Gerät erstreckt sich nach -z
export function implement(id, width) {
  const M = newModel(), B = new Builder(); M.spin = [];
  const head = (c) => { B.use('p').box(0.9, 0.08, 0.1, c, 0, 0.55, -0.15); B.tube([-0.4, 0.55, -0.15], [0, 1.3, -0.22], 0.045, c); B.tube([0.4, 0.55, -0.15], [0, 1.3, -0.22], 0.045, c); };
  if (id === 'plow') {
    const c = '#2f6fa0'; head(c); const n = Math.round(width / 0.62), z = (i) => -0.75 - (i / (n - 1)) * 2.3, x = (i) => -width / 2 + 0.35 + i * (width - 0.7) / (n - 1);
    B.tube([x(0), 0.85, z(0) + 0.2], [x(n - 1), 0.85, z(n - 1) - 0.2], 0.09, c, 8); B.tube([0, 0.55, -0.15], [0, 0.85, (z(0) + z(n - 1)) / 2], 0.07, c); B.tube([0, 1.3, -0.22], [0.1, 0.9, (z(0) + z(n - 1)) / 2], 0.04, c); B.tube([-0.4, 0.55, -0.15], [x(0), 0.85, z(0)], 0.06, c);
    for (let i = 0; i < n; i++) { B.use('p').tube([x(i), 0.85, z(i)], [x(i), 0.25, z(i) - 0.05], 0.05, c); B.use('k'); const g = new THREE.CylinderGeometry(0.55, 0.42, 0.5, 8, 1, true, 0.3, 1.15); B.add(g, STEEL, x(i) - 0.38, 0.22, z(i) - 0.42, { ry: 0.15 }); B.box(0.07, 0.14, 0.62, '#8f9698', x(i) - 0.02, 0.03, z(i) - 0.05, { ry: 0.5 }); B.cyl(0.24, 0.24, 0.02, 14, '#9aa0a2', x(i) + 0.05, 0.22, z(i) + 0.42, { rz: Math.PI / 2 }); }
    B.use('m').cyl(0.3, 0.3, 0.14, 14, RUB, x(n - 1) + 0.3, 0.3, z(n - 1) - 0.35, { rz: Math.PI / 2 }); B.tube([x(n - 1) + 0.2, 0.85, z(n - 1)], [x(n - 1) + 0.3, 0.3, z(n - 1) - 0.35], 0.035, c); M.lift = 0.5; M.lower = -0.16;
  } else if (id === 'seeder') {
    const c = '#c8502c', w = width; head(c); B.use('p').box(w, 0.12, 0.12, c, 0, 0.62, -0.5); B.add(new THREE.BoxGeometry(w * 0.94, 0.72, 0.8), c, 0, 1.28, -0.95, { taper: [1, 1.5] }); B.rbox(w * 0.96, 0.08, 1.26, 0.03, '#e6d9b8', 0, 1.68, -0.95); B.use('m').box(w * 0.7, 0.2, 0.03, '#f1e6cd', 0, 1.42, -1.52, { rx: 0.26 });
    const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.15 + i * (w - 0.3) / (n - 1); B.use('m').tube([x, 0.95, -0.95], [x, 0.28, -1.35], 0.025, '#2c2f30', 5); B.use('k').cyl(0.17, 0.17, 0.02, 12, STEEL, x, 0.18, -1.35, { rz: Math.PI / 2, ry: 0.08 }); if (i % 2) B.use('m').tube([x, 0.5, -1.55], [x, 0.03, -1.95], 0.013, '#3c3f40', 4); } B.use('p').box(w, 0.06, 0.08, c, 0, 0.5, -1.55);
    for (const s of [-1, 1]) { const sp = new THREE.Group(), W = new Builder(); W.use('m').cyl(0.4, 0.4, 0.16, 18, RUB, 0, 0, 0, { rz: Math.PI / 2 }); W.use('p').cyl(0.26, 0.26, 0.18, 14, '#e6d9b8', 0, 0, 0, { rz: Math.PI / 2 }); sp.add(W.build()); sp.position.set(s * (w / 2 + 0.05), 0.4, -0.85); M.body.add(sp); M.spin.push({ o: sp, r: 0.4 }); } M.lift = 0.4; M.lower = 0;
  } else {
    const c = '#e0a82e'; head(c); B.use('p').add(new THREE.CylinderGeometry(1.05, 0.25, 1.1, 4, 1, true), c, 0, 1.45, -0.95, { ry: Math.PI / 4 }); B.add(new THREE.CylinderGeometry(1.0, 0.22, 1.05, 4, 1, true), '#a87a1c', 0, 1.46, -0.95, { ry: Math.PI / 4, sx: -1 }); for (const s of [-1, 1]) B.box(1.56, 0.07, 0.07, '#efe7d3', 0, 2.0, -0.95 + s * 0.75), B.box(0.07, 0.07, 1.56, '#efe7d3', s * 0.75, 2.0, -0.95); B.use('m').add(new THREE.CylinderGeometry(0.85, 0.6, 0.3, 4), '#eef2f4', 0, 1.62, -0.95, { ry: Math.PI / 4 }); B.box(0.1, 0.1, 1.4, GREY, 0.45, 0.6, -0.8); B.box(0.1, 0.1, 1.4, GREY, -0.45, 0.6, -0.8); for (const s of [-1, 1]) B.tube([s * 0.45, 0.6, -0.95], [s * 0.6, 1.5, -0.95], 0.035, GREY);
    for (const s of [-1, 1]) { const sp = new THREE.Group(), W = new Builder(); W.use('k').cyl(0.32, 0.32, 0.03, 16, STEEL, 0, 0, 0); for (let i = 0; i < 4; i++) W.box(0.3, 0.07, 0.03, '#7c8284', Math.cos(i * 1.57) * 0.16, 0.04, Math.sin(i * 1.57) * 0.16, { ry: -i * 1.57 }); sp.add(W.build()); sp.position.set(s * 0.34, 0.6, -1.4); M.body.add(sp); M.spin.push({ o: sp, disc: s }); } M.lift = 0.25; M.lower = 0.15;
  }
  // Abstellstütze
  B.use('m'); for (const s of [-1, 1]) B.tube([s * 0.36, 0.55, -0.2], [s * 0.36, 0.0, -0.2], 0.03, GREY); M.body.add(B.build()); return M;
}
export const tractor = (id, c = []) => (id === 't1' ? tractorOld(...c) : id === 't2' ? tractorMid(...c) : tractorBig(...c));

// Figuren: Arme und Beine schwingen um ihre Gelenke
export function person({ shirt = '#c8502c', pants = '#3f5f86', hat = '#e3c069', skin = '#e8b48c', hair = '#6b4630', skirt = false, straw = true } = {}) {
  const g = new THREE.Group(), P = { g }, limb = (fn, x, y) => { const q = new THREE.Group(), b = new Builder(); fn(b); q.add(b.build()); q.position.set(x, y, 0); g.add(q); return q; };
  const B = new Builder(); B.rbox(0.46, 0.56, 0.28, 0.1, shirt, 0, 1.12, 0); B.rbox(0.45, 0.3, 0.29, 0.09, pants, 0, 0.86, 0); if (skirt) B.cyl(0.24, 0.42, 0.6, 12, pants, 0, 0.62, 0); else { B.rbox(0.3, 0.3, 0.04, 0.02, pants, 0, 1.14, 0.145); for (const s of [-1, 1]) B.box(0.06, 0.32, 0.31, pants, s * 0.13, 1.28, 0); }
  B.cyl(0.075, 0.085, 0.12, 8, skin, 0, 1.44, 0); B.ball(0.185, skin, 0, 1.62, 0, { sy: 1.08 }, 12, 10); B.ball(0.03, skin, 0, 1.6, 0.185, {}, 6, 5); for (const s of [-1, 1]) B.ball(0.022, '#2b211b', s * 0.07, 1.65, 0.168, {}, 5, 4); B.box(0.07, 0.014, 0.02, '#a05a48', 0, 1.545, 0.172);
  B.ball(0.197, hair, 0, 1.655, -0.03, { sy: 1.0 }, 12, 8); if (straw) { B.cyl(0.36, 0.38, 0.03, 18, hat, 0, 1.75, 0); B.cyl(0.17, 0.2, 0.17, 14, hat, 0, 1.84, 0); B.cyl(0.203, 0.205, 0.05, 14, '#a8412d', 0, 1.785, 0); } g.add(B.build());
  P.legs = [-1, 1].map((s) => limb((b) => { b.rbox(0.18, 0.5, 0.2, 0.06, skirt ? skin : pants, 0, -0.27, 0); b.rbox(0.18, 0.3, 0.22, 0.06, '#4a3626', 0, -0.6, 0); b.rbox(0.18, 0.12, 0.32, 0.05, '#4a3626', 0, -0.72, 0.05); }, s * 0.12, 0.78));
  P.arms = [-1, 1].map((s) => limb((b) => { b.rbox(0.13, 0.34, 0.15, 0.05, shirt, 0, -0.15, 0); b.rbox(0.105, 0.28, 0.12, 0.05, skin, 0, -0.42, 0.01); }, s * 0.3, 1.34)); return P;
}
export function hen(white) {
  const g = new THREE.Group(), c = white ? '#f3ece0' : '#b5673a', c2 = white ? '#ddd2bf' : '#8a4726', B = new Builder(); B.ball(0.2, c, 0, 0.32, 0, { sz: 1.25, sy: 0.95 }, 10, 8); for (const s of [-1, 1]) { B.ball(0.13, c2, s * 0.13, 0.34, -0.03, { sx: 0.5, sz: 1.3 }, 8, 6); B.cyl(0.013, 0.013, 0.18, 4, '#e09a35', s * 0.08, 0.09, 0); B.box(0.07, 0.015, 0.1, '#e09a35', s * 0.08, 0.01, 0.02); } for (let i = -1; i < 2; i++) B.box(0.03, 0.22, 0.12, c2, i * 0.045, 0.48, -0.25, { rx: -0.6 }); g.add(B.build());
  const h = new THREE.Group(), H = new Builder(); H.cyl(0.055, 0.1, 0.22, 8, c, 0, 0.08, 0.03, { rx: 0.25 }); H.ball(0.082, c, 0, 0.21, 0.06, {}, 8, 7); H.cone(0.03, 0.08, 5, '#e8a22e', 0, 0.2, 0.16, { rx: Math.PI / 2 }); for (let i = 0; i < 3; i++) H.ball(0.028, '#d3352a', 0, 0.295 - Math.abs(i - 1) * 0.015, 0.02 + i * 0.04, {}, 5, 4); H.ball(0.025, '#d3352a', 0, 0.14, 0.13, { sy: 1.5 }, 5, 4); for (const s of [-1, 1]) H.ball(0.013, '#1e1712', s * 0.07, 0.225, 0.09, {}, 4, 3); h.add(H.build()); h.position.set(0, 0.36, 0.17); g.add(h); return { g, head: h };
}
export function cow(v) {
  const g = new THREE.Group(), c = v ? '#f4eee2' : '#a8683c', s2 = v ? '#3a2f2a' : '#f0e4cf', B = new Builder(); B.rbox(0.82, 0.86, 1.75, 0.28, c, 0, 1.12, 0); for (const [x, y, z, r] of [[0.36, 1.25, 0.3, 0.3], [-0.37, 1.1, -0.35, 0.34], [0.1, 1.48, -0.2, 0.3], [0.37, 0.98, -0.6, 0.2]]) B.ball(r, s2, x, y, z, { sx: Math.abs(x) > 0.2 ? 0.28 : 1, sy: Math.abs(x) > 0.2 ? 0.9 : 0.3 }, 9, 7); B.ball(0.21, '#eab0a0', 0, 0.68, -0.45, { sy: 0.7 }, 8, 6); B.tube([0, 1.45, -0.87], [0, 0.75, -0.98], 0.025, c, 5); B.ball(0.07, s2, 0, 0.7, -0.98, { sy: 1.6 }, 6, 5); g.add(B.build());
  const legs = [[0.27, 0.62], [-0.27, 0.62], [0.27, -0.62], [-0.27, -0.62]].map(([x, z]) => { const q = new THREE.Group(), L = new Builder(); L.rbox(0.2, 0.7, 0.22, 0.07, c, 0, -0.3, 0); L.rbox(0.2, 0.14, 0.24, 0.04, '#3a2f2a', 0, -0.7, 0.01); q.add(L.build()); q.position.set(x, 0.78, z); g.add(q); return q; });
  const h = new THREE.Group(), H = new Builder(); H.rbox(0.42, 0.5, 0.6, 0.18, c, 0, 0, 0.05, { rx: 0.5 }); H.rbox(0.4, 0.42, 0.55, 0.14, c, 0, 0.12, 0.42); H.rbox(0.36, 0.28, 0.2, 0.1, '#eab0a0', 0, 0.03, 0.68); H.box(0.15, 0.3, 0.03, s2, 0, 0.24, 0.695 - 0.0, { rx: -0.1 }); for (const s of [-1, 1]) { H.ball(0.032, '#1e1712', s * 0.2, 0.2, 0.52, {}, 5, 4); H.ball(0.12, c, s * 0.31, 0.2, 0.28, { sy: 0.5, sz: 0.55 }, 7, 5); H.cone(0.045, 0.2, 6, '#e9dfc4', s * 0.15, 0.4, 0.3, { rz: -s * 0.5 }); H.ball(0.022, '#8a5a50', s * 0.08, 0.05, 0.775, {}, 4, 3); } H.cyl(0.07, 0.09, 0.12, 8, '#d9a92e', 0, -0.24, 0.22); h.add(H.build()); h.position.set(0, 1.42, 0.88); g.add(h); return { g, head: h, legs };
}
const quad = (g, list, y, fn) => list.map(([x, z]) => { const q = new THREE.Group(), L = new Builder(); fn(L); q.add(L.build()); q.position.set(x, y, z); g.add(q); return q; });
export function sheep(v) { // Das Vlies ist ein eigenes Netz und wächst mit der Wolle
  const g = new THREE.Group(), face = v ? '#3b332e' : '#e6d3bb', wool = v ? '#f2ebdc' : '#e9dfca', B = new Builder(); B.ball(0.3, '#e8d8c4', 0, 0.68, 0, { sz: 1.45, sy: 0.9 }, 10, 8); g.add(B.build());
  const W = new Builder(), w = new THREE.Group(); for (const [x, y, z, r] of [[0, 0.08, 0.12, 0.37], [0, 0.1, -0.24, 0.36], [0.17, 0, -0.06, 0.32], [-0.17, 0, -0.06, 0.32], [0, 0.02, 0.4, 0.27], [0, 0.02, -0.5, 0.25], [0.15, 0.14, 0.2, 0.24], [-0.15, 0.14, 0.2, 0.24], [0.14, 0.16, -0.32, 0.24], [-0.14, 0.16, -0.32, 0.24]]) W.ball(r, wool, x, y, z, { ao: 0.28 }, 9, 7); w.add(W.build()); w.position.y = 0.72; g.add(w);
  const legs = quad(g, [[0.15, 0.3], [-0.15, 0.3], [0.15, -0.34], [-0.15, -0.34]], 0.5, (L) => { L.rbox(0.09, 0.44, 0.1, 0.035, face, 0, -0.22, 0); L.rbox(0.1, 0.08, 0.12, 0.03, '#2b2420', 0, -0.46, 0.01); });
  const h = new THREE.Group(), H = new Builder(); H.rbox(0.21, 0.24, 0.36, 0.09, face, 0, 0, 0.12, { rx: 0.35 }); H.ball(0.15, wool, 0, 0.13, 0.0, { sy: 0.8 }, 8, 6); for (const s of [-1, 1]) { H.ball(0.08, face, s * 0.17, 0.05, 0.0, { sy: 0.45, sx: 1.2, sz: 0.6 }, 6, 5); H.ball(0.02, v ? '#f0e4c8' : '#1e1712', s * 0.1, 0.06, 0.17, {}, 5, 4); } H.box(0.07, 0.03, 0.02, '#8a5a50', 0, -0.06, 0.29); h.add(H.build()); h.position.set(0, 0.95, 0.56); g.add(h);
  return { g, head: h, legs, wool: w, graze: [0.95, 0.56, 0.5, 0.7, 0.85] };
}
export function pig(v) {
  const g = new THREE.Group(), c = v ? '#eeb0a2' : '#e59c90', d = v ? '#d98a80' : '#7a5348', B = new Builder(); B.ball(0.36, c, 0, 0.56, 0, { sz: 1.55, sy: 0.92 }, 12, 9); B.ball(0.3, c, 0, 0.58, 0.32, {}, 10, 8); for (const [x, y, z, r] of v ? [[0.2, 0.36, -0.1, 0.2]] : [[0.24, 0.66, -0.2, 0.2], [-0.2, 0.7, 0.12, 0.17]]) B.ball(r, v ? '#8a6248' : d, x, y, z, { sx: 0.7, sy: 0.7 }, 7, 5);
  const t = []; for (let i = 0; i < 9; i++) t.push([Math.cos(i * 1.2) * 0.05, 0.68 + Math.sin(i * 1.2) * 0.05, -0.54 - i * 0.012]); for (let i = 1; i < t.length; i++) B.tube(t[i - 1], t[i], 0.014, d, 4); g.add(B.build());
  const legs = quad(g, [[0.17, 0.32], [-0.17, 0.32], [0.17, -0.32], [-0.17, -0.32]], 0.34, (L) => { L.rbox(0.13, 0.3, 0.14, 0.05, c, 0, -0.15, 0); L.rbox(0.13, 0.07, 0.15, 0.03, '#6b4238', 0, -0.3, 0.01); });
  const h = new THREE.Group(), H = new Builder(); H.ball(0.23, c, 0, 0, 0.06, { sz: 1.05 }, 10, 8); H.cyl(0.095, 0.11, 0.16, 10, d, 0, -0.03, 0.3, { rx: Math.PI / 2 }); for (const s of [-1, 1]) { H.ball(0.02, '#5a2f28', s * 0.035, -0.03, 0.385, {}, 5, 4); H.ball(0.024, '#1e1712', s * 0.11, 0.08, 0.235, {}, 5, 4); H.add(new THREE.ConeGeometry(0.09, 0.17, 5), d, s * 0.14, 0.2, 0.06, { rx: 0.7, rz: -s * 0.3, sz: 0.4 }); } h.add(H.build()); h.position.set(0, 0.62, 0.56); g.add(h);
  return { g, head: h, legs, graze: [0.62, 0.56, 0.36, 0.64, 0.5] };
}
export function dog() { // Hofhund Krümel
  const g = new THREE.Group(), c = '#b9793f', w = '#f3e9d6', B = new Builder(); B.rbox(0.24, 0.26, 0.58, 0.11, c, 0, 0.42, 0); B.ball(0.15, w, 0, 0.4, 0.24, { sy: 1.1 }, 8, 7); B.ball(0.12, '#8a5528', 0.03, 0.5, -0.12, { sx: 1.1, sy: 0.5, sz: 1.3 }, 8, 6); g.add(B.build());
  const legs = quad(g, [[0.08, 0.2], [-0.08, 0.2], [0.08, -0.21], [-0.08, -0.21]], 0.32, (L) => { L.rbox(0.075, 0.24, 0.085, 0.03, c, 0, -0.12, 0); L.rbox(0.08, 0.08, 0.11, 0.03, w, 0, -0.27, 0.015); });
  const h = new THREE.Group(), H = new Builder(); H.ball(0.15, c, 0, 0, 0, { sz: 1.05 }, 10, 8); H.rbox(0.12, 0.1, 0.18, 0.045, w, 0, -0.04, 0.15); H.ball(0.032, '#231c18', 0, -0.005, 0.245, {}, 6, 5); H.box(0.045, 0.012, 0.09, '#d9606a', 0, -0.092, 0.19); for (const s of [-1, 1]) { H.ball(0.02, '#231c18', s * 0.062, 0.045, 0.13, {}, 5, 4); H.rbox(0.05, 0.17, 0.11, 0.025, '#7d4a22', s * 0.145, 0.0, -0.01, { rz: s * 0.25 }); } H.torus(0.125, 0.02, '#c9402c', 0, -0.11, -0.04, { rx: 1.2 }, 5, 14); H.ball(0.028, '#e2ac22', 0, -0.2, 0.045, {}, 6, 5); h.add(H.build()); h.position.set(0, 0.62, 0.32); g.add(h);
  const tail = new THREE.Group(), T = new Builder(); T.tube([0, 0, 0], [0, 0.2, -0.14], 0.035, c, 6); T.ball(0.045, w, 0, 0.22, -0.155, {}, 6, 5); tail.add(T.build()); tail.position.set(0, 0.5, -0.28); g.add(tail); return { g, head: h, legs, tail };
}
