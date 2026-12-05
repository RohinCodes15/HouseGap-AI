# HANDOFF_CLAUDE: frontend and design track

Owner: Claude Code (exclusive). Updated 2026-12-04. Gate status: READY FOR CODEX: YES (planning task complete; Opus review incorporated 2026-12-04).

## Scope of this task (planning only)
Delivered: `docs/frontend-plan.md`, `docs/judging-rubric.md`, `HANDOFF_CLAUDE.md`, ownership rules in `AGENTS.md` and `CLAUDE.md`, plus a one-time authored first version of `HANDOFF_CODEX.md` (Codex owns it from now on). Not done by design: any frontend code, any change to the ML pipeline, model training, backend or API implementation, commits, pushes, deployments.

## Decisions
1. Product claim is bounded by Phase 1: a project-level 730-day permit estimate trained statewide; Cupertino has 3 labelled events (Vallco 1,201 units is one of them); no Cupertino-trained model, no Cupertino accuracy claim. City views are observed arithmetic plus aggregated project probabilities with intervals.
2. Three-state provenance (Observed / Modeled / Hypothetical) is mandatory on every figure, enforced by a required `<Provenance>` prop. Encoded by fill pattern, outline and icon, never colour alone.
3. Observed screens (landing, dashboard, explorer, methodology) must work without a model; model screens sit behind `ModelStateGate` and show "model not yet trained" rather than placeholder numbers.
4. Privacy: single-family, ADU and small-unit records are coarsened by the data export; street addresses only for projects of 5 or more units.
5. Stack: Vite, React 19, TypeScript strict, React Router, TanStack Query, Zod, MapLibre GL JS, d3-scale and hand-built SVG charts, Motion. Static-deployable.
6. Visual system: Newsreader, IBM Plex Sans, IBM Plex Mono; paper/ink palette with three provenance accents; contrast ratios computed and listed in the plan; dark theme included.
7. Scenario simulator is explicitly hypothetical and associational; no causal language.
8. Rubric mapping is provisional because the real Artificiathon rubric was not provided (see blockers).
9. Review-driven changes: static-first model delivery; Codex starts C1-C6 now and Claude starts tier 1 on FIXTURE data; scope cut line in plan section 11; lead idea is the probability-weighted pipeline vs remaining target; "possible APR reporting gap" view; open-window 2024-2025 entitlements scored separately; training-set n comes from the API; count-up animation removed; contrast and WCAG references corrected; Claude owns demo script and submission checklist (target 21:00 PST); deployment needs user approval.

## Exact deliverables for the implementation task (next, after Codex exports exist)
- `frontend/` app per section 9 of the plan with routes `/`, `/dashboard`, `/projects`, `/projects/:id`, `/predict`, `/scenarios`, `/methodology`.
- Design tokens, `Provenance`, chart frame, map plus table alternative, drawer, filter bar, print brief, CSV export.
- Tests: Vitest, axe on every route, Playwright for the six flows plus keyboard-only and reduced-motion runs, contrast test, provenance type test, "no FIXTURE in production" build check.
- Screenshots (360/768/1440), Lighthouse report, keyboard walkthrough notes recorded in this file.

## Unresolved blockers and open questions
1. Real Artificiathon rubric (10 criteria, 40 points): not supplied; needed to finalise `docs/judging-rubric.md`. User action required.
2. RHNA progress "units" definition unconfirmed (Codex task C2); landing and dashboard figures cannot ship until it is.
3. Basemap provider and its terms of use unchosen.
4. No trained model exists; criteria depending on model output cannot be demonstrated until Codex delivers the Phase 2 model and evaluation.
5. Deadline is 2026-12-04 23:45 PST; implementation must follow the cut line in section 11 of the plan.
6. Final API contract is Codex's (`api/openapi.yaml`); frontend adapts to it.

## Task 2: frontend foundation (2026-12-04)

Status: foundation built in `frontend/`. Nothing committed, pushed or deployed. No file outside `frontend/` and this file was edited. Run from `frontend/`: `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`.

