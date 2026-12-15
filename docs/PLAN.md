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

## Phase 8: New hero particle form — "flowing thread knot" (replaces hero sphere)
- Why: user feedback 2026-12-14: hero particle animation still reads as the old breathing sphere; wants something new. Theme: Tiruppur knitting — threads woven into one fabric (matches About copy).
- Inputs: script.js `initScene()` (~1045-1330): buffers loop (~1124-1183), geometry attributes (~1185-1193), vertex shader `main()` (~1253-1307), knot mesh (~1335-1361), render loop knot block (~1533).
- Work:
  - New attribute `aThread` (vec3: strand index 0..S-1, u in [0,1) along strand, lane jitter). S = 14 strands desktop, 9 on `small`/`perf-low`. Points spread evenly along each strand (`u = j / perStrand + tiny jitter`), not random, so strands read as continuous lines.
  - Vertex shader: function `vec3 threadPos(vec3 t)`:
    - Base curve: (2,3) torus knot, `C(s) = ((R + r cos(3s)) cos(2s), (R + r cos(3s)) sin(2s), r sin(3s))`, R ~1.55, r ~0.6, `s = 2π·u`.
    - Flow: `u' = fract(u + uTime * 0.035 * (0.8 + strandSpeedVariance))` so particles stream along the path forever.
    - Braid: offset each strand around the curve with a helix: build frame from `T = normalize(C(s+e) - C(s-e))`, `N = normalize(cross(T, vec3(0,0,1)) )` (fallback axis if degenerate), `B = cross(T, N)`; offset = `0.32 * (N cos(φ) + B sin(φ))`, `φ = 2π·strand/S + s * 9.0 + uTime * 0.4`. Strands visibly wind around each other.
    - Breathing: braid radius pulses `0.32 * (1 + 0.15 sin(uTime*0.8 + strand))`.
    - Whole form slow rotation via existing `uSpin` on xz + a gentle tilt (rotate yz by 0.35 rad) so the knot reads in 3D.
  - Use `threadPos` as the stage-0 shape: replace `vec3 p = sp;` with `vec3 p = threadPos(...)` for the first mix only. Stage 4 ("sphere again") keeps `sp` unchanged. Galaxy/wave/ring/mono transitions unchanged.
  - Thread look: particles on strands get a "comet tail" brightness — `vAlpha *= 0.35 + 0.65 * fract(u' * perStrandSegments)`-style falloff (e.g. 6 bright pulses per strand travelling with the flow). Apply only while `stepW(0.0) < 1` (fade out with the stage).
  - Cursor: in hero only (`uStage < 0.5`), strands within the existing `uMouse` radius loosen — multiply braid radius by `1 + near * 1.8` instead of only pushing away. Keep existing push for later stages.
  - Glass knot (Phase 1): set its scale so the particle threads braid AROUND it (same (2,3) parameters, tube inside the braid radius) — the glass knot becomes the core the threads wrap. If the knot mesh is hidden (small/perf-low/reduced motion/governor), threads alone must still look complete.
  - Intro: existing `uIntro` scatter → threads still works; no change needed beyond confirming.
  - Reduced motion: static frame (uTime frozen as today) still shows the knot shape clearly.
- Output: script.js only.
- Gate: G0 + citations: script.js lines for `aThread` setAttribute, `threadPos` function, the stage-0 mix using `threadPos`, the cursor loosen term, glass-knot rescale. Plus browser check at http://localhost:5517 (or the port printed) after intro: hero shows braided flowing strands, not a sphere (state what you observed; attach screenshot path if your tool saves one). Scroll from hero to About: knot→galaxy transition still smooth, no console errors. Check both a dark theme and `paper` (light) theme.

---

# Hero redesign (Phases 9-12) — "one signature moment"

User feedback 2026-12-14 (after Phase 8, screenshot on paper theme): hero still not impressive. Diagnosis by Claude (verified in browser at 1600x900, paper theme):
1. Dark blob covering the name on scroll = the Phase-era "name breaks into 3D letters" scatter (script.js ~624-650): letters fly toward the camera at z up to 500 and render as huge dark shapes over the title. Looks broken, not cinematic.
2. Phase 8 thread knot is thin dotted points; on the light theme it reads as grey noise, and it sits behind the CTA buttons (right column overlap).
3. Glass knot (Phase 1) not visible in practice; on transparent canvas, `transmission` samples an empty (black/transparent) target, so on light themes glass renders dark/muddy.
4. Too many competing layers: aurora + dot grid + floor + particles + knot + scatter letters. No single focal point.

Target: a single, high-quality focal object people remember — **a liquid glass blob that refracts the developer's name behind it**, follows the cursor, and on scroll dives the camera through it into the site. Everything else in the hero gets quieter.

Shared rules for 9-12: desktop >= 1024px and not `perf-low` and not `reduceMotion` get the full WebGL hero; everyone else gets the DOM fallback described in Phase 12. The DOM `<h1>` must stay in the document for SEO/screen readers in every mode. No new CDN hosts; three stays 0.160.0.

## Phase 9: Hero cleanup (remove the clutter)
- Inputs: script.js hero scroll timeline (~618-650), Phase 8 thread stage-0 in shader (~1206-1360), style.css `.hero-bg` (aurora/dots/floor), `.hero-foot` layout.
- Work:
  - Delete the 3D char-scatter scroll tween (rotationY/z random). Replace with: on leaving hero, `.hero-line` slides up `yPercent:-30` + `opacity:0` + `filter: blur(8px)` scrubbed, staggered 0.08. No per-char 3D.
  - Particles in the hero: stage 0 becomes a sparse ambient dust field (large radius shell 6-9 units, low alpha 0.25) instead of the thread knot, so the hero focal object (Phase 10) owns the centre. Keep `threadPos` code but stop using it at stage 0 (remove if unused — no dead code).
  - Remove the Phase 1 glass torus knot mesh entirely (replaced in Phase 10). Keep RoomEnvironment setup (reused).
  - `.hero-bg`: keep aurora (opacity -30%), remove `.hero-dots`, keep `.hero-floor` but only on dark themes (`color-scheme: light` -> `display:none`).
  - Layout: hero right column must be empty space for the blob; CTAs (`.hero-actions`) must not overlap any WebGL focal area — move `.hero-actions` + CV link under `.hero-lede` (left column) on desktop.
- Output: script.js, style.css, index.html (only if `.hero-actions` must move in DOM — list it in STATUS)
- Gate: G0 + citations (char scatter tween removed: show the replacement tween lines; stage-0 dust lines; knot mesh code removed: `grep -n TorusKnotGeometry script.js` -> no output). Browser: scroll 0 -> 400px on paper theme, no dark shapes over the title (state observation).

## Phases 10-11 (glass blob) — CANCELLED 2026-12-14
Replaced by the particle dragon (Phases 10-13 below) at the user's request. Do not implement the glass blob.

---

# Particle dragon (Phases 10-13)

User request 2026-12-14: particles form a dragon; the dragon writes the developer's name; while scrolling, the dragon travels with the website.

