// Einstieg: Laden, Qualitätsstufen, Bildschleife
import * as THREE from '../vendor/three.min.js';
import { buildTerrain, terrainMesh, buildSharedTextures, shared, heightAt } from './terrain.js';
import { Env } from './env.js';
import { Nature } from './nature.js';
import { Buildings } from './buildings.js';
import { Particles, lampGlow } from './particles.js';
import { Audio } from './audio.js';
import { Input, isTouch } from './input.js';
import { Game, SAVE_KEY } from './game.js';
import { Field } from './fields.js';
import { UI } from './ui.js';
import { person } from './models.js';
import { SeasonFx, seasonOf } from './season.js';
import { addPens, Fest, Gates, Balloon } from './extras.js';
import { addCircle } from './colliders.js';
import { clamp, damp } from './util.js';

const $ = (s) => document.querySelector(s), url = new URLSearchParams(location.search), SET = 'ackerglueck.settings';
const settings = { gfx: 'auto', shadow: 1, vol: { master: 0.8, engine: 0.7, nature: 0.7, music: 0.4 } };
try { const s = JSON.parse(localStorage.getItem(SET)); if (s) { Object.assign(settings, s, { vol: { ...settings.vol, ...s.vol } }); } } catch { /* Standardwerte */ }

const Q = {
  low: { pr: 1, grass: 2600, lod: 24, crop: 16, shadow: 0, shadowExt: 0, far: 330, treeShadow: false, cropShadow: false, part: 0.45 },
  mid: { pr: 1.5, grass: 9000, lod: 48, crop: 30, shadow: 1024, shadowExt: 34, far: 420, treeShadow: true, cropShadow: false, part: 0.75 },
  high: { pr: 2, grass: 24000, lod: 85, crop: 58, shadow: 2048, shadowExt: 46, far: 500, treeShadow: true, cropShadow: true, part: 1 },
};
const canvas = $('#c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, 0.3, 900);
let game, ui, env, nature, buildings, particles, audio, input, glow, quality, autoLevel, scale = 1, marker, villagers = [], lost = false, fx, fest, gates, balloon, festGlow;

const step = (p, t) => { $('#bar').style.width = p + '%'; if (t) $('#load').textContent = t; return new Promise((r) => setTimeout(r, 16)); };
function guess() { const m = navigator.deviceMemory || 8, c = navigator.hardwareConcurrency || 4; if (isTouch()) return m <= 3 || c <= 4 ? 'low' : 'mid'; return c <= 4 ? 'mid' : 'high'; }
function applyQuality() {
  const n = settings.gfx === 'auto' ? autoLevel : settings.gfx; quality = { ...Q[n], name: n }; if (!settings.shadow) quality.shadow = 0; env.setQuality(quality); nature.setQuality(quality); Field.castShadow = quality.cropShadow && quality.shadow > 0; particles.scale = quality.part; if (fx) fx.part = quality.part; if (game) for (const f of game.fields) for (const c of f.chunks) for (const m of c.meshes.values()) m.castShadow = Field.castShadow; scale = 1; resize();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality.pr) * scale); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const H = renderer.domElement.height; particles.u.uH.value = H / (2 * Math.tan(camera.fov * Math.PI / 360)); }

// Auflösung und Stufe an die gemessene Bildrate anpassen
const perf = { t: 0, n: 0, bad: 0, good: 0, fps: 60 };
function adapt(dt) { perf.t += dt; perf.n++; if (perf.t < 1.2) return; const fps = (perf.fps = perf.n / perf.t); perf.t = perf.n = 0; if (url.has('fixed')) return; if (fps < 42) { perf.bad++; perf.good = 0; } else if (fps > 56) { perf.good++; perf.bad = 0; } else perf.bad = perf.good = 0; if (perf.bad >= 2) { perf.bad = 0; if (scale > 0.66) { scale = Math.max(0.62, scale - 0.13); resize(); } else if (settings.gfx === 'auto' && autoLevel !== 'low') { autoLevel = autoLevel === 'high' ? 'mid' : 'low'; applyQuality(); } } else if (perf.good >= 5 && scale < 1) { perf.good = 0; scale = Math.min(1, scale + 0.08); resize(); } }

