# /hire paper-plane page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Rebuild `/hire` as one scroll story with a paper plane flying from the hero to the contact section.
**Architecture:** Static HTML + one CSS file + one JS file, no dependencies. Case details move into `<dialog>`s opened by work cards.
**Tech Stack:** HTML, CSS, vanilla JS. Verified in the browser preview (no JS test runner in this repo).
**Spec:** `docs/superpowers/specs/2026-12-17-hire-flight-design.md`

## Global Constraints
- CSP on `/hire/*`: no inline `<script>`, no `style=` attributes. JS may set `el.style.*`.
- No outside requests. Fonts/images from `/assets` and `/hire/work`.
- `prefers-reduced-motion: reduce` → no plane, no path, all text visible, reel not autoplayed.
- Keep every existing link, video and case text word for word.

## Review Focus
1. Keyboard user tabs to a card, presses Enter → dialog opens, Esc closes, focus returns to the card.
2. Phone at 375px: no sideways scroll, menu fits, plane never covers buttons.
3. Video playing in a dialog stops when the dialog closes.
4. Window resize / font load after first paint → path rebuilt, plane still on the path.
5. JS off → hero, about, experience and contact still readable.

---

### Task 1: Markup (`hire/index.html`)
- [ ] Hero: `h1.name` letters in `<span>`s, last N has `id="plane-home"`; sub line, availability badge, certs.
- [ ] About: label, `h2`, `p#reveal`, showreel + sound button (same ids `reel`, `sound`), action buttons, "What I'd do" list.
- [ ] Work: 8 `button.card[data-case="cN"]` with `.k` kicker + `h3`; 8 `dialog#cN.case-dialog` each holding the existing `<article>` plus a close button.
- [ ] Experience: 6 `.stop` blocks with `.dot`, facts from the spec.
- [ ] Contact: night section, buttons, `#pad` landing strip, footer. Keep `.wa-float`.
- [ ] Verify: page loads with zero console errors.

### Task 2: Styles (`hire/hire.css`)
- [ ] Keep case/frame/tabs/strip/clips/stats/gcr rules; replace the old hero/bar/cta layout.
- [ ] Add hero letter drop, cards with `:nth-child` tilts, dialog, stops, night contact, path + plane, mobile + reduced-motion rules.
- [ ] Verify at 1280px and 375px: `scrollWidth === innerWidth`.

### Task 3: Behaviour (`hire/hire.js`)
- [ ] Keep reel sound, Opti player and clip observer code.
- [ ] Add `buildPath()` / `updatePlane()` (from preview), word reveal, stop reveal, card → `dialog.showModal()`, close pauses videos.
- [ ] Verify Review Focus 1–4 in the browser; commit `feat: paper-plane scroll layout for hire page`.