### What exists
- Stack: Vite 8, React 19, TypeScript 6 strict, React Router 8 (lazy routes, error and hydrate-fallback elements), TanStack Query, Zod, Motion, d3-scale, self-hosted Newsreader / IBM Plex Sans / IBM Plex Mono. Tokens in `src/styles/tokens.css` (light theme only), layout and components in `src/styles/app.css`.
- Shell: skip link, sticky top nav, mobile bottom tab bar with a More menu, footer data statement, snapshot chip, focus moves to `<main>` on navigation, enter-only page fade.
- Components: `Provenance` (required `kind` and `source`), `Stat`, `ChartFrame` (headline, plain-language summary, chart/table toggle, CSV, source), `BandBars`, `StateBlock` (loading, empty, unavailable, error), `ModelStateGate`, `SnapshotGate`, `SnapshotChip`, `Reveal`, `Notice`, `UnitsCaveat`.
- Routes: `/` landing (hero plus five narrative beats), `/dashboard` (RHNA progress with cycle toggle, statewide by-year chart, four honest unavailable panels, Cupertino three-record table), `/projects` and `/projects/:id` (unavailable and empty states), `/predict` and `/scenarios` (model gate, disabled input preview, guardrail copy), `/methodology` (Data, Label and linkage, Model, Limitations, Glossary).
- Data path: `frontend/scripts/sync-snapshot.mjs` reads `reports/feasibility_metrics.json` and `data/raw/MANIFEST.json` read-only and writes `frontend/public/data/phase1-snapshot.json` (git-ignored, regenerated on `dev` and `build`). The app fetches it and validates it with Zod, so the loading and error states are real. No FIXTURE files exist; `scripts/check-dist.mjs` fails the build if the marker `FIXTURE - not data` appears in `dist`. Codex C1 exports will supersede this snapshot when marked READY FOR CLAUDE.
- No statistic is typed into a component. Derived figures (1,880 = 1,193 + 687, 82 = 41 + 41, 64% scale comparison, the 100-dot grid from 0.6821) are computed from snapshot fields and labelled in the UI. The Vallco name appears once, attributed to the Phase 1 notes (`HANDOFF.md`).

### Decisions and deviations from the plan
1. Hero dot grid encoding: solid ink dots are "no linked permit" (68 of 100, rounded from 68.2%), outlined dots are "permit linked". The plan's explorer encoding (filled = linked) is unchanged for the future map. Reason: Opus review found the filled mass read as the opposite of the claim.
2. Copy says "no linked permit within 730 days", never "stalled". 2023 bar is footnoted as a partial observation window.
3. RHNA caveat shown in full once per page, short form after. Internal task codes (C1, C2, C3, C6) were removed from user-visible text.
4. `maplibre-gl` deliberately not installed (no map yet); install with the explorer. Dark theme cut per plan section 11 (tokens not yet defined for dark).
5. Notice boxes use a neutral ink style, so amber stays reserved for Hypothetical.
6. TypeScript pinned to 6.0 and ESLint to 9 because typescript-eslint and jsx-a11y do not yet support TS 7 / ESLint 10.

### Verification evidence (final run, all from `frontend/`)
- `npm run typecheck`: clean. `npm run lint`: clean (typescript-eslint, react-hooks, jsx-a11y).
- `npm test`: 2 files, 36 tests pass. Covers: WCAG contrast over every token pair (text 4.5:1, border 3:1, badge text on wash), snapshot schema accept and reject, required-provenance type rule (`@ts-expect-error` checked by tsc), four state variants and their ARIA roles, all seven routes render and pass axe, snapshot fetch failure shows the error state and no figures, unknown path shows not-found. axe found real heading-order violations on four routes during development; fixed via `StateBlock level`.
- `npm run build`: passes; `check-dist: no fixture marker in dist`. Main JS 171 kB gzip (budget 250 kB), CSS about 5 kB gzip.
- Screenshots inspected at 1440 and 390 (landing, dashboard), stored in `frontend/.shots/` (git-ignored). No horizontal overflow at 390. Reduced-motion emulation: dot animation duration collapses to about 0 and reveal blocks show with no transform.
- Opus visual review: 12 findings. Fixed: chart text scaling (chart now keeps real text size and scrolls sideways on narrow screens, with a hint and the Table view), tab-bar safe-area inset plus `viewport-fit=cover`, hero dot encoding with a large "68 of 100", repeated caveat, internal jargon, amber misuse, badge radius, mobile table, 44 px tap targets under 768 px, stat letter-spacing, orphaned beat numbers on mobile, warning icon replaced by a neutral clock, Cupertino stat in the hero. Not done: merge the four unavailable panels into one compact list, one card-title style across cards, footer/page inset difference, CSV button icon, one-line badges with a separate source line. The post-fix landing and desktop dashboard were not re-reviewed by Opus; only the mobile chart was re-inspected by me.

