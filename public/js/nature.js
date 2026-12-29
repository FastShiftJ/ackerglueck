// Wald, Büsche, Steine, Blumen und Gras (alles Instancing)
import * as THREE from '../vendor/three.min.js';
import { Builder, plantMaterial, snowy, blob, leafCards, blade, newPart, partGeo } from './geo.js';
import { heightAt, forestAt, roadDist, maskAt, shared, WORLD, STEP, N, HALF } from './terrain.js';
import { addCircle } from './colliders.js';
import { FIELDS, SPOTS, PASTURE, SHEEP_PEN, PIG_PEN, FEST_SPOT } from './data.js';
import { rng, rectDist, dist2, noise } from './util.js';

const TM = (leaf) => plantMaterial({ tree: true, vary: 0.16, leaf }), decMat = TM('dec'), treeMats = { oak: decMat, birch: decMat, fir: TM('ever'), apple: TM('blossom') };
const bushMat = plantMaterial({ sway: 0.03, vary: 0.2, leaf: 'bush' });
const rockMat = snowy(new THREE.MeshLambertMaterial({ vertexColors: true }));
// Plätze, die später bebaut werden: hier wächst kein Baum
const reserved = (x, z) => [SHEEP_PEN, PIG_PEN].some((p) => rectDist(x, z, p.x0, p.z0, p.x1, p.z1) < 3) || dist2(x, z, FEST_SPOT.x, FEST_SPOT.z) < 8;

function oak(lo) {
  const R = rng(3), B = new Builder(), C = [0, 5.2, 0];
  B.cyl(0.24, 0.42, 3.4, lo ? 5 : 8, '#6b4a30', 0, 1.6, 0);
  if (!lo) { B.tube([0, 2.4, 0], [1.3, 4.2, 0.4], 0.13, '#6b4a30', 5); B.tube([0, 2.2, 0], [-1.2, 4, -0.5], 0.12, '#6b4a30', 5); }
  const L = lo ? [[0, 5.2, 0, 2.7]] : [[0, 6.2, 0, 2.0], [1.55, 4.9, 0.5, 1.6], [-1.5, 4.7, -0.5, 1.65], [0.2, 4.6, 1.5, 1.5], [-0.1, 4.8, -1.55, 1.5]];
  for (const [x, y, z, r] of L) { blob(B, R, r, '#4f7f2c', x, y, z, 1, 0.86, C); if (!lo) leafCards(B, R, 46, r * 1.0, ['#5f9132', '#76a63a', '#4a7a2a', '#8bb346'], x, y, z, 0.42); }
  return B.geometry();
}
function birch(lo) {
  const R = rng(8), B = new Builder(), C = [0, 5.4, 0];
  B.cyl(0.11, 0.2, 5, lo ? 5 : 7, '#e8e2d3', 0, 2.4, 0);
  if (!lo) for (let i = 0; i < 7; i++) B.box(0.2, 0.07, 0.05, '#3a3530', Math.sin(i * 2.3) * 0.1, 0.6 + i * 0.55, Math.cos(i * 2.3) * 0.13, { ry: i * 2.3 });
  const L = lo ? [[0, 5.4, 0, 1.75]] : [[0, 6.6, 0, 1.15], [0.55, 5.4, 0.3, 1.2], [-0.5, 5, -0.35, 1.25], [0.1, 4.1, 0.4, 1.0]];
  for (const [x, y, z, r] of L) { blob(B, R, r, '#7fa53a', x, y, z, 1, 1.1, C); if (!lo) leafCards(B, R, 40, r, ['#97bb45', '#b4c653', '#7fa838'], x, y, z, 0.32, 1.1); }
  return B.geometry();
}
function fir(lo) {
  const R = rng(5), B = new Builder();
  B.cyl(0.14, 0.3, 2, lo ? 5 : 7, '#5b4030', 0, 0.9, 0);
  const n = lo ? 3 : 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), r = 2.15 * (1 - t) + 0.45, y = 1.7 + t * 5.6, h = lo ? 3.2 : 2.0;
    const g = new THREE.ConeGeometry(r, h, lo ? 7 : 11, 1), p = g.attributes.position;
    if (!lo) for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const s = 0.82 + R() * 0.34; p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); p.setY(k, p.getY(k) - R() * 0.25); }
    B.add(g, t > 0.6 ? '#3f6f3a' : '#33602f', 0, y + 0.6, 0, { ao: 0.45, ry: i });
  }
  return B.geometry();
}
function apple(lo) {
  const R = rng(12), B = new Builder(), C = [0, 3, 0];
  B.cyl(0.15, 0.25, 2, 6, '#70503a', 0, 0.95, 0);
  const L = lo ? [[0, 3, 0, 1.65]] : [[0, 3.4, 0, 1.3], [0.85, 2.8, 0.3, 1.05], [-0.8, 2.8, -0.35, 1.05], [0, 2.7, 0.9, 0.9]];
  for (const [x, y, z, r] of L) { blob(B, R, r, '#5d8c30', x, y, z, 1, 0.86, C); if (!lo) leafCards(B, R, 34, r, ['#74a43a', '#86b044', '#5a8a2e'], x, y, z, 0.3); }
  if (!lo) for (let i = 0; i < 22; i++) { const a = R() * 6.28, u = R() * 1.4 - 0.7, q = Math.sqrt(1 - u * u); B.ball(0.11, R() > 0.35 ? '#d2382a' : '#e8a33a', Math.cos(a) * q * 1.75, 3 + u * 1.25, Math.sin(a) * q * 1.6, {}, 5, 4); }
  return B.geometry();
}
function bush(lo) { const R = rng(2), B = new Builder(); for (const [x, z, r] of [[0, 0, 0.75], [0.55, 0.25, 0.55], [-0.5, -0.2, 0.55]]) { blob(B, R, lo ? r * 1.12 : r, lo ? '#587f30' : '#4d7a2c', x, r * 0.6, z, lo ? 0 : 1, 0.8, [0, 0.2, 0]); if (!lo) leafCards(B, R, 26, r, ['#6a9836', '#87ac44', '#517f2d'], x, r * 0.6, z, 0.2, 0.8); } return B.geometry(); }
function rock() { const R = rng(9), B = new Builder(); blob(B, R, 0.6, '#9a9186', 0, 0.2, 0, 1, 0.62); blob(B, R, 0.33, '#8b8378', 0.6, 0.1, 0.2, 1, 0.7); return B.geometry(); }
function reed() { const R = rng(4), P = newPart(), B = new Builder(); B.parts.m = P; for (let i = 0; i < 13; i++) { const x = R() - 0.5, z = R() - 0.5; blade(P, x, 0, z, R() * 6.28, 1.1 + R() * 0.8, 0.06, 0.15, '#56752f', '#a3a94e', 0.8, 2); if (i % 3 === 0) { B.cyl(0.012, 0.012, 1.6, 3, '#7d8a45', x, 0.8, z); B.cyl(0.045, 0.045, 0.3, 6, '#6a4022', x, 1.55, z); } } return partGeo(P); }

