// POST /api/chat  { messages: [{ role: 'user' | 'assistant', content: string }] }  ->  { reply: string, sources: string[] }
// GET  /api/chat  ->  { ok: boolean }   (the page hides the widget when this fails)
// Runs as a Vercel serverless function, and locally through dev-server.js.
// The Gemini key is read from the GEMINI_API_KEY environment variable and never sent to the browser.
import { SYSTEM_PROMPT } from './_profile.js';
import { limited, clientIp, readBody, sameOrigin } from './_lib.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-flash-lite-latest';
const MAX_MESSAGES = 12;
const MAX_CHARS = 600;
const MAX_OUTPUT_TOKENS = 500;
const RATE_LIMIT = 20;              // requests
const RATE_WINDOW_MS = 10 * 60e3;   // per 10 minutes per IP (best effort: per server instance)
const DAILY_LIMIT = Number(process.env.CHAT_DAILY_LIMIT) || 1500; // all visitors, per instance per day
const SOURCE_IDS = new Set(['about', 'services', 'experience', 'skills', 'projects', 'case-study', 'process', 'contact']);

let day = '';
let dayCount = 0;
function overDailyBudget() {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) { day = today; dayCount = 0; }
    dayCount += 1;
    return dayCount > DAILY_LIMIT;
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

// Splits the trailing "SOURCES: a, b" line off the model's answer.
function splitSources(text) {
    const lines = text.trim().split('\n');
    const last = lines[lines.length - 1] || '';
    const m = last.match(/^\s*\**\s*sources?\s*:\s*(.*)$/i);
    if (!m) return { reply: text.trim(), sources: [] };
    const sources = [...new Set(m[1].split(/[,\s]+/).map((s) => s.toLowerCase().replace(/[^a-z-]/g, '')).filter((s) => SOURCE_IDS.has(s)))].slice(0, 3);
    return { reply: lines.slice(0, -1).join('\n').trim(), sources };
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    const key = process.env.GEMINI_API_KEY;

    if (req.method === 'GET') return res.status(key ? 200 : 503).json({ ok: Boolean(key) });
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ error: 'Use POST.' });
    }
    if (!key) return res.status(503).json({ error: 'The assistant is not set up yet.' });
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Not allowed.' });

    if (limited(`chat:${clientIp(req)}`, RATE_LIMIT, RATE_WINDOW_MS)) {
        return res.status(429).json({ error: 'Too many questions in a short time. Try again in a few minutes.' });
    }
    if (overDailyBudget()) return res.status(429).json({ error: 'The assistant has answered a lot today. Try again tomorrow.' });

    const messages = cleanMessages(readBody(req)?.messages);
    if (!messages) return res.status(400).json({ error: 'Send a question.' });

    const payload = JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { temperature: 0.4, maxOutputTokens: MAX_OUTPUT_TOKENS },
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
        const text = (data.candidates?.[0]?.content?.parts || [])
            .filter((p) => !p.thought)
            .map((p) => p.text || '')
            .join('')
            .trim();
        const { reply, sources } = splitSources(text);
        if (!reply) return res.status(502).json({ error: 'The assistant had no answer for that. Try asking another way.' });
        return res.status(200).json({ reply, sources });
    } catch (err) {
        console.error('Chat failed', err?.message);
        return res.status(504).json({ error: 'The assistant took too long. Try again.' });
    }
}
