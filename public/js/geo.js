// Baukasten: viele Einzelformen werden zu wenigen Netzen mit Vertexfarben verschmolzen
import * as THREE from '../vendor/three.min.js';
import { shared } from './terrain.js';
import { rng } from './util.js';

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3();

export function rboxGeo(w, h, d, r = 0.05) {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal;
  r = Math.min(r, w / 2, h / 2, d / 2);
  const S = [w, h, d], a = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)], inn = [0, 0, 0]; let l = 0;
    for (let k = 0; k < 3; k++) {
      const hf = S[k] / 2, t = q[k];
      const v = Math.abs(t) > 0.4 ? Math.sign(t) * hf : Math.sign(t) * (hf - r);
      inn[k] = Math.max(-(hf - r), Math.min(hf - r, v)); a[k] = v - inn[k]; l += a[k] * a[k];
    }
    l = Math.sqrt(l) || 1;
    p.setXYZ(i, inn[0] + a[0] / l * r, inn[1] + a[1] / l * r, inn[2] + a[2] / l * r); n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l);
  }
  return g;
}

export class Builder {
  constructor() { this.parts = {}; this.mat = 'm'; }
  use(m) { this.mat = m; return this; }
  // o: {rx,ry,rz, taper:[tx,tz], ao, sx,sy,sz}
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const P = (this.parts[this.mat] ||= { pos: [], nor: [], col: [], idx: [] });
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)); _n.getNormalMatrix(_m);
    const p = geo.attributes.position, n = geo.attributes.normal, base = P.pos.length / 3;
    geo.computeBoundingBox(); const bb = geo.boundingBox, hy = bb.max.y - bb.min.y || 1;
    _c.set(color); const cr = _c.r, cg = _c.g, cb = _c.b;
    for (let i = 0; i < p.count; i++) {
      let px = p.getX(i), py = p.getY(i), pz = p.getZ(i); const t = (py - bb.min.y) / hy;
      if (o.taper) { px *= 1 + (o.taper[0] - 1) * t; pz *= 1 + (o.taper[1] - 1) * t; }
      if (o.shear) pz += o.shear * t;
      _v.set(px, py, pz).applyMatrix4(_m); P.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(n, i).applyMatrix3(_n).normalize(); P.nor.push(_v.x, _v.y, _v.z);
      const k = o.ao ? 1 - o.ao * (1 - t) * (1 - t) : 1; P.col.push(cr * k, cg * k, cb * k);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) P.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < p.count; i++) P.idx.push(base + i);
    return this;
  }
  box(w, h, d, c, x, y, z, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, o); }
  rbox(w, h, d, r, c, x, y, z, o) { return this.add(rboxGeo(w, h, d, r), c, x, y, z, o); }
  cyl(rt, rb, h, seg, c, x, y, z, o) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z, o); }
  cone(r, h, seg, c, x, y, z, o) { return this.add(new THREE.ConeGeometry(r, h, seg), c, x, y, z, o); }
  ball(r, c, x, y, z, o, ws = 10, hs = 8) { return this.add(new THREE.SphereGeometry(r, ws, hs), c, x, y, z, o); }
  torus(r, t, c, x, y, z, o, a = 6, b = 16) { return this.add(new THREE.TorusGeometry(r, t, a, b), c, x, y, z, o); }
  // Rohr von a nach b
  tube(a, b, r, c, seg = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const g = new THREE.CylinderGeometry(r, r, l, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const M = A.add(B).multiplyScalar(0.5); return this.add(g, c, M.x, M.y, M.z);
  }
  // Satteldach (First entlang z)
  gable(w, h, d, c, x, y, z, o = {}) {
    const g = new THREE.BufferGeometry(), a = w / 2, b = d / 2, t = o.t ?? 0.18;
    const s = new THREE.Shape([[-a, 0], [0, h], [a, 0], [a - t * 0.2, -t], [0, h - t * 1.25], [-a + t * 0.2, -t]].map((p) => new THREE.Vector2(...p)));
    const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); e.translate(0, 0, -b); g.dispose();
    return this.add(e, c, x, y, z, o);
  }
  wedge(w, h, d, c, x, y, z, o = {}) { // gefülltes Giebeldreieck
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); e.translate(0, 0, -d / 2);
    return this.add(e, c, x, y, z, o);
  }
  extrude(pts, d, c, x, y, z, o = {}) { // Profil in (z,y), Tiefe entlang x, mittig
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!o.bevel, bevelSize: o.bevel || 0, bevelThickness: o.bevel || 0, bevelSegments: 1 });
    e.translate(0, 0, -d / 2); e.rotateY(-PI2); return this.add(e, c, x, y, z, o);
  }
  geometry(key = 'm') {
    const P = this.parts[key]; if (!P) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 3)); g.setIndex(P.idx); return g;
  }
  build(cast = true) {
    const grp = new THREE.Group();
    for (const k in this.parts) {
      const m = new THREE.Mesh(this.geometry(k), MATS[k]); m.castShadow = cast && k !== 'g'; m.receiveShadow = k !== 'g';
      if (k === 'g') m.renderOrder = 5; m.userData.k = k; grp.add(m);
    }
    return grp;
  }
}
const PI2 = Math.PI / 2;

