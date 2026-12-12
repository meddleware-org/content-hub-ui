# Security Audit — `content-hub-ui`

**Classification:** Internal security review
**Project:** repos/content-hub-ui (the content hub admin console; exports ContentHubView)
**Project type:** Vue app + UI library
**Template:**

- AUDIT_TEMPLATE.md (2026-11-01)
- AUDIT_TEMPLATE_TS.md (2026-11-01)
- AUDIT_TEMPLATE_VUE.md (2026-11-01)
- AUDIT_TEMPLATE_IMG.md (2026-10-08)
- AUDIT_TEMPLATE_A11Y.md (2026-11-01)
- AUDIT_TEMPLATE_RFC.md (2026-11-19), applied in full: HTTP, Fetch, security headers, robots, manifest, timestamps, the error body, the supply-chain standards (B.RFC-1)
- AUDIT_TEMPLATE_IOP.md (2026-11-19), applied in full for what a console is: it holds no data, has no API of its own beyond the exported view, and depends on third parties (B.IOP-1 to B.IOP-3)
- AUDIT_TEMPLATE_PRIV.md (2026-11-20), applied in full (B.PRIV-1 to B.PRIV-3)
- AUDIT_TEMPLATE_DOCS.md (2026-11-20), applied in full (B.DOCS-1 to B.DOCS-3)
- AUDIT_TEMPLATE_CONF.md (2026-11-26), applied in full (B.CONF-1 to B.CONF-3)

The five lenses added from RFC to CONF had their front-matter fields recorded in the 2026-11-26 Part B pass ("Part B documentation pass" below) but were not cited here and had no Section B inventories, baselines or findings; they are carried out in full on 2026-12-10.

**Package manager / lockfile:** npm 11, package-lock.json committed
**Module format:** ESM
**Publish model:** ships TS/Vue source (npm) and an image
**Runtime targets:** browser
**Peer dependencies:** none
**Build tool:** vite 8, @vitejs/plugin-vue 6, vue 3.5
**Hosting:** static-server 0.1.11 image
**Embedding hosts:** none yet (a host console may embed ContentHubView)
**VITE_* inventory:** VITE_BRAND_NAME, VITE_DOCS_URL
**Images:** quay.io/meddleware-org/content-hub-ui (0.0.2)
**Base images:** node:26-slim@sha256:0d1e3358… (build, $BUILDPLATFORM) · static-server:0.1.11@sha256:94685b94… (runtime)
**Runtime user:** 65534   **Runtime FS:** read-only
**Deployed by:** the instance's `post-bootstrap/content-hub/` (C9)
**Build args:** VITE_BRAND_NAME, VITE_DOCS_URL — not secret
**Deployment status:** *(Current, 2026-12-10: `package.json` is at `0.0.18` (released 2026-12-05, the footer's trading disclosure) and `config/images.yaml` pins `0.0.18` at `sha256:689fa32a…0dfc`; read from the files, not from the cluster, which this pass did not touch. The statements below are earlier history, kept as written.)* *(Latest, 2026-11-07 last batch: `0.0.7` is released (CI green, signed) and deployed; pinned `sha256:0a090280…1163` by consensus, the running pods' image digest equals it. It carries the `ComposerEditor` template fix for vue-tsc 3.3.14 (the console refs destructured) and the merged Dependabot groups.)* *(Latest, 2026-11-06 follow-up wave: `0.0.6` is released (CI green, signed) and deployed; pinned `sha256:8e5e793b…785a` by consensus, the running pods' image digest equals it. It takes `@meddleware/ui` 0.1.39 where the app uses it and the Dependabot merges of 2026-11-06 (image bases, dev tools).)* *(Current, 2026-11-05: `0.0.5` is released (npm and image, CI green, signed) and deployed; `config/images.yaml` pins `sha256:9f95e151…237f` by consensus (quay.io and Docker Hub agree, cosign valid) and the running pod's image digest equals it; the public host answers 200 and the rendered footer links to `https://meddleware.co.uk/legal/`. The text below is the earlier history, kept as written.)* live on testnet (R2, 2026-10-30); 0.0.2 released, pinned by consensus (cosign valid) and deployed 2026-10-30
**Review date:** 2026-10-29; 0.0.2 re-verified 2026-10-30 against screenshots at phone, tablet and desktop widths (nested table-header rows, the phone filter layout and the table scroll cue fixed; deployed); 0.0.3 released 2026-10-30 (Dependency updates (minor and patch groups) and workflow action bumps); 0.0.4 released 2026-10-31 (Shared fields, tables and meters from ui, split views); frontend-wave delta review 2026-11-01 (real review of the 2026-10-19 → 2026-11-01 changes; see the delta section) · 2026-11-07 (mainnet-readiness sweep) · 2026-11-08 (brand mark) · 2026-11-12 (AppToolShell) · 2026-11-26 (Part B documentation pass) · 2026-12-10 (RFC, IOP, PRIV, DOCS and CONF lenses applied; 0.0.18)
**Reviewer:** Internal review
**Severity ceiling:** Medium — the admin console of an operator; it holds no credential (Access does) and the server authorises every action
**Status:** RFC, IOP, PRIV, DOCS and CONF lenses applied 2026-12-10: F14 to F16 found and RESOLVED (unreleased), F17 ACCEPTED-RISK, F18 RESOLVED 2026-12-11 (FU-0211). 18 findings: 8 Positive (F1 to F6, F11, F12), 6 RESOLVED (F8, F10, F13 to F16), 1 worked around (F7), 1 ACCEPTED (F9), 1 ACCEPTED-RISK (F17), 1 DEFERRED (F18). Earlier: Part B documentation pass 2026-11-26 (F13 RESOLVED); C7 — all seven sections implemented against the admin API; 100 vitest tests; 16 Chromium tests (flows, phone width, axe in every theme and season); lint (stylelint, eslint + a11y, html-validate), type-check, build, CSP and dist checks green; the runtime image (built from this `dist`) passes `scripts/smoke.sh`. The client is published and the image builds from the registry (F8 RESOLVED; released and deployed as 0.0.5)

---

## Executive summary

The operator's console: a thin display-and-input layer over the admin API. Everything that decides (limits, caps, state
changes, permissions) is the server's; the console previews with the shared client library and shows what the server
refused. The properties that matter for an admin tool that can post publicly are the session, CSRF and rendering
handling, which are pinned by tests below. Nothing is published.

**2026-11-01 update.** The console was rebuilt on the shared components and its money, time and pager helpers moved to web-utils. The review found one robustness defect — a malformed audit record could blank the Budgets view (F10, fixed in web-utils) — and confirmed that caps are parsed exactly and decided by the server (F11) and that the console passes the shared sweep (F12).

## Threat model / trust boundaries

| Actor | Holds / proves | Can do | Bounded by |
| --- | --- | --- | --- |
| Dependency authors | code in the lockfile | run at build and in the bundle | lockfile, audit gate, licence check |
| CI and the registries | the published artefact | serve it | OIDC publishing, provenance, digest pins |
| The content hub service | the API responses | data shown or used | server-side enforcement; the client mirrors only |

## Severity scale

Critical / High / Medium / Low / Info / Positive (unchanged across the corpus).

## Scope

The repository at 0.0.1 (sources, tests, workflows, Dockerfile, scripts/smoke.sh). Environment: Node 24, npm 11, podman 4.9.3.

## Findings

### F1 — Positive: same-origin only, no framing
**Severity:** Positive
**Where:** `Dockerfile` CSP (`connect-src 'self'`, `frame-ancestors 'none'`)
**Issue:** —
**Impact:** no third-party origin can receive admin data
**Remediation / evidence:** `scripts/smoke.sh` header checks; `npm run check:csp`

### F2 — Positive: section text renders as text
**Severity:** Positive
**Where:** `src/ContentHubView.vue`
**Issue:** —
**Impact:** no markup injection
**Remediation / evidence:** `tests/content-hub-view.test.ts`

### F3 — Positive: not indexable
**Severity:** Positive
**Where:** `public/robots.txt` (disallow all), `index.html` noindex
**Issue:** —
**Impact:** the admin host is not listed by crawlers
**Remediation / evidence:** `dist/robots.txt` in the build; smoke test

