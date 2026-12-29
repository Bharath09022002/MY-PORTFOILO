# Bharath Parthipan — portfolio

Static site (HTML, CSS, JS with GSAP and Lenis, and a plain WebGL particle scene in `scene.js`) plus two serverless functions in `api/`.

## Run locally

```
npm run dev
```

Opens on http://localhost:5517 (add `?motion=1` if Windows "reduce motion" is on). Needs Node 20+ and a `.env` file copied from `.env.example`.

## Deploy on Vercel

1. vercel.com → Add New → Project → import `MY-PORTFOILO`. Framework preset: **Other**. No build command.
2. The site is at `my-portfoilo-mocha.vercel.app`. If the address changes, replace it in `index.html`, `cv.html`, `case-study/*.html`, `sitemap.xml`, `robots.txt` and `public/og-card.png`'s footer text, then regenerate the CV PDF (see below).
3. Settings → Environment Variables: `GEMINI_API_KEY`, and `RESEND_API_KEY` for the contact form (see `.env.example`).
4. Analytics → enable Web Analytics. The script loads only on the deployed site.
5. Google Search Console → add the site → submit `/sitemap.xml`.

## What runs where

| Path | What it does |
|---|---|
| `api/chat.js` | AI assistant (Gemini). Cites the page sections it used. 20 questions per 10 min per IP, 1,500 AI calls per day per instance (shared with the brief), same-origin only. `GET` is a health check; the widget hides itself when it fails. |
| `api/contact.js` | Contact form via Resend. Honeypot + 5 messages per hour per IP. Without `RESEND_API_KEY` the form opens the visitor's email app instead. |
| `api/_profile.js` | Everything the assistant knows, tagged by section. Update it when the site changes. |
| `api/_lib.js` | Rate limiting and request helpers. |
| `case-study/field-service.html` | Field-service app case study (`/case-study/field-service`). |
| `vercel.json` | Clean URLs, security headers, caching for `public/`. |

Quick navigation: press Ctrl/⌘ + K or `/` on the site.

## Build and deploy
- `npm run dev`: local site with the AI chat, brief and contact APIs on http://localhost:5517
- `npm run build`: minified copy in `dist/`. Vercel runs this automatically (`vercel.json` sets the build command and output folder).
- The service worker (offline support) only registers on the deployed site, never on localhost.

## Things to fill in
- **Booking link:** set `BOOKING_URL` at the top of `script.js` to your Cal.com or Calendly link. The "Book a call" buttons stay hidden until you do.
- **CV:** edit `cv.html`, then regenerate the PDF while `npm run dev` is running:
  `"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --no-pdf-header-footer --print-to-pdf="public\Bharath-Parthipan-CV.pdf" http://localhost:5517/cv`
- **AI knowledge:** `api/_profile.js` is everything the chat knows. Update it whenever the site changes.

## Credits
- Earth's land outline (`public/shapes/land.bin`) from [Natural Earth](https://www.naturalearthdata.com) (public domain).