export const MATS = {
  m: new THREE.MeshLambertMaterial({ vertexColors: true }),
  p: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.12, envMapIntensity: 0.7 }),
  k: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75, envMapIntensity: 0.9 }),
  g: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.1 }),
  w: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb45a, emissiveIntensity: 0 }), // Fenster (nachts hell)
  l: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xfff0c8, emissiveIntensity: 0.15 }), // Scheinwerfer
  b: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xff9a1a, emissiveIntensity: 0.1 }), // Rundumleuchte
};

// Farben im Jahreslauf: uSeason = (Frühling, Herbst, Schnee)
const FALL = 'vec3 fall = mix(mix(vec3(0.62,0.17,0.035), vec3(0.72,0.33,0.045), smoothstep(0.2,0.55,vVar)), vec3(0.74,0.52,0.075), smoothstep(0.55,0.85,vVar)) * (0.45 + lum*2.6) * (0.75 + tn*0.5);';
const SNOWY = (lo, k) => `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52,0.58,0.66), uSeason.z * ${k} * smoothstep(${lo}, ${lo} + 0.55, vUp + (tn-0.5)*0.7));`;
const SEASON_GLSL = {
  dec: `${FALL} diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.96,1.14,0.85), green*uSeason.x); diffuseColor.rgb = mix(diffuseColor.rgb, fall, green*uSeason.y); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17,0.135,0.115), vec3(0.46,0.50,0.56), smoothstep(0.42,0.74,tn+vUp*0.2)), green*uSeason.z*0.94); ${SNOWY('0.3', '0.8')}`,
  ever: SNOWY('0.30', '0.86'),
  blossom: `${FALL} diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.80,0.46,0.54), vec3(0.92,0.80,0.82), smoothstep(0.35,0.65,tn)), green*uSeason.x*0.9); diffuseColor.rgb = mix(diffuseColor.rgb, fall, green*uSeason.y*0.85); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17,0.135,0.115), vec3(0.46,0.50,0.56), smoothstep(0.42,0.74,tn+vUp*0.2)), uSeason.z*0.92);`,
  bush: `${FALL} diffuseColor.rgb = mix(diffuseColor.rgb, fall*0.8, green*uSeason.y*smoothstep(0.25,0.6,vVar)); ${SNOWY('0.0', '0.88')}`,
  crop: SNOWY('0.35', '0.5'),
};
// Schneehaube auf Dächern, Zäunen und Steinen
export function snowy(src) {
  const m = src.clone(); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSeason: shared.uSeason, uNoise: shared.uNoise });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN, vWQ;').replace('#include <project_vertex>', `#include <project_vertex>
      mat4 sMat = modelMatrix;
      #ifdef USE_INSTANCING
        sMat = modelMatrix * instanceMatrix;
      #endif
      vWN = mat3(sMat) * normal; vWQ = (sMat * vec4(transformed,1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN, vWQ; uniform vec4 uSeason; uniform sampler2D uNoise;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat sn = texture2D(uNoise, vWQ.xz*0.23 + vWQ.y*0.05).g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62,0.68,0.76), smoothstep(0.35,0.6,normalize(vWN).y) * smoothstep(0.0,0.35,uSeason.z*1.4 - sn*0.95));');
  }; m.customProgramCacheKey = () => 'snowy'; return m;
}
// Pflanzenmaterial: Wind, Ausweichen vor Fahrzeugen, weiche Farbvariation pro Pflanze
export function plantMaterial({ sway = 0.12, push = false, vary = 0.22, side = THREE.DoubleSide, tree = false, leaf = 'crop' } = {}) { // leaf: Verhalten übers Jahr (dec = Laubbaum, ever = Nadelbaum, blossom = Obstbaum, bush, crop)
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: shared.uTime, uWind: shared.uWind, uPush: shared.uPush, uPush2: shared.uPush2, uNoise: shared.uNoise, uSeason: shared.uSeason });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind; uniform vec4 uPush,uPush2; varying float vVar, vUp; varying vec3 vWP;')
      .replace('#include <project_vertex>', `
      vec4 wp = vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; wp = instanceMatrix * wp;
      #else
        vec3 ip = modelMatrix[3].xyz;
      #endif
      vUp = normalize(normal).y; vVar = fract(sin(dot(ip.xz, vec2(12.9898,78.233))) * 43758.5453);
      float hgt = max(0.0, wp.y - ip.y);
      float gust = sin(uTime*1.3 + ip.x*0.11 + ip.z*0.07) * 0.6 + sin(uTime*2.7 + ip.x*0.31 - ip.z*0.23 + vVar*3.0)*0.4;
      ${tree ? `float bend = hgt*hgt*0.0016*uWind; wp.x += (gust+0.5)*bend; wp.z += gust*bend*0.6;
        wp.xyz += normal * sin(uTime*2.2 + wp.x*1.7 + wp.z*1.3 + wp.y*2.0) * 0.035 * uWind * step(1.5,hgt);`
      : `float bend = hgt*${sway.toFixed(3)}*uWind; wp.x += (gust+0.35)*bend; wp.z += gust*bend*0.6;`}
      ${push ? `vec2 dv = ip.xz - uPush.xz; float pd = length(dv); float pf = smoothstep(uPush.w, uPush.w*0.35, pd) * step(0.01,uPush.w);
        wp.xz += normalize(dv+0.001) * pf * hgt * 0.7; wp.y -= pf * hgt * 0.65;
        dv = ip.xz - uPush2.xz; pd = length(dv); pf = smoothstep(uPush2.w, uPush2.w*0.35, pd) * step(0.01,uPush2.w);
        wp.xz += normalize(dv+0.001) * pf * hgt * 0.7; wp.y -= pf * hgt * 0.65;` : ''}
      vWP = wp.xyz;
      vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vVar, vUp; varying vec3 vWP; uniform sampler2D uNoise; uniform vec4 uSeason;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float green = step(diffuseColor.r, diffuseColor.g*0.995) * step(diffuseColor.b, diffuseColor.g), lum = diffuseColor.g;
      diffuseColor.rgb *= ${(1 - vary).toFixed(2)} + vVar * ${(vary * 2).toFixed(2)};
      ${tree ? 'float tn = texture2D(uNoise, vWP.xz*0.21 + vWP.y*0.17).g; diffuseColor.rgb *= 0.68 + tn*0.68; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.22,1.02,0.62), smoothstep(0.55,1.0,vVar)*0.8);' : 'float tn = texture2D(uNoise, vWP.xz*0.21 + vWP.y*0.17).g;'}
      ${SEASON_GLSL[leaf]}`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  mat.customProgramCacheKey = () => `plant${sway}|${push}|${vary}|${tree}|${leaf}`;
  return mat;
}

