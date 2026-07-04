# Responsive Radial Bracket Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current floating circular fixture display with a responsive, data-driven radial tournament tree matching the approved handoff.

**Architecture:** Pure functions convert ordered `ApiFixture[]` into 32 team slots and generate arc-then-radial SVG paths for every tournament level. React components render that geometry with the approved palette, while the page owns the responsive header, footer, and existing zoom/pan boundary.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, SVG, Tailwind CSS 4, react-zoom-pan-pinch, Vitest.

---

### Task 1: Radial geometry and fixture states

**Files:**
- Create: `lib/bracket/radialGeometry.ts`
- Create: `lib/bracket/radialGeometry.test.ts`

- [ ] Write failing tests for `toXY`, round angles, `arcPath`, 32-slot extraction, winner classification, and the expected connection counts `32/16/8/4/2`.
- [ ] Run `npx vitest run lib/bracket/radialGeometry.test.ts` and confirm RED because the module is missing.
- [ ] Implement the pure geometry using center `(450,450)`, radii `408/330/258/192/128`, 11.25° team spacing, API fixture logos, provider bracket ordering without a kickoff-time sort, and `qualified|pending|eliminated` states.
- [ ] Reject malformed Round-of-32 input by returning an empty bracket rather than falling back to static teams.
- [ ] Run the focused test and confirm GREEN.
- [ ] Commit with `feat: build radial bracket geometry from fixtures`.

### Task 2: SVG rendering

**Files:**
- Modify: `components/Bracket/Bracket.tsx`
- Modify: `components/Bracket/BracketSlot.tsx`
- Delete: `components/Bracket/BracketConnector.tsx`

- [ ] Replace the current ring loop with the approved `900×900` SVG: radial background, guides, inactive paths, dashed pending paths, double-pass gold active paths, team nodes, and glowing final node.
- [ ] Render team images from `ApiTeam.logo`, circularly clipped, with outward three-letter/name labels and state-dependent opacity.
- [ ] Keep the component data-driven and render an explicit empty SVG state when 32 slots cannot be formed.
- [ ] Run `npm test` and confirm all geometry and existing tests pass.
- [ ] Commit with `feat: render the responsive radial tournament tree`.

### Task 3: Responsive page chrome

**Files:**
- Create: `components/SiteHeader.tsx`
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`
- Modify: `app/globals.css`

- [ ] Load `Josefin_Sans` and `Inter` with `next/font/google` variables in the server layout.
- [ ] Replace the old nav with `SiteHeader`, retaining exact links `/`, `/live`, `/calendrier`.
- [ ] Make home a `min-h-dvh` flex column; constrain the transform wrapper to the flexible center; add phase status and the approved legend/footer.
- [ ] Add the pulse animation, font variables, dark palette, responsive visibility below 600 px, and safe overflow rules.
- [ ] Run `npm test`, `npm run lint`, and `npm run build`; all must exit 0.
- [ ] Commit with `feat: add responsive World Cup page chrome`.

### Task 4: Browser validation and documentation sync

**Files:**
- Modify: `docs/superpowers/plans/2026-07-02-coupe-du-monde-live.md`
- Modify: `docs/superpowers/specs/2026-07-02-coupe-du-monde-live-design.md`

- [ ] Run the production app with mock data and inspect `/`, `/live`, and `/calendrier` in the Codex browser.
- [ ] Verify the home at 1440×900, 1024×768, 390×844, and 360×640; check initial fit, labels, navigation, zoom, and pan.
- [ ] Compare the 1440×900 screenshot to the supplied approved reference and correct material visual deviations.
- [ ] Record the new radial geometry, palette, responsive behavior, and data-only constraint in the original plan/spec.
- [ ] Re-run tests, lint, and build, then commit with `docs: sync radial bracket implementation`.
