# Bug report: portfolio site

Checked at commit `bd5a017` on 2026-12-28. No code was changed.

**Tags**
- **Verified**: I ran it and saw it fail.
- **Likely**: the code path is clear, but I did not trigger it.
- **Guess**: needs a test before anyone fixes it.

**Fix first:** 1, 2, 3, 4 (visitors hit these), then 11 and 12 (API limits), then 15 (dev server).

| # | Bug | Type | Tag |
|---|---|---|---|
| 1 | Links to `/#projects` and `/#contact` open at the wrong section | Navigation | Verified |
| 2 | Projects and Process links fail when you are inside or below them | Navigation | Verified |
| 3 | Dragging the projects never works | Start order | Verified |
| 4 | Long contact messages are cut with no warning | Data loss | Likely |
| 5 | Crash in the 3D scene on every load | Start order | Verified |
| 6 | Hero letter hover does nothing | Dead code | Verified |
| 7 | `?motion=1` only half works | Reduced motion | Verified |
| 8 | Form errors are nearly unreadable on the Paper theme | Accessibility | Verified |
| 9 | Terminal: `__proto__` crashes, `constructor` does nothing | Input handling | Verified |
| 10 | GitHub commit counts are too low | Outside API change | Verified |
| 11 | Rate limiter keeps active visitors locked out, and can reset for everyone | API | Verified |
| 12 | Empty chat requests use up the daily budget; brief has no daily cap | API cost | Verified |
| 13 | New HTML can run with old CSS and JS after a deploy | Caching | Likely |
| 14 | Phones download the full desktop 3D files | Performance | Likely |
| 15 | Dev server leaks files and can be crashed by one URL | Security (local only) | Verified |
| 16 | Performance target was never met | Performance | From your STATUS.md |

---

## A. Navigation

### 1. Deep links land in the wrong place (Verified)
Both case studies and the 404 page link to these. At 1440x900:

| Link | Section on screen after 8 s | Distance from target |
|---|---|---|
| `/#projects` | services | 2,520 px short |
| `/#contact` | skills | 10,506 px short |

**Cause:** the browser jumps before the pinned sections add their height. Nothing in the code reads `location.hash` afterwards.

**Fix:** once `initMotion()` has created every pin:
```js
ScrollTrigger.refresh();
const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
if (target) scrollToTarget(target);
```

### 2. Links to pinned sections (Verified)
`script.js:278`
```js
lenis.scrollTo(target, { offset: 0, duration: 1.4 });
```

| Click | Start | Ends at | Should be |
|---|---|---|---|
| Projects, from inside it | 10525 | 10525 (no movement) | 8584 |
| Projects, from below | 13965 | 12676 (past the last card) | 8584 |
| Process, from inside it | 15165 | 15165 (no movement) | 13365 |
| Process, from below | 17765 | 17176 (past the last card) | 13365 |

**Cause:** while a section is pinned, its on-screen position is not its position in the page.

**Fix:** scroll to the pin's start when there is one.
```js
const pin = hasGsap && target
    ? ScrollTrigger.getAll().find((t) => t.pin && t.trigger === target)
    : null;
const to = pin ? pin.start : target;
```
Use `to` in both branches. The non-Lenis branch must accept a number as well as an element.

---

## B. Code that runs in the wrong order, or never

### 3. Project drag (Verified: `is-draggable` is never added)
`script.js:3841-3842`
```js
initExtras();
initMotion();
```
`script.js:3338`, inside `initExtras`
```js
if (fine && lenis && viewport && projectsST) {
```
**Cause:** `projectsST` is only set later (`:947`), so it is always empty here.

**Fix:** move the drag code into `initProjectDrag()` and call it straight after `projectsST = slide.scrollTrigger;`.

### 5. Scene crash on load (Verified on every load)
`script.js:1404`
```js
if (sceneDestroyed) return;
```
`script.js:2088`
```js
let sceneDestroyed = false;
```
Console: `ReferenceError: Cannot access 'sceneDestroyed' before initialization`

