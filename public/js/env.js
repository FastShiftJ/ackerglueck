// Himmel, Sonne, Mond, Wetter und Nebel
import * as THREE from '../vendor/three.min.js';
import { shared } from './terrain.js';
import { MATS } from './geo.js';
import { clamp, lerp, damp, smooth } from './util.js';

const K = [ // Stunde, Zenit, Horizont, Sonnenfarbe, Sonnenstärke, Himmelslicht, Bodenlicht, Umgebungsstärke
  [0, '#0e1a38', '#22345a', '#8fb0ff', 1.0, '#6484c6', '#39424f', 1.3], [4.6, '#152446', '#3a4a70', '#8fb0ff', 0.85, '#6484c6', '#3a4150', 1.25],
  [6, '#4a78b4', '#f5b98a', '#ffa45e', 2.3, '#a8bfe0', '#5e503a', 0.95], [8, '#4f97d8', '#f3dfc0', '#ffcf8c', 3.9, '#bcd7f2', '#7d6a42', 0.92],
  [12.5, '#3f8fdc', '#d8e8ec', '#ffe6b8', 4.3, '#c4dff5', '#857546', 0.95], [17, '#4a8fd2', '#f6dcae', '#ffc26e', 4.1, '#c0d4ec', '#7f653c', 0.88],
  [19.4, '#4a68a4', '#ff9f62', '#ff8c44', 2.7, '#b0aacc', '#5f4838', 0.95], [20.8, '#24335f', '#8a6a86', '#9fb0ff', 0.7, '#7888c4', '#444254', 1.2], [22, '#0f1c3c', '#263a62', '#8fb0ff', 1.0, '#6484c6', '#39424f', 1.3], [24, '#0e1a38', '#22345a', '#8fb0ff', 1.0, '#6484c6', '#39424f', 1.3],
].map((k) => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], new THREE.Color(k[5]), new THREE.Color(k[6]), k[7]]);

