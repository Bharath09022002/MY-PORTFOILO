# Bharath Parthipan — portfolio

Static site (HTML, CSS, JS with GSAP, Lenis and Three.js) plus two serverless functions in `api/`.

## Run locally

```
npm run dev
```

Opens on http://localhost:5517 (add `?motion=1` if Windows "reduce motion" is on). Needs Node 20+ and a `.env` file copied from `.env.example`.

## Deploy on Vercel

1. vercel.com → Add New → Project → import `MY-PORTFOILO`. Framework preset: **Other**. No build command.
2. Project name: `bharathparthipan` (gives `bharathparthipan.vercel.app`). If you use another name or a custom domain, replace `bharathparthipan.vercel.app` in `index.html`, `case-study/field-service.html`, `sitemap.xml`, `robots.txt` and `public/og-card.png`'s footer text.
3. Settings → Environment Variables: `GEMINI_API_KEY`, and `RESEND_API_KEY` for the contact form (see `.env.example`).
4. Analytics → enable Web Analytics. The script loads only on the deployed site.
5. Google Search Console → add the site → submit `/sitemap.xml`.

## What runs where

| Path | What it does |
|---|---|
| `api/chat.js` | AI assistant (Gemini). Cites the page sections it used. 20 questions per 10 min per IP, 1,500 per day per instance, same-origin only. `GET` is a health check; the widget hides itself when it fails. |
| `api/contact.js` | Contact form via Resend. Honeypot + 5 messages per hour per IP. Without `RESEND_API_KEY` the form opens the visitor's email app instead. |
| `api/_profile.js` | Everything the assistant knows, tagged by section. Update it when the site changes. |
| `api/_lib.js` | Rate limiting and request helpers. |
| `case-study/field-service.html` | Field-service app case study (`/case-study/field-service`). |
| `vercel.json` | Clean URLs, security headers, caching for `public/`. |

Quick navigation: press Ctrl/⌘ + K or `/` on the site.
