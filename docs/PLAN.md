# PLAN: Portfolio visual upgrade — more 3D + scroll choreography

Stack: static HTML/CSS/vanilla JS (index.html, style.css, script.js), Three.js 0.160.0 (CDN ESM), GSAP 3.12.5 + ScrollTrigger, Lenis 1.1.20, esbuild build, Vercel. No framework migration.
Goal: make the site feel more cinematic and tactile with new 3D moments and scroll-driven transitions, without regressing performance, accessibility or the existing features.
Out of scope: content/copy changes, api/ folder, case-study pages, cv.html, chat/palette/terminal logic, switching to React/R3F, new npm runtime deps.

## Existing (do NOT rebuild — extend)
- `script.js` `scene3d` object (`stage` 0..4: sphere → galaxy → wave → ring → sphere) driven by ScrollTrigger at ~lines 635, 689, 716, 800.
- Particle shader: `initScene()` ~line 893, `THREE.Points` ~line 1112, velocity twist ~line 1193.
- Hero char scatter on scroll (~606), pinned `#interlude` (~657), service card stack (~672), timeline (~695), pinned horizontal projects (~725), velocity skew (~827), card tilt (~862), marquee (~490).
- Reduced motion: `root.classList.contains('reduce-motion')` (~line 68). Low-end: `root.classList.add('perf-low')`.

## Hard constraints
- No scope creep. Touch only files listed per phase.
- No placeholders, no "rest unchanged", no stubs unless the phase says so.
- No fabricated output. Gate evidence must be real command output or file:line citations.
- One commit per phase: `phase-N: <title>`.
- Update docs/STATUS.md after every phase before moving on.
- Every new effect: skipped entirely when `reduceMotion` is true; reduced or skipped when `perf-low` or viewport < 768px.
- No new CDN hosts. Three.js addons only from `https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/...` (same version as `THREE_URL`).
- Keep all existing IDs/classes used by other code. Content stays readable and in DOM order (screen readers, SEO).
- If `sw.js` caches a list of asset URLs and a new CDN URL is added, update `sw.js` in that phase and list it.
- Standard gate for every phase (G0): `node --check script.js` -> no output, exit 0; `npm run build` -> ends with `Built to dist/`, exit 0; `npm run dev` then open http://localhost:5517 -> zero console errors (paste console check result).

## Phase 1: Import map + hero 3D centerpiece ("thread knot")
- Inputs: index.html, script.js `initScene()`.
- Work:
  - Add `<script type="importmap">` mapping `"three"` and `"three/addons/"` to jsdelivr three@0.160.0 (required for addons in Phase 2). Switch `THREE_URL` import to `import('three')`, keep try/catch fallback.
  - Add a glass `TorusKnotGeometry` mesh (`MeshPhysicalMaterial`: transmission ~1, roughness ~0.15, thickness, iridescence, accent-colour attenuation) lit by `RoomEnvironment` via `PMREMGenerator`. Sits right of hero title on desktop.
  - Pointer parallax (lerped rotation) + slow idle spin.
  - Scroll: across `#home` -> `#about`, knot scales to 0 and spins out while particle `stage` 0 forms (hand-off). Remove/hide mesh when off-screen (`visible=false`) to save GPU.
  - Skip mesh on `small`, `perf-low`, `reduceMotion`.
  - Knot attenuation colour follows the theme accent (reuse existing accent update path).
- Output: index.html, script.js
- Gate: G0 + citation: script.js lines containing `TorusKnotGeometry`, `MeshPhysicalMaterial`, `RoomEnvironment`, and the `small || perf-low || reduceMotion` guard; index.html line of the importmap.

## Phase 2: Post-processing — bloom + velocity chromatic aberration
- Inputs: Phase 1 import map, script.js render loop (~line 1180-1285).
- Work:
  - `EffectComposer` + `RenderPass` + `UnrealBloomPass` (strength ~0.6, radius ~0.4, threshold ~0.2) from `three/addons/postprocessing/`.
  - Custom `ShaderPass`: RGB-split amount = clamp(|scene3d.velocity| * k), eased back to 0; subtle vignette.
  - Composer resized in the existing resize handler; pixel ratio capped as today.
  - Disabled on `perf-low` and `small` (fall back to `renderer.render`).
- Output: script.js (+ sw.js only if it precaches CDN URLs)
- Gate: G0 + citation: script.js lines for `UnrealBloomPass`, the RGB-split ShaderPass uniform tied to `scene3d.velocity`, and the composer fallback branch.

