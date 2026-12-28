# Rebuild prompt

Paste everything below the line into your coding agent, opened in the parent folder `C:\portfolio`. The agent builds in a new folder, so the current site stays untouched until you switch over.

---

You are rebuilding Bharath Parthipan's portfolio site. Keep the design, content and features. Replace the code structure and remove the known bugs.

- **Old project (read only):** `MY-PORTFOILO/`
- **New project (all your work):** `portfolio-rebuild/`

Read these first, in the old project: `docs/BUG_REPORT.md`, `index.html`, `style.css`, `script.js`, `api/`, `docs/STATUS.md`.

## Rules

1. Do the phases in order, one at a time. A phase is done only when its gate passes.
2. Keep `docs/STATUS.md` in the new project. After each phase, record its state (TODO, IN_PROGRESS, DONE, BLOCKED), the commit, and the real gate output. Never write output you did not see.
3. Commit each finished phase as `phase-N: <title>`. If you must stop early, commit `wip: phase-N` and write the exact stopping point and next action.
4. If a gate fails, fix it and run it again. After three failed attempts, mark the phase BLOCKED, list what you tried, and stop.
5. No placeholders and no invented facts. All site text comes from the old `index.html`, `cv.html`, `case-study/*.html` and `api/_profile.js`. If those files disagree, list the conflict in STATUS.md and use `index.html`.
6. Never name the client behind the field-service project. It is confidential.
7. Never write to the old project. Never deploy, push, or change Vercel settings. The owner does that.
8. Never commit `.env` files or keys.

## Stack (fixed)

- Static HTML, CSS and plain JavaScript modules. No framework.
- esbuild, with bundling, code splitting and content-hashed file names.
- GSAP + ScrollTrigger 3.12.5, Lenis 1.1.20 and three 0.160.0, installed from npm. No CDN scripts.
- Fonts Bricolage Grotesque and Instrument Sans, self-hosted as woff2 with `font-display: swap`.
- Vercel serverless functions in `api/`. Node 20 or newer.
- `node:test` for the API and helpers. Playwright for the browser.

## Structure

```
src/
  index.html  cv.html  404.html  case-study/
  styles/   tokens, base, layout, sections, widgets, motion
  js/
    main.js          start order only
    state.js         motion mode, device tier, theme, scene state
    scroll.js        Lenis, scrollToTarget, hash links
    nav.js  theme.js  sound.js  overlays.js
    sections/        one file per section
    widgets/         chat, palette, terminal, cursor
    scene/           loader, shapes, shaders, journey, governor
api/      chat.js  brief.js  contact.js  _lib.js  _profile.js
public/   CV PDF, icons, og-card.png, tshirt images, shapes/
scripts/  build.mjs  dev-server.mjs  make-shapes.mjs
tests/    api/  browser/
```
No JavaScript file over 500 lines.

## Page, in order

| Section | Behaviour to keep |
|---|---|
| Hero `#home` | Name, status, CV download, facts row. Dragon on the right. On the first visit, its fire writes the name |
| About `#about` | Lion that roars on scroll |
| Interlude | Pinned "Design. Build. Ship." |
| Services `#services` | 3 sticky cards. The elephant charges and cracks them; text stays readable |
| Experience `#experience` | Timeline of 3 items, breaking into asteroids |
| Skills `#skills` | 4 columns; 3D tag sphere from 768 px up; marquee. Solar system behind |
| Projects `#projects` | Pinned horizontal coverflow of 5 cards with a counter; drag with a mouse |
| Process `#process` | 4 steps; pinned 3D card deck from 768 px up. The sun collapses to a star |
| CTA band, then brief `#brief` | AI project brief, shown only if `GET /api/brief` returns ok |
| Contact `#contact` | Form and links. "BP" monogram |
| Footer | Credits (see Licences) |

**Also keep:** loader, cursor ring, side rail, mobile menu, scroll progress, page wipe, GitHub activity, AI chat with voice input, command palette (Ctrl+K or `/`), terminal (backtick), interface sounds, offline support, reduced-motion mode and low-performance mode.

## Themes

