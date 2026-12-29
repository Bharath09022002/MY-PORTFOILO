// npm run build  ->  dist/  (what Vercel serves; api/ stays at the root as serverless functions)
// Minifies script.js, scene.js, sw.js and style.css with esbuild; copies everything else as is.
import { build } from 'esbuild';
import { cp, mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, 'dist');

const COPY = ['index.html', 'cv.html', '404.html', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'case-study', 'public'];
const MINIFY = ['script.js', 'scene.js', 'sw.js', 'style.css'];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const item of COPY) {
    await cp(path.join(root, item), path.join(out, item), { recursive: true });
}

await build({
    entryPoints: MINIFY.map((f) => path.join(root, f)),
    outdir: out,
    minify: true,
    bundle: false,
    target: ['es2020', 'chrome100', 'safari15'],
    legalComments: 'none',
    logLevel: 'warning',
});

for (const f of MINIFY) {
    const before = (await stat(path.join(root, f))).size;
    const after = (await stat(path.join(out, f))).size;
    console.log(`${f.padEnd(12)} ${(before / 1024).toFixed(1)} KB -> ${(after / 1024).toFixed(1)} KB`);
}
console.log('Built to dist/');
