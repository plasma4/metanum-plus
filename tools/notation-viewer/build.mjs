// node tools/notation-viewer/build.mjs → tools/notation-viewer/dist/notation-viewer.html
// One self-contained HTML file: src/index.html with src/style.css and an esbuild bundle of src/main.js
// (MetaNum+ from ../../index.js, format-metanum.js, metanum-notation.js, the merge candidates in
// ../merge-candidates, and the page). dist/ is git-ignored.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
// esbuild is a devDependency of the repository root
const esbuild = createRequire(join(here, '../../package.json'))('esbuild');
const read = (p) => readFileSync(join(here, p), 'utf8');

const bundle = await esbuild.build({
  entryPoints: [join(here, 'src/main.js')],
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  charset: 'utf8',
  legalComments: 'none',
  logLevel: 'warning',
});
const js = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'); // keep the bundle from closing its <script> tag
let html = read('src/index.html');
html = html.replace('/*INLINE:src/style.css*/', () => read('src/style.css'));
html = html.replace('/*INLINE:bundle*/', () => js);
mkdirSync(join(here, 'dist'), { recursive: true });
const out = join(here, 'dist', 'notation-viewer.html');
writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