### F4 — The console sections are implemented
**Severity:** Positive (was Info, DEFERRED)   **Disposition:** RESOLVED (2026-10-29, C7)
**Where:** `src/views/*`, `src/api/*`, `src/console.ts`
**Issue:** —
**Impact:** Dashboard, roadmap, tasks, composer, publishing, schedule and budgets work against the admin API.
**Remediation / evidence:** `tests/console.test.ts` (every section), `e2e/console.spec.ts` (flows in a browser).

### F5 — Positive: the session ending, and CSRF
**Severity:** Positive
**Where:** `src/api/http.ts`, `src/components/SessionBanner.vue`
**Issue:** —
**Impact:** A 401, a redirect to the sign-in page (an opaque redirect, as a browser reports it) or a sign-in page where
JSON belongs all mean "the session ended": one banner, "Sign in again" reloads at top level, writes are not attempted
meanwhile, and unsent composer drafts survive. Every non-GET request carries the CSRF header; nothing else is sent
(no `Authorization`, no token), the requests are same-origin with `credentials: 'same-origin'`.
**Remediation / evidence:** `tests/http.test.ts` (four ways to expire, once-only callback, header on writes only),
`tests/console.test.ts` (`expectCsrfEverywhere` after every test), `e2e/console.spec.ts` (a real 302 → draft restored
after the reload).

### F6 — Positive: untrusted text is never markup
**Severity:** Positive
**Where:** `src/components/RenderedText.ts`, every `{{ }}` of post, title and platform-reply text
**Issue:** —
**Impact:** The rendered preview is built from parsed tokens as DOM elements; links pass `safeHref` (a `javascript:`
link is dropped to text); the exact payload, attempts and responses are interpolated text. There is no `v-html`.
**Remediation / evidence:** `tests/console.test.ts` (hostile post), `e2e/console.spec.ts` (no `window.pwned`, no `img`,
no `javascript:` link), ESLint `vue/no-restricted-syntax` URL-sink rule.

### F7 — `@meddleware/ui` 0.1.34 fails colour contrast in the light themes
**Severity:** Low   **Disposition:** WORKED AROUND here; the fix belongs in `@meddleware/ui`
**Where:** `UiBadge` (`active` 4.19:1, `pending` 4.26:1 at 11px) and `UiSegmentedControl` (unselected option 3.5:1)
**Issue:** axe `color-contrast` (WCAG 2.2 AA needs 4.5:1) in every light season; the dark themes pass.
**Impact:** Found by this console's axe gate. The console uses its own `StatusBadge` (body text colour, a symbol and a
border) and `ModeSwitch` (native radios, a tick on the chosen one) so it ships accessible now.
**Remediation / evidence:** `e2e/accessibility.spec.ts` (16 runs: both themes × four seasons, every section). Follow-up:
fix the two components (and the tint maths) in `ui`, then the local copies can be dropped.

### F8 — The console depends on a client that is not published
**Severity:** Low   **Disposition:** RESOLVED (2026-10-30: the client's first publication; re-confirmed 2026-11-06)
**Where:** `package.json` (`@meddleware/content-hub-client` 0.0.1), `package-lock.json`, `Dockerfile` (`npm ci`)
**Issue:** The client's first publication is part of R2; until then `npm ci` cannot resolve it, so CI and the full image
build cannot pass.
**Impact:** None while undeployed. Local checks install the client from a packed tarball.
**Remediation / evidence:** R2 order: publish the client, regenerate the lockfile here, then CI and the image.
**Closed:** `@meddleware/content-hub-client` 0.0.1 was published to npm from CI with provenance on 2026-10-30 and this package's lockfile resolves it from the registry; `npm ci` works in CI and in the image build (every release since, the latest being 0.0.5 on 2026-11-05).

### F9 — Unsent drafts are kept in the browser
**Severity:** Info   **Disposition:** ACCEPTED
**Where:** `src/lib/drafts.ts`
**Issue:** A composer draft (plain text the operator typed, selected targets, per-platform text) is stored in
`localStorage` so an expired session or a reload loses nothing.
**Impact:** Anyone with the operator's browser profile can read an unsent draft; no credential or token is ever stored
(the console has none). Reads validate the shape and size and drop anything else (another tab, an old version,
tampering); a storage that is blocked, full or absent degrades to no draft without an error.
**Remediation / evidence:** `tests/lib.test.ts` (tampered values, unavailable storage). The draft is cleared when the
post is queued or discarded.

### Frontend wave delta review (2026-11-01) — 0.0.3 to 0.0.4 reviewed · 0.0.5 released and deployed 2026-11-05

Scope: the changes since the last substantive entry (2026-10-30, 0.0.2, which fixed the table-header rows from screenshots): 0.0.4 — the console rebuilt from `@meddleware/ui` fields, tables, meters, badges and pager (its own `TextField`, `SelectField`, `StatusBadge`, `TableScroll`, `UsageMeter`, `ZonedInput` deleted), the views split into smaller components (`PostsList`, `PreviewPanel`, `TargetPicker`, `TargetsTable`, `SendingSwitch`…), and `lib/money.ts`, `time.ts`, `calendar.ts` and `pager.ts` replaced by `@meddleware/web-utils` — the exact micro-USD parse and format, time zones, the month grid. About 1 000 lines added and 1 500 removed across 40 source files; the five-browser sweep. The release tool's "re-verified" marks for these releases recorded no review; this section is the review. Read: `lib/budgets.ts` (caps, usage, the audit trail's before/after rendering), `BudgetsView.vue` (the cap form and what it validates), `DashboardView.vue`, `ComposerView.vue` and the time-zone handling it uses, the web-utils helpers it now calls (`parseUsd`, `formatUsd`, `formatDateTime`, `monthGrid`), the Dockerfile and CSP, the workflows and the tests. Ran (with the locally packed `ui` 0.1.38, `design-tokens` 0.1.13, `web-utils` 0.0.2, `frontend-config` 0.0.2): the audit gate (0 not allowlisted; the two `extract-zip` advisories are allowlisted until 2027-01-31), `vue-tsc`, lint (stylelint, eslint, html-validate), `vitest` (6 files, 100 tests), the production build and `check:csp` and `check:dist`, `npm pack --dry-run` (43 files, 154 KiB: `src/`, `index.html`, `vite.config.ts`, `tsconfig.json`, `CHANGELOG.md`; no test, e2e or audit file), and the browser suite on Chromium, Firefox, WebKit, a Pixel 7 and an iPhone 14 with the CI font (DejaVu Sans through fontconfig): **715 passed in 21.1 minutes**.