// Belaubung: verbeulte Kugeln plus lose Blattkarten für eine lebendige Silhouette
export function blob(B, R, r, color, x, y, z, detail = 1, squash = 0.85, center = null) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    _v.fromBufferAttribute(p, i); const key = _v.x.toFixed(2) + _v.y.toFixed(2) + _v.z.toFixed(2);
    if (!seen.has(key)) seen.set(key, 0.84 + R() * 0.3);
    const k = seen.get(key) * r; p.setXYZ(i, _v.x * k, _v.y * k * squash, _v.z * k);
    if (center) _v.multiplyScalar(0.45).add(_s.set(x - center[0], (y - center[1]) + 0.4, z - center[2]).normalize().multiplyScalar(0.75)).normalize();
    n.setXYZ(i, _v.x, _v.y, _v.z);
  }
  B.add(g, color, x, y, z, { ao: 0.5 });
}
export function leafCards(B, R, count, r, colors, x, y, z, size, squash = 0.85) {
  const P = (B.parts[B.mat] ||= { pos: [], nor: [], col: [], idx: [] });
  for (let i = 0; i < count; i++) {
    const a = R() * 6.283, u = R() * 1.7 - 0.7, q = Math.sqrt(Math.max(0, 1 - u * u)), nx = Math.cos(a) * q, ny = u, nz = Math.sin(a) * q;
    const cx = x + nx * r, cy = y + ny * r * squash, cz = z + nz * r, s = size * (0.7 + R() * 0.7);
    const d1 = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).cross(_v.set(nx, ny, nz)).normalize().add(_s.set(nx, ny, nz).multiplyScalar(0.5));
    const d2 = new THREE.Vector3().crossVectors(d1, _v.set(nx, ny, nz)).normalize(), b = P.pos.length / 3;
    _c.set(R.pick(colors)); const k = 0.72 + 0.45 * (ny * 0.5 + 0.5);
    for (const [f, g] of [[-1, 0], [0, 0.45], [1, 0], [0, -0.45]]) {
      P.pos.push(cx + (d1.x * f + d2.x * g) * s, cy + (d1.y * f + d2.y * g) * s, cz + (d1.z * f + d2.z * g) * s);
      P.nor.push(nx, ny * 0.7 + 0.35, nz); P.col.push(_c.r * k, _c.g * k, _c.b * k);
    }
    P.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
}
// einzelnes Blatt/Halm als Streifen
export function blade(P, x, y, z, ang, len, w, lean, c0, c1, up = 0.75, segs = 1, droop = 0) {
  _c.set(c0); const r0 = _c.r, g0 = _c.g, b0 = _c.b; _c.set(c1); const r1 = _c.r, g1 = _c.g, b1 = _c.b;
  const dx = Math.cos(ang), dz = Math.sin(ang), sx = -dz, sz = dx, base = P.pos.length / 3;
  const nl = Math.hypot(1 - up, up), ny = up / nl, nh = (1 - up) / nl;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, ww = w * (1 - t) * 0.5, l = lean * len * t, yy = y + len * t * Math.sqrt(Math.max(0.05, 1 - lean * lean)) - droop * len * t * t;
    const px = x + dx * l, pz = z + dz * l;
    for (const s of i === segs ? [0] : [-1, 1]) {
      P.pos.push(px + sx * ww * s, yy, pz + sz * ww * s); P.nor.push(dx * nh, ny, dz * nh);
      P.col.push(r0 + (r1 - r0) * t, g0 + (g1 - g0) * t, b0 + (b1 - b0) * t);
    }
    if (i > 0) { const a = base + (i - 1) * 2; if (i === segs) P.idx.push(a, a + 1, a + 2); else P.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
}
export const newPart = () => ({ pos: [], nor: [], col: [], idx: [] });
export function partGeo(P) { const B = new Builder(); B.parts.m = P; return B.geometry('m'); }
export { rng };