| Theme | bg | surface | surface2 | text | muted | accent | shadow | error |
|---|---|---|---|---|---|---|---|---|
| indigo (default) | #17163F | #211F55 | #2E2B6E | #EEE8DA | #A3A0C2 | #E8AE3A | #08071E | #F4A193 |
| ocean | #08192C | #0F2540 | #173353 | #E6F1F8 | #8FA9BF | #3FD0C9 | #020A14 | #F4A193 |
| ember | #1C0E12 | #2A151A | #3A1D24 | #F6E9E4 | #BC9C97 | #FF7A45 | #0A0406 | #F4A193 |
| forest | #0D1A15 | #14261F | #1C3329 | #E8F0EA | #95AE9F | #C8E46B | #040A07 | #F4A193 |
| paper (light) | #F3F4F9 | #FFFFFF | #E4E6F1 | #1B1A3A | #5D5B7A | #4B44D6 | #9A9CB8 | #B3261E |

Also: a custom accent colour, and card styles flat, glass and neu. A first visit on a device in light mode gets Paper. Save the visitor's choice.

## 3D shape files

`public/shapes/{dragon,lion,elephant,asteroids}.bin` in the old project hold 44,000 points each, 16 bytes per point, little-endian:

| Bytes | Type | Meaning |
|---|---|---|
| 0-5 | int16 x3 | Rest position, divide by 8000 |
| 6-11 | int16 x3 | Action position (jaw open, charge), divide by 8000 |
| 12-14 | int8 x3 | Normal, divide by 127 |
| 15 | uint8 | Low 4 bits: part id. High 4 bits divided by 5: tone |

The solar system and the BP monogram are generated in code. Take the shape order, shader motion, positions and part ids from the old `script.js`. The owner rejected an earlier dragon because it "looks like a lizard", so do not generate animals in code or swap the models.

## API contracts

| Route | Request | Success | Limits |
|---|---|---|---|
| `GET /api/chat`, `GET /api/brief` | none | `{ ok: true }`, or 503 without a key | none |
| `POST /api/chat` | `{ messages: [{ role, content }] }`, last 12, 600 characters each | Same response shape as the old `api/chat.js` | 20 per 10 min per IP |
| `POST /api/brief` | `{ idea, type }`, idea 20 to 1,500 characters | `{ brief: { title, summary, users, screens, features, stack, questions } }` | 6 per 10 min per IP |
| `POST /api/contact` | `{ name, email, type, message, website }` | `{ ok: true }` | 5 per hour per IP |

- Keep the old system prompts. The brief must never give prices or timelines.
- Chat and brief share one daily cap, `CHAT_DAILY_LIMIT` (default 1500).
- `website` is a honeypot. If it is filled, return ok and send nothing.
- If the contact API is unavailable, offer a pre-filled email link.
- Environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `GEMINI_FALLBACK_MODEL` (default `gemini-flash-lite-latest`), `CHAT_DAILY_LIMIT`, `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`.

## Bugs that must not come back

Each one needs an automated test, written in the phase shown.

| # | Requirement | Phase |
|---|---|---|
| R1 | The dev server listens on 127.0.0.1 by default. It returns 404 for any path part starting with a dot, for `/api` source files in any letter case, and for paths outside the root. A malformed URL returns 400 and the server keeps running | 1 |
| R2 | Refused requests do not extend a lockout. Clean-up removes expired entries only and never resets active ones | 2 |
| R3 | Requests are checked before they count toward the daily cap | 2 |
| R4 | A contact message over 5,000 characters is stopped in the form and gets 400 from the API. It is never cut silently | 2, 4 |
| R5 | Text and error messages have at least 4.5:1 contrast in all 5 themes | 3 |
| R6 | One `state.js` value decides motion. CSS reads only the `.reduce-motion` class. `?motion=1` gives the full experience on a device set to reduced motion | 3 |
| R7 | Opening `/#projects`, `/#process` or `/#contact` lands within 5 px of the target | 5 |
| R8 | A link to a pinned section lands at the start of its pin from above, inside and below | 5 |
| R9 | Project drag starts only after its pin exists, and a drag moves the cards | 5 |
| R10 | The hero letters react to hover, and screen readers still read the full name once | 5 |
| R11 | Terminal commands are looked up with `Object.hasOwn`. `__proto__` and `constructor` print "command not found" | 6 |
| R12 | Escape closes only the top layer. Menu, chat, palette and terminal trap focus and give it back. The scroll lock is always released, including on resize | 6 |
| R13 | A chat question sent while the assistant is busy stays in the box | 6 |
| R14 | The terminal and palette check whether the brief is available when they open, not after scrolling | 6 |
| R15 | GitHub activity counts pushes, not commits (`payload.size` no longer exists), and uses UTC dates throughout | 6 |
| R16 | No console errors on load. Scene state is declared before any callback can use it, and the name is redrawn once fonts load | 7 |
| R17 | A phone downloads only the point files for its size, and only the shapes it is near | 7 |
| R18 | If JavaScript or WebGL fails, all text shows and the loader goes away | 4, 7 |
| R19 | After a deploy, new HTML never runs with old CSS or JS | 8 |

