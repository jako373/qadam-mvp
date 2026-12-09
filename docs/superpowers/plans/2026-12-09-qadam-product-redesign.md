# Qadam Product Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the approved cohesive Qadam experience, starting with the center's daily work and ending with public-site motion and shared polish, without publishing.

**Architecture:** Preserve vanilla ES modules, delegated action handlers and Supabase access boundaries. Add small pure helpers for daily summaries/filtering, one shared token sheet and an isolated public motion module; retain existing role-specific operations. Test with synthetic data only.

**Tech Stack:** JavaScript, semantic HTML, CSS/SVG, existing Lucide, Node test runner and installed Playwright. No new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-09-qadam-product-redesign-design.md`

## Global Constraints

- No publishing, pushing shared branches, production writes, migrations or real account changes.
- Preserve email/IIN login, role routing, attendance correction, homework, parent practice, credentials and tuition privacy.
- Kazakh and Russian; `Asia/Qyzylorda`; desktop 2048/1440, tablet 768, phone 375.
- Public intro <=2500 ms, session-only, skippable; no public decoration in workspaces.
- Accessible focus, readable content before JS, reduced-motion, no page overflow or invented business metrics.
- Use existing brand and Damu logo; SVG/CSS before Canvas; keep frontend secrets and private test data out of files.

## Review Focus

- More rows than existing response limits: never label partial counts as exact center totals; test paginated authorized list reads.
- Session near midnight in Qyzylorda: belongs to the correct local day; test UTC/local boundary.
- Long Kazakh names and 250 students: stable layout, filtering and keyboard operation at 375/2048 px.
- Repaint while a form has unsaved values: preserve drafts across language/section navigation; test real form values.
- Reduced motion toggled or navigation during animation: all timers/observers stop, HTML remains visible, no intro in center.

### Task 1: Center data helpers and daily workspace

**Files:** Create `src/lib/center-workspace.js`, `tests/center-workspace.test.js`; modify `src/center-dashboard.js`, `tests/fixtures/center-workflows.html`, `scripts/check-center-workflows.mjs`, `src/center.css`; create `src/design-tokens.css`; modify `index.html` and relevant fixture stylesheets.

**Interfaces:** `centerDay(value): YYYY-MM-DD`; `centerDaySummary({sessions, students, assessments, now}): {day, upcoming, unmarked, needsAssessment}`; `filterCenterStudents(students,{query,assessment,groupId,groupStudents,assessments,sort})`; preserve current renderCenterDashboard input and data-action names.

- [ ] Write tests for today's versus prior-day sessions, midnight boundary, invalid dates, search/assessment/group filters and stable sorting. Run `node --test tests/center-workspace.test.js`, observe missing helper failure.
- [ ] Implement helpers with Intl/date/string primitives; derive only from authorized input rows.
- [ ] Replace decorative center hero/stat duplication with sidebar, compact role-aware header and actionable Today overview for both roles. Use existing operations for quick actions and row navigation.
- [ ] Preserve exact permission gates. Paginate center list reads where required; no invented totals. Add search/sort/filter UI with input focus retained.
- [ ] Run targeted tests and full suite; run browser workflows for both roles/languages/widths and capture Today/directory screenshots. Commit only this task's files.

### Task 2: Center details, schedule and form resilience

**Files:** Modify `src/center-records-panel.js`, `src/center-dashboard.js`, `src/center.css`, `tests/center-records-panel.test.js`, `scripts/check-center-workflows.mjs`, fixture.

**Interfaces:** Task 1 shell/tokens and helpers; existing child-section, record-day, session, goal, homework and payment actions remain canonical.

- [ ] Add failing browser assertions for unsaved profile/assessment preservation after language/section change, empty-day scheduling, exact date/time, admin-only finance and dense data layout.
- [ ] Refine section header, schedule day/week control, record calendar, homework picker/history, parent access, payment history and empty/error/saving states. Use semantic controls; do not add fake drag/drop or unsupported bulk mutation.
- [ ] Keep non-destructive remove/archive confirmations and distinguish manual payment records from bank confirmations. Preserve 8/+7 normalization.
- [ ] Verify 1/50/250 synthetic students, long names, all roles and core flows; full test suite and browser checks; capture schedule/details/payments screenshots; commit scoped changes.

### Task 3: Public content, static baseline and lightweight assets

**Files:** Modify `src/app.js`, `src/data/app-data.js`, `src/landing-images.js`, `src/landing.css`, `index.html`, `src/styles.css`, `scripts/build.mjs`; create `tests/public-experience.test.js` and `scripts/check-product-design.mjs` with synthetic demo checks.

**Interfaces:** Shared tokens from Task 1; public render returns semantic content with `data-public-demo` hooks, explicit demo labels, local-only state, and normal auth links.

- [ ] Write failing tests that built `/` contains meaningful hero/links without JS and image module contains local asset paths rather than inline megabyte content. Browser test demo attendance state and note preservation without network writes.
- [ ] Build a compact brand-specific landing with center/family positioning, real feature sections, step story/FAQ and contextual CTA. Keep parent registration and login flows.
- [ ] Use existing HQ WebP files with dimensions and sensible loading; retain per-language alt text. Make public content exist in initial HTML and stay usable if enhancement fails.
- [ ] Verify both languages, JS disabled, 375/768/1440/2048 px, no invented testimonial/metric, no overflow. Capture screenshots and commit.

### Task 4: Isolated public motion

**Files:** Create `src/lib/motion-config.js`, `src/public-motion.js`, `tests/public-motion.test.js`; modify `src/app.js`, `src/landing.css`, public check script.

**Interfaces:** `motionConfig` flags; `mountPublicMotion(root, {language}): cleanup`; `cleanup` cancels timers/observers/listeners. Demo state from Task 3 remains separate from real data.

- [ ] Add failing tests/browser checks for session-only intro, 2500 ms maximum, Skip, storage exception, global motion off, live reduced-motion, user interaction stopping demo autoplay, route cleanup and no motion in `/center`.
- [ ] Implement original pixel SVG stair intro, non-blocking first-screen sequence, SVG dot phrase, seamless repeated feature strip, reveal/stagger, fine-pointer card light, arrow and contextual CTA. One config file; zero Canvas unless demonstrated necessary.
- [ ] Preserve visible static SVG/HTML under all fallbacks. Keep no separate marquee pause button; global animation control stops all effects.
- [ ] Run full tests and browser acceptance; capture static/motion-disabled results; commit.

### Task 5: Shared parent/auth/admin polish and final review

**Files:** Modify `src/auth.css`, `src/styles.css`, `src/family-dashboard.js` only where required by shared tokens/layout; product verification script and tests.

**Interfaces:** Existing role flows, parent-practice state and finance boundaries remain unchanged; shared tokens are authoritative.

- [ ] Add failing layout/behavior assertions for parent progress, long text, auth/IIN focus, independent family practice, and platform-admin navigation.
- [ ] Apply shared spacing/type/status patterns without changing business logic or introducing public decoration to workspaces.
- [ ] Run `npm run verify`, center workflows, parent-practice workflows and product design browser checks. Inspect console, keyboard, reduced motion, no-JS and network effects. Capture screenshots to local outputs.
- [ ] Whole-branch fresh review against spec, permission/data-loss boundaries and the Review Focus cases. Fix important findings with regression tests; contract unnecessary code.
- [ ] Commit verified local changes, update execution ledger, provide screenshot links and honest coverage/gaps. Stop before push/PR/deploy until user approves publication.
