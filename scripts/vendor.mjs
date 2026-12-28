// Bündelt Three.js aus node_modules in eine einzige lokale Datei (kein CDN) und kopiert die Schrift.
import { build } from 'esbuild';
import { copyFileSync, readFileSync } from 'node:fs';
const v = JSON.parse(readFileSync('node_modules/three/package.json', 'utf8')).version;
await build({
  stdin: { contents: "export * from 'three';", resolveDir: process.cwd() },
  bundle: true, minify: true, format: 'esm', target: 'es2021', legalComments: 'none',
  banner: { js: `/* three.js r${v} | MIT License | Copyright 2010-present three.js authors | https://threejs.org/license */` },
  outfile: 'public/vendor/three.min.js',
});
for (const w of [500, 700, 800])
  copyFileSync(`node_modules/@fontsource/baloo-2/files/baloo-2-latin-${w}-normal.woff2`, `public/fonts/baloo-2-${w}.woff2`);
console.log('three.js', v, 'lokal abgelegt');
