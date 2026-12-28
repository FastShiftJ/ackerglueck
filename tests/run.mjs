// Führt alle Tests gleichzeitig aus: einmal das ganze Spiel in vier Bildschirmgrößen, dazu alle Systeme und Mehrfinger-Bedienung.
import { spawn } from 'node:child_process'; import path from 'node:path';
const jobs = [['first-field.mjs', 'pc'], ['first-field.mjs', 'handy'], ['first-field.mjs', 'hochkant'], ['first-field.mjs', 'ipad'], ['first-field.mjs', 'knapp'], ['systems.mjs'], ['touch.mjs']];
const res = await Promise.all(jobs.map(([f, ...a]) => new Promise((done) => { let out = ''; const p = spawn(process.execPath, [path.join(import.meta.dirname, f), ...a]); p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (code) => { console.log(process.env.VERBOSE || code ? out : out.trim().split('\n').pop()); done(code); }); })));
const bad = res.filter(Boolean).length; console.log(bad ? `\n${bad} von ${jobs.length} Testläufen fehlgeschlagen` : '\nAlle Testläufe bestanden'); process.exit(bad ? 1 : 0);
