# Changelog

## [Unreleased]

## [0.0.20] - 2026-12-11

### Changed
- Errors read as a sentence and a next step from one table keyed by the service's problem code (`KNOWN_PROBLEMS` in `src/api/errors.ts`), through `@meddleware/web-utils` 0.0.8 (`parseProblem`, `matchProblem`; FU-0279, D178). `ApiError.problem` holds the RFC 9457 problem the service answered with (read from the same text as before, with the `error` code among its extensions, whether the service sent problem+json or plain JSON). A conflict or a refused value still shows the server's own words, now followed by what to do.
- A test proves every documented code renders its sentence and next step and never the raw code.

## [0.0.19] - 2026-12-10

### Fixed
- The page `<title>` follows `VITE_BRAND_NAME`, as the header and the web manifest's name already did (it stayed "Content hub" on a deployment that named its hub).
  `scripts/brand-title.ts` is a small Vite plugin; the name is escaped, and tests cover the plugin and the built page.

### Documentation
- The README and CLAUDE.md describe both sign-in paths: the access gateway, and the service's own OpenID Connect sign-in (the `/auth/` sign-in hint and the "Sign out" button).

## [0.0.18] - 2026-12-05

### Added
- The footer carries the trading disclosure a company's website must show ("Meddleware is a trading name of Meddleware Ltd, registered in
  England and Wales, company no. 17599393. Registered office: …" and a contact address), from `AppToolShell` in `@meddleware/ui` 0.1.49.

### Changed
- `@meddleware/ui` ^0.1.49 and `@meddleware/design-tokens` ^0.1.16.

## [0.0.17] - 2026-12-03

- The refreshed lock file is written with npm 11.20 (the repositories' lock-file version): the one written with an older npm lacked optional platform entries and `npm ci` refused it in CI. No other change. (`v0.0.16` stopped at that step; nothing was published under it.)

## [0.0.16] - 2026-12-03 (not published)

- Dependencies refreshed (`npm audit fix`, lock file only): two advisories published on 2026-12-03 in development-only packages (`cross-spawn`, `ws`) failed the audit gate of the release. (`v0.0.15` was tagged first and stopped at that gate; nothing was published under it: its changes are released here.)

## [0.0.15] - 2026-12-03 (not published)

- The gateway's "Sign out" link now carries `returnTo` (this site's start page). Without it Cloudflare Access sent the browser back to the sign-out address after a fresh sign-in and signed it out again, in a loop.

## [0.0.14] - 2026-11-27

- **Sign in and out through the platform's identity provider (ADR-0016 stage 6).** `GET /api/v1/me` now says `via` (`access` or `oidc`). When it is `oidc` the "Sign out" control is a button that posts to the console's own `/auth/logout` (with the CSRF header) and follows the provider's logout address in the answer (only an `https` address or a same-site path is followed; a failure says so and goes nowhere). A 401 from a service that signs people in itself names where a sign-in starts (`signIn`, accepted only as a same-site `/auth/` path); "Sign in again" then opens it instead of reloading the page. Behind Cloudflare Access nothing changes: the gateway's sign-out link and the reload stay.

## [0.0.13] - 2026-11-27


- Documentation pass (workspace documentation standard): every file has a header and line-level comments, every declaration a doc comment; `CONTRIBUTING.md` is new. The files synced from `@meddleware/frontend-config` now carry that package's commented templates (`npx mw-sync --write`). The npm-publish workflow's "not configured" warning had a garbled word and now reads "npm publishing is not configured". `public/robots.txt` gains comments. The built bundle is unchanged apart from one header comment in `index.html` and the comments in `robots.txt`.
- CI: `HOME=/root` is set on the browser-test command only, not the whole job, so the runner no longer warns that it cannot read
  `/root/.docker/config.json`.
- `overrides.chrome-launcher: ^1.2.3`: Lighthouse CI (`@lhci/cli` 0.16.1, the newest) still asks for chrome-launcher 0.13, which pulls
  the deprecated `rimraf` 3, `glob` 7 and `inflight`; 1.2.3 drops them and Lighthouse CI runs unchanged (checked locally). Remove the
  override when `@lhci/cli` moves to chrome-launcher 1.

## [0.0.12] - 2026-11-19

- **Security:** the image is built on static-server 0.1.13 (Go 1.26.11), which fixes CVE-2026-97054 (HIGH, `net/http`) found in
  the 0.1.12 server by the release scan.

## [0.0.11] - 2026-11-19

- Shared packages for the storage rule (D134): nothing is stored before the visitor acts (`@meddleware/ui` remembers the colour
  mode only when asked, `wallet-adapter` keeps a chosen network for the tab only, the docs theme stores no colour mode, expired upload
  records are swept); `e2e/storage.spec.ts` checks it on every build.

## 0.0.10 — 2026-11-12

### Changed

- The page is built with `AppToolShell` from `@meddleware/ui` ^0.1.43 (`:contained="false"`, so the console keeps its full width) instead of a hand-written shell. The header (mark beside the brand name, colour-mode control), the footer (copyright, documentation link only when `VITE_DOCS_URL` is set, never a developer link), the single visible heading and the `noindex` meta are unchanged.

