# Visual Qadam Landing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the landing understandable through photos, small interface examples and illustrations with less text; local preview only.

**Architecture:** Extend the existing string-rendered public page and local demo state. Use native SVG and CSS, keep the existing public motion controller and six image assets.

**Tech Stack:** Existing JavaScript modules, CSS, SVG, Node test runner, Playwright.

**Spec:** docs/superpowers/specs/2026-12-10-visual-landing-design.md

## Global Constraints

- Only public landing and local demo. No center, authentication, database or dependency changes.
- No push, merge, preview deployment or production publication before approval.
- Preserve all six existing photographs and reduced-motion behavior.
- Support Kazakh and Russian, keyboard controls and mobile/desktop widths.

## Review Focus

- Draft note survives step, role and language changes; escaped markup cannot execute.
- Unknown demo step falls back safely; exactly one current action is shown.
- Long Kazakh/Russian captions and 375px controls do not overflow.
- Autoplay stops on user interaction and never writes real data.
- No-JavaScript HTML still communicates the product; SVG remains decorative next to real text.

### Task 1: Visual public page and compact local demonstration

**Files:**
- Modify: src/public-page.js, src/landing.css
- Test: tests/public-experience.test.js, scripts/check-product-design.mjs, scripts/check-public-motion.mjs

**Interfaces:**
- Consumes: renderPublicPage({language,continueHref,headerActions}), existing landingImages and mountPublicMotion.
- Produces: renderPublicDemo({language,view,present,note,step}) where step is attendance/note/result; mountPublicDemo retains draft.step and other existing draft fields.

- [x] Step 1: Add tests for one-action demo stages, invalid-step fallback and escaped note; update browser sequence to enter note stage, preserve note across stages/roles/languages, and require three illustrated parent cards.
- [x] Step 2: Run node --test tests/public-experience.test.js. Expected: new stage tests FAIL before implementation.
- [x] Step 3: Implement shorter bilingual copy, hero mini-cards, three SVG objects and compact stage-based demo in src/public-page.js. Remove the redundant prose bridge; preserve six photographs and FAQ.
- [x] Step 4: Style layout responsively in src/landing.css using current tokens. Run static/build/full tests, check-product-design and check-public-motion. Expected: all PASS, no overflow/writes/CSP errors.
- [x] Step 5: Capture Russian/Kazakh desktop and mobile screenshots, independently review, commit locally and hand off without publication.

## Final verification and decisions

- Static checks, production build and all 177 tests passed. Full bilingual center/public/family/login browser matrix and public-motion suite passed; built HTML also verifies cards/illustrations without JavaScript.
- Independent whole-branch review found autoplay could overwrite an explicit unmark after remount. Real browser language-switch test reproduced 0→1; a shared draft.interacted flag now rejects automatic changes after user interaction. Language switch plus timer expiry remains 0; preference reactivation and full suites pass.
- Ruling: approved native execution in the existing local feature branch; no publication, push or merge is authorized. Cost if unsuitable: revise the local preview only.
- Deferred minor: local source index.html no-JS fallback is older; dist/index.html is regenerated with new markup and tested. Cost: only the local no-JS fallback preview differs.
- Ruling: Kazakh text lengths/layout checked, native editorial review not claimed; possible wording polish remains.
- Ruling: keyboard/semantic labels checked, no screen-reader session claimed; announcement nuances remain unverified.
- Ruling: live data isolation/production remain outside this local-only visual change; no center/auth/database behavior or backend writes were introduced.
- Contract gate: lean native SVG/CSS and existing demo draft; no new dependencies or framework. Keep branch agent/landing-spacing for user review.