### F10 — A cap value that is not a number threw while rendering the audit trail
**Severity:** Low   **Disposition:** RESOLVED
**Where:** `src/lib/budgets.ts::describeChange` → `@meddleware/web-utils` `formatUsd`
**Issue:** `describeChange` turns the audit trail's before/after cap lists (JSON of type `unknown`) into sentences. Its type guard `isCap` checks that the keys exist, not that `monthly_limit_usd_micros` is a number; `formatUsd` then ran `BigInt(Math.trunc(value))`, which throws for `undefined` or `NaN`, inside a render.
**Impact:** one audit record with a missing or older-shaped field (the operator's own server wrote it) would have blanked the Budgets view instead of showing a line. No money is wrongly shown: nothing is shown. The caps themselves are enforced by the server, and this view only explains them.
**Remediation / evidence:** fixed at the source: `formatUsd` shows `—` for a value that is not a finite number (web-utils 0.0.2, its F8, with a test), the same way `formatBytes` and `formatDateTime` already behave. This repository's `budgets` tests keep their cases; the console now renders such a record.

### F11 — Positive: caps are parsed exactly, checked against the instance ceiling in the form, and still decided by the server
**Severity:** Positive
**Where:** `src/views/BudgetsView.vue`, `src/lib/budgets.ts`
**Evidence:** `BudgetsView` parses a typed cap with `parseUsd` (digits only, at most six decimals, at most nine whole digits, refused otherwise; the result is a safe integer of micro-USD — no floating point), compares it with the instance ceiling it read ("Above the instance ceiling of …"), and sends the integer; the header of `lib/budgets.ts` states the rule that the server enforces the caps and the ceilings and these helpers only explain them. `percent`/`level` treat a cap of 0 with any use as 100. A cap at its limit is shown in words as well as colour (`LEVEL_TEXT`, so colour is never the only cue, WCAG 1.4.1).

### F12 — Positive: the shared sweep covers every screen and passes on five browsers with the CI font
**Severity:** Positive
**Where:** e2e/a11y.spec.ts (`defineA11ySuite`, AAA `gate`)
**Evidence:** the console's sections and their states (dashboard, roadmap item, the public preview, tasks, composer, publishing, schedule, budgets and their empty and error states, the sweep lists them in `e2e/a11y.spec.ts`) each at AA and AAA (gating) in all ten theme × season looks, at 320 px, 200% text, in forced colours, under reduced motion and by keyboard, on five browser projects: 715 tests passed with the CI font. The API is answered by the specs through `page.route` (no credential reaches the page: Access holds it).

### F13 — Drift: no `CONTRIBUTING.md`, most declarations, workflows and files undocumented
**Severity:** Low   **Disposition:** RESOLVED (2026-11-26, unreleased)
**Where:** the repository had no `CONTRIBUTING.md`, and most files (the configurations, the workflows, the scripts, the components' templates and styles, the tests and the e2e helpers) had no header or line-level comments.
**Remediation / evidence:** `CONTRIBUTING.md` is written; every file carries a header and line-level comments and every declaration a doc comment (`node scripts/check-docs.mjs --report content-hub-ui` in the workspace: all 78 measured files meet the standard). The files synced from `@meddleware/frontend-config` (dependabot, postcss, stylelint, the allow-list) were refreshed from its commented templates with `npx mw-sync --write`; they match the published package only after that package's next release (Phase 5). The built bundle is unchanged: every built file is identical to the previous commit's once the scoped-style and chunk hashes are normalised.

### F14 — The page title did not follow the brand name
**Severity:** Low   **Disposition:** RESOLVED (2026-12-10, unreleased)
**Where:** `index.html` (`<title>Content hub</title>`), `vite.config.ts`, `src/App.vue`.
**Issue:** found by the CONF lens (*Single source*): a deployment names its hub with `VITE_BRAND_NAME`, and the header (`App.vue`) and the web manifest (`vite.config.ts`) both follow it, but the title of the page was a literal in `index.html`. A build with `VITE_BRAND_NAME="Acme Hub"` produced the header "Acme Hub", the manifest name "Acme Hub" and the browser tab "Content hub" (reproduced 2026-12-10 with `vite build`).
**Impact:** an operator who names the hub sees the default name in the tab, the history and bookmarks. No security effect; a wrong name in the one place a person reads it most.
**Remediation / evidence:** `scripts/brand-title.ts` is a Vite plugin that sets the title from the same value the manifest uses (read once in `vite.config.ts`); the name is escaped because it comes from a build argument. `tests/brand-title.test.ts` (the title is replaced and nothing else changes; markup and `$&` in a name stay literal; the plugin transforms a page); `tests/dist.test.ts` ("has the brand name as its title") asserts the built default. A build with `VITE_BRAND_NAME='Acme <Hub> & Co'` gives `<title>Acme &lt;Hub&gt; &amp; Co</title>`. `package.json` `files` lists the new script, because `vite.config.ts` is published and imports it.

### F15 — The README and CLAUDE.md described one sign-in path; the code has two
**Severity:** Low   **Disposition:** RESOLVED (2026-12-10, unreleased)
**Where:** `README.md` ("No tokens in the browser", "A session that ends costs nothing"), `CLAUDE.md` ("Same origin, no credentials"); the generated `docs/INTEROP.md`.
**Issue:** found by the DOCS lens (*Accuracy*, *Agent context*). Both documents said the access gateway holds the session. Since the stage 6 console sign-in the service can also sign people in itself (`ADMIN_AUTH` `access`, `both` or `oidc`, `content-hub-service` README): `src/api/http.ts` accepts a same-site `/auth/` path named by a 401, and `src/console.ts` shows a "Sign out" button when `me.via` is `oidc` and posts `/auth/logout`. This audit's F5 has the same gap. `docs/INTEROP.md` lists "Sign-in through the platform's OpenID Connect provider" under *Planned*.
**Impact:** none on the code; a reader or an agent would not know the second path exists, and the interoperability page understates what is live.
**Remediation / evidence:** the README and CLAUDE.md now describe both paths (and what the console accepts from the service: only an `/auth/` path, and an https or same-site address after sign-out). Not changed here: `docs/INTEROP.md` is generated from `config/interop.yaml`, which belongs to the workspace and is being edited by another session; its *Planned* row needs moving to *Spoken today* there (reported to the maintainer, no follow-up id assigned by this pass).

### F16 — Two repeated comment lines
**Severity:** Info   **Disposition:** RESOLVED (2026-12-10, unreleased)
**Where:** `src/ContentHubView.vue` and `src/views/ScheduleView.vue` (each had a comment line written twice in a row).
**Issue:** found by the DOCS lens (*Declarations and rationale*): a duplicated line is noise that hides which comment is the real one. A scan of every tracked source file for a comment line followed within three lines by the same text found these two only.
**Impact:** none. **Remediation / evidence:** the second copy of each is removed (comment lines only; type-check, lint, the tests and the build pass).

### F17 — An unsent draft has no age limit
**Severity:** Info   **Disposition:** ACCEPTED-RISK
**Where:** `src/lib/drafts.ts` (`DRAFT_KEY`, `saveDraft`, `clearDraft`), `src/views/ComposerView.vue`.
**Issue:** found by the PRIV lens (*Retention and deletion*: retention enforced by code). A draft is removed when the post is queued, discarded or emptied, and read defensively, but `savedAt` is never used to expire it: a draft the operator walks away from stays in `localStorage` until they come back. The storage ledger row B9 gives the key and the purpose but no lifetime.
**Impact:** low. The text is the operator's own unsent post, on the operator's own browser profile (the same exposure as F9), and it is not personal data about a visitor.
**Remediation / evidence:** accepted for now. If a maximum age is wanted, the change is small (drop a draft older than N days in `parseDraft`, with a test, and say N in B9); the choice of N is the maintainer's (OQ2).

### F18 — The front matter said the documentation lint was on; it is not
**Severity:** Info   **Disposition:** RESOLVED 2026-12-11 (FU-0211: `vueApp({ docs: true })` is set and the lint passes)
**Where:** this audit's "Doc lints" row (2026-11-26); `eslint.config.ts` (`vueApp({ name })`, no `docs: true`).
**Issue:** found by the DOCS lens (*Accuracy*): the row said the shared `eslint-plugin-jsdoc` fragment "is switched on here after the Phase 5 release of `@meddleware/frontend-config`". The option is off by default and this repository does not set it (`grep -rn "docs: true" repos/*/eslint.config.ts` finds none on 2026-12-10).
**Impact:** none on the code (every declaration is documented: B.DOCS-1); the audit overstated a control.
**Remediation / evidence:** the row now says `check-docs.mjs` is the only gate. Turning the lint on is FU-0211's second wave (set `docs: true` and raise the frontend-config range after its next release, the maintainer's tag).

### Delta notes (A11Y lens, `AUDIT_TEMPLATE_A11Y.md`)
- **Support promise:** the shared browserslist (`@meddleware/frontend-config/browserslist-config`); build target through `viteTarget()`; compat lints on.
- **Accessibility gates:** the shared sweep (axe AA and AAA `gate`; 320 px reflow; 200% text; forced colours; reduced motion; keyboard incl. focus not obscured), Lighthouse CI on the production build, `check:csp` and `check:dist`, five browser projects in CI.
- **Known exceptions:** none disabled; the 44 px enhanced target size, link purpose, reading order and screen-reader announcements are reviewed from screenshots (`npm run shots`), not automated.
- **Supply chain:** `.github/audit-gate.mjs` with two dated `extract-zip` allowlist entries (dev-only, via `@lhci/cli`, expiry 2027-01-31, D104; OPERATOR_TASKS.md) and the `basic-ftp`/`tmp`/`zod` overrides; Dependabot (npm, Actions, Docker); `@meddleware/frontend-config` is a dev dependency (its audit F5).

## Part B documentation pass (2026-11-26)

Scope: every tracked file of the repository (84 files, 78 measured by the documentation standard's file measure, 3 excluded: the lockfile, `LICENSE` and the generated `docs/INTEROP.md`) read against the workspace's `docs/operations/DOCUMENTATION_STANDARD.md` and annotated (Part B Phase 1, the fortieth, the ninth frontend app repository repository); the DOCS, RFC, IOP, PRIV and CONF lenses applied for the first time.
After: `npm ci` (Node 26), `npm run type-check`, `npm run lint`, `npm test` (100 passed, 7 skipped unless a build exists), `npm run build`, `npm run check:dist`, `npm run check:csp`, `REQUIRE_DIST=1 npx vitest run tests/dist.test.ts` (7 passed) and `npm run test:e2e` on Chromium (153 passed, the shared storage suite included). The documentation change is comment-only apart from what the findings above record: every built file is identical to the previous commit's once the scoped-style and chunk hashes are normalised.
**Not run here:** the four other browser projects, Lighthouse CI and the image build with `scripts/smoke.sh` (they need the CI image, Docker or network access; the changes to those files are comments).

**Front matter (DOCS, RFC, IOP, PRIV and CONF lenses, added 2026-11-26):**

| Field | Value |
| --- | --- |
| Documentation status | ledger (workspace `docs/audit/DOCS_LEDGER.tsv`): 84 tracked files, 78 measured and meeting the standard, 3 excluded (the lockfile, `LICENSE` and the generated `docs/INTEROP.md`), the rest data |
| Required documents | README, CHANGELOG, SECURITY, CONTRIBUTING (added 2026-11-26), LICENSE (0BSD), CLAUDE.md, AGENTS.md: all present |
| Doc lints | `check-docs.mjs` (workspace) is the only gate. The shared `eslint-plugin-jsdoc` fragment (`vueApp({ docs: true })`) is not on here (corrected 2026-12-10, F18, FU-0211) |
| Standards spoken | Content Security Policy (W3C), sent as a header; HTTP Strict Transport Security (RFC 6797); Web App Manifest (W3C); Robots Exclusion Protocol (RFC 9309) at /robots.txt; llms.txt (a community convention, not a formal standard); WCAG 2.2 level AA with AAA contrast (W3C), tested on every change; No cookie and no browser storage before an action, tested on every change; RFC 3339 timestamps (the list is `docs/INTEROP.md`, generated from the platform's interoperability map) |
| Deviations | none |
| Drafts relied on | none |
| Personal data | none held by this repository; two keys, both written only by the person's own action: the display time zone (`content-hub:zone:v1`, when they pick one) and the unsent composer draft (`content-hub:composer-draft:v1`, while they edit a post; validated on read and cleared once the post is queued). The colour mode is the shared package's and is stored only after the visitor ticks "Remember on this device". The console is an operator-only page behind the access gateway; nothing is stored before the person acts (the shared `e2e/storage.spec.ts` checks it) |
| Requests to other hosts | its own origin only: the admin API under `/api/v1` and the gateway's sign-out path. The post results a person records are links they follow, not requests the page makes |
| Dependencies and exit | the access gateway in front of the admin host (the sign-in, the session and the `Cf-Access` identity; Part F plans its replacement), `content-hub-service` (the admin API), `@meddleware/content-hub-client`, `@meddleware/ui`, `web-utils` and the design tokens; the static-server image; Cloudflare; quay.io, Docker Hub and the self-hosted registry; GitHub Actions, npm, Sigstore, Trivy and Dependabot |
| Configuration | `VITE_BRAND_NAME` and `VITE_DOCS_URL`, documented in `.env.example`; neither is a secret. A target's credential is held as the NAME of a variable, never the value, and the form says so; the service refuses a name that is not in its allowed form. A failed request is told to a person in fixed words and never repeats a configured address (the server's own text is shown only for a refused value or a conflict, where it explains what to change) |
| Configuration surface (CONF, 2026-12-10) | build time only: `VITE_BRAND_NAME` and `VITE_DOCS_URL` (Docker build arguments, read in `vite.config.ts` through `loadEnv` and in `src/App.vue` through `import.meta.env`), the Dockerfile's `ARG CSP`, and the `ConsoleOptions` a host may inject (`fetch`, `reload`, `navigate`). No runtime configuration: the page reads no file and no environment, and the API is always same-origin (`/api/v1`). One typed list: `src/env.d.ts` and `.env.example` |
| Values that can carry a credential (CONF) | none by design. `VITE_DOCS_URL` is an address, public by design (it is baked into the bundle and shown as a link), and a user name or password in it is refused at render by `safeHref`; a target's credential is the NAME of a variable held by the service, never a value. Messages shown to a person are fixed sentences, and the server's own text is shown only for a refused value or a conflict |
| Echo check (CONF) | `tests/http.test.ts` ("describeError" cases: a 503 message with `keto` in it must not show `keto`, `database` or `VITE_`); `tests/brand-title.test.ts` (the brand name is escaped); no configured address is ever an input to a message |

**B.RFC-3 Deviations:** none. **B.IOP:** the page is a static bundle that any static host can serve with the documented headers, and it holds no data a person could need to take away; the interfaces it consumes are the platform's published ones (`docs/INTEROP.md`). There is no written deprecation policy beyond the platform's rule that releases before mainnet are patch bumps with the changelog naming what broke.

## Section A — Invariant verification matrix

| # | Invariant (plain statement) | Enforced / asserted at (`file:fn`) | Proven by (test / code-assert / cross-project) | Status |
| --- | --- | --- | --- | --- |
| I1 | same-origin only, no framing | `Dockerfile` CSP (`connect-src 'self'`, `frame-ancestors 'none'`) | `scripts/smoke.sh` header checks | HOLDS |
| I2 | untrusted text renders as text, links only through `safeHref` | `RenderedText.ts`, templates | hostile-post tests (component and browser) | HOLDS |
| I3 | not indexable | `public/robots.txt` (disallow all), `index.html` noindex | `dist/robots.txt`; `check:dist` | HOLDS |
| I4 | every write carries the CSRF header; nothing else identifies the operator | `api/http.ts` | `http.test.ts`; `expectCsrfEverywhere` | HOLDS |
| I5 | the session ending is detected in every form and costs no draft | `api/http.ts`, `drafts.ts` | `http.test.ts`; session tests; browser redirect test | HOLDS |
| I6 | the console shows no state the server has not confirmed (no optimistic updates) | all views | review; failed-write tests leave the screen unchanged | HOLDS |
| I7 | previews equal the server's arithmetic | `lib/composer.ts` on the client package | golden vectors incl. `limits` (client and service) | HOLDS |
| I8 | no test support in the shipped build | `scripts/check-dist.mjs` | CI step | HOLDS |
| I9 | statuses and states are words first; no WCAG 2.2 AA violation in any theme or season | `StatusBadge`, `SegmentBar`, `UsageMeter` | `e2e/accessibility.spec.ts` | HOLDS |
| I10 | the page never scrolls sideways at phone width | `TableScroll`, wrapping layouts | `e2e/console.spec.ts` (375 px, every section) | HOLDS |

## Section B — Supply-chain, publish-authority & capability matrix

### B.1 Dependency & CVE risk

| Dependency | Pinned version / rev / object ID | Liveness dependency? | CVE / audit status | Notes |
| --- | --- | --- | --- | --- |
| npm dev and runtime dependencies | `package-lock.json` (regenerated at R2 against the published client, F8) | build only (runtime: vue, @meddleware/ui, design-tokens, content-hub-client) | `npm audit`: 0 vulnerabilities (2026-10-29) | the client has no runtime dependencies |
| `@playwright/test`, `@axe-core/playwright` | dev only (`~1.64.1`, `^4.14.0`) | tests only | clean | never reach `dist` (`check:dist`) |

### B.2 Publish authority, capabilities & secret custody

| Authority / capability / secret | Where minted / held | Custody | Gates | Immutability / rotation plan |
| --- | --- | --- | --- | --- |
| npm publish | CI on `v*` tags | GitHub OIDC (trusted publishing / keyless cosign) | releases | trusted publisher configured at R2 |

Actions pinned by SHA, `permissions: contents: read` by default, release gate = CI (`verify`), Dependabot present —
all hold (copied from the fleet workflows).

### B.RFC-1 / B.RFC-2 / B.RFC-3 Standards (RFC lens, 2026-12-10)

| Interface | Standard (and version) | Role | Where | Conformance evidence | Deviation |
| --- | --- | --- | --- | --- | --- |
| The admin API calls | HTTP semantics (RFC 9110): methods, status codes, `Accept`, `Content-Type`; JSON (RFC 8259) | consumes | `src/api/http.ts` | `tests/http.test.ts` (the CSRF header on writes only, error mapping, a success that is not JSON) | none |
| Error bodies | RFC 9457 problem details | consumes the service's own `{ error, message, problems }` | `src/api/http.ts`, `src/api/errors.ts` | `tests/http.test.ts` (each field read defensively) | the service's recorded deviation (its audit B.RFC-3: the body is the contract of the published client package); the console accepts nothing else |
| Requests and redirects | Fetch Standard (WHATWG): `credentials: 'same-origin'`, `redirect: 'manual'`, `cache: 'no-store'` | implements | `src/api/http.ts` | `tests/http.test.ts` (four ways the session ends), `e2e/console.spec.ts` (a real 302) | none |
| Same-site paths and links | URL Standard (WHATWG) and URI syntax (RFC 3986): `safePath`, `safeHref`, `encodeURIComponent` for `returnTo` | implements | `src/console.ts::accessSignOutPath`, `src/api/http.ts` | `tests/console.test.ts` (the sign-out address), the hostile-link tests (F6) | none |
| Timestamps and time zones | RFC 3339 on the wire (UTC), IANA zone names through `Intl` | implements, through web-utils | `src/lib/*`, `src/console.ts` | `tests/lib.test.ts` (clock changes), web-utils' own tests | none |
| Security headers | Content Security Policy (W3C), HSTS (RFC 6797) | the static-server image sends them; this repository supplies the policy | `Dockerfile` (`ARG CSP`), `scripts/smoke.sh` (`Strict-Transport-Security` and the policy), `npm run check:csp` | the browser tests run under the same policy; `check:csp` fails on an inline script | none |
| Crawlers | Robots Exclusion Protocol (RFC 9309), the robots meta tag | implements | `public/robots.txt` (`User-agent: *`, `Disallow: /`), `index.html`, `X-Robots-Tag` at the ingress | `scripts/check-dist.mjs` (`noindex` in the page), `tests/dist.test.ts` | none |
| Web App Manifest | W3C Web App Manifest | implements, through `@meddleware/frontend-config` | `vite.config.ts` (`meddlewareApp({ name })`) | `tests/dist.test.ts` (the icon set, the manifest's name) | none |
| Agent text | llms.txt (a community convention, not a standard) | implements an optional file | `public/llms.txt` | none needed: nothing depends on it | the convention is informal |
| Security contact | `/.well-known/security.txt` (RFC 9116) | not served by this repository | the ingress's one answer for every host (D157) | not verified here: the host is behind sign-in and the cluster was not touched | the host is not public, so RFC-M5 is the ingress's |
| Accessibility | WCAG 2.2 AA and AAA | implements | the components | `e2e/a11y.spec.ts` (A11Y lens) | none |
| Image and provenance | OCI image and distribution specifications, Sigstore keyless signing, SPDX `0BSD`, the lockfile as the SBOM source | consumes | `Dockerfile`, `.github/workflows/docker-publish.yml`, `package.json` | the signed digest the deployment pins | none |

**B.RFC-2 Non-final standards:** none on a request path (llms.txt carries nothing the console relies on). No obsoleted RFC is cited as current. **B.RFC-3 Deviations:** the error body (above); no format of its own: the console defines none and registers nothing. A standard the console speaks and the platform list lacks: none (`docs/INTEROP.md` is generated from the same map; its sign-in row is out of date, F15).

### B.IOP-1 / B.IOP-2 / B.IOP-3 Interoperability and exit (IOP lens, 2026-12-10)

- **B.IOP-1 Export and exit drill:** not applicable. The console holds no data about anyone. What a person can take away is nothing, and nothing is left behind except the two browser keys the operator can clear (F17). A successor leaves by running another front end on the admin API (the interface is the service's documented `/api/v1`, with an OpenAPI document at `feeds.`).
- **B.IOP-2 Exit register entries** ([`DEPENDENCY_EXIT_REGISTER.md`](../../../../docs/architecture/DEPENDENCY_EXIT_REGISTER.md), rows read 2026-12-10): Cloudflare Access (lock-in high; being replaced by the self-hosted identity layer, and the console already supports the service's own sign-in beside it); Cloudflare Tunnel (medium); Keycloak (low, by design) and OpenFGA (low) for the service's sign-in; GitHub (medium); the npm registry (low); quay.io and Docker Hub (low); Sigstore (medium); Let's Encrypt through cert-manager (low). The exit paths were not exercised in this pass.
- **B.IOP-3 API stability:** the console exports `ContentHubView` and its props (`fetch`, `reload`, `navigate`) as TypeScript source on npm. Releases before mainnet are patch bumps with the changelog naming what broke (workspace policy; no separate deprecation policy). The console uses only the documented admin API through `@meddleware/content-hub-client`, and the client's golden vectors keep its previews equal to the server's.
- **Other §A rows:** *Open APIs* and *Compatible competition*: the console blocks nobody (it is an operator page, and the API is the service's). *Incentives*: no advertising, tracking or sale (B.PRIV). *Self-hosting*: build from source with the `Dockerfile` and the documented build arguments; the console needs a service to talk to and a sign-in (an Access team or an OpenID Connect provider), which the README names.

### B.PRIV-1 / B.PRIV-2 / B.PRIV-3 Privacy (PRIV lens, 2026-12-10)

**B.PRIV-1 Personal-data inventory.**

| Data | Source | Where kept | Retention (enforced by) | Readers | Record row |
| --- | --- | --- | --- | --- | --- |
| The signed-in operator's address, shown as "Signed in as …" | the service's `/api/v1/me` | memory of the page only; never stored | the page's life | the operator | P6 (operator identities) |
| An unsent composer draft (the operator's own post text and selected targets) | typed by the operator | `localStorage` key `content-hub:composer-draft:v1` | until queued, discarded or emptied (code: `clearDraft`); no age limit (F17) | whoever has the browser profile | STORAGE_LEDGER B9 |
| The display time zone | chosen by the operator | `localStorage` key `content-hub:zone:v1`, written only when they choose one | until removed | the same | STORAGE_LEDGER B9 |
| The colour mode | the shared package | `mw-color-mode`, written only after "Remember on this device" is ticked | until removed | the same | STORAGE_LEDGER B2 |

The page keeps no other record. Special categories and children: none, because the page is an operator console for one organisation's posts and receives nothing from visitors. On-chain data: none.

**B.PRIV-2 Client-side inventory** (fresh profile, 2026-12-10): `npm run test:e2e` on Chromium, 153 passed, including the shared storage suite (`e2e/storage.spec.ts`, `@meddleware/frontend-config/storage`: nothing is stored and no other host is asked for anything before the visitor acts). After an action the keys are the three above, each a ledger row. The cookies on `hub.` are not this page's: Cloudflare Access's `CF_Authorization` (STORAGE_LEDGER B11) and, on the service's own sign-in, the service's session cookie (the AUTH lens of `content-hub-service`). Hosts contacted: the page's own origin only (`/api/v1`, and `/auth/logout` when signed in through the service); after sign-out the browser is sent to the address the service names (the identity provider's logout page) or to Access's sign-out path with `returnTo` set to this host, both navigations the operator asked for, not background requests. No font, script, style or image from another host (`tests/dist.test.ts`, the CSP).

**B.PRIV-3 Log review:** the page writes no log (no `console.*` call under `src/`; grep 2026-12-10) and sets no cookie. The image's server (`static-server`) logs the method, path, status and time of each request and nothing else (`logRequest` in its `main.go`, read at the repository's `main`; the pinned image 0.1.14 was not inspected); no address, user agent or query is in it. The ingress's access log (record P2) is the platform's. A live sample was not taken (the cluster is off limits to this pass).

**§A rows not repeated above:** *Collection and minimisation*: the page asks the person for post text and settings only. *Secure storage and transport*: TLS to the edge and the ingress (not this repository's); the drafts are plain text on the operator's own profile (F9). *Disclosure*: no sale, sharing, profiling, fingerprinting or tracking; every third party is a row of the exit register above.

### B.CONF-1 / B.CONF-2 / B.CONF-3 Configuration inventories (CONF lens, 2026-12-10)

**B.CONF-1 Inventory.**

| Value | Source | Default | Can carry a credential | Validated | Echoed |
| --- | --- | --- | --- | --- | --- |
| `VITE_BRAND_NAME` | build argument (`Dockerfile` `ARG`, `loadEnv` in `vite.config.ts`, `import.meta.env` in `App.vue`) | `Content hub` (three places: `App.vue`, `vite.config.ts`, `index.html`, each pinned by a test: `tests/app.test.ts`, `tests/dist.test.ts`) | no | none beyond escaping (F14): any text is a name | the header, the title and the manifest, escaped |
| `VITE_DOCS_URL` | build argument | unset: the footer has no documentation link | an address, public by design | at render by `safeHref` (https only, no credentials, no controls); an invalid value drops the link without a word | the link only |
| `CSP` | `Dockerfile` `ARG CSP`, also read by `vite.config.ts` for `vite preview` and by `check:csp` (`@Dockerfile`) | the policy in the Dockerfile | no | `mw-check-csp-inline` fails the build on an inline script | the response header |
| `ConsoleOptions` (`fetch`, `reload`, `navigate`) | injected by a host or a test | the global `fetch`; reload or open the sign-in the service named; navigate the top window | no | types | no |
| Constants shared with the service: `ADMIN_PREFIX`, `CSRF_HEADER` | `@meddleware/content-hub-client` | defined once there | no | the client's tests and golden vectors | no |
| Constants of this page: `SIGN_OUT_PATH` (`/cdn-cgi/access/logout`), `/auth/logout`, the `/auth/` sign-in prefix, `DRAFT_KEY`, `ZONE_KEY` | `src/console.ts`, `src/api/http.ts`, `src/lib/drafts.ts` | fixed | no | tested (`tests/console.test.ts`, `tests/http.test.ts`, `tests/lib.test.ts`) | no |
| Dev proxy target `http://localhost:8080` | `vite.config.ts` | fixed, loopback, development only | no | n/a | no |

Precedence: build argument over default; there is no runtime layer (the page is static). The inventory equals the README's "Build-time configuration" table, `.env.example` and `src/env.d.ts`, and the Dockerfile's header (DOCS lens).

**B.CONF-2 Echo sweep** (2026-12-10): `grep -rnE "Error\(|console\.|throw " src scripts vite.config.ts` and a read of `src/api/errors.ts::describeError`. Every message a person reads is a fixed sentence per status; the server's own text is shown only for a 409 or 422, where it names the field to change; no configured address or build value is interpolated into any message. The one place a build value reaches the page is the brand name (escaped, F14) and the documentation link (`safeHref`). `Error` messages thrown in the console (`'sign-out refused'`, `useConsole() outside ContentHubView`) hold no value.

**B.CONF-3 Duplicated literals.** The default name `Content hub` appears in `App.vue`, `vite.config.ts` and `index.html`, each in a different context (run time, build time, the static page, which the new title plugin now overwrites), and the header and the manifest are pinned by tests; the title by `tests/dist.test.ts` (F14). The brand-name rule has one source at build time (`vite.config.ts`) apart from `App.vue`'s own default, which a deployment never reads when it sets the argument. The policy is defined once (the Dockerfile) and read by the config and the checks. The sign-out and sign-in paths are literals of this page that mirror the service's routes (`/auth/login`, `/auth/callback`, `/auth/logout` in the instance ingress); no shared constant exists in the client package for them, and a test keeps the console's use of each in step.

### B.DOCS-1 Ledger state

85 tracked files (`git ls-files`): 82 done (every `done` row dated 2026-11-26) and 3 excluded (the lockfile, `LICENSE`, the generated `docs/INTEROP.md`) in `DOCS_LEDGER.tsv`, 0 pending, 0 `fu:`. Two files added today (`scripts/brand-title.ts`, `tests/brand-title.test.ts`) are untracked and get their rows when the maintainer runs the ledger step. `node scripts/check-docs.mjs --report content-hub-ui` on 2026-12-10: 79 measured, 79 meet the standard, headers 100 %, declaration docs 100 %, comment ratio 0.33, 0 TODOs, 0 broken links (before the two new files are tracked). All seven required documents are present, `LICENSE` is 0BSD, `AGENTS.md` points to `CLAUDE.md`, `CHANGELOG.md` has an `Unreleased` section and an entry per release. No `TODO`, `FIXME`, `XXX` or `HACK` (grep).

### B.DOCS-2 Commands run

2026-12-10 (Node 26): `npx vitest run` (8 files, 116 tests, with `REQUIRE_DIST=1` after a build, so the dist checks ran), `npm run type-check`, `npm run lint`, `npm run build`, `npm run check:dist`, `npm run check:csp` and `npx playwright test --project=chromium` (153 passed). Not run: the four other browser projects, Lighthouse CI, `docker build` and `scripts/smoke.sh` (they need the CI image or a container build). Corrections found: F15, F16, F18; the counts in this audit's older sections (100 unit tests, 16 Chromium tests in the first pass) are history and the current counts are these.

### B.DOCS-3 Generated documentation

`docs/INTEROP.md` is generated by the workspace's `scripts/interop/gen-interop.py` from `config/interop.yaml` and is stale on the sign-in row (F15). `THIRD_PARTY_LICENSES` is generated by `mw-third-party-licenses` in the image build and checked by `npm run check:licenses`. `dist/` is generated and not tracked.

## Section C — Test-coverage & hermetic/live split

### C.1 Coverage grade

| Dimension | Assessment |
| --- | --- |
| Happy-path coverage | every section through `ContentHubView`; the flows in a browser |
| Error-path / abort-code / failure-mode coverage | server refusals (422/409/403/503) mapped to sentences; the session ending four ways; unavailable storage; a refused enqueue; a stop at a cap |
| Boundary / edge-case coverage | clock changes (spring forward, repeated hour), money without floats, byte and grapheme caps, links never cut, tampered drafts |
| Security-relevant coverage | CSRF on every write, hostile text, `dist` free of test support, CSP violations fail the browser tests |

100 vitest tests (libraries and HTTP layer 25, sections through the console 26, design-token and CSP checks 49); 16 Chromium tests (7 flows
and phone width, 8 axe runs); stylelint, eslint + a11y, html-validate, type-check, build, `check:csp`, `check:dist`,
`check:licenses` green; the runtime image built from this `dist` passes `scripts/smoke.sh` with podman.

### C.2 Hermetic vs. live paths

| Path | Hermetic unit test? | Deferred to (localnet / testnet / running committee / live relay)? | Tracking |
| --- | --- | --- | --- |
| Against the live service | no (a fake admin API stands in; the service's contract job proves the routes) | C9 local end-to-end, then R2 (done 2026-10-30) | F8 (RESOLVED) |
| Access sign-in redirect on the real gateway | simulated (a 302 to another origin) | R2 | — |
| Clipboard copy in a browser permission-denied state | falls back to a message | — | — |

## Section D — Deployment-readiness gates

### pre-localnet
- [x] builds; lint, type-check and tests green — 2026-10-29 (100 unit, 16 browser)
- [x] accessibility: axe over every section, both themes, four seasons — F7
- [x] no test support in `dist`
- [x] no secrets in source

### pre-testnet
- [x] `SECURITY.md` present
- [x] `@meddleware/content-hub-client` published, lockfile regenerated, CI and image green — F8 (2026-10-30, R2)
- [x] image signed and pinned; npm package published with provenance — 2026-10-30, R2
- [x] the built console against the REAL admin API (the deployment's local end-to-end run: every section, the run's data,
  a draft stored; production CSP, no page error) — 2026-10-29, C9
- [x] deployment prepared: its own Deployment (non-root, read-only root, no token), only nginx-ingress may reach it, no
  egress; served on `hub.` behind Access with `X-Robots-Tag: noindex` — 2026-10-29, C9
- [x] deployed behind the Access application (`hub.` redirects to sign-in; `/api` without a session redirects too) — 2026-10-30, R2
- [x] signed in as the operator: one-time PIN, security-key MFA, the console loading ("Signed in as admin@meddleware.co.uk"), sign-out and the re-prompt checked live by the maintainer; a second address is refused — 2026-10-30

### pre-mainnet
- [ ] external review (ADR-0009 gate G4: not a launch gate; covered by redeploy and the audit pass)

## Cross-project themes

- **Supply chain & release integrity** — lockfile committed; actions pinned; audit gate in CI.
- **Wire-format coupling & conformance vectors** — `@meddleware/content-hub-client/vectors.json` (the client is its home;
  the service checks its copy).
- **On-chain-truth boundary** — the server decides; this project previews or displays.
- **Deployment readiness** — Section D.
- **Chain-access layering** — no Move package consumed.

## Normative requirements

- MUST keep the invariants of Section A (each HOLDS with its test).
- MUST NOT hold credentials, render untrusted text as markup, or contact a third-party origin.

**Lens baselines (RFC, IOP, PRIV, DOCS, CONF), recorded 2026-12-10:**

| ID | Holds? | Evidence |
| --- | --- | --- |
| RFC-M1 to RFC-M4, RFC-M6, RFC-M7 | yes (one recorded deviation, the error body; no draft; no bytes signed or hashed here; no format of its own) | B.RFC-1 |
| RFC-M5 | the host is not public; `security.txt` is the ingress's answer (D157), not verified here; `robots.txt` conforms | B.RFC-1 |
| IOP-M1, IOP-M2 | not applicable (no data held) | B.IOP-1 |
| IOP-M3 | yes (only the documented admin API; patch-only versioning, no separate deprecation policy) | B.IOP-3 |
| IOP-M4, IOP-M6, IOP-M7 | yes (nothing blocked; no tracking or advertising; buildable from the public source and the README) | B.IOP |
| IOP-M5 | yes (rows listed; exit paths not exercised) | B.IOP-2 |
| PRIV-M1 | yes (nothing before an action; the shared suite passes) | B.PRIV-2 |
| PRIV-M2 | yes (own origin only) | B.PRIV-2 |
| PRIV-M3 | yes (the page logs nothing; the server logs method, path, status, time) | B.PRIV-3 |
| PRIV-M4 | transport is the edge's; no token or secret in a URL, a log or storage; drafts are plain text (F9) | B.PRIV |
| PRIV-M5 | the draft has no age limit (F17, accepted) | B.PRIV-1 |
| PRIV-M6, PRIV-M8 | yes | B.PRIV |
| PRIV-M7 | yes (inventory equals STORAGE_LEDGER B2 and B9; P6 for the operator's identity) | B.PRIV-1 |
| DOCS-M1 to DOCS-M5, DOCS-M7 | yes (F16 fixed; the language lint is not on, F18) | B.DOCS-1 |
| DOCS-M6 | yes after F15 | B.DOCS-2 |
| CONF-M1 | yes, with the three default-name literals accounted for (F14, B.CONF-3) | B.CONF-3 |
| CONF-M2 | yes (build arguments override the defaults; hosts inject the options) | B.CONF-1 |
| CONF-M3 | the brand name is any text, escaped; the documentation link is checked where it is rendered | B.CONF-1 |
| CONF-M4, CONF-M5, CONF-M6, CONF-M7 | yes (no configured address in any message; no secret anywhere; reserved names in `.env.example`; one typed list equal to the README) | B.CONF-1, B.CONF-2 |

## Implementation suggestions

- None beyond the deferred steps.

## Open questions

- **OQ1** Should a successful queue open Publishing automatically? Today it offers a button; the composer keeps its
  result visible.

- **OQ2** (2026-12-10) Should an unsent draft expire (F17), and after how long? Recommendation (not a decision): 30 days, stated in STORAGE_LEDGER B9.

## Risks

- npm supply chain (mitigated by the lockfile and audit gate).

## Re-verification log

- 2026-10-25 — first pass of the C4 scaffold.
- 2026-10-29 — C7: the console (F4 RESOLVED); F5, F6 Positive; F7 found by the new axe gate and worked around; F8, F9
  recorded; invariants I2–I10. 100 unit and 16 browser tests; runtime image smoke ok.
- 2026-10-29 — C9: deployment prepared in the operator's workspace; the console passed against the real admin API in the local end-to-end dry run.
- 2026-10-30 — R2: released (v0.0.1), image signed and deployed behind Access on `hub.`; the npm package is published.
- 2026-10-30 — live sign-in verified by the maintainer (PIN + security key); `hub.` admits only `admin@meddleware.co.uk` (own Access policy).
- 2026-11-01 — frontend-wave delta review of 0.0.3 to 0.0.4. Read the budget and caps code, the composer's time handling, the web-utils helpers it now uses, the build configuration, the Dockerfile and CSP, the workflows and the tests; ran the gates and the five-browser suite with the CI font (715 passed in 21.1 minutes). Fixed F10 (a non-numeric cap in an audit record threw while rendering: `formatUsd` now shows a dash, in web-utils 0.0.2); F11–F12 recorded as Positive. The release tool's bare "re-verified" marks were reworded to "released". `**Template:**` dates reconciled to the 2026-11-01 registry (TS/VUE changes add rows; the VUE colour row moved to A11Y, applied in full here) with no disposition change.
- 2026-11-07 — mainnet-readiness sweep (0.0.8). **Wording and audience (D117):** this console is for the maintainer only, so "operator" (the API's `operator_moves`, the drafts note) and developer terms stay; checked for what is not allowed even there and found none on a page: no build variable name in any message or label (`VITE_BRAND_NAME` and `VITE_DOCS_URL` appear only in `App.vue`, `env.d.ts`, the Dockerfile and the README; the target form's "Credential variable name" is the name of the field the API stores, not a build variable), "Meddleware" is the only spelling (footer and `package.json`), no "coming soon", no statement that a network is live, no `public/CNAME`, `_headers` or `_redirects`. One sentence changed: the 503 message "The service is temporarily unavailable (the database or the role check). Try again in a moment; nothing was changed." named internals in a function whose own comment says none leak; it is now "The service is temporarily unavailable. Try again in a moment; nothing was changed." (test: no dependency name, "database" or `VITE_` in it). `index.html` is accurate (title from the brand build argument's default, `noindex`). **Semantics:** `<br>` used for layout in five places is gone: the second line under a row header is a `<span class="muted sub">` block (roadmap items: phase and type; tasks: key; posts on targets: instance number; targets: platform and where) and the public-roadmap preview's item description is a block `<span class="sub">` instead of a break after the badge; every table keeps `th scope="row"` and its `scope="col"` headers, headings were already in order (h2 section, h3 panel, h4/h5 below), no `<b>`, inline style or click handler on a non-interactive element. **Shell decision:** `App.vue` keeps its own `UiAppShell` + `AppHeader` + `AppFooter` instead of `AppToolShell`, because that shell always renders a documentation and a developer link that default to the Sui tool pages (`…/blockchain/sui/<slug>/`, `meddleware.dev/sui/<slug>/`), which do not exist for the content hub, and cannot omit them; the console links documentation only when a deployment sets `VITE_DOCS_URL`. There is no wallet or network badge to put in `actions`. Recorded as FU-0079 (a `ui` change). **Shared tooling:** `@meddleware/frontend-config` 0.0.7 (`mw-audit-gate`, `mw-third-party-licenses`, `mw-check-csp-inline`, `mw-sync`; `.github/audit-gate.mjs`, `scripts/third-party-licenses.mjs`, `scripts/check-csp-inline.mjs` and `tests/check-csp-inline.test.ts` deleted; `"meddleware": { kind: app, csp: console, lhci: true }`, the allowlist equals the lhci template), `meddlewareApp` (wallet false; the dev `/api` proxy and the preview CSP header kept in `config`), `vueTestConfig` (the dialog-shim setup file kept) and the `vue-app` tsconfig base (the compiler options were identical); `@meddleware/ui` 0.1.40, `@meddleware/web-utils` 0.0.4; `@meddleware/content-hub-client` stays at its latest, 0.0.1; `mw-sync --check` added to CI. App-specific and kept: `scripts/check-dist.mjs` (the fake API, test hooks and runners are not in `dist`, `noindex` is present: the shared `check-prod-bundle` looks for the mock-wallet hooks, which this app never has) and `scripts/smoke.sh` (the image probe). `AGENTS.md` (layout and commands, checked against the tree) merged into `CLAUDE.md` and reduced to the pointer; the README's stale lines (the client "not published yet", the accessibility spec name) were corrected. **Verified:** `vue-tsc` clean; stylelint, eslint and html-validate clean without disabled rules; 5 test files, 95 tests (the 6 tests of the removed script went with it; new: no `<br>` in any section or in either public preview and every row header has `scope="row"`, and the 503 sentence); `vite build`, `check:csp`, `check:dist` (43 files), `check:licenses` (29 production packages), `mw-audit-gate` (0 not allowlisted; with `@lhci/cli` 0.16 the two `extract-zip` entries no longer match an advisory, so the gate warns that they can go: the allowlist is not edited here, FU-0060), `mw-sync --check` ok, Lighthouse CI passed (exit 0; the SEO warning is the intended `noindex`); five-browser Playwright suite with the CI font, 715 passed in 31.2 minutes (the same 715 as 0.0.5). Findings F1–F12 unchanged.
- 2026-11-08 — brand mark and de-enshittification (0.0.9). **Brand:** the header shows the company mark (`BrandMark`, the Kopimi "K", `@meddleware/ui` 0.1.42) before the brand text. **Shell decision:** `App.vue` keeps its own `UiAppShell` + `AppHeader` + `AppFooter` instead of `AppToolShell`: the shell can now omit its links and its hidden heading (FU-0079's ask), but it always passes `contained` to `UiAppShell`, which caps the page at the tool width (`--mw-tool-content-max`, 45rem), and this console is a full-width admin console (wide tables, per-platform composer previews, tabs); the footer still links documentation only when `VITE_DOCS_URL` is set and never a developer link. Recorded as FU-0095 (a `contained` option in `ui`, then the switch). **Icons:** `public/favicon.svg` and the `<link rel="icon">` in `index.html` are deleted; `meddlewareApp({ name })` (`@meddleware/frontend-config` 0.0.8; the name is `VITE_BRAND_NAME`, default "Content hub") emits `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` and `site.webmanifest` and injects the links; `index.html` keeps `noindex`, and `scripts/check-dist.mjs` (test support absent, noindex present; it never asserted the favicon) and `scripts/smoke.sh` are unchanged. **De-enshittification:** grepped `src`, `index.html`, `public`, `README.md`, the Dockerfile and `.env.example` for font hosts, `@fontsource`, CDNs, gravatar, analytics, gtag and plausible: nothing real (`/cdn-cgi/access/logout` is the Cloudflare Access sign-out path on the console's own host; the only other origin in the bundle is `example.org`, a sample link in the composer's format hint, never fetched). The console calls only its own `/api/v1`. `DO_NOT_TRACK: "1"` is in the `env:` of all three workflows. `@meddleware/web-utils` ^0.0.4. **Verified:** `vue-tsc`, stylelint, eslint and html-validate clean; unit tests (new: the mark in the header, no icon of its own, noindex, and `tests/dist.test.ts` over the built `dist/` with `REQUIRE_DIST=1`: icon set and manifest name, one icon, apple-touch-icon and manifest link in `index.html`, noindex, no font file or font host, no third-party script/style/image/`url()` load, no origin beyond Meddleware sites and library strings; added to CI after the build); `vite build` emits the icon set; `check:dist`, `check:csp`, `check:licenses`, `mw-audit-gate`, `mw-sync --check` ok; Unit tests 106 passed in 7 files; Lighthouse CI and the five-browser Playwright suite with the CI font, 715 passed, none failed (assertions pass; the SEO score warning is the noindex page, as before). No finding changed status.
- 2026-11-12 — shell switched to `AppToolShell` (0.0.10, FU-0095). `@meddleware/ui` ^0.1.43 added a `contained` prop (default true) to `AppToolShell`; `App.vue` is now `<AppToolShell :title="BRAND" slug="content-hub" :docs-url="DOCS_URL" :dev-url="false" :contained="false">` around `ContentHubView`, replacing the hand-written `UiAppShell` + `AppHeader` + `AppFooter` of the 2026-11-08 decision. **Unchanged:** the header (mark beside the brand name from `VITE_BRAND_NAME`, default "Content hub"; colour-mode control), the footer (copyright; documentation link only when `VITE_DOCS_URL` is set, `false` otherwise; never a developer link), the full width (`contained` false, so `main` has no `mw-shell__main--contained` class), exactly one `h1` (the page has none of its own, so the shell's visually hidden heading, the brand name, stays on), `noindex`, the brand icon set and the Access sign-out link. **Tests:** `tests/app.test.ts` gains a check that `main` is not contained and that no developer link renders; the rest of the suite is unchanged. **Verified:** `vue-tsc`, stylelint, eslint and html-validate clean (no rule disabled); unit tests 107 passed in 7 files with `REQUIRE_DIST=1` (including `tests/dist.test.ts`); `vite build`, `check:dist`, `check:csp`, `check:licenses`, `mw-audit-gate` (0 high/critical, 0 not allowlisted; two allowlist entries no longer match an advisory, noted for a later tidy) and `mw-sync --check` ok; five-browser Playwright suite with the CI font, 715 passed, none failed (flows, phone width, axe in every theme and season). No finding changed status.
- 2026-11-26 — Part B documentation pass: read every tracked file against the documentation standard and annotated it (78 measured files meet it); recorded F13 (documentation drift, RESOLVED); applied the RFC, IOP, PRIV and CONF lenses for the first time (front matter in the Part B section); `npm ci` (Node 26), `npm run type-check`, `npm run lint`, `npm test` (100 passed, 7 skipped unless a build exists), `npm run build`, `npm run check:dist`, `npm run check:csp`, `REQUIRE_DIST=1 npx vitest run tests/dist.test.ts` (7 passed) and `npm run test:e2e` on Chromium (153 passed, the shared storage suite included); the built bundle is unchanged.

- 2026-12-10 — RFC, IOP, PRIV, DOCS and CONF lenses applied in full (the 2026-11-26 pass had recorded their front-matter fields only). Read `src/api/*`, `src/console.ts`, `src/lib/drafts.ts`, `vite.config.ts`, the Dockerfile and workflows, `scripts/*`, the README and CLAUDE.md, and the registers they cite (STORAGE_LEDGER B2, B9, B11; the record of processing P2 and P6; the exit register; PRIVACY_BY_DEFAULT). Found **F14** (the page title ignored `VITE_BRAND_NAME`; fixed with `scripts/brand-title.ts` and tests), **F15** (README and CLAUDE.md described one of two sign-in paths; fixed; `docs/INTEROP.md` is stale and belongs to the workspace), **F16** (two repeated comment lines; fixed), **F17** (a draft has no age limit; accepted), **F18** (the audit said the documentation lint was on; corrected, FU-0211). `npx vitest run` (8 files, 116 tests, dist tests included), `vue-tsc`, `eslint`, `npm run build`, `check:dist`, `check:csp` and the Chromium e2e suite (153 passed) pass; `node docs/audit/check-template-dates.mjs` and `check-audit-structure.mjs` are clean for this file. Not run: the other four browsers, Lighthouse CI, the image build and `scripts/smoke.sh`, any live read of `hub.` or the cluster. Ships in the next patch.