## Phase 3: Projects coverflow depth + section clip reveals
- Inputs: script.js pinned projects (~725-760), style.css `.projects`/`.project`, `[data-section]` sections.
- Work:
  - In the horizontal pinned track: each `.project` gets `rotateY`, `translateZ` and `scale` from its distance to viewport centre (onUpdate of the existing slide tween, `gsap.quickSetter`), so the centred card faces the user and neighbours angle away (coverflow). `perspective` on the track. Keep existing tilt working (compose, don't overwrite — tilt on inner element).
  - Section entry reveal: `#services`, `#experience`, `#skills`, `#process`, `#contact` get a scrubbed `clip-path: circle()` or `inset()` reveal from 0 -> full as they enter (once on mobile, scrub on desktop).
- Output: script.js, style.css
- Gate: G0 + citation: script.js coverflow onUpdate lines; style.css `perspective` rule on projects track; clip-path tween lines.

## Phase 4: Skills 3D tag sphere
- Inputs: index.html `#skills` (~397-449), style.css `.skill-columns`, script.js skills block (~708).
- Work:
  - Build a CSS-3D tag sphere (`transform-style: preserve-3d`, Fibonacci placement) from the existing `.skill-list li` text at runtime; no WebGL.
  - Rotates on drag (pointer events), inertia, auto-rotate idle, scroll velocity adds spin. Front-facing tags full opacity, back tags faded by z.
  - Original `.skill-columns` stays in DOM; visually hidden on desktop when sphere is active (`.sr-only`-style, not `display:none`), shown as-is on mobile/reduced motion.
  - Sphere container `aria-hidden="true"`.
- Output: index.html, style.css, script.js
- Gate: G0 + citation: script.js sphere builder reading `.skill-list li`; style.css `preserve-3d` rule; index.html sphere container with `aria-hidden="true"`.

## Phase 5: Process — pinned 3D card deck
- Inputs: index.html `#process` `.steps` (~591-630), style.css `.step`, script.js.
- Work:
  - Pin `#process` for `+=` (steps × 100%). Steps stacked absolutely in a 3D deck; on scroll each next card flies in from `z:-600, rotateX: 25deg, opacity 0` to front; previous card drops back (`z` -120, scale 0.92, brightness 0.6). Step number counter morphs.
  - Mobile / reduced motion: no pin, plain list (current layout).
- Output: style.css, script.js (index.html only if a wrapper element is needed — list it in STATUS)
- Gate: G0 + citation: script.js ScrollTrigger with `trigger: '#process'` and `pin: true`; the `matchMedia` / reduce-motion guard.

## Phase 6: Finale — particles form "BP" monogram + cursor repel
- Inputs: script.js particle buffers (~930-1010), stage tween (~800), shader (~1009).
- Work:
  - New target buffer `mono`: sample pixels of "BP" drawn on an offscreen 2D canvas (Bricolage Grotesque, already loaded; await `document.fonts.ready`), map to COUNT points (extra points scatter as dust).
  - Add stage 5 = `mono`, tweened as `#contact` enters (extend existing stage interpolation; do not break stages 0-4).
  - Cursor repel: unproject pointer to z=0 plane, pass `uMouse` uniform; vertex shader pushes points within radius outward, smooth falloff. Desktop only.
- Output: script.js
- Gate: G0 + citation: script.js `mono` buffer creation, stage 5 tween with `trigger: '#contact'`, `uMouse` uniform in shader.

## Phase 7: Perf + accessibility hardening
- Inputs: all prior phases.
- Work:
  - FPS governor: measure rolling avg frame time; if > 22ms for 2s, drop composer, then halve pixel ratio, then hide knot. Log nothing in production.
  - Pause render loop when tab hidden (`visibilitychange`) and when canvas fully off-screen.
  - Verify every new effect is behind the reduce-motion guard; add `@media (prefers-reduced-motion: reduce)` CSS fallbacks for new CSS 3D.
  - Bump `sw.js` cache version so returning visitors get new assets.
- Output: script.js, style.css, sw.js
- Gate: G0 + `npx lighthouse http://localhost:5517 --only-categories=performance,accessibility --preset=desktop --output=json --output-path=./lh.json --quiet` -> performance >= 85, accessibility >= 95 (paste the two scores; delete lh.json, do not commit it). Plus citation of the governor and visibilitychange code.
