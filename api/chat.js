// POST /api/chat  { messages: [{ role: 'user' | 'assistant', content: string }] }  ->  { reply: string }
// Runs as a Vercel serverless function, and locally through dev-server.js.
// The Gemini key is read from the GEMINI_API_KEY environment variable and never sent to the browser.
import { SYSTEM_PROMPT } from './_profile.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-flash-lite-latest';
const MAX_MESSAGES = 12;
const MAX_CHARS = 600;
const RATE_LIMIT = 20;              // requests
const RATE_WINDOW_MS = 10 * 60e3;   // per 10 minutes per IP (best effort: per server instance)
const hits = new Map();

function limited(ip) {
    const now = Date.now();
    const list = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
    list.push(now);
    hits.set(ip, list);
    if (hits.size > 5000) hits.clear();
    return list.length > RATE_LIMIT;
}

function cleanMessages(raw) {
    if (!Array.isArray(raw)) return null;
    const msgs = raw
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_CHARS) }))
        .filter((m) => m.content)
        .slice(-MAX_MESSAGES);
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null;
    return msgs;
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Use POST.' });
    }

    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(500).json({ error: 'The assistant is not set up yet.' });

    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();
    if (limited(ip)) return res.status(429).json({ error: 'Too many questions in a short time. Try again in a few minutes.' });

    let body = req.body;
    if (typeof body === 'string') {
        try { body = JSON.parse(body); } catch { body = null; }
    }
    const messages = cleanMessages(body?.messages);
    if (!messages) return res.status(400).json({ error: 'Send a question.' });

    const payload = JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
    });
    const call = (model, ms) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: payload,
        signal: AbortSignal.timeout(ms),
    });

    try {
        // One retry on a second model when the first is overloaded or slow
        let upstream;
        try {
            upstream = await call(MODEL, 12000);
        } catch {
            upstream = null;
        }
        if (!upstream || upstream.status >= 500 || upstream.status === 429) {
            upstream = await call(FALLBACK_MODEL, 15000);
        }
        const data = await upstream.json().catch(() => ({}));
        if (!upstream.ok) {
            console.error('Gemini error', upstream.status, data?.error?.message);
            const status = upstream.status === 429 ? 429 : 502;
            return res.status(status).json({ error: status === 429 ? 'The assistant is busy. Try again in a minute.' : 'The assistant could not answer. Try again.' });
        }
        const reply = (data.candidates?.[0]?.content?.parts || [])
            .filter((p) => !p.thought)
            .map((p) => p.text || '')
            .join('')
            .trim();
        if (!reply) return res.status(502).json({ error: 'The assistant had no answer for that. Try asking another way.' });
        return res.status(200).json({ reply });
    } catch (err) {
        console.error('Chat failed', err?.message);
        return res.status(504).json({ error: 'The assistant took too long. Try again.' });
    }
}
