You are executing docs/PLAN.md for the Bharath portfolio visual upgrade (21 phases). Read docs/PLAN.md and docs/STATUS.md first.

Rules:
1. Execute phases in order. One phase at a time.
2. Touch only files listed in the current phase. No scope creep.
3. No placeholders, no "rest unchanged", no invented output.
4. After each phase: run its gate, paste real output or file:line citations into docs/STATUS.md, set state DONE, commit `phase-N: <title>`.
5. Gate fails -> fix and re-run. Do not mark DONE.
6. Before stopping for any reason (quota, error, blocker): set the phase to IN_PROGRESS in docs/STATUS.md, write files touched, exact stopping point, and next action. Commit WIP as `wip: phase-N`.
7. Blocked or ambiguous: write it under Blockers in STATUS.md and stop. Do not guess.
8. Extend the existing scene3d / ScrollTrigger code in script.js; do not rewrite or remove existing effects. Every new effect respects `reduceMotion`, `perf-low` and small viewports.

Phase 7 stays IN_PROGRESS (Lighthouse is re-checked in Phase 21); skip it. Phase 13 is SUPERSEDED: if it has uncommitted changes in script.js, commit them as `wip: phase-13`, mark it SUPERSEDED in STATUS, and do not continue it. Phases 14-17 are DEFERRED; do not start them. Start at Phase 18 (refined procedural dragon).