### Blockers and open items after Task 2
1. Real Artificiathon rubric still not supplied; `docs/judging-rubric.md` stays provisional.
2. RHNA "units" definition (C2) still unconfirmed; the caveat stays on every RHNA figure.
3. Needs from Codex before the next frontend task: C1 project and jurisdiction exports (explorer, funnel, peers, reporting-gap list), C3 model and evaluation (Predict, Scenarios, Methodology model tab), C6 audit JSON.
4. Basemap provider and licence still unchosen (map not built).
5. Not verified: real screen-reader pass, keyboard-only Playwright run, Lighthouse, Safari and Firefox, 768 px layout, print layout. axe in jsdom cannot check colour contrast (covered by the token test only). No Playwright e2e tests yet.
6. The Playwright MCP tool wrote `.playwright-mcp/` at the repo root; the root `.gitignore` is Codex-owned, so it is not ignored yet.
7. Deployment not authorised.

READY FOR CODEX: YES (unchanged; C1, C3, C6 are the blocking inputs for the next frontend tier).

## Review log
Opus review (2026-12-04), 12 findings, all addressed in the docs:
- Critical 1, static build vs arbitrary-input model endpoints: static-first delivery (plan section 9, C3b).
- Critical 2, serialised critical path: C1-C6 start now; frontend tier 1 uses FIXTURE data.
- Critical 3, scope: cut line adopted (plan section 11).
- High 4, "2,944 comparable projects": replaced by API-rendered training n (training split 2018-2021 is 1,876 events in the metrics file).
- High 5, ownership contradictions: HANDOFF_CODEX authorship exception recorded; shared-file rule rewritten in AGENTS.md; "planning complete" wording fixed.
- High 6, actionable list: open-window export, reporting-gap view, Cupertino record list.
- High 7, submission owner: added.
- Medium 8, accessibility: focus-obscured citation fixed, dark link and border tokens added with computed contrast, hatch limited to marks, count-up removed.
- Medium 9, originality: lead with the probability-weighted pipeline; name LA and UC Davis analogues; caveat the scan.
- Medium 10, null audit field: Codex task C6.
- Low 11-12: rubric notes added; landing beat 2 labels the cycle.

## Task 3: dashboard and project explorer (2026-12-04)

### What exists
- `/dashboard` is now five sections with a sticky in-page nav: Progress (cycle 6, cycle 5, Compare), Affordable housing delivery, The statewide picture, Cupertino's three recorded entitlements, Not available yet.
- Delivery: three stats (lower-income homes entitled, share of homes in projects with no linked permit in 730 days, median days to permit) and a ranked bar chart by project type. All values come from the snapshot (`cohort.by_unit_cat`, `units_weighted_stalled_share`, `median_days_to_permit_resolved`); `sync-snapshot.mjs` and `schema.ts` gained `units_weighted_stalled_share`.
- Interactive bars (`Bars.tsx`): each row or column is a real button with `aria-pressed`; selecting one fills a live readout. Chart/Table toggle and CSV remain. Categories with fewer than 100 projects get a small-sample warning. 2023 is marked as a partial window.
- Provenance key at the top of the dashboard explains Observed, Modeled and Hypothetical by icon shape and border style.
- `/projects` explorer: filter panel (place, year range, project type, permit status, minimum homes, disabled Modeled band filter), removable filter chips, List/Map toggle. Filters live in the URL and are validated against known options (`lib/filters.ts`). The results area is an explicit "unavailable" state; no project, location or outcome is shown.
- `d3-scale` removed (bars are CSS transforms). Old SVG chart CSS removed.

