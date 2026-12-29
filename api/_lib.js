// Shared helpers for the serverless functions. Files starting with "_" are not routes on Vercel.

const MAX_KEYS = 50000;
const SWEEP_EVERY_MS = 60e3;
const buckets = new Map(); // key -> { hits: timestamps, windowMs }, least recently used first
let lastSweep = 0;

// Sliding-window limit per key. Best effort: memory is per server instance.
// Refused requests are not recorded, so retrying never extends the wait.
export function limited(key, limit, windowMs) {
    const now = Date.now();
    if (now - lastSweep >= SWEEP_EVERY_MS) {
        lastSweep = now;
        for (const [k, b] of buckets) if (now - b.hits[b.hits.length - 1] >= b.windowMs) buckets.delete(k);
    }
    const hits = (buckets.get(key)?.hits || []).filter((t) => now - t < windowMs);
    const blocked = hits.length >= limit;
    if (!blocked) hits.push(now);
    buckets.delete(key);
    buckets.set(key, { hits, windowMs });
    if (buckets.size > MAX_KEYS) buckets.delete(buckets.keys().next().value);
    return blocked;
}

// Daily cap on AI calls from all visitors (chat and brief). Per server instance, like the limits above.
// Call it only after the request has been checked, so bad requests don't use it up.
const DAILY_LIMIT = Number(process.env.CHAT_DAILY_LIMIT) || 1500;
let day = '';
let dayCount = 0;
export function overDailyBudget() {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) { day = today; dayCount = 0; }
    if (dayCount >= DAILY_LIMIT) return true;
    dayCount += 1;
    return false;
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