export class Env {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; this.weather = 'sunny'; this.rain = 0; this.cloud = 0.25; this.wet = 0; this.next = 5; this.flash = 0;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.camera.near = 10; s.camera.far = 260; s.bias = -0.0006; s.normalBias = 0.05; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888866, 1.2); scene.add(this.hemi); this.spot = new THREE.SpotLight(0xffe2ae, 0, 55, 0.62, 0.7, 1.1); scene.add(this.spot, this.spot.target);
    scene.fog = new THREE.Fog(0xffffff, 60, 420); this.u = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, moonD: { value: new THREE.Vector3() }, night: { value: 0 }, cloud: { value: 0.3 }, uTime: shared.uTime, uNoise: shared.uNoise };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.0); gl_Position = p.xyww; gl_Position.z = p.w*0.99999; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,hor,sunC,sunD,moonD; uniform float night,cloud,uTime; uniform sampler2D uNoise;
      void main(){ vec3 n = normalize(d); float h = max(n.y,0.0); vec3 c = mix(hor, top, pow(smoothstep(0.0,0.62,h),0.62));
        float s = max(dot(n,sunD),0.0); c += sunC*(pow(s,6.0)*0.16 + pow(s,40.0)*0.28)*(1.0-cloud*0.7); c += sunC*smoothstep(0.9988,0.9994,s)*(1.0-night)*1.2*(1.0-cloud*0.8);
        if(night>0.01){ vec2 q = n.xz/(n.y+0.35)*3.1; vec4 st = texture2D(uNoise,q); vec2 cell = fract(q*42.0)-0.5; float rnd = texture2D(uNoise,(floor(q*42.0)+0.5)/256.0).a; float star = step(0.93,rnd)*smoothstep(0.22,0.0,length(cell))*(0.6+0.4*sin(uTime*2.0+rnd*90.0)); c += vec3(0.85,0.9,1.0)*star*night*smoothstep(0.03,0.25,h)*(1.0-cloud);
          float m = dot(n,moonD); c += vec3(0.95,0.95,0.85)*smoothstep(0.9990,0.9993,m)*night; c += vec3(0.4,0.5,0.7)*pow(max(m,0.0),90.0)*0.35*night; }
        if(n.y>0.015){ vec2 p = n.xz/(n.y+0.16); float a = texture2D(uNoise,p*0.055+uTime*0.0011).r, b = texture2D(uNoise,p*0.16+uTime*0.0017).r, e = texture2D(uNoise,p*0.42-uTime*0.0012).g; float f = a*0.62+b*0.27+e*0.11; float lo = mix(0.60,0.26,cloud); float k = smoothstep(lo,lo+0.17,f)*smoothstep(0.015,mix(0.14,0.4,cloud),n.y);
          vec3 lit = mix(vec3(1.0,0.985,0.96), hor*1.08, 0.35), dark = mix(hor*0.9, vec3(0.50,0.54,0.60), 0.35+cloud*0.4); vec3 cc = mix(lit, dark, smoothstep(lo+0.05,lo+0.40,f)*(0.45+cloud*0.5)); cc = mix(cc, sunC, pow(s,5.0)*0.35); cc *= mix(1.0,0.26,night); c = mix(c,cc,k*0.92); }
        gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-0.5)/255.0,1.0); }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), mat); this.sky.frustumCulled = false; this.sky.renderOrder = 1; scene.add(this.sky);
    this.makeEnvMap(); this.tmp = { t: new THREE.Color(), h: new THREE.Color(), s: new THREE.Color(), a: new THREE.Color(), b: new THREE.Color() };
  }
  makeEnvMap() { // schlichte Umgebung für Lackspiegelungen
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(0.85,0.82,0.72),vec3(0.35,0.55,0.85),smoothstep(0.0,0.7,n.y)); c=mix(c,vec3(0.16,0.17,0.08),smoothstep(0.04,-0.08,n.y)); c+=vec3(1.0,0.85,0.6)*pow(max(dot(n,normalize(vec3(0.5,0.6,0.4))),0.0),24.0)*5.0; gl_FragColor=vec4(c,1.0);}' });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), m)); const p = new THREE.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s).texture; p.dispose();
  }
  setQuality(q) { const s = this.sun.shadow; this.sun.castShadow = q.shadow > 0; if (q.shadow) { if (s.map) { s.map.dispose(); s.map = null; } s.mapSize.set(q.shadow, q.shadow); const e = (this.ext = q.shadowExt); Object.assign(s.camera, { left: -e, right: e, top: e, bottom: -e }); s.camera.updateProjectionMatrix(); s.radius = q.shadow > 1500 ? 2.2 : 1.6; } this.far = q.far; }
  pickWeather(rnd = Math.random()) { this.weather = this.weather === 'rain' ? (rnd < 0.6 ? 'cloudy' : 'sunny') : rnd < 0.5 ? 'sunny' : rnd < 0.74 ? 'cloudy' : 'rain'; this.next = 2.5 + Math.random() * 5; if (this.weather === 'rain') this.next = 1.5 + Math.random() * 2.5; }
  update(dt, hour, dHour, focus, cam, lampOn) {
    const S = shared.uSeason.value;
    this.next -= dHour; if (this.next <= 0) this.pickWeather();
    const tc = { sunny: 0.18, cloudy: 0.62, rain: 0.95 }[this.weather]; this.cloud = damp(this.cloud, tc, 0.12, dt); this.rain = damp(this.rain, this.weather === 'rain' && this.cloud > 0.75 ? 1 : 0, 0.35, dt); if (this.rain < 0.004) this.rain = 0; this.wet = clamp(this.wet + (this.rain > 0.2 ? dt / 18 : -dt / 55), 0, 1);
    shared.uWet.value = this.wet * (1 - S.z); shared.uWind.value = 0.7 + this.cloud * 0.9; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= hour) i++; const A = K[i], B = K[i + 1], t = clamp((hour - A[0]) / (B[0] - A[0])), T = this.tmp; T.t.lerpColors(A[1], B[1], t); T.h.lerpColors(A[2], B[2], t); T.s.lerpColors(A[3], B[3], t); T.a.lerpColors(A[5], B[5], t); T.b.lerpColors(A[6], B[6], t);
    const night = (this.night = 1 - smooth(4.9, 6.6, hour) * (1 - smooth(19.6, 21.2, hour))), gl = this.cloud * (1 - night * 0.6), gr = (c, k) => { const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; c.r = lerp(c.r, l * 0.98, k); c.g = lerp(c.g, l, k); c.b = lerp(c.b, l * 1.04, k); };
    gr(T.t, gl * 0.75); gr(T.h, gl * 0.7); T.t.multiplyScalar(1 - gl * 0.12); T.h.multiplyScalar(1 - gl * 0.36);
    const day = clamp((hour - 5.2) / 15.2), az = lerp(-1.5, 1.5, day), el = Math.sin(day * Math.PI) * 1.0 + 0.1, D = this.u.sunD.value.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * 0.75 + 0.15).normalize(); if (hour < 5 || hour > 20.6) D.y = -0.3; this.u.moonD.value.set(-0.45, 0.62, 0.55).normalize(); const L = night > 0.75 ? this.u.moonD.value : D;
    const sw = night > 0.5 ? smooth(0.6, 0.9, night) : 1 - night * 1.8; this.sun.color.copy(T.s); this.sun.intensity = lerp(A[4], B[4], t) * (1 - gl * 0.62) * clamp(sw, 0.12, 1); this.hemi.color.copy(T.a); this.hemi.groundColor.copy(T.b); this.hemi.intensity = lerp(A[7], B[7], t) * (1 + gl * 0.12); this.scene.environmentIntensity = lerp(0.75, 0.16, night);
    if (this.ext) { const g = this.ext * 2 / this.sun.shadow.mapSize.x, fx = Math.round(focus.x / g) * g, fz = Math.round(focus.z / g) * g; this.sun.target.position.set(fx, focus.y, fz); } else this.sun.target.position.copy(focus); this.sun.position.copy(this.sun.target.position).addScaledVector(L.y < 0.1 ? this.tmpV.set(L.x, 0.1, L.z).normalize() : L, 130);
    const U = this.u, sr = (c, o) => o.copy(c).convertLinearToSRGB(); sr(T.t, U.top.value); sr(T.h, U.hor.value); sr(T.s, U.sunC.value); U.night.value = night; U.cloud.value = clamp(this.cloud); this.scene.fog.color.copy(T.h); this.scene.fog.near = lerp(70, 18, this.rain) * (1 - 0.3 * night); this.scene.fog.far = lerp(this.far, 300, this.rain);
    this.hemi.groundColor.lerp(this.snowC, S.z * 0.45 * (1 - night)); this.sun.color.lerp(this.fallC, S.y * 0.16); this.sun.intensity *= 1 - S.z * 0.2; MATS.w.emissiveIntensity = night * 1.25; MATS.l.emissiveIntensity = lampOn ? 1.6 : 0.12; MATS.b.emissiveIntensity = 0.12;
  }
  headlight(v, on, _p = new THREE.Vector3(), _q = new THREE.Vector3()) { this.spot.intensity = on ? 230 * this.night : 0; if (!on) return; v.world(v.model.lamp, _p); this.spot.position.copy(_p); _q.set(v.model.lamp[0], v.model.lamp[1] - 1.7, v.model.lamp[2] + 9).applyMatrix4(v.model.body.matrixWorld); this.spot.target.position.copy(_q); this.spot.target.updateMatrixWorld(); }
}
Env.prototype.tmpV = new THREE.Vector3(); Env.prototype.snowC = new THREE.Color('#a9bccd'); Env.prototype.fallC = new THREE.Color('#ff9a4e');
export const WEATHER_NAMES = { sunny: 'Sonnig', cloudy: 'Bewölkt', rain: 'Regen' };
