# Handoff prompt — Coupe du Monde Live

Copy everything below into Codex.

---

Repo: `/Users/alexandremoreau/Developer/coupe-du-monde-live` (git, branch `develop` — `main` intentionally holds only a README, per Git Flow; all real work lives on `develop`).

## What this project is

A Next.js (App Router, TypeScript, Tailwind) site to follow the FIFA World Cup 2026: a home page with a circular knockout-bracket visualization (SVG, dark theme, pinch/zoom/pan), a `/live` page for in-progress matches, and a `/calendrier` page for upcoming matches grouped by date. Design spec: `docs/superpowers/specs/2026-07-02-coupe-du-monde-live-design.md`. Full implementation plan (all 15 tasks, with rationale for every non-obvious decision): `docs/superpowers/plans/2026-07-02-coupe-du-monde-live.md`. Read both before making changes — they document *why*, not just *what*.

## Current state

Tasks 1–14 of the plan are done, committed, and each independently reviewed twice (spec compliance + code quality) via subagent-driven-development. Task 15 (full manual smoke test with a real API key) is blocked — see below. All 23 automated tests pass (`npm test` or `npx vitest run`).

**The blocker:** the app's data source is API-Football (api-sports.io) v3. The user has a free-tier API key, but the free tier only covers seasons 2022–2024 — it does **not** include the current 2026 season. A direct query confirms this:
```
curl -s "https://v3.football.api-sports.io/fixtures?league=1&season=2026" -H "x-apisports-key: <key>"
→ {"errors":{"plan":"Free plans do not have access to this season, try from 2022 to 2024."}, "response": []}
```
A paid plan (Pro, $19/mo, 7500 req/day) removes this restriction. The user hasn't decided yet whether to upgrade, try a 2022–2024 season for now, or look for another data source. **Don't silently pick one — ask the user first if this comes up.**

**Interim workaround already in place:** `mock-data/` (teams.ts, fixtures.ts, index.ts) holds a hand-built, self-consistent partial World Cup bracket (32 teams, full Round of 32 results, Round of 16 with one live match and two upcoming), used to visually verify the app end-to-end without real API access. It's wired in via `app/api/fixtures/route.ts`: when `process.env.USE_MOCK_DATA === 'true'`, the route returns `MOCK_FIXTURES` directly, bypassing the cache and the real API client entirely. `.env.local` currently has `USE_MOCK_DATA=true` and a real (but season-restricted) `API_FOOTBALL_KEY`. Flip `USE_MOCK_DATA` to `false` (or unset it) once real data access is sorted — no other code changes needed.

**Also worth knowing:** the plan originally used a 90-second cache TTL for live matches. That was changed to 10 minutes (`LIVE_TTL_MS` in `app/api/fixtures/route.ts`) after the user pointed out that `/api/fixtures` refreshes *all* tournament data (not just bracket matches), so a busy day with several overlapping matches at 90s refresh would burn through the 100-req/day free quota in a single day. See the design spec's "Pourquoi 10 minutes et pas plus court" section for the math. If the API plan situation changes (e.g. upgrading to Pro's 7500 req/day), this TTL can safely go back down.

## Workflow rules (from the user's global CLAUDE.md — follow these)

1. **Brainstorm → Plan → Execute.** For any new feature or behavior change, don't code directly. Use a brainstorming step to clarify scope, then write a plan, then execute it. Small, well-scoped fixes to already-planned work (bugs found during review, cheap doc corrections) can be applied directly without re-running the full ceremony — that's been the pattern throughout this project so far.
2. **Subagent-driven execution.** When executing a plan, dispatch a fresh subagent per task, then run two review passes per task: spec-compliance review (does the code match what was asked, verified independently, not trusted from the implementer's report) and code-quality review (is it well-built). Both reviewers must actually read the code and run the tests themselves — never take the implementer's word for it.
3. **Keep the plan document in sync with reality.** Whenever a review surfaces a real bug or a deliberate deviation from the original plan text, update the plan (and the design spec, if the architecture changed) in the same breath as fixing the code, with a short inline note explaining why. This repo's plan file has ~15 such corrections recorded inline — that's intentional practice, not clutter.
4. **Import ordering:** group imports in a "staircase" from shortest to longest line, within each import block. Already followed throughout the codebase — keep it up.
5. **Verify UI changes in an actual browser** (not just `tsc`/`eslint`/curl) before calling a frontend change done. Several real bugs in this project (a CSS layout collapse, a non-chronological calendar, a stale Turbopack cache after edits) were only caught this way.
6. **Deliverables at the end of a plan** (per the user's CLAUDE.md): a `docs/<feature>/fonctionnement.md` explainer, a `docs/<feature>/guide-test.md` manual test guide, and a `http/<feature>.http` file with preconfigured requests. These haven't been produced yet for this project — worth doing once Task 15 is genuinely complete (real or intentionally-final mock data).

## Immediate next steps, in order

1. Ask the user how they want to resolve the API access blocker (upgrade to Pro, test against a 2022–2024 season for now, or find another provider) — don't assume.
2. Once resolved, finish Task 15: real end-to-end smoke test (all 23 tests pass, all three pages checked in a real browser with real or intentionally-final data, mobile pinch/zoom checked).
3. Produce the three end-of-plan deliverables listed above.
4. Ask the user whether/how they want to merge `develop` into `main` or open a PR, and whether they're ready to think about actual deployment (the spec explicitly deferred hosting decisions pending a "small market study" the user wanted to do separately — check whether that's happened before assuming Vercel).

Read `docs/superpowers/plans/2026-07-02-coupe-du-monde-live.md` in full before touching anything — it has the reasoning behind every non-obvious choice in the codebase (why there's no cron job, why the bracket connector pairing is an assumption not a guarantee, why `resetCache` is named `__resetCacheForTests`, etc.), which will save you from re-deriving or accidentally undoing decisions that were already deliberated.
