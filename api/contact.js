// POST /api/contact  { name, email, type, message, website }  ->  { ok: true }
// Sends the enquiry to your inbox through Resend (https://resend.com, free tier).
// Env: RESEND_API_KEY (required), CONTACT_TO (default below), CONTACT_FROM (a sender on a domain verified in Resend;
// without one, Resend's onboarding@resend.dev works but only delivers to the Resend account's own email).
// Returns 503 when not configured; the page then falls back to opening the visitor's email app.
import { limited, clientIp, readBody, sameOrigin } from './_lib.js';

const TO = process.env.CONTACT_TO || 'bharath.parthiban.official@gmail.com';
const FROM = process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>';
const TYPES = new Set(['Web application', 'Mobile app', 'API or backend', 'Something else']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MAX_MESSAGE = 5000; // same limit as the form in script.js

const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    const key = process.env.RESEND_API_KEY;

    if (req.method === 'GET') return res.status(key ? 200 : 503).json({ ok: Boolean(key) });
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ error: 'Use POST.' });
    }
    if (!key) return res.status(503).json({ error: 'Form not set up.', fallback: true });
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Not allowed.' });
    if (limited(`contact:${clientIp(req)}`, 5, 60 * 60e3)) {
        return res.status(429).json({ error: 'Too many messages. Email me directly instead.' });
    }

    const body = readBody(req) || {};
    // Honeypot: real visitors never see or fill the "website" field
    if (clip(body.website, 200)) return res.status(200).json({ ok: true });

    const name = clip(body.name, 100);
    const email = clip(body.email, 200);
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const type = TYPES.has(body.type) ? body.type : 'Something else';
    if (!name || !message || !EMAIL_RE.test(email)) return res.status(400).json({ error: 'Fill in your name, a valid email and a message.' });
    if (message.length > MAX_MESSAGE) return res.status(400).json({ error: `Your message is too long. Keep it under ${MAX_MESSAGE} characters.` });

    try {
        const upstream = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                from: FROM,
                to: [TO],
                reply_to: email,
                subject: `${type} enquiry from ${name}`,
                text: `${message}\n\n${name}\n${email}\nType: ${type}`,
            }),
            signal: AbortSignal.timeout(10000),
        });
        if (!upstream.ok) {
            console.error('Resend error', upstream.status, await upstream.text().catch(() => ''));
            return res.status(502).json({ error: 'The message did not send.', fallback: true });
        }
        return res.status(200).json({ ok: true });
    } catch (err) {
        console.error('Contact failed', err?.message);
        return res.status(504).json({ error: 'The message did not send.', fallback: true });
    }
}