Design decisions (Claude):
- **Eastern serpent dragon** (long body, small legs, whiskers, horns, dorsal spikes). It can be generated in code from a spine curve, so no 3D model download or licence is needed, and a long body reads well as particles and follows a scroll path naturally.
- **The spine drives everything.** The body is defined by 16 spine points sent as a uniform array; the vertex shader places each particle relative to the spine (Catmull-Rom + frame). The CPU only moves 16 points per frame, which is cheap.
- **Head leads, body follows.** The head moves along a target path; the spine is the head's recent position history (ring buffer resampled to 16 points by arc length), so the body slithers like a real snake with no extra animation work.
- **The name stays real text.** The particle name is an animation only; it cross-fades to the DOM `<h1>` (crisp, SEO, screen readers). The DOM h1 is never removed.
- Existing scroll stages galaxy, wave, ring and sphere (stages 1-4) are **removed**; the dragon replaces them. Stage 5 (BP monogram at #contact, Phase 6) is **kept** as the finale.

Shared rules: full dragon on desktop >= 1024px, not `perf-low`, not `reduceMotion`. The rest is in Phase 13. Particle COUNT stays within today's budget (<= 11000 desktop). No new CDN hosts, no model files.

## Phase 10: Procedural particle dragon (shape + idle animation in the hero)
- Inputs: script.js `initScene()` buffers/attributes/shader, Phase 9 stage-0 `aDust`.
- Work:
  - New attributes: `aDragon` vec4 = (u along body 0=head tip..1=tail tip, angle around body, radial factor 0..1, part id) and `aLocal` vec3 (local offset for head/horn/whisker/leg points in the spine frame).
  - Budget split (desktop COUNT): body ~62%, dorsal spikes ~8%, head ~14%, 4 legs + claws ~8%, 2 whiskers ~4%, tail flame/fin ~4%.
  - Body radius profile `r(u)`: head joint 0.30 -> neck 0.22 (u=0.08) -> body 0.34 (u=0.25-0.55) -> taper to 0.03 at tail tip. Particles on the surface with slight inward jitter; belly (angle facing down) uses tone 2 (accent), back uses tone 1.
  - Dorsal spikes: every 0.025 u, a sawtooth ridge rising 0.18 * r(u) from the back line.
  - Head (local frame at u=0, pointing along -tangent): snout ellipsoid (0.55 long, 0.22 wide), jaw (slightly open, lower ellipsoid), 2 swept-back horns (curved lines of points, 0.5 long), eyes (2 tight clusters, tone 0, brighter alpha), mane (spiky points behind head).
  - Legs: 4 small 3-segment limbs at u = 0.22, 0.26, 0.58, 0.62, each ending in 3 claw points; animate a slow paddling swing.
  - Whiskers: 2 long thin trails from the snout, each 1.4 units, following the snout with lag (sine wave along their length).
  - Shader: function `vec3 dragonPos()` evaluates spine `uSpine[16]` with centripetal Catmull-Rom at u, builds the frame (T from derivative, N via fixed up vector with fallback, B = T x N), applies radius/angle/local offset. Body ripple: `angle offset + sin(u*18 - uTime*3)*0.04`.
  - CPU: `dragon` controller object: `head` (vec3), `target` (vec3), `history` ring buffer (e.g. 400 samples), `spine` (16 vec3 resampled each frame by arc length, body length ~7.5 units desktop). Hero idle target path: a lazy figure-eight on the right side of the hero (centre x ~ +3.2, avoid the left text column).
  - Stage 0 in the hero now = dragon (replaces `aDust` as the stage-0 shape; keep a small share of dust points if they already exist as separate particles, otherwise drop `aDust`; no dead code).
  - Colour: reuse uC0/uC1/uC2 so it follows the theme. Glow: on light themes AdditiveBlending washes out, so switch `material.blending` to NormalBlending with alpha when `color-scheme` is light (update in `applyTheme` path) so the dragon is clearly visible on paper.
- Output: script.js
- Gate: G0 + citations: `aDragon`/`aLocal` setAttribute, `uSpine` uniform + `dragonPos` in shader, history ring buffer + arc-length resample, blending switch for light theme. Browser 1600x900, indigo AND paper themes: a recognisable dragon (head, horns, whiskers, legs, spikes) swims a figure-eight on the right of the hero, not over the text (state observation for both themes; save screenshots outside the repo).

## Phase 11: Intro — the dragon writes the name
- Inputs: Phase 10 dragon, the existing loader/intro timeline (`intro`, `scene3d.intro`, ~line 560-610), `monoHits` canvas-sampling technique from Phase 6.
- Work:
  - Sample "BHARATH" and "PARTHIPAN" from an offscreen canvas in the same font, size and position as the DOM `.hero-line`s (map `getBoundingClientRect()` to world space at z=0 with the camera). These are `aName` target points (third position attribute). About 35% of COUNT; the rest stay in the dragon.
  - Writing path: for each letter left to right, a stroke path through its sampled points (sorted by x, then a nearest-neighbour walk; good enough, no font outline parsing). Join all letters into one path for the head.
  - Timeline (about 3.2s, after the loader split): dragon enters from off-screen right, dives to the start of "B", and its head follows the writing path. Uniform `uWrite` 0..1 = how far it has written; each name particle has `aNameU` (its position along the path) and leaves the dragon's tail to settle into its letter point when `uWrite > aNameU` (ease 0.35s, small overshoot). The dragon visibly loses those particles from its tail as it writes, then flies back to its hero figure-eight.
  - Hand-off: after writing, particle name cross-fades (0.6s) to the DOM h1 (DOM `.hero-line` opacity 0 -> 1 with the existing mask reveal); particle name points then drift back to rejoin the dragon (body returns to full density over 1.2s).
  - Skip: any scroll, click or key during the intro jumps to the end state immediately. Full intro on the first visit per session (`sessionStorage`); later visits get a 1.2s short version (dragon flies across, name appears by normal reveal).
  - DOM `<h1>` stays in the document the whole time (opacity only).
- Output: script.js, style.css (only if a class is needed for the h1 hidden-during-write state)
- Gate: G0 + citations: `aName`/`aNameU` attributes, `uWrite` uniform and its tween, `sessionStorage` key, skip handler. Browser: first load, the dragon writes the name and the DOM name is visible and crisp afterwards; reload in the same tab shows the short version; scrolling during the intro skips cleanly (state observations).

## Phase 12: Scroll journey — the dragon travels with the site
- Inputs: Phases 10-11, existing `scene3d` stage tweens (~640-960) and ScrollTriggers per section, `scene3d.velocity`.
- Work:
  - Remove stages 1-4 (galaxy/wave/ring/sphere) and their buffers, attributes, shader mixes and tweens. Keep stage 5 = BP monogram at `#contact` (renumber cleanly; no dead code).
  - Waypoints: one world-space anchor per section, from that section's on-screen layout each refresh (`ScrollTrigger.addEventListener('refresh')`): hero = right figure-eight; About = coils once around the section title; Services = weaves between the stacked cards (S-curve); Experience = flies down along the timeline line; Skills = circles the tag sphere; Projects = flies alongside the horizontal track during the pin (matches track direction); Process = wraps around the card deck; Contact = dives in and dissolves into the BP monogram (existing stage 5 tween drives the mix from dragon to `aMono`).
  - Scroll progress maps to a position along a CatmullRom path through the waypoints; the head target = that point plus a small idle wander. The canvas is fixed, so convert section anchors to viewport-relative world positions every frame.
  - Readability: the dragon stays mainly in the side gutters and behind content (canvas z-index 0 already). Extra rule: particles whose screen x falls inside the main text column get alpha x 0.35 (pass the column bounds as a uniform `uTextCol`).
  - Speed feel: `scene3d.velocity` stretches the body (spacing between history samples up to 1.4x) and speeds up the body ripple; scrolling up makes the dragon turn round and swim back (the path is followed both ways, and the head faces the direction of travel).
  - Hero exit: as the user leaves the hero, the dragon roars forward (quick 0.4s dash + mane particles flare) and leads into About.
- Output: script.js
- Gate: G0 + citations: removed stage buffers (`grep -n "aGalaxy\|aWave\|aRing" script.js` -> no output), waypoint builder + refresh listener, `uTextCol` alpha rule, contact dissolve into `aMono`. Browser: scroll top to bottom and back up on desktop; the dragon follows every section listed, turns round on scroll-up, never blocks reading (alpha drop over text), dissolves into BP at Contact; console errors 0 (state observations per section).

## Phase 13: Fallbacks + performance budget
- Inputs: Phases 10-12.
- Work:
  - Mobile (< 1024px) / `perf-low`: smaller dragon (COUNT 4000, body length 4.5, no whiskers/legs animation), hero idle + name writing kept; scroll journey simplified to the right-edge lane only (no waypoint weaving). No WebGL: DOM-only hero (current fallback).
  - `reduceMotion`: static dragon pose in the hero (single frame), name shown immediately in the DOM, no journey; the canvas fades out after the hero.
  - Governor (Phase 7): add levels before "drop composer": (1) whisker/leg animation off, (2) history resample to 12 spine points, then the existing steps.
  - Pause dragon CPU updates when the tab is hidden (existing loop pause covers render; make sure history/time do not jump; clamp dt).
  - Lighthouse against the **production build**: `npm run build`, serve `dist/` (e.g. `npx serve dist -l 5600`), desktop preset.
- Output: script.js, style.css
- Gate: G0 + Lighthouse on built `dist/`: accessibility >= 95, performance >= 80 (paste scores; if < 80, paste the top 3 TBT/LCP items from the JSON and mark UNVERIFIED, not DONE). Browser at 375x812: dragon visible and smaller, name readable, no console errors.

---

# Realistic dragon (Phases 14-17) — replaces the procedural dragon

User feedback 2026-12-14 (screenshot after Phase 12, paper theme): the procedural dragon looks fake (jagged spikes, flat stick legs, unclear head) and the motion is not smooth. Wants a **realistic** dragon and **smoother** motion.

Diagnosis (Claude): realism cannot come from primitives assembled in code; it needs a real sculpted, rigged, animated 3D model, sampled into particles. Smoothness problems come from (a) the spine-history body (jitter when history samples bunch up), (b) uneven particle density, (c) additive blending on a light background.

Decisions:
- **Source asset: a rigged, animated GLB dragon, sampled into particles every frame from its skinned pose.** The particles take the real silhouette (wings, neck, head, tail) and real flight animation.
- **Recommended model** (verified on Sketchfab, 2026-12-14): "Animated Dragon Three Motion Loops" by LasquetiSpice: CC BY 4.0, ~12k vertices, 3 animation loops, GLB 17.5 MB raw (textures not needed; the optimised target is <= 1.5 MB). https://sketchfab.com/3d-models/animated-dragon-three-motion-loops-eca98cf6cd084c1596cecf716e110c29
  - Backup: "Dragon flying" by NORBERTO-3D: CC BY 4.0, ~6k vertices, 1 flying loop, GLB 9 MB. https://sketchfab.com/3d-models/dragon-flying-78f809b98bbe426e94d4024dc894b206
  - **The user downloads it** (Sketchfab requires sign-in): download **glTF Binary (.glb)** and save it as `assets-src/dragon-raw.glb` (do not commit the raw file; add `assets-src/` to .gitignore).
  - **CC BY needs a credit line** on the site (Phase 14).
- Body shape is now western/winged, as the model is. The scroll journey (Phase 12) is kept, but the dragon now moves as a whole rigid model along the path (position + orientation + banking), not as a spine-following serpent.
- Procedural dragon code (spine uniforms `uSpine`, `aLocal`, `dragonPos`, history ring buffer) is **removed** in Phase 15. The name-writing intro (Phase 11) and the waypoints and BP finale (Phases 6 and 12) are **kept** and adapted.
- Phase 13 (procedural fallbacks) is **superseded by Phase 17**. Antigravity: if Phase 13 has uncommitted work, commit it as `wip: phase-13` before starting Phase 14, then mark Phase 13 SUPERSEDED in STATUS.

Prerequisite (user, before Phase 14): `assets-src/dragon-raw.glb` exists. If it is missing, Antigravity sets Phase 14 BLOCKED with the reason "waiting for model file" and stops.

## Phase 14: Model pipeline — optimise, load, credit
- Inputs: `assets-src/dragon-raw.glb` (user supplied), index.html (importmap, footer), build.mjs `COPY` list.
- Work:
  - Optimise with gltf-transform (dev-time only, via `npx`; do not add it as a runtime dependency): remove textures/materials/UVs (particles don't use them), weld, simplify only if > 15k vertices, meshopt-compress, keep skin and all animations. Output `public/models/dragon.glb`. Write the exact commands used into STATUS "Env / run notes".
  - `.gitignore`: add `assets-src/`.
  - Loader: `GLTFLoader` + `MeshoptDecoder` from `three/addons/loaders/GLTFLoader.js` and `three/addons/libs/meshopt_decoder.module.js` (same jsdelivr three@0.160.0 via the importmap). Load **after** the loader animation starts, never blocking first paint. Log nothing in production.
  - Find the SkinnedMesh, its skeleton, the animation clips (names written to STATUS), and the head bone (name contains "head", case-insensitive; else the bone furthest along the neck chain; record the chosen bone name in STATUS).
  - Credit: footer line `Dragon model: "<model name>" by <author> (CC BY 4.0)`, both names linked to their Sketchfab pages, styled like the existing footer small text. Also add a "Credits" section to README.md.
  - sw.js: `public/models/dragon.glb` cached cache-first (bump VERSION).
- Output: public/models/dragon.glb, .gitignore, index.html, script.js, sw.js, README.md
- Gate: G0 + `ls -l public/models/dragon.glb` -> size <= 1.5 MB (paste the size) + citations: loader import lines, head-bone finder, footer credit line. Browser: Network tab shows dragon.glb 200; console errors 0; STATUS lists the clip names and the head bone name.

## Phase 15: Skinned particle dragon (realistic shape + shading)
- Inputs: Phase 14 loaded model, `initScene()` particle system, Phase 11 name-writing, Phase 12 journey.
- Work:
  - **Sampling once at load:** area-weighted random surface samples over the mesh triangles (`MeshSurfaceSampler`-style but store per particle: triangle vertex indices `i0,i1,i2` and barycentric `b0,b1,b2`). Count: desktop dragon particles = COUNT minus name/BP-only particles (keep the total <= 11000). Add ~6% extra samples on the head/eyes/horns region (triangles whose vertices are weighted mostly to the head bone), so the face reads clearly.
  - **Every frame:** `mixer.update(dt)`; keep the SkinnedMesh `visible = false` but update its skeleton (`skinnedMesh.skeleton.update()`, `updateMatrixWorld`). Compute skinned positions **per mesh vertex once** into a Float32Array via `skinnedMesh.applyBoneTransform(i, v)` (three r160 API), then each particle = barycentric mix of its 3 vertices. Write into a dynamic attribute `aDragon` (`setUsage(THREE.DynamicDrawUsage)`, `needsUpdate = true`). Time budget: <= 2.5 ms/frame on desktop; measure and paste avg ms in STATUS.
  - **Shading for realism:** per-vertex skinned normals (transform the normal with the same bone blend, or approximate as the normalized cross of the skinned triangle edges per particle). Shader colour = theme tones lit by `max(dot(N, L), 0)` with a key light from upper-left, plus a fresnel rim (`pow(1 - |dot(N, V)|, 2.5)`) in accent. Belly darker, wing membranes (triangles weighted to wing bones) slightly transparent (alpha x 0.6), eyes = 2 small bright accent clusters at the head bone's local eye positions (find them visually and record the offsets in STATUS).
  - **Particle look:** soft round sprite (smoothstep falloff), size attenuation with clamp, very small size jitter (+/- 15%; no huge outliers). Blending: AdditiveBlending on dark themes, NormalBlending + premultiplied alpha on light themes (keep the Phase 10 theme switch).
  - **Remove procedural dragon:** delete `uSpine`/`uSpineMax`, `aLocal`, `dragonPos`, spine history/resampling, and the part-id logic. `grep -n "uSpine\|aLocal\|dragonPos" script.js` must be empty.
  - **Adapt Phase 11 writing:** the head bone's world position must follow the writing path; achieve this by moving the whole model root so that (root + head-bone offset) = path point, with the body trailing (orientation from the path tangent). Name particles still leave from the tail region (triangles weighted to the tail bones).
- Output: script.js
- Gate: G0 + citations: barycentric sampling arrays, per-frame `applyBoneTransform` loop, `DynamicDrawUsage`, lighting + rim in the shader, removal grep empty. Paste avg skinning ms. Browser 1600x900 on indigo AND paper themes: the dragon is clearly recognisable (wings, head with horns, tail), shaded in 3D, flapping (state observation; save screenshots outside the repo).

## Phase 16: Smooth motion — flight controller
- Inputs: Phase 15, Phase 12 waypoint path, Lenis, `scene3d.velocity`.
- Work:
  - **Position:** the dragon root follows its target with a critically damped spring (`smoothDamp`, smoothTime 0.35 s hero idle / 0.55 s scroll journey); never set position directly from scroll, so scroll jumps and anchor clicks never teleport it.
  - **Orientation:** face the velocity direction with quaternion slerp (rate about 4/s); bank (roll) proportional to turn rate, clamped at +/- 35 degrees and smoothed; pitch follows vertical velocity, clamped +/- 25 degrees.
  - **Animation blending:** pick clips by speed: hover/idle loop when nearly still, glide when cruising, flap when fast or climbing; `crossFadeTo` 0.5 s; `timeScale` 0.8-1.4 mapped to speed. Use the clip names recorded in Phase 14.
  - **Time step:** clamp dt to <= 1/30 s; after the tab was hidden, reset the spring velocity so it doesn't lurch.
  - **Hero idle path:** a smooth figure-eight from a closed CatmullRomCurve3 (centripetal), with arc-length parameterisation, so speed is even.
  - **Journey:** the Phase 12 waypoints become CatmullRom control points; scroll progress -> arc-length u -> target point, then through the spring. Scrolling up turns the dragon round smoothly via the orientation slerp (no flips).
  - **Particle stability:** no per-frame random jitter in positions (any shimmer comes from alpha only).
  - Keep the reading-column alpha rule (`uTextCol`) and the Contact dissolve into the BP monogram.
- Output: script.js
- Gate: G0 + citations: smoothDamp function, slerp + bank clamp, clip crossfade by speed, dt clamp. Browser: (a) record the per-frame delta of the root position over 3 s of hero idle with `performance.now()` sampling, and paste max/avg step (expect no step > 3x avg); (b) scroll top -> bottom -> top: no teleports, no orientation flips, smooth banking (state observation). Console errors 0.

## Phase 17: Fallbacks + performance budget (replaces Phase 13)
- Inputs: Phases 14-16.
- Work:
  - Mobile (< 1024px): load the same GLB, sample 3500 particles, update skinning at 30 fps (every other frame), right-edge lane only for the journey, name writing kept.
  - `perf-low`: 2500 particles, skinning at 20 fps, no journey (dragon stays in the hero, then fades).
  - `reduceMotion`: one static pose (mixer at a nice frame of the glide clip), no writing (DOM name shown at once), no journey.
  - No WebGL or model load failure: the DOM hero still works; the canvas is removed (existing fallback). Model load failure must not throw uncaught errors.
  - Governor (Phase 7): levels in order: skinning at 30 fps -> particle drawRange -40% -> drop composer -> halve DPR.
  - Lighthouse against the **production build** (`npm run build`, serve `dist/` e.g. `npx serve dist -l 5600`), desktop preset. The GLB must not delay LCP (lazy, after first paint).
- Output: script.js, style.css
- Gate: G0 + Lighthouse on `dist/`: accessibility >= 95, performance >= 80 (paste scores; if < 80, paste the top 3 TBT/LCP items and mark UNVERIFIED, not DONE). Browser 375x812: dragon visible and smooth, name readable, console errors 0. Block the GLB in devtools (or rename it temporarily): site still works, no uncaught errors.

---

# Phases 14-17 (model-based dragon): DEFERRED 2026-12-14
The user could not download the model from Sketchfab and chose to refine the existing procedural dragon instead. Do not start Phases 14-17. Keep their text: they can resume if `assets-src/dragon-raw.glb` is supplied later.

# Refined procedural dragon (Phases 18-21)

User request 2026-12-14: keep the particle dragon built in code (Phases 10-12) but make it more refined and much more dragon-like.

Problems seen in the user's screenshot after Phase 12 (paper theme), with their causes in the current code:
| Problem | Cause (script.js) |
|---|---|
| Body looks like a flat ribbon with a hard orange belly stripe | body samples are random `ang` per particle (~1260-1272) with a binary tone split on `cos(ang) < -0.15`, no lighting |
| Blue "dashes" sticking out of the back | spikes (part 1) are short line segments in steps of 0.025 u, not fin shapes |
| Head is unreadable | head built from a few loose ellipsoid patches in `aLocal` (~1288+); no skull, brow, jaw or nostril structure |
| Legs are flat sticks | part 3 = straight offsets; no upper/lower leg, no claws |
| Tail is a round blob | part 5 = random cloud |
| Twisting / jerky motion | frame uses a fixed up-vector with a hard switch at `abs(T.y) < 0.92` (~2069): the frame flips when the body turns vertical; spine = raw history samples, no smoothing |
| Uneven, noisy look | random placement, uniform sizes, 3 random tones |

Target look: an eastern long dragon in the style of classical scroll paintings — a sinuous scaled body with belly plates, a flowing dorsal fin, a proper head (antler horns, brow ridges, long snout, open jaw with fangs, glowing eyes, whiskers, beard, mane), four legs with claws and elbow flames, and a flame-like tail fin. Particles should read as **a lit 3D sculpture**, not a cloud.

Shared rules for 18-21: keep the part-id scheme and the attributes `aDragon`/`aLocal` (extend them; add new attributes only if needed and list them). Keep Phase 11 writing, the Phase 12 journey, the BP finale and the theme colours (uC0/uC1/uC2 + accent). Total particles stay <= 11000 on desktop. Deterministic sampling: use a seeded PRNG (mulberry32) so the dragon looks the same on every load.

## Phase 18: Smooth spine + body surface, scales, lighting
- Inputs: script.js dragon controller (~1595-1715, ~1920-1930), shader `dragonPos()` (~2055-2110), body sampling (~1260).
- Work:
  - **Smooth spine:** low-pass the head target with smoothDamp (smoothTime 0.18 s) before writing it to history; after arc-length resampling to 16 points, apply 2 passes of Laplacian smoothing (`p[i] = 0.25 p[i-1] + 0.5 p[i] + 0.25 p[i+1]`, ends fixed). Clamp dt <= 1/30.
  - **Twist-free frames:** compute **parallel-transport frames** on the CPU for the 16 spine points each frame (start N from the previous frame's N[0] for continuity across frames), and pass `uSpineN[16]` uniforms; the shader interpolates N with the same Catmull-Rom weights and re-orthogonalises it against T. Delete the `upRef` switch.
  - **Body cross-section:** an ellipse (height 1.15 x width), with a flatter belly. Place body particles on a **stratified grid** (rings along u x slots around the angle, each jittered by up to 35% of the cell) instead of random `ang`, so density is even.
  - **Scales:** per particle, brightness modulation from an offset-row scale pattern (`row = floor(u*140)`, `col = floor(ang*9/(2π) + 0.5*mod(row,2))`, brightness = 0.75 + 0.25 * scale-edge falloff), giving visible overlapping scales.
  - **Belly plates:** the underside arc (about 70 degrees) gets segmented plates (`fract(u*60)` bands with a darker gap); colour = accent mixed 35% with text colour. No hard stripe edge: blend across 15 degrees.
  - **Lighting in the shader:** outward normal `n = normalize(N*cos(ang)*1.15 + B*sin(ang))`; key light from the upper-left camera side; `lit = 0.35 + 0.65*max(dot(n, L), 0)`; fresnel rim in accent `pow(1 - abs(dot(n, viewDir)), 2.2) * 0.6`. Particles facing away get alpha x 0.55 (the silhouette reads, the back is not muddy).
  - Body radius profile retuned: a smooth bell from neck to tail, max at u ~0.35, with a gentle swell at the shoulders (u 0.22) and hips (u 0.6).
- Output: script.js
- Gate: G0 + citations: smoothDamp on the head target, Laplacian pass, parallel-transport loop + `uSpineN`, removal of `upRef` (`grep -n "upRef" script.js` -> empty), stratified body sampling, scale pattern, lighting + rim. Browser 1600x900 indigo + paper: 10 s of idle, no frame flip or twist jumps (state observation); body looks round, scaled and lit.

## Phase 19: Head anatomy (SDF-sampled)
- Inputs: Phase 18, head part (part 2) sampling and shader branch.
- Work:
  - Build the head as a **signed distance function** (in JS, at load) from smooth-unioned primitives (`smin` with k 0.08-0.15) in head-local coordinates (x forward along the snout):
    - cranium (ellipsoid), long snout (tapered capsule), nose bulb with 2 nostril dimples (smooth subtraction), brow ridges (2 capsules over the eyes), cheekbones, upper lip line;
    - lower jaw, open ~18 degrees (rotated capsule), 4 fangs (small tapered cones, upper and lower), tongue (thin capsule, accent);
    - 2 eyes: spheres set into sockets; these particles use the brightest accent tone with alpha 1 and +40% size (glow);
    - 2 **antler horns**: a chain of 3 tapered capsules per horn, swept back, with 1 side branch each;
    - cheek frills / ear fins: thin flat ellipsoids flared back.
  - **Surface sampling:** rejection plus projection: random points in the head's bounding box -> `p -= sdf(p) * grad(p)` (2 iterations, central-difference gradient) -> keep if `|sdf| < 0.006`. Store each point plus its normal (gradient) in `aLocal` plus a new attribute `aNormal` (vec3) for lighting. Budget ~16% of the dragon particles; deterministic seed.
  - **Hair parts** (not SDF, strand-sampled): mane = 24 flowing strands from the back of the skull along the neck (u 0-0.12), beard = 8 strands under the jaw, both tapering; animate with a lagged sine sway (reuse `uManeFlare`).
  - The shader applies the head-local -> spine-frame transform with the Phase 18 frames, and uses `aNormal` for the lighting from Phase 18.
- Output: script.js
- Gate: G0 + citations: SDF primitives + `smin`, projection sampling loop, `aNormal` attribute, eye glow branch. Browser: a close look at the head on indigo + paper (zoom the screenshot): the snout, open jaw with fangs, eyes, brow and antler horns are clearly identifiable (state observation; save screenshots outside the repo).

## Phase 20: Limbs, claws, fins, whiskers, tail, particle sizing
- Inputs: Phases 18-19, parts 1 (spikes), 3 (legs), 4 (whiskers), 5 (tail).
- Work:
  - **Dorsal fin (replaces the spikes):** a continuous membrane along the back from u 0.1 to 0.92: height profile = sawtooth of tapered points (about 34 points along the body) with filled membrane between them (particles fill the triangle area, densest at the edge), soft wave ripple travelling tail-ward. Colour accent, alpha 0.8.
  - **Legs (4):** an SDF-sampled leg in leg-local space: upper leg (thick capsule) -> elbow -> forearm -> foot pad -> **4 curved claws** (tapered capsule chains, 3 forward + 1 back), plus an elbow flame tuft (5 short flame strands). Animate by rotating the leg-local points around the shoulder joint (single rotation per leg + a smaller elbow bend), phase-offset diagonally (front-left with back-right) like a swimming/walking gait.
  - **Whiskers:** 2 long barbels from the upper lip (length 1.6) as dense strands with per-point size tapering from 1.0 to 0.35; follow-through motion (lagged sine along length).
  - **Tail:** a flame-shaped tail fin made of ~14 curved strands fanning from u 0.94-1.0, plus a matching ventral tail fin; flowing sway.
  - **New attribute `aSize`** (per-particle size multiplier): body 1.0, scale highlights 1.1, fin edges 0.8, hair/whisker tips 0.35-0.6, eyes 1.4. Remove the random `0.55 + aRand*0.9` size range for dragon particles (keep it for the name/BP particles only).
  - Re-budget (desktop, of the dragon particles): body 46%, head 16%, dorsal + tail fins 12%, legs + claws 12%, mane/beard/elbow flames 9%, whiskers 5%.
- Output: script.js
- Gate: G0 + citations: fin membrane sampling, leg SDF + claw chains, gait rotation, `aSize` attribute + shader use, the new budget constants. Browser on indigo + paper: legs show claws; fins read as membranes, not dashes; the tail is a flowing flame fin (state observation); console errors 0.

## Phase 21: Motion polish + fallbacks + performance (replaces Phases 13/17)
- Inputs: Phases 18-20, Phase 12 journey, Phase 7 governor.
- Work:
  - **Motion polish:** body undulation as a travelling wave (amplitude 0.12 at the mid-body, 0 at the head, so the head stays steady); head looks slightly toward its direction of travel and toward the cursor when it's near (max 20 degrees, smoothed); breathing (scale 1 +/- 0.015 on the chest region); a blink every 4-7 s (eye particles scale y to 0.1 for 120 ms).
  - **Hero idle path:** a closed centripetal CatmullRom with arc-length parameterisation (even speed), on the right side.
  - **Mobile (< 1024px):** 4000 particles with the same budget ratios, 12 spine points, no elbow flames/beard; journey on the right-edge lane only.
  - `perf-low`: 2500 particles, no gait animation, fins static.
  - `reduceMotion`: a single pleasing static pose, name shown at once, no journey.
  - Governor levels in order: disable hair/fin animation -> 12 spine points -> drawRange -30% -> drop composer -> halve DPR.
  - Delete the stray `lh.json` from the repo root and add `lh.json` to .gitignore.
  - Lighthouse against the **production build** (`npm run build`, serve `dist/` e.g. `npx serve dist -l 5600`), desktop preset.
- Output: script.js, .gitignore
- Gate: G0 + Lighthouse on `dist/`: accessibility >= 95, performance >= 80 (paste scores; if < 80, paste the top 3 TBT/LCP items and mark UNVERIFIED, not DONE). Smoothness check: sample the head position for 3 s of idle and paste max/avg per-frame step (expect no step > 3x avg). Browser 375x812: dragon recognisable, console errors 0.

---

# Phases 18-21 result: rejected by the user 2026-12-14
Screenshot after Phase 21 (indigo theme): the dragon built in code reads as a lizard. Building creatures from primitives in code does not give a recognisable silhouette at particle density. Do not iterate on the procedural dragon further.

# Morphing particle creatures (Phases 22-26)

User request 2026-12-14:
1. The dragon must clearly look like a dragon.
2. When scrolling, the dragon covers the whole screen.
3. On the following sections it transforms: **dragon -> lion -> eagle -> butterfly -> solar system -> "BP"**.

## Approach (decided by Claude)
- **Shapes come from professional silhouette artwork, not code primitives.** Each creature is an SVG silhouette, rasterised to an offscreen canvas, sampled into particles and "inflated" into 2.5D volume (depth from a distance transform), so it is lit like a sculpture. Silhouettes are what make an animal instantly recognisable; this is how particle-morph sites get crisp shapes.
- **Source:** game-icons.net by Lorc, **CC BY 3.0** (credit required). One artist, so all shapes share a consistent style. Raw SVG files verified to exist on 2026-12-14 (512x512, white path on a black background rect):
  | Shape | File | Note |
  |---|---|---|
  | Dragon | https://raw.githubusercontent.com/game-icons/icons/master/lorc/wyvern.svg | front-facing dragon with wings spread |
  | Lion | https://raw.githubusercontent.com/game-icons/icons/master/lorc/lion.svg | lion head in profile with mane |
  | Eagle | https://raw.githubusercontent.com/game-icons/icons/master/lorc/eagle-emblem.svg | heraldic eagle with wings spread |
  | Butterfly | https://raw.githubusercontent.com/game-icons/icons/master/lorc/butterfly.svg | butterfly |
  - Each file's **first** `<path d="M0 0h512v512H0z"/>` is the black background: remove it, and keep only the white `fill="#fff"` path.
  - Credit line in the footer: `Creature silhouettes by Lorc, game-icons.net (CC BY 3.0)`, linked; plus README "Credits".
- **Solar system** and **BP** are generated in code (a real 3D orbit system; BP from the existing Phase 6 text sampling).
- **Limits (be honest in STATUS):** silhouettes are 2.5D: they look best facing the camera; keep rotation within +/- 25 degrees yaw. The lion is a head with mane, not a full body (the source art).
- The procedural dragon (Phases 10, 18-20: spine, `uSpine*`, `aLocal`, `aNormal`, part ids, SDF head, legs, fins, whiskers, history buffer) is **removed**. Keep the Phase 7 governor, Phase 9 hero layout, Phase 3-5 section effects, and the theme colours.

Shared rules for 22-26: WebGL2 is required for the full effect (float data textures); WebGL1 or no WebGL = DOM-only fallback. Deterministic sampling (seeded PRNG). No new CDN hosts.

## Phase 22: Shape library — SVG to particle targets
- Inputs: the 4 SVG URLs above, the Phase 6 BP text sampling (`monoHits`), script.js `initScene()`.
- Work:
  - Add `public/shapes/dragon.svg`, `lion.svg`, `eagle.svg`, `butterfly.svg` (fetched from the URLs above, background rect removed, nothing else changed). Add them to the sw.js precache list and bump VERSION.
  - `buildShape(svgUrl, count)`: fetch -> `Path2D(d)` -> fill white on an offscreen 512x512 canvas -> read alpha.
    - **Sampling:** 72% interior (stratified grid with jitter, deterministic), 28% on the silhouette edge (alpha-boundary pixels, so the outline is crisp and recognisable). Fine inner details (eyes, feather lines, the mane's negative space) must survive: sample at full 512 resolution.
    - **Inflate to 3D:** chamfer distance transform of the mask (2-pass, in JS); depth `z = ±k * sqrt(d / dmax)` (k ~0.45 world units, points alternate front/back shell); normal from the gradient of the depth field. Centre the shape and normalise to height 1.
    - Output per shape: positions (xyz) + normal (xyz) + a tone per point (edge points = tone 0 bright, interior = 1, deep/back = 2).
  - `buildSolarSystem(count)`: sun = dense Fibonacci sphere (r 0.22, tone 0) with a corona halo; 6 planets (radii 0.03-0.08) on orbits 0.35-1.1, one with a ring; orbit-path dust lines (sparse points along each ellipse, tilt 12 degrees); asteroid belt between planets 4 and 5. Per point store `orbitId` and `phase` for animation.
  - `buildBP(count)`: reuse `monoHits`, with an inflate step like the silhouettes.
  - All 6 shapes packed into **one RGBA32F DataTexture** for positions (xyz + tone) and one for normals (xyz + orbit/flag), layout `width = 256`, `rows = ceil(COUNT/256) * 6`. Shape order: 0 dragon, 1 lion, 2 eagle, 3 butterfly, 4 solar, 5 BP.
  - Build at idle time after first paint (`requestIdleCallback` with a timeout fallback); total build time logged to STATUS (target < 300 ms desktop).
- Output: public/shapes/*.svg, script.js, sw.js
- Gate: G0 + citations: `buildShape` (edge + interior sampling, distance transform, inflate), `buildSolarSystem`, the DataTexture packing. `ls public/shapes` -> 4 files; `grep -c "M0 0h512v512H0z" public/shapes/*.svg` -> 0 for every file. Paste the build time. A temporary debug render (removed before commit) of each shape: state that all 6 are recognisable.

## Phase 23: Morph engine (replaces the dragon system)
- Inputs: Phase 22 textures, the particle material/shader, the render loop.
- Work:
  - Remove the procedural dragon and its attributes/uniforms/controllers completely. `grep -nE "uSpine|aLocal|aDragon|dragonPos|DRAGON_" script.js` -> empty.
  - Particle pool: desktop COUNT 20000 (smaller base size than today, so shapes look dense and fine), mobile 7000, perf-low 4000. Attributes per particle: `aIndex` (texel coordinate), `aRand`. Everything else comes from the textures.
  - Uniforms: `uFrom`, `uTo` (shape ids), `uMorph` 0..1, `uShapeScale`, `uShapePos` (vec3), `uShapeRot` (yaw/pitch), `uBurst` 0..1 (screen-cover factor, Phase 24).
  - **Transition look:** each particle has a delay `aRand * 0.35`; local t eased; the path is not a straight lerp: add **curl-noise swirl** with amplitude `sin(pi * t) * 0.9`, plus a slight outward explosion, so particles stream like a vortex and re-assemble.
  - **Idle life per shape** (vertex shader, by shape id, applied with weight 1 at rest):
    - dragon: wing flap: points with `|x| > 0.18` rotate around a hinge axis near the shoulders, angle `sin(t*2.2)*0.35*smoothstep(0.18, 0.5, |x|)`; slight head bob; ember sparks from the mouth (2% of particles loop upward and fade).
    - lion: mane ripple (points beyond 0.6 of the radius from the face centre move radially with a travelling wave); breathing scale.
    - eagle: wing flap, slower and wider, with feather-tip trailing lag.
    - butterfly: fast wing flap by rotating each half around x = 0 (y-axis rotation, ±55 degrees), a fluttering path.
    - solar: planets orbit by `orbitId`/`phase` at different speeds; the sun pulses; the ring rotates.
    - BP: gentle shimmer (alpha only).
  - **Lighting:** from the texture normals: key light + accent rim (as in Phase 18); edge tone brightest so the silhouette pops on dark and light themes (keep the Phase 10 blending switch per theme).
  - Cursor: the existing repel stays (radius scaled to shape size).
- Output: script.js
- Gate: G0 + removal grep empty + citations: texture fetch in the vertex shader, curl-noise transition, per-shape idle branches. Browser: a dev helper (`?morphTest=1`, removed before commit or kept behind that flag only) cycles 0->5 every 3 s; state that each transition swirls and lands on a recognisable shape, on indigo and paper.

## Phase 24: Scroll choreography — full-screen moments
- Inputs: Phase 23 engine, the existing ScrollTriggers per section, Lenis, `uTextCol` rule.
- Work:
  - Section -> shape map: `#home` dragon -> `#about` lion -> `#services` eagle -> `#experience` butterfly -> `#skills` + `#projects` solar system (planets keep orbiting during the projects pin; the system rotates slowly with track progress) -> `#process` solar system collapses into the sun (a bright star; particles spiral inward) -> `#contact` the star explodes into **BP** (existing finale position).
  - **Screen cover:** every transition between two sections is scrubbed: in the first half the current shape **scales up past the viewport** (`uShapeScale` so its bounding box is >= 1.4x the viewport diagonal) while moving toward the camera, so the particles sweep across the whole screen; the camera passes through the cloud (particles near the camera fade by distance to avoid big blobs); in the second half the cloud re-forms into the next shape at its resting place. Hero -> About is the signature moment: the dragon flaps toward the camera and fills the screen, then dissolves into the lion.
  - Resting placement: beside the content, in the free column per section (right side for left-aligned sections; measure each section's content box on ScrollTrigger refresh). Text-column dimming (`uTextCol`) stays.
  - Fully scrubbed and reversible (scrolling up reverses morphs). Lenis keeps it smooth; apply a smoothDamp (0.25 s) on `uMorph` and `uShapeScale` so fast scrolling never snaps.
  - Hero intro (replaces the Phase 11 dragon-writing): after the loader, particles stream in from all sides and form the dragon; the dragon's mouth (record the mouth point in the SVG's coordinates in STATUS) breathes a stream of particles that sweeps left to right and writes the name, then the particle name cross-fades to the DOM h1 (same hand-off as Phase 11; keep the sessionStorage short version and skip-on-input).
- Output: script.js
- Gate: G0 + citations: the section -> shape map, the screen-cover scale tween, the near-camera fade, the morph smoothDamp, the dragon-breath writing. Browser 1600x900: scroll top -> bottom -> top; state the shape seen at each section, that each transition covers the full screen, and that reversing works; console errors 0. Indigo + paper.

## Phase 25: Credits, fallbacks, cleanup
- Inputs: Phases 22-24.
- Work:
  - Footer credit line + README Credits (see Approach).
  - Mobile (< 1024px): 7000 particles; shapes centred behind content at 35% alpha; screen-cover moments kept but shorter.
  - `perf-low`: 4000 particles, no curl swirl (straight eased lerp), idle animation at half rate.
  - `reduceMotion`: no morph animation: each section shows its shape as a static frame, cross-faded by opacity; no screen cover; name shown at once.
  - No WebGL2 / texture float unsupported / SVG fetch fails: canvas removed, DOM site intact, no uncaught errors.
  - Governor levels: curl swirl off -> COUNT drawRange -35% -> drop composer -> halve DPR.
  - Remove `lh.json` from the repo root and add it to .gitignore.
- Output: index.html, README.md, script.js, style.css, .gitignore
- Gate: G0 + citations: footer credit, fallbacks per mode, governor levels. Browser 375x812: shapes visible behind content, console errors 0. Block `/public/shapes/` in devtools: the site still works with no uncaught errors.

## Phase 26: Performance gate (production build)
- Inputs: Phases 22-25.
- Work: `npm run build`, serve `dist/` (e.g. `npx serve dist -l 5600`), Lighthouse desktop preset. Fix the top offenders if needed (e.g. defer the shape build until after LCP, lower the desktop COUNT to 16000).
- Output: script.js (only if fixes are needed)
- Gate: Lighthouse on `dist/`: accessibility >= 95, performance >= 80 (paste scores; if < 80 after one round of fixes, paste the top 3 TBT/LCP items and mark UNVERIFIED, not DONE). Smoothness: sample `uMorph` and the particle centroid over a scripted 3 s scroll; paste the max/avg per-frame step (no step > 3x avg).

---

# High-Definition 3D Particle Storytelling (Phases 27-32)

User request 2026-12-15:
1. **Definition first**: crisper micro-dot rendering, stronger 3D depth shading, and zero mushy bloom haloing shapes.
2. **Real 3D animals made of particles**: replace flat 2D SVG icons with true 3D rigged/sculpted animal meshes (`Dragon`, `Lion`, `Elephant`) sampled in 3D with sharp crease/ridge weighting.
3. **Full visual sequence**:
   - Loading -> **Dragon** arrives, **spits fire** -> fire sweeps across hero and forges **"Bharath Parthipan"**
   - Scroll -> **Lion** arrives at `#about` and **roars** (jaw open, mane ripple, acoustic particle shockwave)
   - `#services` -> **Charging Elephant breaks `.service` cards** (scrubbed fracture shards + impact shake, locking back readable)
   - `#experience` -> **Breaking `.timeline-item` cards detach into 3D rocky asteroids** -> stream into the **3D Solar System & deep Universe** (`#skills` / `#projects`) -> `#process` singularity collapse -> `#contact` `"BP"`.

## Phase 27: Definition & Depth First (Core Renderer Upgrade)
- Inputs: `script.js` WebGL2 particle renderer & composer.
- Work:
  - Raise particle density (`48,000` desktop, `16,000` mobile, `6,000` `perf-low`) with tighter micro-point scale (`1.38 * dpr` desktop) and crisp sprite edge (`smoothstep(0.5, 0.34, d)`).
  - Raise `UnrealBloomPass` threshold (`~0.78`, lower radius `~0.28`) so bloom selectively lights embers, eyes, solar corona, and roar shockwaves without blurring body anatomy.
  - Sharpen 3D depth perception: crease darkening, directional key + back-rim contrast, front/back occlusion fade, and safe 3D parallax (`±42°` yaw).
- Output: `script.js`
- Gate: G0 + visual comparison showing noticeably crisper outlines and 3D depth separation on Indigo & Paper themes.

## Phase 28: Real 3D Particle Animals + Pre-Baked Binary Library
- Inputs: verified open-licensed `.glb` meshes in `assets-src/` (gitignored):
  - Dragon: `Mesh2Motion` (`CC0 1.0`) `model.glb` + `fire-breath.glb` + `fly-flap.glb`
  - Lion: `Wildfire Games 0 A.D.` (`CC BY-SA 3.0`) `fauna-lion.glb`
  - Elephant: `AnimalAnimator` (`CC BY 4.0`) `african-elephant-bull-rigged-animated.glb` (or `0 A.D.` `fauna-elephant-african-bush.glb`)
- Work:
  - Offline bake script `scripts/bake-creatures.mjs` (`GLTFLoader` + surface + dihedral ridge/edge sampler) extracts dual poses (`rest` + `action`: fire-breath/roar/charge) + `partId` + exact 3D normals into compact `.bin` buffers in `public/shapes/` (`dragon.bin`, `lion.bin`, `elephant.bin`, `asteroids.bin`).
  - Runtime decoder in `script.js` unpacks `.bin` into WebGL2 `RGBA32F` DataTextures in a few milliseconds (removing heavy runtime SVG chamfer DT CPU work).
  - Update footer & README attribution cleanly; update `sw.js` precache list.
- Output: `scripts/bake-creatures.mjs`, `public/shapes/*.bin`, `script.js`, `sw.js`, `index.html`, `README.md`, `.gitignore`
- Gate: G0 + debug render verifies real 3D Dragon, Lion, Elephant, and Asteroids from angled views (all clearly anatomical & recognisable), `0` console errors.

## Phase 29: Hero — Loader -> 3D Dragon -> Fire Breath Forges Name
- Inputs: `dragon.bin` (with `poseAction` fire-breath pose & mouth origin), `#home` hero timeline.
- Work:
  - After preloader panels split, particles swirl into the 3D winged Dragon on the right.
  - Dragon turns toward left text column, transitions into open-jaw fire pose (`uAction`), and launches a turbulent volumetric fire stream (bright core + orange sparks + upward heat embers) sweeping left-to-right to forge `"Bharath Parthipan"`, smoothly handing off to DOM `<h1>`.
- Output: `script.js`
- Gate: G0 + hero screenshots showing fire stream mid-breath & forged name cleanly matching DOM `<h1>`.

## Phase 30: Scroll to `#about` — Lion Arrival & Roar
- Inputs: `lion.bin` (`idle` + `attack_melee` roar pose), `#about` ScrollTrigger.
- Work:
  - Full-screen vortex transition from `#home` Dragon into full-body 3D Lion beside `#about`.
  - When `#about` settles (or scrolls past entry), trigger reversible Roar sequence: head lifts, jaw opens (`uAction`), volumetric mane ripples radially, and an expanding acoustic shockwave ring of particles pulses outward.
- Output: `script.js`
- Gate: G0 + browser 1600x900 verifying roar pose + shockwave ring + smooth reversal on scroll up.

## Phase 31: `#services` — Charging Elephant Breaking the Cards
- Inputs: `elephant.bin` (`idle` + `charge` pose), `index.html` `.service` cards, `style.css`.
- Work:
  - Morph from Lion into 3D Charging Elephant (flared ears, tusks, swinging trunk).
  - Scrubbed ScrollTrigger ties elephant lunge + trunk strike + subtle micro-shake & particle debris burst to `.service` cards splitting along 3D CSS fracture shards (`clip-path` + glowing seam cracks) and snapping cleanly back into interactive cards.
- Output: `script.js`, `style.css` (and `index.html` only if shard layers need inner wrapper markup)
- Gate: G0 + browser verifying card break impact + intact readable/clickable cards after settling + reverse on scroll up.

## Phase 32: `#experience` -> Universe — Breaking Cards Become Asteroids -> Solar System & Deep Universe
- Inputs: `asteroids.bin`, upgraded Solar System & Universe layers, `#experience` / `#skills` / `#projects` / `#process` / `#contact`.
- Work:
  - `#experience` `.timeline-item` cards fracture/shed crisp glowing outlines that transform directly into tumbling rocky 3D asteroids orbiting the timeline.
  - Scrolling into `#skills` + `#projects` pulls asteroids onto orbital paths and expands into a rich 3D Solar System + deep-space Universe (layered solar prominences, dual-band Saturn rings, asteroid belt from `#experience` rocks, multi-depth parallax starfield + nebula), then collapses into `#process` singularity star -> `#contact` `"BP"`.
  - Run full verification + smoothness check + Lighthouse production audit and update `docs/STATUS.md`.
- Output: `script.js`, `style.css`, `docs/STATUS.md`
- Gate: G0 + full top->bottom->top walkthrough + smoothness `<= 3x avg` + Lighthouse production scores & updated `STATUS.md`.
