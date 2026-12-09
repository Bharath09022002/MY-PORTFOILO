// Shared helpers for the serverless functions. Files starting with "_" are not routes on Vercel.

const buckets = new Map();

// Sliding-window limit per key. Best effort: memory is per server instance.
export function limited(key, limit, windowMs) {
    const now = Date.now();
    const list = (buckets.get(key) || []).filter((t) => now - t < windowMs);
    list.push(now);
    buckets.set(key, list);
    if (buckets.size > 5000) buckets.clear();
    return list.length > limit;
}

export function clientIp(req) {
    return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();
}

export function readBody(req) {
    let body = req.body;
    if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch { body = null; }
    }
    return body && typeof body === 'object' ? body : null;
}

// Rejects cross-site POSTs from other origins. Same-origin and server-to-server calls pass.
export function sameOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true;
    try {
        return new URL(origin).host === req.headers.host;
    } catch {
        return false;
    }
}