**Effect:** the particles that write your name are not redrawn once the real font loads, so they can keep the fallback font's shape.

**Fix:** move the `let` line to the top of the scene function.

### 6. Hero letter hover (Verified: 0 matching elements)
`script.js:3275`
```js
gsap.utils.toArray('.hero-line .char').forEach((c) => {
```
**Cause:** nothing splits the name into `.char` elements.

**Fix:** split the name (keep the full name in `aria-label`), or delete the block.

---

## C. Display and accessibility

### 7. `?motion=1` (Verified with reduced motion on in the browser)
The script turns motion on (3 pinned sections, smooth scroll), but `style.css:643` still turns the visuals off:
```css
@media (prefers-reduced-motion: reduce) {
    .project, .project-card, #process.is-deck .step { transform: none !important; ... }
    .skill-sphere-wrap, .process-count { display: none !important; }
```
**Result:** long pinned scrolling with no card movement and no skill sphere.

**Fix:** let one thing decide. Replace the media query with the `.reduce-motion` class that the script already sets. Do the same in the other reduced-motion blocks in `style.css`.

### 8. Error text on Paper (Verified by calculation)
`style.css:576`
```css
.form-status.is-error { color: #F4A193; }
```
Contrast on white is 2.03:1. The minimum is 4.5:1. Paper loads by default for visitors whose device is in light mode.

**Fix:** add an `--error` colour per theme, for example `#B3261E` on Paper and `#F4A193` on the dark themes.

---

## D. Input and data

### 4. Contact message cut (Likely)
`api/contact.js:36`
```js
const message = clip(body.message, 5000);
```
`index.html:725`
```html
<textarea name="message" rows="5" required></textarea>
```
**Effect:** anything past 5,000 characters is dropped, and the visitor still sees success.

**Fix:** add `maxlength="5000"` to the textarea, and return 400 for longer text in the API.

### 9. Terminal commands (Verified)
`script.js:3662`
```js
const fn = COMMANDS[cmd.toLowerCase()];
```
`__proto__` throws `fn is not a function`. `constructor` prints nothing.

**Fix:**
```js
const key = cmd.toLowerCase();
const fn = Object.hasOwn(COMMANDS, key) ? COMMANDS[key] : null;
```

### 10. GitHub counts (Verified)
`script.js:3520`
```js
const n = ev.type === 'PushEvent' ? (ev.payload?.size || 1) : 1;
```
GitHub no longer sends `size`: 0 of 77 live push events had it. Every push now counts as 1, however many commits it holds. The grid needs 30 events on 12 days before it shows, so it may stay hidden.

**Fix:** count pushes and label them as pushes. Also, `:3534` uses `toISOString()` (UTC) on local dates, so days can shift by one in India. Use UTC throughout.

---

## E. API

### 11. Rate limiter (Verified)
`api/_lib.js:9-12`
```js
list.push(now);
buckets.set(key, list);
if (buckets.size > 5000) buckets.clear();
return list.length > limit;
```
- Blocked attempts are counted too. After a burst of 20, all 60 retries at 25-second gaps were refused.
- After 5,001 visitors, everyone's limit is wiped. A blocked client got straight back in.

**Fix:**
```js
if (list.length >= limit) { buckets.set(key, list); return true; }
list.push(now);
buckets.set(key, list);
if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now - v[v.length - 1] >= windowMs) buckets.delete(k);
}
return false;
```
Keys use different windows (10 minutes and 1 hour), so store the window with each key before using this clean-up. Memory is also per server instance. A hard limit needs a shared store such as Redis.

### 12. Daily budget (Verified)
`api/chat.js:64-66`: the budget is counted **before** the request is checked.
```js
if (overDailyBudget()) return res.status(429)...
const messages = cleanMessages(readBody(req)?.messages);
if (!messages) return res.status(400)...
```
With the limit set to 3, three empty requests blocked the next real question.