### Verification (2026-12-04)
- typecheck clean, lint clean, 53 tests pass (17 new: filters parsing/round-trip, bar selection, dashboard derived figures, small-sample and partial-year warnings, explorer chips/reset/URL, disabled model filter).
- Production build passes; `check-dist` finds no fixture marker.
- Screenshots (`frontend/.shots/`, git-ignored): `dashboard-1440.png`, `delivery-1440.png`, `projects-390.png`. No horizontal overflow at 1440 or 390.
- Bug caught in screenshot review: bar fills were inline spans with zero size; fixed with `display: block`, re-measured (fill widths 280 to 560 px).

### Blockers and not done
- `reports/data_quality_gate.md` does not exist; `api/` and `ml/` do not exist. No project-level records, funnel, peer data, model estimates or evaluation metrics exist, so none are shown. The Map toggle has no basemap (provider not chosen, `maplibre-gl` not installed).
- Opus visual review was not re-run on this task's screens; the Opus review from the foundation task covers the shared system only.
- Not verified: 390px dashboard screenshot after the fill fix, 768px, screen reader, Safari/Firefox, Lighthouse, reduced-motion on the new bars (CSS rule is shared with existing bars).
- Carry-over: real Artificiathon rubric not supplied; RHNA "units" definition unconfirmed; deployment not authorised; root `.gitignore` (Codex-owned) does not ignore `.playwright-mcp/`.

## Task 4: project explorer and geospatial experience (2026-12-04)

### Blockers first
- **No coordinates exist that the frontend may use.** Codex C1 (`api/exports/projects.json`) is "Not started"; `api/` and `ml/` do not exist. `data/processed/*.parquet` may hold uncoarsened locations; the frontend did not read them, because coarsening projects under 5 units is Codex's export duty and routing them through `sync-snapshot.mjs` would bypass it.
- **No model.** Every model component is built and unit-tested with props only; the running app shows the unavailable state and no numbers.
- **No basemap provider chosen.** The map uses a blank background; no street, parcel or boundary layer is drawn.
- **Map evidence is synthetic.** All map screenshots and interaction checks used 48 obviously artificial points on a grid near lat/lng 0,0, injected with Playwright `route.fulfill` on `/data/projects.json`. Nothing was written to `public/` or `dist`. Files are prefixed `synthetic-` in `frontend/.shots/`. The map has never drawn a real project.