export class Nature {
  constructor(scene, R = rng(42)) {
    this.scene = scene; this.chunks = []; this.clearSpots = [];
    const kinds = { oak: [oak, 0.42], birch: [birch, 0.2], fir: [fir, 0.32], apple: [apple, 0.25] };
    this.geo = {}; for (const k in kinds) this.geo[k] = [kinds[k][0](false), kinds[k][0](true)];
    const list = [];
    const free = (x, z, m) => {
      if (roadDist(x, z) < 1 + m / 2.4) return false;
      for (const f of FIELDS) if (rectDist(x, z, f.x0, f.z0, f.x1, f.z1) < 5.5) return false;
      const y = SPOTS.yard; if (rectDist(x, z, y.x0 - 2, y.z0, y.x1 + 2, y.z1 + 14) < 4) return false;
      if (rectDist(x, z, PASTURE.x0, PASTURE.z0, PASTURE.x1 + 6, PASTURE.z1) < 3) return false;
      if (rectDist(x, z, -50, -142, 54, -94) < 2) return false;
      if (dist2(x, z, SPOTS.millHill.x, SPOTS.millHill.z) < 20 || dist2(x, z, SPOTS.pond.x, SPOTS.pond.z) < 17) return false;
      if (rectDist(x, z, SPOTS.mill.x - 8, SPOTS.mill.z - 8, SPOTS.mill.x + 8, SPOTS.mill.z + 8) < 2) return false;
      return true;
    };
    const place = (k, x, z, s) => { const r = R() * 6.28; if (reserved(x, z)) return; list.push({ k, x, z, s, r }); if (dist2(x, z, 0, 0) < 200) addCircle(x, z, kinds[k][1] * s, 5); };
    // dichter Wald auf versetztem Raster
    for (let x = -262; x < 262; x += 6.2) for (let z = -262; z < 262; z += 6.2) {
      const px = x + R.range(-2.6, 2.6), pz = z + R.range(-2.6, 2.6), f = forestAt(px, pz), r = Math.hypot(px, pz);
      if (f < 0.35 || R() > f * (r > 215 ? 0.5 : 0.86) || !free(px, pz, 4)) continue;
      const c = noise(px * 0.025 + 7, pz * 0.025); place(c > 0.52 ? (R() > 0.12 ? 'fir' : 'birch') : R() > 0.25 ? 'oak' : R() > 0.5 ? 'birch' : 'fir', px, pz, R.range(0.8, 1.35));
    }
    // Einzelbäume, Allee, Obstwiese
    for (let i = 0; i < 90; i++) { const x = R.range(-165, 165), z = R.range(-160, 160); if (free(x, z, 5) && forestAt(x, z) < 0.3 && maskAt(x, z, 0) > 0.2) place(R.pick(['oak', 'oak', 'birch', 'apple']), x, z, R.range(0.85, 1.25)); }
    for (let z = -79; z < -34; z += 9) for (const s of [-1, 1]) if (Math.abs(z + 63) > 7) { const x = s * 5.8 + (z < -50 ? 1 : 0); if (roadDist(x, z) > 1.7) place('birch', x, z, 0.95); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) place('apple', -43 + i * 6.2 + R.range(-0.6, 0.6), -24 - j * 6 + R.range(-0.6, 0.6) + 6, R.range(0.9, 1.15));
    for (const [x, z] of [[-27, -23], [-9, -22.5], [34, -23]]) place('oak', x, z, 0.95);
    for (const [x, z] of [[-34, -104], [-10, -122], [12, -128], [36, -124], [-28, -128], [48, -106]]) place(R() > 0.5 ? 'oak' : 'birch', x, z, 0.9);
    this.count = list.length;
    // in Blöcke aufteilen (Culling + Detailstufen)
    const CS = 60, map = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const t of list) { const k = Math.floor(t.x / CS) + '|' + Math.floor(t.z / CS) + '|' + t.k; if (!map.has(k)) map.set(k, []); map.get(k).push(t); }
    for (const [k, l] of map) {
      const kind = l[0].k, mesh = new THREE.InstancedMesh(this.geo[kind][1], treeMats[kind], l.length); let cx = 0, cz = 0;
      l.forEach((t, i) => { cx += t.x; cz += t.z; m4.compose(p.set(t.x, heightAt(t.x, t.z) - 0.12, t.z), q.setFromAxisAngle(up, t.r), sc.set(t.s, t.s * (0.92 + (i % 5) * 0.05), t.s)); mesh.setMatrixAt(i, m4); });
      mesh.computeBoundingSphere(); cx = mesh.boundingSphere.center.x; cz = mesh.boundingSphere.center.z;
      mesh.receiveShadow = true; scene.add(mesh); this.chunks.push({ mesh, kind, cx, cz, lo: true });
    }
    const scatter = (geo, mat, n, ok, smin, smax, cast, col) => {
      const L = []; let guard = n * 30;
      while (L.length < n && guard--) { const x = R.range(-185, 185), z = R.range(-180, 180); if (ok(x, z)) L.push([x, z]); }
      const im = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach(([x, z], i) => { const s = R.range(smin, smax) * (reserved(x, z) ? 0.001 : 1); m4.compose(p.set(x, heightAt(x, z) - 0.05, z), q.setFromAxisAngle(up, R() * 6.28), sc.set(s, s, s)); im.setMatrixAt(i, m4); if (col && s > 0.01) addCircle(x, z, col * s, 0.8); });
      im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = true; im.userData.cast = cast; scene.add(im); return im;
    };
    // Büsche blockweise, damit nur die sichtbaren gezeichnet werden
    this.geo.bush = [bush(false), bush(true)];
    const all = scatter(this.geo.bush[0], bushMat, 420, (x, z) => free(x, z, 1.4) && (forestAt(x, z) > 0.2 || R() < 0.05), 0.7, 1.5), blocks = new Map();
    for (let i = 0; i < all.count; i++) { all.getMatrixAt(i, m4); const k = Math.floor(m4.elements[12] / 75) + '|' + Math.floor(m4.elements[14] / 75); if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(m4.clone()); }
    scene.remove(all); all.dispose();
    for (const l of blocks.values()) {
      const mesh = new THREE.InstancedMesh(this.geo.bush[1], bushMat, l.length); l.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.computeBoundingSphere(); mesh.receiveShadow = true; scene.add(mesh);
      this.chunks.push({ mesh, kind: 'bush', cx: mesh.boundingSphere.center.x, cz: mesh.boundingSphere.center.z, lo: true, small: true });
    }
    scatter(rock(), rockMat, 110, (x, z) => free(x, z, 1.5), 0.5, 1.6, true, 0.6);
    const P = SPOTS.pond, re = reed(), im = new THREE.InstancedMesh(re, bushMat, 60);
    for (let i = 0; i < 60; i++) { const a = R() * 6.28, r = P.r - 1.6 + R() * 2.2; const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, s = R.range(0.7, 1.2); m4.compose(p.set(x, heightAt(x, z) - 0.1, z), q.setFromAxisAngle(up, a), sc.set(s, s, s)); im.setMatrixAt(i, m4); }
    im.computeBoundingSphere(); scene.add(im);
    this.makeGrass(R); this.makeWater();
  }
  makeWater() {
    const P = SPOTS.pond, g = new THREE.CircleGeometry(P.r + 2.5, 40); g.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: '#4d7f7c', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.86, envMapIntensity: 1.3 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: shared.uTime, uNoise: shared.uNoise, uSeason: shared.uSeason });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform float uTime; uniform sampler2D uNoise; uniform vec4 uSeason;')
        .replace('#include <normal_fragment_maps>', 'vec2 rp = texture2D(uNoise, vP*0.05+uTime*0.008).rg + texture2D(uNoise, vP*0.09-uTime*0.011).gr - 1.0; normal = normalize(normal + (viewMatrix*vec4(rp.x,0.,rp.y,0.)).xyz*0.35*(1.0-uSeason.z*0.9));')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat rd = length(vP); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05,0.16,0.17), smoothstep(12.0,4.0,rd)*0.8); float ic = texture2D(uNoise, vP*0.06).g; diffuseColor = mix(diffuseColor, vec4(mix(vec3(0.36,0.47,0.54), vec3(0.62,0.70,0.76), smoothstep(0.42,0.62,ic)), 1.0), uSeason.z);');
    };
    const m = new THREE.Mesh(g, mat); m.position.set(P.x, -0.55, P.z); m.receiveShadow = true; this.scene.add(m);
  }
  // Graspolster wandert mit der Kamera; Höhe und Bewuchs kommen aus Texturen
  makeGrass(R) {
    const make = (geo, max, size, kind) => {
      const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'color']) g.setAttribute(k, geo.attributes[k]);
      const off = new Float32Array(max * 4); for (let i = 0; i < max; i++) { off[i * 4] = R() * size; off[i * 4 + 1] = R() * size; off[i * 4 + 2] = R() * 6.283; off[i * 4 + 3] = R(); }
      g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = max;
      const u = { uC: { value: new THREE.Vector2() }, uS: { value: size } }, mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      mat.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u, { uTime: shared.uTime, uWind: shared.uWind, uMask: shared.uMask, uHeight: shared.uHeight, uPush: shared.uPush, uNoise: shared.uNoise, uSeason: shared.uSeason });
        if (kind === 'flower') s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
          attribute vec4 aOff; uniform vec2 uC; uniform float uS,uTime,uWind; uniform sampler2D uMask,uHeight,uNoise; uniform vec4 uPush,uSeason; varying vec3 vTint;`)
          .replace('#include <begin_vertex>', `
          vec2 gp = uC + mod(aOff.xy - uC + uS*0.5, uS) - uS*0.5;
          vec4 gm = texture2D(uMask, gp/${WORLD}.0 + 0.5);
          float gh = texture2D(uHeight, ((gp + ${HALF}.0)/${STEP}.0 + 0.5)/${N}.0).r;
          float gd = length(gp - uC)/(uS*0.5);
          float gs = smoothstep(aOff.w*0.75, aOff.w*0.75+0.18, gm.r) * smoothstep(1.0,0.72,gd) * (0.7+0.6*fract(aOff.w*17.3));
          ${kind === 'flower' ? 'gs *= smoothstep(0.50-uSeason.x*0.07,0.60-uSeason.x*0.07,texture2D(uNoise, gp*0.017+0.3).r) * (1.0+uSeason.x*0.25) * step(uSeason.y*0.8+uSeason.z*1.6, fract(aOff.w*31.7));' : 'gs *= 1.0 - 0.42*uSeason.z;'}
          float cs = cos(aOff.z), sn = sin(aOff.z); vec3 transformed = position * gs; transformed.xz = mat2(cs,sn,-sn,cs) * transformed.xz;
          float gu = sin(uTime*1.6 + gp.x*0.23 + gp.y*0.17) + 0.5*sin(uTime*3.1 + gp.x*0.7);
          float sy = position.y*min(1.0, gs*2.0); transformed.x += (gu+0.6)*sy*0.16*uWind; transformed.z += gu*sy*0.09*uWind;
          vec2 dv = gp - uPush.xz; float pf = smoothstep(uPush.w, uPush.w*0.4, length(dv))*step(0.01,uPush.w); transformed.y *= 1.0-0.75*pf;
          transformed += vec3(gp.x, gh, gp.y);
          vec4 gn = texture2D(uNoise, gp*0.013);
          vTint = ${kind === 'flower' ? 'vec3(1.0)' : 'mix(vec3(0.78,0.92,0.72), vec3(1.25,1.12,0.92), gn.r) * (0.82 + 0.36*fract(aOff.w*7.7)); vTint = mix(vTint, vTint*vec3(0.80,1.10,0.85), uSeason.x); vTint = mix(vTint, vTint*vec3(1.75,0.98,0.72), uSeason.y*0.85)'};`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; uniform vec4 uSeason;')
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42,0.44,0.44), uSeason.z*0.7);')
          .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
      };
      mat.customProgramCacheKey = () => 'polster-' + kind; // sonst teilen sich Gras und Blumen einen Shader
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m);
      return { m, g, u, size, max };
    };
    const P = newPart(), r = rng(77);
    for (let i = 0; i < 6; i++) blade(P, (r() - 0.5) * 0.42, -0.02, (r() - 0.5) * 0.42, r() * 6.28, 0.26 + r() * 0.26, 0.055, 0.25 + r() * 0.3, '#35601a', r() > 0.75 ? '#a9a03e' : '#7ca62e', 0.95, 1);
    this.grass = make(partGeo(P), 26000, 76, 'grass');
    const F = newPart(), B = new Builder(); B.parts.m = F;
    for (const [x, z, h, c] of [[0, 0, 0.42, '#f6f1e4'], [0.16, 0.1, 0.34, '#e8452f'], [-0.14, 0.12, 0.37, '#ffd23e'], [0.05, -0.17, 0.3, '#6d7fe0']]) {
      blade(F, x, 0, z, x * 9, h, 0.04, 0.12, '#3c6b22', '#5f8f30', 0.9, 1);
      const hx = x + Math.cos(x * 9) * h * 0.12, hz = z + Math.sin(x * 9) * h * 0.12, star = new THREE.CircleGeometry(0.062, 10); // Blüte mit fünf Blättern
      const sp = star.attributes.position; for (let i = 2; i < sp.count; i += 2) { sp.setX(i, sp.getX(i) * 0.45); sp.setY(i, sp.getY(i) * 0.45); sp.setZ(i, -0.012); }
      B.add(star, c, hx, h, hz, { rx: -Math.PI / 2 + 0.35 }); B.add(new THREE.CircleGeometry(0.02, 5), c === '#ffd23e' ? '#a8641c' : '#ffd23e', hx, h + 0.008, hz + 0.004, { rx: -Math.PI / 2 + 0.35 });
    }
    this.flowers = make(partGeo(F), 3000, 70, 'flower');
  }
  setQuality(q) {
    this.q = q; this.grass.g.instanceCount = q.grass; this.flowers.g.instanceCount = Math.round(q.grass * 0.13);
    this.grass.m.visible = this.flowers.m.visible = q.grass > 0;
    this.lod = q.lod;
  }
  update(cam, fx, fz) {
    this.grass.u.uC.value.set(cam.x + fx * 24, cam.z + fz * 24); this.flowers.u.uC.value.set(cam.x + fx * 22, cam.z + fz * 22);
    const L = this.lod;
    for (const c of this.chunks) {
      const d = Math.hypot(cam.x - c.cx, cam.z - c.cz) - 30, lo = c.lo ? d > L - 6 : d > L;
      if (lo !== c.lo) { c.lo = lo; c.mesh.geometry = this.geo[c.kind][lo ? 1 : 0]; }
      c.mesh.castShadow = !c.small && this.q.treeShadow && d < 45;
    }
  }
}