## 0.0.9 — 2026-11-12

### Changed

- The header shows the Meddleware mark beside the brand name (`@meddleware/ui` ^0.1.42), and the browser tab, home-screen and web-manifest icons are the shared brand icon set. The app keeps no icon of its own: `public/favicon.svg` and the `<link rel="icon">` in `index.html` are removed, and `meddlewareApp` (`@meddleware/frontend-config` ^0.0.8, `name` from `VITE_BRAND_NAME`, default "Content hub") emits `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` and `site.webmanifest` and injects the links. The page stays `noindex`.
- No third-party fonts, scripts, styles, images or analytics: the console calls only its own `/api/v1`. CI workflows set `DO_NOT_TRACK=1`.
- Internal: `@meddleware/web-utils` ^0.0.4. New tests: the mark in the header, no icon of the app's own, noindex, and (over the built `dist/`, run in CI after the build) the icon set once per page, no font file or font host, no third-party load and no origin beyond Meddleware sites and library strings.

## 0.0.8 — 2026-11-07

### Changed

- Table row headers (roadmap items, tasks, posts on targets, targets) and the public-roadmap preview no longer use `<br>` for layout: the second line (phase and type, task key, instance number, platform, item description) is a block element under the title.
- The "service temporarily unavailable" message no longer names the internals behind it (the database or the role check).
- Takes `@meddleware/ui` ^0.1.40, `@meddleware/web-utils` ^0.0.4 and `@meddleware/frontend-config` ^0.0.7.
- The audit gate, third-party licence notices and inline-script CSP check are the shared `mw-audit-gate`, `mw-third-party-licenses` and `mw-check-csp-inline`; their local copies (and the test of the last) are removed. The build and test configuration use `meddlewareApp`, `vueTestConfig` and the shared tsconfig base; `mw-sync --check` runs in CI. No change to the built console beyond the markup above.
- `AGENTS.md` is a pointer to `CLAUDE.md`, which now holds the layout and commands; `README.md` no longer says the client is unpublished.

## 0.0.7 — 2026-11-06

### Changed

- Image base `static-server` 0.1.12 and the dev tools of the Dependabot groups merged on 2026-11-06.
- `ComposerEditor` takes the console's `zone` and `expired` refs by destructuring, so the template type-checks the same under every `vue-tsc` (3.3.14 mistypes `c.zone.value` there).

## 0.0.6 — 2026-11-06

### Changed

- Takes `@meddleware/ui` ^0.1.39 (the tab list items use `role="none"`) and the Dependabot merges of 2026-11-06: image bases `static-server` 0.1.12 and a refreshed `node` build image, and newer dev tools.

## 0.0.5 — 2026-11-05

### Changed

- Dependency alignment: `@meddleware/ui` ^0.1.38 (form-field edge contrast, sticky-offset and focus-not-obscured fixes), `@meddleware/design-tokens` ^0.1.13, `@meddleware/web-utils` ^0.0.2 and `@meddleware/frontend-config` ^0.0.2.

## 0.0.4 — 2026-10-31

- Shared fields, tables and meters from ui, split views

## 0.0.3 — 2026-10-30

- Dependency updates (minor and patch groups) and workflow action bumps. No source change.

## 0.0.2 — 2026-10-30

- Fix: every data table passed its own `<tr>` into the library table's `head` slot (which already wraps one): a row nested in a
  row collapsed the header into the first column, so headers did not line up with their data (and on a phone only the first
  column showed). The six slots now pass bare header cells; a unit test fails on a row inside a row or a row whose cell count
  differs from the header's.
- Wide tables show a one-line "swipe sideways" hint on narrow screens and soft edge shadows where more lies beyond.
- `npm run shots`: screenshots of every section at phone and desktop width in both themes, for looking at the console.

## 0.0.1 — released 2026-10-30

- The console: dashboard, roadmap (internal and public wording, editing, the public documents for people and bots),
  tasks (only the allowed moves, links, blocked reasons), composer (per-platform fit, segmentation bar, per-platform
  text, shorten with link, cost estimate, queue), publishing (instances, attempts, manual posting, resolving uncertain
  sends, the stop switch, targets with a confirmation before real sending), schedule (list and calendar, time zone),
  budgets (caps, usage, audit trail).
- Session handling: a banner and "Sign in again" when the session ends; unsent composer drafts kept in the browser;
  the CSRF header on every write; mapped error messages; no optimistic updates.
- Tests: libraries, HTTP layer, components against a fake admin API, Chromium tests of the built app under the
  production CSP (flows, phone width, axe in every theme and season), and a dist check that no test support ships.
- Admin console shell: header, section navigation (dashboard, roadmap, tasks, composer, publishing, schedule, budgets), footer.
- `ContentHubView` exported for embedding.
- Image on static-server with a same-origin CSP (`connect-src 'self'`, `frame-ancestors 'none'`), `robots.txt` disallowing everything.
