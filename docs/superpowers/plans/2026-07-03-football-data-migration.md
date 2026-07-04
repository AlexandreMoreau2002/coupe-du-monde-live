# Football-data.org Migration Implementation Plan

> **Réalisé le 4 juillet 2026.** Le client football-data.org, la normalisation, le branchement de route et la configuration ont été implémentés. Une requête réelle a retourné 104 fixtures 2026. Le bracket rattache désormais les R32 aux affiches R16 publiées afin de reconstruire l'ordre réel des branches.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace API-Football with football-data.org for World Cup 2026 fixtures while preserving the application's internal fixture contract, cache, mocks, and UI.

**Architecture:** A provider-specific client fetches football-data.org's `WC` competition and normalizes its matches into the existing `ApiFixture` shape. The route and all client pages continue to consume normalized fixtures, so only the server-side provider boundary and configuration change.

**Tech Stack:** Next.js 16 App Router route handlers, TypeScript, Vitest, football-data.org API v4.

---

### Task 1: Add the football-data.org adapter and client

**Files:**
- Create: `lib/football-data/client.ts`
- Create: `lib/football-data/client.test.ts`
- Delete: `lib/api-football/client.ts`
- Delete: `lib/api-football/client.test.ts`
- Keep: `lib/api-football/types.ts` as the existing internal fixture contract

- [ ] **Step 1: Write failing client and normalization tests**

Create `lib/football-data/client.test.ts` with tests that assert:

```typescript
vi.stubEnv('FOOTBALL_DATA_API_KEY', 'test-key')
expect(fetchMock).toHaveBeenCalledWith(
  'https://api.football-data.org/v4/competitions/WC/matches?season=2026',
  { headers: { 'X-Auth-Token': 'test-key' } },
)
```

Use representative matches to assert `LAST_32` → `Round of 32`, `IN_PLAY` → `1H`, `PAUSED` → `HT`, `FINISHED` → `FT`, crest mapping, full-time scores, winner flags, nullable teams, invalid response rejection, unknown status rejection, missing key rejection, and HTTP error rejection.

- [ ] **Step 2: Run the focused tests and verify RED**

Run: `npx vitest run lib/football-data/client.test.ts`

Expected: FAIL because `lib/football-data/client.ts` does not exist.

- [ ] **Step 3: Implement the provider boundary**

Define provider response types locally in `client.ts`, pure helpers for stage/status/team conversion, and:

```typescript
export async function fetchWorldCupFixtures(): Promise<ApiFixture[]> {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY
  if (!apiKey) throw new Error('FOOTBALL_DATA_API_KEY is not set')

  const response = await fetch(
    'https://api.football-data.org/v4/competitions/WC/matches?season=2026',
    { headers: { 'X-Auth-Token': apiKey } },
  )
  if (!response.ok) throw new Error(`football-data.org request failed: ${response.status}`)

  const body: unknown = await response.json()
  if (!isFootballDataResponse(body)) throw new Error('football-data.org returned an invalid response')
  return body.matches.map(toApiFixture)
}
```

Map all statuses and knockout stages enumerated in the approved design. Use deterministic negative placeholder IDs derived from the match ID for unknown home/away teams, `TBD` as their name, and an empty crest.

- [ ] **Step 4: Run the focused tests and verify GREEN**

Run: `npx vitest run lib/football-data/client.test.ts`

Expected: PASS.

- [ ] **Step 5: Remove the old provider client**

Delete `lib/api-football/client.ts` and `lib/api-football/client.test.ts`. Keep `lib/api-football/types.ts`, because it is the established internal contract used across the application.

- [ ] **Step 6: Commit**

```bash
git add lib/football-data lib/api-football/client.ts lib/api-football/client.test.ts
git commit -m "feat: adapt football-data World Cup fixtures"
```

### Task 2: Wire the route and environment configuration

**Files:**
- Modify: `app/api/fixtures/route.ts`
- Modify: `app/api/fixtures/route.test.ts`
- Modify: `.env.local.example`

- [ ] **Step 1: Update the route test first**

Change the mock boundary to:

```typescript
vi.mock('@/lib/football-data/client', () => ({
  fetchWorldCupFixtures: vi.fn(),
}))

import { fetchWorldCupFixtures } from '@/lib/football-data/client'
```

Keep the existing cache, stale fallback, and live-TTL assertions unchanged.

- [ ] **Step 2: Run the route test and verify RED**

Run: `npx vitest run app/api/fixtures/route.test.ts`

Expected: FAIL because the route still imports the deleted API-Football client.

- [ ] **Step 3: Switch the route import**

Use:

```typescript
import { fetchWorldCupFixtures } from '@/lib/football-data/client'
```

Do not alter mock bypassing, cache keys, TTL selection, or response shape.

- [ ] **Step 4: Update the environment example**

Replace the provider key and obsolete blocker comment with:

```dotenv
FOOTBALL_DATA_API_KEY=your-football-data-org-key-here

# Set to "true" to bypass football-data.org and serve mock-data/fixtures.ts.
USE_MOCK_DATA=false
```

- [ ] **Step 5: Verify tests and commit**

Run: `npx vitest run app/api/fixtures/route.test.ts`

Expected: PASS.

```bash
git add app/api/fixtures/route.ts app/api/fixtures/route.test.ts .env.local.example
git commit -m "feat: serve normalized football-data fixtures"
```

### Task 3: Synchronize documentation and verify the migration

**Files:**
- Modify: `docs/superpowers/specs/2026-07-02-coupe-du-monde-live-design.md`
- Modify: `docs/superpowers/plans/2026-07-02-coupe-du-monde-live.md`

- [ ] **Step 1: Document the deliberate provider change**

Add a dated migration note to both original documents stating that football-data.org replaces API-Football because the latter's free tier excludes season 2026. Record the new endpoint, `X-Auth-Token`, `FOOTBALL_DATA_API_KEY`, provider stage normalization, and unchanged cache policy.

- [ ] **Step 2: Run static and automated verification**

Run:

```bash
npm test
npm run lint
npm run build
```

Expected: all commands exit 0.

- [ ] **Step 3: Verify the UI in the Codex browser**

With `USE_MOCK_DATA=true`, verify `/`, `/live`, and `/calendrier` render successfully and that the bracket still supports zoom/pan. With a real `FOOTBALL_DATA_API_KEY` and `USE_MOCK_DATA=false`, repeat the walkthrough against normalized real data. If no key is available, explicitly leave the real-data half of Task 15 blocked.

- [ ] **Step 4: Commit documentation and any verification fixes**

```bash
git add docs/superpowers/specs/2026-07-02-coupe-du-monde-live-design.md docs/superpowers/plans/2026-07-02-coupe-du-monde-live.md
git commit -m "docs: record football-data provider migration"
```