### What exists
- `lib/projects.ts`: Zod schema for a PROVISIONAL project export (frontend proposal from `docs/frontend-plan.md` section 10, not a contract; field names will change to match Codex's real export). Privacy guard: a project under 5 units with an exact location fails validation and the whole export is refused. `fetchProjects`: 404 or HTML fallback = unavailable, other failures = error.
- `sync-snapshot.mjs` copies `api/exports/projects.json` to `public/data/projects.json` (git-ignored) only if it exists; otherwise removes any stale copy.
- `lib/explorer.ts`: one `ExplorerRow` shape for export rows and for the only real rows we have, Cupertino's 3 historical events (no id, no location, status never "open"). Pure `filterRows` (unknown status never matches a status filter), `toGeoJson`, `markSize` (sqrt scale, 24 to 44 px).
- `/projects`: filters + chips (URL state), Cards / Table / Map views, detail panel keyed by `?sel=` (focus moves to its title, Escape and Close return focus to the opener, selection pushes history), `?view=`. Map button disabled with a stated reason until validated coordinates exist. Cupertino rows labelled "historical case study ... not a validated local test set, no accuracy claim".
- `ProjectMap.tsx` (lazy, own 302 kB gzip chunk; initial JS stays 171.7 kB gzip): MapLibre 6, blank style, GeoJSON clustering, clusters and points as real focusable buttons with labels and counts, zoom buttons, `fitBounds` on filter change, `flyTo` on selection, reduced motion uses `jumpTo`/zero duration and `fadeDuration: 0`. Worker set via `setWorkerUrl` (default failed under the Vite build).
- `ModelPanel.tsx`: interval bar (shown as "chance a permit is linked", rounded to 5 points, hatched band, point tick hidden below 30 comparables, comparable-n and method shown), signed contribution bars with direction in words, `ModelEstimatePanel` renders only the unavailable state when no estimate. Marks: solid disc = linked, ring = no linked permit, dotted ring = window open; legend with words.
- Opus design consult (list-first layout, no sort by score, plain-language interval, hatch plus badge for modeled) was followed.

### Verification (2026-12-04)
- typecheck clean, lint clean, 70 tests pass (new: export schema and privacy guard, 404/HTML/500 handling, explorer without export, select/Escape/focus, empty state, table, axe on `/projects`, filters, mark sizing, GeoJSON, risk/contribution components, no-estimate state). MapLibre is mocked in Vitest (no WebGL in jsdom).
- Production build passes; `check-dist` clean; no `projects.json` in `dist`.
- Real browser (synthetic points): clusters with counts render, no console errors, cluster click zooms, list-card select updates URL/panel/focus, map-mark click syncs list, Escape closes panel; reduced-motion emulation gives ~0 animation durations on cards and panel. Overflow 0 at 1440, 390; the 768 overflow (nav 10 px too wide, pre-existing) was fixed.
- Real-data screenshots: `explorer-real-1440.png`, `explorer-real-390.png`; dashboard 390 re-checked (no overflow, bar fills 105 to 211 px).
- Opus visual review run on those screenshots; fixed: title focus ring, card layout, monospace use, one outcome phrase everywhere, incomplete-record caveat moved above the facts.

### Not done / unverified
- Opus items not fixed: dashboard Cupertino table and tab strip crowded at 390 px, no scroll cue; year-chart clipping at 390; clusters same colour as ink; "More" tab glyph label; selected-bar state is border only; 68.6% headline lacks inline "linkage gaps included" caption.
- Mobile map view hides the compact list under 1100 px (use Cards/Table switch); map marks are 24 px minimum, not 44 px.
- Not verified: screen reader, Safari/Firefox, Lighthouse, WebGL fallback when unavailable, keyboard panning of the map, a real basemap, any real coordinates, Playwright e2e in CI, post-fix re-review by Opus.
- Carry-over: Artificiathon rubric, RHNA "units" definition, deployment, root `.gitignore` for `.playwright-mcp/`.

## Task 5: Scenario simulator (`/scenarios`)

### Blockers (read first)
- `reports/{final_evaluation,calibration,explainability,cupertino_evidence}.md` do not exist. `reports/` holds only cohort_build.json, feasibility_metrics.json, linkage_audit_sample.csv.
- No trained model, no predictions, no `api/` or `ml/`, and no agreed API contract (Codex C1-C6 are "Not started", C4 openapi.yaml not delivered). Nothing here could be wired to a real model.
- This session ran on Sonnet 5.5, with Haiku-style discovery and an Opus design and visual review through subagents.

### What shipped
- "A city pipeline" mode is live. It uses only Observed snapshot values plus the user's Hypothetical inputs. No model is involved.
  - The user adds hypothetical projects (type and lower-income homes, up to 20).
  - Starting chance per type is Observed: the statewide share with a linked building permit within 730 days, with n shown and a small-sample warning below 100. It is a floor, because unreported permits count as none.
  - "Your chance" is a Hypothetical whole percent, set by a slider plus number field, with a per-row reset, "Reset all chances" and "Clear projects".
  - Results: Observed remaining target (Cupertino cycle 6 lower-income 1,880 minus reported 82 = 1,798, provisional, with the units caveat). Under "If your assumptions held" it shows expected homes with a building permit within 730 days at starting and at your chances, as capacity bars with the remaining target marked. It also shows the 10th to 90th percentile spread (exact, assuming independent projects), the difference, and the "gap left in building permits" figure.
  - Scenario is mirrored to the URL as repeated `p=type|homes|chance` params, validated and never repaired.
- "One project" mode stays behind `ModelStateGate`. It shows no numbers until a model exists.
- The model column is a single line, "No model estimate is shown for any project: no trained model exists yet." When a model exists, add a Modeled value beside Observed and Hypothetical per row.
- Files: `src/lib/scenario.ts` (+ test), `src/features/Scenarios.tsx`, `src/features/scenarios/{PipelineScenario,ScenarioRowCard,ScenarioResults}.tsx`, `src/features/scenarios.test.tsx`, CSS at the end of `src/styles/app.css`.

### Honesty rules built in
- Permits are never called completed homes. Copy says "A permit is not a completed home."
- "Your chance" is labelled "not a prediction", and a notice says changing it does not show any action achieves it. No policy presets.
- The spread assumes independence and says real projects are linked. Starting chances are labelled statewide history, not Cupertino rates and not a model estimate.
- The 730-day window versus a target that runs to 2031 is stated.

### Interaction
- Controls update instantly from local state, and the URL follows. One polite aria-live summary fires after 700 ms of no change.
- Animations: bar fill and band positions, row entrance. Reduced motion zeroes them (checked computed durations 1e-5 s).
- Desktop at 1100 px and up is two columns with a sticky, scrollable results panel. Below that it is a single column. At 390 px a fixed summary bar links to the results.

### Verified
- typecheck, lint and 91 tests pass (11 for scenario math and URL, 9 for UI, one axe run on `/scenarios` with rows). Production build passes. `check-dist` reports no fixture marker. Initial JS 171.7 kB gzip.
- Real browser (Playwright) at 1440, 768 and 390: no horizontal overflow, keyboard arrows and PageUp move the slider, URL restores after reload, summary bar jump works, reduced motion works.
- Opus visual review done. Fixed: results too low, per-row model boxes, monospace "Starting → Yours", shortfall wording (now "gap left ... hypothetical"), difference caveat, unlabelled goal tick, mobile jump bar.

### Not done / unverified
- Opus items skipped: confirmation on "Clear projects" (no undo, state is in the URL), collapsing rows on mobile, 12-14 px text contrast not measured against 4.5:1, focus ring on every range input not checked by hand, small legend swatches.
- Min control height at 768 px measured 36 px for ghost buttons (below 44 px).
- Not verified: screen reader, Safari/Firefox, Lighthouse, post-fix Opus re-review.
- Carry-over from earlier tasks is unchanged (see Task 4 list). Deployment is not authorised. Root `.gitignore` still lacks `.playwright-mcp/` (Codex-owned).

## Task 6: Backend and model integration (2026-12-04): BLOCKED, nothing integrated

### Evidence checked (read-only, repo root)
- `reports/api_contract.md` and `reports/model_release_gate.md`: do not exist. `reports/` still holds only cohort_build.json, feasibility_metrics.json, linkage_audit_sample.csv.
- `api/` and `ml/`: do not exist. No `openapi.yaml`, no model, coefficient, calibration or prediction files anywhere outside `node_modules` and `.venv`.
- `HANDOFF_CODEX.md`: C1, C2, C3, C3b, C4, C5, C6 all "Not started"; "Contract notes" section empty.
- `data/` holds only raw inputs and three processed cohort parquet files. Frontend must not read parquet (coarsening is Codex's export duty).

### Decision
No frontend change made. Writing a client against an unpublished contract would invent endpoints, field names and error codes, and the model, evaluation and scenario-engine screens have no real source. They stay gated or provisional.

### Current production state (unchanged, still honest)
- Dashboard, Explorer: Observed Phase 1 snapshot (static JSON) only.
- Predict, One-project scenario, Methodology evaluation: gated, "no model" states. Pipeline scenario: client-side arithmetic on Observed rates plus user assumptions, labelled Hypothetical.
- No fixture ships in production (`check-dist` passes).

### Needed from Codex before this task can run
1. `reports/api_contract.md` and `api/openapi.yaml` (C4) with envelope, error codes, provenance fields.
2. `reports/model_release_gate.md` stating which outputs may be shown and with what restrictions.
3. C1 exports (jurisdictions, pipeline funnel, project records with coarsened locations, snapshot metadata), C2 units definition.
4. C3/C3b model outputs: score, interval, contributions, comparable-training-n, model card, evaluation, calibration, limitations; C6 linkage audit JSON.
5. Set the matching statuses to "READY FOR CLAUDE".

### Frontend plan once unblocked
Zod schemas from the contract; query hooks with loading/error/retry/empty/unavailable states per screen; replace snapshot and gates screen by screen; show model version, as_of, snapshot_id and provenance on every payload; respect release-gate restrictions; scenario via backend engine; then Opus review, screenshots, a11y, reduced motion, lint, typecheck, tests, build.

## Task 7: In-app model, assistant, docs and skills (2026-12-04, user-directed)

### Done
- `ml/train.py` trains the tabular model and exports `api/exports/model.json` + `reports/model_evaluation.json`. Browser scorer in `frontend/src/lib/model.ts` matches Python on 25 real rows.
- Predict page rewritten (calculator, interval, factors, accuracy) with a chat (`lib/chat.ts` rules, optional in-browser AI in `lib/llm.ts`). Landing and pipeline-scenario wording updated. `sync-data` also builds `public/data/corpus.json`.
- `ml/assistant/` (retrieval measured, fine-tune and Ragas written but not run).
- Ownership changed at the user's direction (see AGENTS.md). README.md, AGENTS.md and CLAUDE.md updated. `skill-picker` added under `.claude/skills/` and `.agents/skills/`.

### Verified
- typecheck, lint, 101 tests and the production build passed before the docs edits. WebGPU exists in the built-in browser and the AI button renders.

### Not verified
- Any real answer from the in-browser AI model: the ~1 GB download did not finish (about 130 KB/s on the test link).
- Screen reader, Safari, Firefox. Production build after the final docs edits (docs only, no code).
- Groups-by-subdivision splits are not implemented (HANDOFF Phase 2 condition 1).

### Open
- Vercel: the connected account is not the user's; nothing is deployed.
- To-do lists per agent are in AGENTS.md. Nothing is committed.

## 2026-12-04 focus pass (branch feat/cupertino-neighbors-baseline)
- Removed: chat (rules, WebGPU LLM, voice, Zillow/Redfin), `ml/assistant/`, corpus build, Scenarios, Projects explorer/map/detail, dashboard "Not available yet" panel, `@mlc-ai/web-llm` and `maplibre-gl` dependencies. Statewide year chart kept (it carries the 2023 drift caveat for the model).
- Added: `ml/baseline/cupertino_peers.py` (new Claude-owned path; reads Codex's cohort and RHNA files read-only) writing `ml/baseline/cupertino_peers.json`; synced to `frontend/public/data/peers.json`; `/neighbors` page and tests.
- Not touched: `ml/train.py`, `api/exports/model.json`, `reports/model_evaluation.json`, Predict calculator (the stall model is being retrained separately).
- Findings (observed, not modeled): Cupertino ranks 13 of 16 in Santa Clara County on cycle 6 lower-income homes reported (4.4% vs neighbour median 8.0%) and 15 of 16 on cycle 5 (11.9% vs 36.4%). 1,201 of its 1,205 approved lower-income homes 2018-2023 (99.7%) are one project; next highest share among neighbours is Campbell at 65%. Statewide, 5+ unit buildings with 20-499 lower-income homes have similar no-linked-permit rates (65-68%); only 2 projects have 500+, so "big projects stall more" is not supported. Owner-tenure 5+ projects: 87% vs renter 71% (135 vs 2,364 projects).
- Checks: tsc, eslint, vitest (47 tests), `npm run build` all pass. Old CSS for removed screens is left in `app.css` (unused, harmless).
