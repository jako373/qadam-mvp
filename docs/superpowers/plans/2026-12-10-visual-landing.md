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

- [ ] Step 1: Add tests for one-action demo stages, invalid-step fallback and escaped note; update browser sequence to enter note stage, preserve note across stages/roles/languages, and require three illustrated parent cards.
- [ ] Step 2: Run node --test tests/public-experience.test.js. Expected: new stage tests FAIL before implementation.
- [ ] Step 3: Implement shorter bilingual copy, hero mini-cards, three SVG objects and compact stage-based demo in src/public-page.js. Remove the redundant prose bridge; preserve six photographs and FAQ.
- [ ] Step 4: Style layout responsively in src/landing.css using current tokens. Run static/build/full tests, check-product-design and check-public-motion. Expected: all PASS, no overflow/writes/CSP errors.
- [ ] Step 5: Capture Russian/Kazakh desktop and mobile screenshots, independently review, commit locally and hand off without publication.