const _p = new THREE.Vector3(), _f = new THREE.Vector3(); let last = 0, demo = 0;
function simulate(dt) { if (game.running && !game.paused) game.update(dt); }
function visuals(dt) {
  shared.uTime.value += dt; const s = game.state, P = game.player; if (game.running) game.cam.update(dt, P); else { demo += dt * 0.035; const a = 0.12 + Math.sin(demo) * 0.4, r = 50, por = innerWidth < innerHeight; camera.position.set(Math.sin(a) * r, 9.5, Math.cos(a) * r + 4); camera.position.y = Math.max(camera.position.y, heightAt(camera.position.x, camera.position.z) + 8); camera.lookAt(-2, por ? 4 : 5.5, -14); }
  camera.updateMatrixWorld(); camera.getWorldDirection(_f); const V = P.vehicle, l = Math.hypot(_f.x, _f.z) || 1, k = quality.shadowExt * 0.45; _p.set(camera.position.x + _f.x / l * k, camera.position.y, camera.position.z + _f.z / l * k); if (game.running) _p.y = P.vehicle ? V.model.root.position.y : P.y; else _p.set(-4, 0, -4);
  fx.update(game.running && game.paused ? 0 : dt, s, env, camera.position, particles.u.uH.value, !game.running); const snow = shared.uSeason.value.z;
  env.update(dt, game.running ? s.hour : 17.6, game.running && !game.paused ? dt / 30 * (s.tut >= 0 ? 0.5 : 1) : 0, _p, camera, !!V && env.night > 0.3); if (V) { env.headlight(V, env.night > 0.3); shared.uPush.value.set(V.x + Math.sin(V.yaw) * 1.2, 0, V.z + Math.cos(V.yaw) * 1.2, V.combine ? 1.9 : V.model.tw[0] + 0.75); } else { env.headlight(null, false); shared.uPush.value.set(P.x, 0, P.z, 0.55); }
  P.m.g.visible = !(game.running && game.cam.mode === 'cab'); nature.update(camera.position, _f.x / l, _f.z / l); buildings.update(dt, shared.uWind.value); particles.update(dt, camera, env.night); particles.setRain(env.rain * (1 - snow), camera.position); const festOn = game.running && game.festNow; fest.update(dt, shared.uTime.value, festOn, seasonOf(s), camera.position, s.hour, particles); festGlow(festOn ? env.night * 0.8 : 0, particles.u.uH.value); gates.update(game.running ? game.race : null); balloon.update(shared.uTime.value, game.running && game.rank >= 5, s.paint.t1 || ''); glow(env.night, particles.u.uH.value); const B = { n: 5 }; for (const f of game.fields) f.updateVisual(dt, camera.position, quality.crop, B);
  for (const v of game.vehicles) v.blob.material.opacity = 1; const T = game.running && game.guide()?.target; marker.visible = !!T; if (T) { marker.position.set(T.x, heightAt(T.x, T.z) + 4.4 + Math.sin(shared.uTime.value * 3) * 0.3, T.z); marker.rotation.y += dt * 1.6; } villagers.forEach((v, i) => { const t = shared.uTime.value + i * 1.7; v.arms[0].rotation.x = Math.sin(t * 1.4) * 0.12 - 0.1; v.arms[1].rotation.x = i % 2 ? -0.9 + Math.sin(t * 2.1) * 0.25 : Math.sin(t) * 0.1; v.g.rotation.y = v.y0 + Math.sin(t * 0.4) * 0.25; });
  const A = V ? { rpm: V.rpm, load: V.load, tone: V.spec.tone, dist: 1, speed: Math.abs(V.v) } : { rpm: 0, load: 0, tone: 1, dist: 0, speed: 0 }; audio.update(dt, { ...A, inside: game.cam.mode === 'cab' && V && !V.model.openCab, work: game.paused ? 0 : game.fx.work, harvest: game.paused ? 0 : game.fx.harv, rain: env.rain * (1 - snow), night: env.night, wind: env.cloud, snow, fest: festOn ? clamp(1.15 - Math.hypot(camera.position.x - 28.5, camera.position.z + 122.5) / 75) : 0 });
}
function frame(now) {
  requestAnimationFrame(frame); if (lost || window.__hold) return; const raw = Math.min(0.25, (now - last) / 1000 || 0.016); last = now; if (document.hidden) return; const dt = Math.min(raw, 0.07); input.pollPad(raw, ui.open ? $('#modal') : game.running ? null : $('#menu')); simulate(dt); visuals(dt); renderer.render(scene, camera); if (game.running) { ui.update(raw); adapt(raw); }
}
const fade = (fn) => { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => f.classList.remove('on'), 250); }, 650); };
function saveSettings() { audio.set = settings.vol; audio.applyVolumes(); try { localStorage.setItem(SET, JSON.stringify(settings)); } catch { /* ohne Speicher weiter */ } }