`api/brief.js` has no daily cap: 2,000 addresses produced 2,000 model calls.

**Fix:** check the request first, then count it. Give brief the same daily cap.

---

## F. Caching and performance

### 13. Old files after a deploy (Likely)
`sw.js:43-51` serves CSS and JS from cache first, while pages come from the network first.

**Effect:** a returning visitor's first visit after a deploy can pair new HTML with old CSS and JS. `VERSION` is also bumped by hand.

**Fix:** put a content hash in the CSS and JS file names at build time, and generate `VERSION` from it.

### 14. 3D files (Likely)
`script.js:2381-2384` and `sw.js:11-14` fetch all four `.bin` files: 2.8 MB. Phones draw 15,000 points or fewer out of 44,000, so most of it is wasted.

**Fix:** build 15,000 and 6,000 point versions (240 KB and 96 KB each). Load the dragon first and the rest near their sections. Remove them from the precache list.

### 16. Lighthouse (from `docs/STATUS.md`, not re-run)
Desktop performance is 70 to 72 against a target of 80. Blocking time is 420 to 710 ms. Phases 13, 21, 26 and 32 are still marked UNVERIFIED.

---

## G. Dev server (your computer only, not the live site)

### 15. File leak and crash (Verified)
`dev-server.js:25, 51-52`
```js
const HOST = process.env.HOST || '0.0.0.0';
let file = path.normalize(path.join(root, decodeURIComponent(url.pathname)));
if (!file.startsWith(root) || /[\\/](\.env|api|node_modules|\.git)([\\/]|$)/.test(...)) {
```

| Request | Result |
|---|---|
| `/.env.local` | 200, contents served |
| `/API/_lib.js` | 200, block skipped by capital letters |
| `/..%5c<folder starting with the same name>%5cx.txt` | 200, file outside the project served |
| `/%E0%A4%A` | server crashes |

`0.0.0.0` means anyone on the same Wi-Fi can send these.

**Fix:** default to `127.0.0.1`. Wrap the decode in `try` and return 400. Compare with `root + path.sep`. Block every path part that starts with a dot. Add the `i` flag.

---

## H. Smaller items (Likely, from reading)

| Where | Problem | Fix |
|---|---|---|
| `script.js:3613`, `:3047` | `brief` says "offline" until the visitor has scrolled near it, because it loads late (`:3856`) | Check `/api/brief` when the terminal or palette opens |
| `script.js:3014` | Escape closes the chat together with the palette or terminal | Close only the top layer |
| `script.js:3015-3020` | A question sent while the assistant is busy is cleared and lost | Clear the box only once it is accepted |
| `script.js:119` | The theme sound is triggered on page load when sounds are on | Play it only on a user change |
| `script.js:297` | Mobile menu has no focus trap, and scrolling stays locked if the window grows to desktop size | Trap focus; close the menu on resize |
| `index.html:76-83` | Three outside CDNs load the main libraries | Bundle them |
| `vercel.json` | `/public/` is cached for 7 days, so a new CV can stay old | Shorter cache for the PDF |
| `docs/STATUS.md`, `docs/ANTIGRAVITY_PROMPT.md` | Say phase 25 and 26 phases; the table runs to 32 | Update, or replace with the rebuild prompt |

## I. Not confirmed (Guess)

| Suspicion | How to check |
|---|---|
| Particle colours are darker than the theme, because the effects chain has no `OutputPass` | Compare a gold particle with `#E8AE3A` |
| The first-visit fire effect can start before the dragon file loads on slow networks | Throttle to Slow 4G in a private window |
| The brief's 900-token limit cuts long answers, giving "The brief came back empty" | Send a 1,500-character idea with a real key |

## Not tested
Real phones, Safari, Firefox, screen readers, and the live Gemini and Resend calls (no keys were used).
