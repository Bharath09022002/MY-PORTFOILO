// Local preview: serves the site, /api/chat and /api/contact on http://localhost:5517
// Mirrors Vercel's cleanUrls (/case-study/field-service -> .html) and 404.html.
// Usage: npm run dev   (reads GEMINI_API_KEY from .env)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

if (existsSync(path.join(root, '.env'))) {
    for (const line of readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
}

const API = {
    '/api/chat': (await import('./api/chat.js')).default,
    '/api/contact': (await import('./api/contact.js')).default,
    '/api/brief': (await import('./api/brief.js')).default,
};
const PORT = Number(process.env.PORT) || 5517;
const HOST = process.env.HOST || '0.0.0.0';
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
    '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

function withHelpers(res) {
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); return res; };
    return res;
}

http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const api = API[url.pathname];
    if (api) {
        let raw = '';
        for await (const chunk of req) {
            raw += chunk;
            if (raw.length > 20000) return withHelpers(res).status(413).json({ error: 'Too long.' });
        }
        try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
        return api(req, withHelpers(res));
    }
    let file = path.normalize(path.join(root, decodeURIComponent(url.pathname)));
    if (!file.startsWith(root) || /[\\/](\.env|api|node_modules|\.git)([\\/]|$)/.test(file.slice(root.length))) {
        res.statusCode = 404; return res.end('Not found');
    }
    if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
    else if (!path.extname(file)) file += '.html';
    try {
        const data = await readFile(file);
        res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
        res.end(data);
    } catch {
        res.statusCode = 404;
        try {
            res.setHeader('Content-Type', TYPES['.html']);
            res.end(await readFile(path.join(root, '404.html')));
        } catch { res.end('Not found'); }
    }
}).listen(PORT, HOST, () => console.log(`Portfolio on http://localhost:${PORT}`));
