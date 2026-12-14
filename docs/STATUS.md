# STATUS

Updated: 2026-12-14T14:50:00+05:30
Agent: Antigravity
Current phase: 18

| Phase | Title | State | Commit | Gate evidence |
|---|---|---|---|---|
| 1 | Import map + hero 3D thread knot | DONE | 471a2a7 | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0 (default & 1440x900 perfLow:false); `index.html:73` importmap; `script.js:1126` guard, `script.js:1128` `RoomEnvironment`, `script.js:1133` `TorusKnotGeometry`, `script.js:1134` `MeshPhysicalMaterial` |
| 2 | Bloom + velocity chromatic aberration | DONE | 9320d74 | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0, cornerRGBA `[0,0,0,0]` (alpha preserved), fallback verified; `script.js:1177` `UnrealBloomPass`, `script.js:1188,1361-1365` `uAberration` tied to `scene3d.velocity`, `script.js:1368-1372` composer fallback |
| 3 | Projects coverflow + section clip reveals | DONE | 09c163e | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0, coverflow transforms & `circle(159.427% at 50% 0%)` verified; `script.js:745-764` `updateCoverflow` onUpdate, `style.css:338-341` `perspective: 1400px`, `script.js:806-828` clip-path reveals |
| 4 | Skills 3D tag sphere | DONE | d4a7807 | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0, desktop 16 tags & mobile fallback verified; `script.js:2373-2379` `initSkillsSphere` reading `.skill-list li`, `style.css:322-324` `preserve-3d`, `index.html:449` `#skillSphereWrap` `aria-hidden="true"` |
| 5 | Process pinned 3D card deck | DONE | 532e5e9 | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0, desktop deck `02 / 04` & mobile plain grid verified; `script.js:872-875` `trigger: '#process'` `pin: true`, `script.js:555,851-853,920` `reduceMotion` & `matchMedia` guard |
| 6 | Particles form "BP" monogram + cursor repel | DONE | fb9dfe7 | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0 at `#contact` with pointer move; `script.js:1076-1162` `mono` buffer, `script.js:943-946` stage 5 tween `trigger: '#contact'`, `script.js:1222,1273-1275,1538-1549` `uMouse` repel |
| 7 | Perf + accessibility hardening | IN_PROGRESS | 8966d4c | `node --check script.js` exit 0; `npm run build` exit 0; `script.js:1642-1677` FPS governor, `script.js:1688-1706` `visibilitychange`/`whenVisible` pause, `style.css:581-670` reduced-motion CSS, `sw.js:4` `bp-v2`. Lighthouse desktop: `accessibility: 97` (>=95 PASS), `performance: 76` best / `58-76` across runs (<85, TBT ~500ms on 4-core headless CPU + unminified dev-server). Continuing to Phase 8 per user request. |
| 8 | Hero flowing thread knot (replaces sphere) | DONE |  | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0 (dark Indigo, light Paper, and reduced-motion verified; smooth scroll hero->#about `scrollY:960`); screenshots: `scratch/phase8-hero-dark.png`, `scratch/phase8-hero-paper.png`, `scratch/phase8-hero-rm.png`; `script.js:1226` `aThread`, `script.js:1313` `threadPos`, `script.js:1338,1360-1361` stage-0 mix, `script.js:1332-1333` cursor loosen, `script.js:1435,1650-1653` glass knot rescale |
| 9 | Hero cleanup (remove clutter) | DONE |  | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `Select-String -Path script.js -Pattern TorusKnotGeometry` empty; `http://localhost:5517` console errors: 0, paper theme 1600x900 & scroll 0->400px verified (`floorDisplay: "none"`, `dotsExists: false`, `auroraOpacity: "0.28"`, `footFlexDir: "column"`, no dark shapes over title, `.hero-line` fade/blur at 400px); `index.html` removed `.hero-dots`; `style.css:169-208,619,1368-1371`; `script.js:628-633` `.hero-line` fade/blur, `script.js:1200,1241,1274-1276` stage-0 `aDust` |
| 10 | Procedural particle dragon (shape + idle) | DONE |  | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0 at 1600x900 (`perfLow:false` on both themes); Indigo (`phase10-dragon-indigo.png`) & Paper (`phase10-dragon-paper.png`): Eastern serpent dragon (snout, open jaw, eyes, curved horns, mane, 2 trailing whiskers, 4 paddling limbs w/ claws, dorsal spikes, tail fin) swims lazy figure-eight on right side of hero clear of left text; `script.js:1367-1368` `aDragon`/`aLocal`, `script.js:1465,1506,1566-1615` `uSpine[16]` + `dragonPos`, `script.js:1383-1454` 400-sample `history` + `resampleDragonSpine`, `script.js:1798` `NormalBlending` light switch |
| 11 | Intro: dragon writes the name | DONE |  | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0 at 1600x900; First load (`phase11-mid-a.png` mid-write `heroWriting:true, h1Opacity:"0"` shows glowing particle `"Bharath"` + `"Part..."` behind dragon head; `phase11-done-v2.png` post-intro `heroWriting:false, h1Opacity:"1", perfLow:false` shows crisp DOM `<h1>` & full dragon); same-tab reload (`reloadStart.heroWriting:false`, `bpSeen:"1"`) runs 1.2s short version; mid-intro wheel skip (`preSkip.heroWriting:true` -> `postSkip.heroWriting:false, scrollY:141`) skips cleanly; `script.js:1626-1627` `aName`/`aNameU`, `script.js:598-604,1789-1790,2225-2226` `uWrite`/`uWriteFade` tween, `script.js:570-571` `bp-seen`, `script.js:624-644,674-677` `skipIntro`, `style.css:234` `.hero-writing` |
| 12 | Scroll journey: dragon travels with the site | DONE |  | `Select-String -Pattern "aGalaxy|aWave|aRing"` empty; `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0 at 1600x900; Desktop full scroll down & back up verified (`phase12-about-coil.png` `#about` title coil + 0.35 reading-col dim; `phase12-skills.png` `#skills` sphere circle; `phase12-projects.png` `#projects` coverflow track glide; `phase12-process.png` `#process` deck wrap; `phase12-bp-monogram.png` `#contact` `"BP"` dissolve; `phase12-exp-up.png` reverse scroll-up swim along timeline); `script.js:1030,1709-1821` `buildWaypoints` + refresh listener, `script.js:1920,2131-2134` `uTextCol` alpha dim, `script.js:1025-1028,2095-2096` contact `aMono` dissolve |
| 13 | Fallbacks + performance budget | UNVERIFIED |  | `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5600` (`dist/`): 375x812 mobile `h1Opacity:"1", h1Text:"Bharath Parthipan", hasCanvas:true, errors:0`; `reducedMotion:reduce` desktop `canvasOpacity:"1"` hero -> `"0"` / `visibility:"hidden"` scrolled past hero; Lighthouse desktop on `dist/`: `accessibility: 97` (>=95 PASS), `performance: 65` (74 earlier run, <80 under 4x CPU throttle + SwiftShader); top 3 TBT/bootup items from `lh.json`: browser/SwiftShader eval `2801ms` (`scriptEvaluation: 2651ms`), `script.js: 1113ms` (`styleLayout: 1454ms`), `gsap.min.js: 652ms`; `FCP: 0.6s`, `LCP: 0.6s`, `CLS: 0.005`; `script.js:1155,1599,1842` compact 4000pt/4.5u right-lane fallback, `script.js:2433-2441` reduceMotion fade, `script.js:2464-2481` 5-level governor, `script.js:2339-2345` paused-safe `animTime` |
| 14 | Model pipeline: optimise, load, credit | DEFERRED |  | Needs user file `assets-src/dragon-raw.glb` |
| 15 | Skinned particle dragon (realistic) | DEFERRED |  |  |
| 16 | Smooth motion: flight controller | DEFERRED |  |  |
| 17 | Fallbacks + performance budget | DEFERRED |  |  |
| 18 | Smooth spine + body surface, scales, lighting | DONE |  | `Select-String -Pattern upRef` empty; `node --check script.js` exit 0; `npm run build` -> `Built to dist/` exit 0; `http://localhost:5517` console errors: 0 at 1600x900; 10s idle Indigo (`phase18-indigo.png`, `phase18-indigo-10s.png`) & Paper (`phase18-paper.png`): twist-free parallel-transport body across vertical loops, stratified round scaled surface w/ smooth 70deg belly plates & 3D rim lighting; `script.js:1231-1275` `mulberry32` + stratified body, `script.js:1632-1745,2015` `smoothDampVec3` + Laplacian + `computeParallelTransport`, `script.js:2048,2096` `uSpineN`, `script.js:2310-2326` scale pattern + lighting + rim |
| 19 | Head anatomy (SDF-sampled) | TODO |  |  |
| 20 | Limbs, claws, fins, whiskers, tail, sizing | TODO |  |  |
| 21 | Motion polish + fallbacks + performance | TODO |  |  |

States: TODO | IN_PROGRESS | DONE | REOPENED | UNVERIFIED | BLOCKED

## In progress
- Phase:
- Files touched:
- Exact stopping point:
- Next action:

## Blockers
- Phase 7 Lighthouse desktop performance peaked at 76 (target >= 85) on this 4-core host against `dev-server.js` (unminified `script.js`/`style.css` + GSAP/ScrollTrigger/Three.js TBT ~500ms); accessibility passed at 97 (>= 95).

## Plan changes
- 2026-12-14 (Claude): model download failed; Phases 14-17 DEFERRED. Added Phases 18-21 to refine the procedural dragon. Phase 13 superseded by Phase 21.
- 2026-12-14 (Claude): procedural dragon rejected by the user (not realistic, not smooth). Added Phases 14-17: model-based skinned particle dragon. Phase 13 superseded by Phase 17. Procedural spine code is removed in Phase 15.
- 2026-12-14 (Claude): glass-blob Phases 10-11 CANCELLED and replaced by the particle dragon (new Phases 10-12); fallbacks/perf renumbered to Phase 13. Phase 12 removes scroll stages galaxy/wave/ring/sphere; BP monogram finale kept.
- 2026-12-14 (Claude): added Phases 9-12 (hero redesign) after user rejected Phase 8 hero. Phase 9 removes the Phase 1 glass torus knot and the Phase 8 stage-0 thread knot from the hero.
- 2026-12-14 (Claude): process deck back-card dimming switched from `filter: brightness()` to a `--dim` overlay (`#process.is-deck .step::before`) — cards rendered black. Counter index now `round(progress*(n-1))`. Added hero backdrop `#heroBg` (aurora, dot grid, perspective floor) in index.html/style.css/script.js — outside original plan, requested by user.

## Env / run notes
- Dev server: `npm run dev` -> http://localhost:5517
- Build: `npm run build` -> dist/
- Node >= 20
