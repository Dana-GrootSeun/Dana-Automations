# /hire redesign: paper-plane scroll page

Approved by Dana on 2026-12-17 from a scrollable preview.

## Why
A hire page recruiters remember and can act on from a phone. Inspired by a developer portfolio reel
(character falling down the page). Dana does not want a drawing of themselves, so a paper plane
flies the page instead.

## Goals
- Order: hero name → about + showreel → selected work cards → experience path → night "Let's build something".
- Real experience only, newest first: Virgin Active Padel Club (Aug 2026–Present), WeDesign freelance web developer
  (Jul 2026–Jan 2027, architecture company, HTML/CSS, own hosting), Dana Automates (2026–Present), Cape Epic crew (2026),
  tour guide (no dates until Dana gives them), Sports Management degree + IBM AI Engineering + Google AI Essentials.
- Keep what the page has now: all 8 cases with full details, showreel sound button, Opti film player,
  autoplaying clips, save contact (.vcf), email, WhatsApp, LinkedIn, CV download, floating WhatsApp button, SEO/OG tags.

## Non-goals / anti-goals
- No picture of Dana, no copied artwork or text from the reel.
- No libraries, no build step, nothing loaded from outside (strict CSP on /hire/*: no inline `<script>` or `style=`).
- Motion never hides content: reduced-motion visitors get a static page with everything visible.

## Approaches
1. **Restyle /hire in place, plain HTML/CSS/JS (picked).** Builds on the existing sky theme, no dependencies.
2. GSAP library: smoother, but ~70KB and needs a CSP change.
3. Separate /hire/new/ page: safe comparison, but two pages to keep in sync.

## Builder's calls (from the preview)
- Plane follows an SVG path through the page, sitting where the path crosses the middle of the screen.
  Solid trail behind, dotted ahead. Path runs down the right margin past the work cards.
- Work cards open each case in a `<dialog>` holding the existing case markup.
- Card tilts and letter delays via CSS classes / `:nth-child`, never `style=` attributes (CSP).