## Phases

### Phase 1: Project, build and dev server
- **Inputs:** old `build.mjs`, `dev-server.js`, `vercel.json`, `public/`.
- **Output:** folder structure, npm packages, build with hashed names, safe dev server on port 5517, copied assets, security headers in `vercel.json`, test commands, `.env.example`, `.gitignore`.
- **Gate:** `npm run build` and `npm test` exit 0. R1 tests pass.

### Phase 2: API
- **Inputs:** old `api/`.
- **Output:** the three routes and shared helpers. Tests replace the network with a stub; no real keys.
- **Gate:** tests cover success, bad input, limits, missing key and model failure for each route. R2, R3 and the API half of R4 pass. STATUS.md states that limits held in memory are per server instance, and that a hard limit needs a shared store.

### Phase 3: Themes and base styles
- **Inputs:** theme table, old `style.css`.
- **Output:** tokens, type, buttons, cards, forms, theme dock, motion state.
- **Gate:** R5 and R6 pass. Screenshots of all 5 themes saved to `docs/shots/`.

### Phase 4: All content, no motion
- **Inputs:** old HTML files.
- **Output:** every section, the case studies, CV page, 404 page, contact form, SEO tags, JSON-LD and sitemap.
- **Gate:** the page reads fully with JavaScript off. A script compares its text with the old site and reports no missing sentences. No sideways scroll at 375, 768, 1024 and 1440 px. The form half of R4 passes. Lighthouse accessibility is at least 95.

### Phase 5: Scrolling and section motion
- **Inputs:** old `initMotion` and `initExtras`.
- **Output:** Lenis, navigation, pins, coverflow, drag, process deck, skill sphere, hero letters. Create pins in page order, then refresh, then handle the hash, then attach anything that depends on a pin.
- **Gate:** R7 to R10 pass at 1440x900, and R7 and R8 also pass at 375x812. With reduced motion on, there are no pins and all content is visible.

### Phase 6: Widgets
- **Inputs:** old chat, palette, terminal, brief, GitHub, sound and cursor code.
- **Output:** each widget in its own file, loaded on first use where possible. One overlay manager handles Escape, focus and scroll lock.
- **Gate:** R11 to R15 pass. Every widget works with the keyboard alone.

### Phase 7: 3D journey
- **Inputs:** `.bin` files, old `initScene`.
- **Output:**
  1. `make-shapes.mjs`: shuffles the points once with a fixed seed and writes 44,000, 15,000 and 6,000 point versions (704,000, 240,000 and 96,000 bytes).
  2. A scene that loads after first paint, starts with the dragon, and fetches the other shapes as their sections approach.
  3. The fire effect starts only when the dragon is ready. If that takes over 2 seconds, show the name normally.
  4. Correct output colours: the accent particles match the theme accent.
  5. A frame-rate governor that lowers bloom, points and pixel ratio in steps. Drawing stops when the tab is hidden.
- **Gate:** R16 to R18 pass. Screenshots of all 7 shapes in Indigo and Paper are saved. **Stop here and ask the owner to approve the shapes before Phase 8.**

### Phase 8: Speed, offline and final check
- **Inputs:** everything above.
- **Output:** a service worker generated by the build (pages network-first, hashed files cache-first, version taken from the build hash, `.bin` files cached only after use), a one-day cache for the CV PDF, README, final STATUS.md.
- **Gate:**
  - R19 passes: build A, visit, build B, visit again; no mixed files.
  - Lighthouse desktop on the built site, median of 3 runs: performance at least 80, accessibility at least 95, blocking time at most 300 ms, layout shift at most 0.05.
  - All tests pass, with zero console errors at 375 and 1440 px.
  - The old site scored 70 to 72 because of scene start-up. If performance is under 80, first split start-up into tasks under 50 ms, then delay the scene until idle or first input, then lower the desktop point count. Record each score. Do not mark DONE below 80.

## Licences (the footer must show these)

- Dragon: Mesh2Motion, CC0
- Lion: Wildfire Games (0 A.D.), CC BY-SA 3.0
- Elephant: AnimalAnimator, CC BY 4.0

Copy the exact wording and links from the old footer and README.

## Finish

Reply with the gate results per phase, anything BLOCKED, any content conflicts, and the steps the owner must take to switch over: environment variables, a Vercel preview deploy, a real contact form test, and a check on a real phone.

Start with Phase 1.