async function boot() {
  await step(6); buildTerrain(); await step(28, 'Wege werden geharkt …'); buildSharedTextures(Math.min(4, renderer.capabilities.getMaxAnisotropy())); scene.add(terrainMesh()); env = new Env(scene, renderer); await step(42, 'Häuser werden gebaut …'); buildings = new Buildings(scene); addPens(buildings); await step(58, 'Bäume werden gepflanzt …'); nature = new Nature(scene); await step(74, 'Der Traktor wird betankt …'); particles = new Particles(scene); fx = new SeasonFx(scene); fest = new Fest(scene); gates = new Gates(scene); balloon = new Balloon(scene); glow = lampGlow(scene, buildings.lamps); festGlow = lampGlow(scene, fest.lamps.filter((_, i) => i % 4 === 1)); audio = new Audio(); audio.set = settings.vol; input = new Input(canvas); input.enabled = false;
  autoLevel = ['low', 'mid', 'high'].includes(url.get('q')) ? url.get('q') : guess(); applyQuality(); try { await Promise.race([document.fonts.load('800 34px "Baloo 2"'), new Promise((r) => setTimeout(r, 1500))]); } catch { /* Ersatzschrift */ }
  game = new Game({ scene, camera, env, nature, buildings, particles, audio, input }); applyQuality();
  marker = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4), new THREE.MeshLambertMaterial({ color: '#f6bb2f', emissive: '#a86f00', emissiveIntensity: 0.7 })); cone.rotation.x = Math.PI; marker.add(cone); marker.visible = false; scene.add(marker);
  for (const [x, z, y, o] of [[21, -100.9, 0.3, { shirt: '#3f6b52', pants: '#5a4638', hat: '#7b5334' }], [-6, -110.6, 3.0, { shirt: '#c9685a', pants: '#e8dcc0', skirt: true, straw: false, hair: '#8c4a2a' }], [-13, -111.4, 3.3, { shirt: '#5f7fa8', pants: '#4a3f36', hat: '#e3c069' }], [-9.6, -104.6, 2.6, { shirt: '#8a5f9c', pants: '#54616e', skirt: true, straw: false, hair: '#d9c9a4' }], [3, -119, 1.0, { shirt: '#d29a3a', pants: '#39424a', straw: false }]]) { const p = person(o); p.g.position.set(x, heightAt(x, z) + (x === 21 ? 0.1 : 0), z); p.g.rotation.y = p.y0 = y; scene.add(p.g); villagers.push(p); addCircle(x, z, 0.35, 1.7); }
  await step(88, 'Gleich geht es los …'); visuals(0.016); renderer.compile(scene, camera); renderer.render(scene, camera); await step(100);
  ui = new UI(game, input, settings, { settings: (q) => { if (q) { perf.bad = 0; applyQuality(); } saveSettings(); }, fade, project: (x, z) => new THREE.Vector3(x, heightAt(x, z) + 2.2, z).project(camera), play, quit: () => { game.save(); game.running = false; game.leaveSeat(); input.enabled = false; $('#hud').hidden = true; $('#menu').classList.remove('out'); $('#menu').hidden = false; env.rain = 0; env.wet = 0; env.weather = 'sunny'; ui.menu(); } });
  ui.menu(); input.onLook = (x, y) => { if (game.running && !ui.open) game.cam.look(x, y); }; input.onZoom = (z) => { game.cam.zoom = clamp(game.cam.zoom * z, 0.55, 2.2); }; for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.unlock(), { passive: true });
  addEventListener('resize', resize); const persist = () => { if (game.running) game.save(); }; addEventListener('pagehide', persist); document.addEventListener('visibilitychange', () => { audio.mute = document.hidden; audio.applyVolumes(); if (document.hidden) persist(); else last = performance.now(); }); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; persist(); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  if (url.has('debug')) window.__ack = { game, ui, env, nature, renderer, scene, camera, perf, settings, SAVE_KEY, shared, advance(sec, h = 1 / 60) { for (let t = 0; t < sec; t += h) simulate(h); }, draw(d = 0.016) { visuals(d); renderer.render(scene, camera); ui.t = 1; ui.update(0.1); }, get quality() { return quality; }, get scale() { return scale; } };
  requestAnimationFrame((t) => { last = t; frame(t); });
}
function play(slot) { const has = Game.peek(slot); fade(() => { if (!has || !game.load(slot)) game.newGame(slot); game.running = true; game.paused = false; input.enabled = true; input.clear(); $('#menu').classList.add('out'); setTimeout(() => { if (game.running) $('#menu').hidden = true; }, 500); $('#hud').hidden = false; ui.cache = {}; ui.drawTut(); }); }
boot().catch((e) => { console.error(e); $('#load').textContent = 'Das Spiel konnte nicht starten: ' + e.message; });
