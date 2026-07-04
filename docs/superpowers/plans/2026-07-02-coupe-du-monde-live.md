# Coupe du Monde Live Implementation Plan

> **Mise à jour du 4 juillet 2026 — bracket radial.** Les Tasks 8–10 ont été remplacées visuellement par la refonte documentée dans `docs/superpowers/plans/2026-07-04-radial-bracket-redesign.md`. La nouvelle géométrie construit 62 connexions arc-puis-radiale depuis les fixtures, conserve le zoom/pan et ajoute un cadre responsive. Cette déviation corrige le rendu flottant de l'assemblage SVG initial sans modifier l'API ni le cache.

> **Mise à jour du 4 juillet 2026 — données réelles.** La Task 5 et le branchement de la Task 6 utilisent désormais football-data.org (`FOOTBALL_DATA_API_KEY`) via l'adaptateur décrit dans `docs/superpowers/plans/2026-07-03-football-data-migration.md`. Le mode mock reste disponible mais est désactivé localement. Le bracket reconstruit l'ordre des R32 depuis les participants R16 pour éviter les fausses confrontations causées par l'ordre brut du fournisseur.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Next.js site with a circular knockout-bracket home page (FIFA World Cup 2026, real data), plus `/live` and `/calendrier` pages, backed by a self-refreshing cache in front of the API-Football free tier.

**Architecture:** Single Next.js (App Router, TypeScript) app. One server-side cache entry ("fixtures") backs everything: an API route lazily refreshes it from API-Football — every 10 minutes if a match is currently in progress, otherwise every hour — so visitor traffic never touches the external API directly and no cron/scheduler is needed. The three pages are client components that poll that one internal route every 30s and each render a different view of the same fixture list (bracket / in-progress / upcoming).

**Tech Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS, `react-zoom-pan-pinch` for the bracket's pinch/pan/zoom, Vitest for unit tests, API-Football (api-sports.io) v3 as the data source.

---

## Important implementation notes (read before starting)

**Why no cron job.** Vercel's Hobby (free) plan restricts Cron Jobs to once per day — far too infrequent for a fast live-score refresh. Instead of fighting that limit or adding a paid plan / third-party scheduler, the `/api/fixtures` route itself decides on every request whether its cached data is stale enough to refetch (a "lazy" or "stale-while-revalidate" cache, see Task 4). This also means: if nobody is visiting the site, nothing polls the external API at all — a good fit for a hobby project's free quota.

**Bracket connector limitation (disclose, don't hide).** API-Football's fixtures endpoint returns each match's `round` (e.g. `"Round of 16"`) and teams, but does **not** return an explicit bracket-tree link saying "this match's winner plays in that next match". This plan orders fixtures **within a round** by kickoff date and pairs consecutive matches (slot `2i` and `2i+1` feed slot `i` of the next round) to draw connector lines. This is the standard approach used when building bracket visuals from this API, and it is correct as long as the API returns fixtures for a round in a stable order — but it is an assumption, not a guarantee from the API contract. If it's ever visibly wrong once real Round-of-32 data is in (wrong pairing of lines, not wrong scores/teams), that's a follow-up fix to the pairing function in Task 3, not a sign the whole approach is broken.

**API-Football reference facts used below** (verified during design, not guessed): base URL `https://v3.football.api-sports.io`, auth header `x-apisports-key`, World Cup league ID `1`, season `2026`, fixture status codes include `NS` (not started), `1H`/`HT`/`2H`/`ET`/`BT`/`P`/`SUSP`/`INT` (in-progress family), `FT`/`AET`/`PEN` (finished family).

---

### Task 1: Scaffold the Next.js project

**Files:**
- Create: whole project scaffold under `/Users/alexandremoreau/Developer/coupe-du-monde-live`

- [ ] **Step 1: Run the scaffolder**

```bash
cd /Users/alexandremoreau/Developer/coupe-du-monde-live
npx create-next-app@latest . --typescript --tailwind --app --eslint --src-dir=false --import-alias "@/*" --use-npm
```

When prompted, keep defaults. This will refuse to run if the directory isn't empty — it's fine, only `docs/`, `.git/`, and `.gitignore` exist so far.

- [ ] **Step 2: Add test and interaction dependencies**

```bash
npm install react-zoom-pan-pinch
npm install -D vitest
```

- [ ] **Step 3: Add a `test` script**

Open `package.json` and add to `"scripts"`:

```json
"test": "vitest run"
```

- [ ] **Step 4: Verify the app boots**

```bash
npm run dev &
sleep 3
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000
kill %1
```

Expected: `200`

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app"
```

---

### Task 2: Round-to-ring mapping (`lib/bracket/rounds.ts`)

**Files:**
- Create: `lib/bracket/rounds.ts`
- Test: `lib/bracket/rounds.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, expect, it } from 'vitest'

import { ringIndexForRound, BRACKET_ROUNDS } from './rounds'

describe('ringIndexForRound', () => {
  it('maps Round of 32 to ring 0 (outermost)', () => {
    expect(ringIndexForRound('Round of 32')).toBe(0)
  })

  it('maps Final to the last ring', () => {
    expect(ringIndexForRound('Final')).toBe(BRACKET_ROUNDS.length - 1)
  })

  it('returns null for rounds outside the knockout bracket', () => {
    expect(ringIndexForRound('Group Stage - 1')).toBeNull()
    expect(ringIndexForRound('3rd Place Final')).toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/bracket/rounds.test.ts`
Expected: FAIL with "Cannot find module './rounds'"

- [ ] **Step 3: Write minimal implementation**

```typescript
export const BRACKET_ROUNDS = [
  'Round of 32',
  'Round of 16',
  'Quarter-finals',
  'Semi-finals',
  'Final',
] as const

export type BracketRound = (typeof BRACKET_ROUNDS)[number]

export function ringIndexForRound(round: string): number | null {
  const index = BRACKET_ROUNDS.indexOf(round as BracketRound)
  return index === -1 ? null : index
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/bracket/rounds.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/bracket/rounds.ts lib/bracket/rounds.test.ts
git commit -m "feat: map API round names to bracket ring indices"
```

---

### Task 3: Bracket geometry (`lib/bracket/layout.ts`)

**Files:**
- Create: `lib/bracket/layout.ts`
- Test: `lib/bracket/layout.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, expect, it } from 'vitest'

import { connectorPath, pairSlotForNextRound, slotPosition } from './layout'

describe('slotPosition', () => {
  it('places slot 0 of 4 at the top (12 o\'clock)', () => {
    const point = slotPosition(0, 0, 4)
    expect(point.x).toBeCloseTo(0)
    expect(point.y).toBeCloseTo(-400)
  })

  it('places slot 1 of 4 at 3 o\'clock', () => {
    const point = slotPosition(0, 1, 4)
    expect(point.x).toBeCloseTo(400)
    expect(point.y).toBeCloseTo(0)
  })

  it('places the two Final slots close to center, on opposite sides of the trophy', () => {
    const a = slotPosition(4, 0, 2)
    const b = slotPosition(4, 1, 2)
    expect(a.x).toBeCloseTo(0)
    expect(a.y).toBeCloseTo(-60)
    expect(b.x).toBeCloseTo(0)
    expect(b.y).toBeCloseTo(60)
  })
})

describe('pairSlotForNextRound', () => {
  it('pairs consecutive slots into the same next-round slot', () => {
    expect(pairSlotForNextRound(0)).toBe(0)
    expect(pairSlotForNextRound(1)).toBe(0)
    expect(pairSlotForNextRound(2)).toBe(1)
    expect(pairSlotForNextRound(3)).toBe(1)
  })
})

describe('connectorPath', () => {
  it('builds an SVG quadratic-bezier path between two points', () => {
    const path = connectorPath({ x: 0, y: -400 }, { x: 0, y: -300 })
    expect(path).toBe('M 0 -400 Q 0 -350 0 -300')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/bracket/layout.test.ts`
Expected: FAIL with "Cannot find module './layout'"

- [ ] **Step 3: Write minimal implementation**

```typescript
export interface Point {
  x: number
  y: number
}

const RING_RADII = [400, 300, 200, 100, 60] as const

export function slotPosition(ringIndex: number, slotIndex: number, slotCount: number): Point {
  const radius = RING_RADII[ringIndex]
  const angle = (slotIndex / slotCount) * 2 * Math.PI - Math.PI / 2
  return {
    x: Math.round(radius * Math.cos(angle) * 1000) / 1000,
    y: Math.round(radius * Math.sin(angle) * 1000) / 1000,
  }
}

export function pairSlotForNextRound(slotIndex: number): number {
  return Math.floor(slotIndex / 2)
}

export function connectorPath(from: Point, to: Point): string {
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  return `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/bracket/layout.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/bracket/layout.ts lib/bracket/layout.test.ts
git commit -m "feat: add bracket slot positioning and connector geometry"
```

---

### Task 4: Stale-while-revalidate cache (`lib/cache.ts`)

**Files:**
- Create: `lib/cache.ts`
- Test: `lib/cache.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getCached, peekCached } from './cache'

describe('getCached', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('calls the fetcher and caches the result on first call', async () => {
    const fetcher = vi.fn().mockResolvedValue('data-1')
    const result = await getCached('key-a', 1000, fetcher)

    expect(result).toEqual({ data: 'data-1', updatedAt: 0, stale: false })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('returns cached data without calling the fetcher again within the TTL', async () => {
    const fetcher = vi.fn().mockResolvedValue('data-1')
    await getCached('key-b', 1000, fetcher)
    vi.setSystemTime(500)
    const result = await getCached('key-b', 1000, fetcher)

    expect(result.data).toBe('data-1')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('calls the fetcher again once the TTL has elapsed', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce('data-1').mockResolvedValueOnce('data-2')
    await getCached('key-c', 1000, fetcher)
    vi.setSystemTime(1500)
    const result = await getCached('key-c', 1000, fetcher)

    expect(result.data).toBe('data-2')
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('serves stale cached data if the fetcher fails and a cache entry exists', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce('data-1').mockRejectedValueOnce(new Error('boom'))
    await getCached('key-d', 1000, fetcher)
    vi.setSystemTime(1500)
    const result = await getCached('key-d', 1000, fetcher)

    expect(result).toEqual({ data: 'data-1', updatedAt: 0, stale: true })
  })

  it('throws if the fetcher fails and there is no cache entry at all', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('boom'))
    await expect(getCached('key-e', 1000, fetcher)).rejects.toThrow('boom')
  })

  it('dedupes concurrent calls into a single fetcher invocation', async () => {
    const fetcher = vi.fn().mockResolvedValue('data-1')
    const [a, b] = await Promise.all([
      getCached('key-f', 1000, fetcher),
      getCached('key-f', 1000, fetcher),
    ])

    expect(a.data).toBe('data-1')
    expect(b.data).toBe('data-1')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('serves stale cached data even if the fetcher throws synchronously instead of rejecting', async () => {
    let callCount = 0
    const fetcher = () => {
      callCount += 1
      if (callCount === 1) return Promise.resolve('data-1')
      throw new Error('sync boom')
    }
    await getCached('key-h', 1000, fetcher)
    vi.setSystemTime(1500)
    const result = await getCached('key-h', 1000, fetcher)

    expect(result).toEqual({ data: 'data-1', updatedAt: 0, stale: true })
  })
})

describe('peekCached', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns undefined for a key that was never fetched', () => {
    expect(peekCached('never-set')).toBeUndefined()
  })

  it('returns the last cached value without triggering a fetch', async () => {
    await getCached('key-g', 1000, vi.fn().mockResolvedValue('data-1'))
    expect(peekCached('key-g')).toEqual({ data: 'data-1', updatedAt: 0 })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/cache.test.ts`
Expected: FAIL with "Cannot find module './cache'"

- [ ] **Step 3: Write minimal implementation**

```typescript
interface CacheEntry<T> {
  data: T
  updatedAt: number
}

interface CacheResult<T> extends CacheEntry<T> {
  stale: boolean
}

const store = new Map<string, CacheEntry<unknown>>()
const inFlight = new Map<string, Promise<unknown>>()

export async function getCached<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<CacheResult<T>> {
  const entry = store.get(key) as CacheEntry<T> | undefined
  const isFresh = entry !== undefined && Date.now() - entry.updatedAt < ttlMs

  if (entry && isFresh) {
    return { data: entry.data, updatedAt: entry.updatedAt, stale: false }
  }

  try {
    const pending = (inFlight.get(key) as Promise<T> | undefined) ?? fetcher()
    if (!inFlight.has(key)) {
      inFlight.set(key, pending)
    }

    const data = await pending
    const updatedAt = Date.now()
    store.set(key, { data, updatedAt })
    return { data, updatedAt, stale: false }
  } catch (error) {
    if (entry !== undefined) {
      return { data: entry.data, updatedAt: entry.updatedAt, stale: true }
    }
    throw error
  } finally {
    inFlight.delete(key)
  }
}

export function peekCached<T>(key: string): CacheEntry<T> | undefined {
  return store.get(key) as CacheEntry<T> | undefined
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/cache.test.ts`
Expected: PASS (9 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/cache.ts lib/cache.test.ts
git commit -m "feat: add stale-while-revalidate cache with in-flight dedupe"
```

---

### Task 5: API-Football types and client

**Files:**
- Create: `lib/api-football/types.ts`
- Create: `lib/api-football/client.ts`
- Test: `lib/api-football/client.test.ts`

- [ ] **Step 1: Write the types (no test needed — pure type/const definitions)**

```typescript
export const LIVE_STATUSES = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT'] as const

export type FixtureStatusShort =
  | 'TBD'
  | 'NS'
  | '1H'
  | 'HT'
  | '2H'
  | 'ET'
  | 'BT'
  | 'P'
  | 'SUSP'
  | 'INT'
  | 'FT'
  | 'AET'
  | 'PEN'
  | 'PST'
  | 'CANC'
  | 'ABD'
  | 'AWD'
  | 'WO'

export interface ApiTeam {
  id: number
  name: string
  logo: string
  winner: boolean | null
}

export interface ApiFixture {
  fixture: {
    id: number
    date: string
    status: {
      long: string
      short: FixtureStatusShort
      elapsed: number | null
    }
  }
  league: {
    round: string
  }
  teams: {
    home: ApiTeam
    away: ApiTeam
  }
  goals: {
    home: number | null
    away: number | null
  }
}

export interface ApiFixturesResponse {
  response: ApiFixture[]
}

export function isLive(fixture: ApiFixture): boolean {
  return (LIVE_STATUSES as readonly string[]).includes(fixture.fixture.status.short)
}
```

- [ ] **Step 2: Write the failing test for the client**

```typescript
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fetchWorldCupFixtures } from './client'

describe('fetchWorldCupFixtures', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('requests the World Cup 2026 fixtures with the auth header and returns the response array', async () => {
    vi.stubEnv('API_FOOTBALL_KEY', 'test-key')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ response: [{ fixture: { id: 1 } }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const fixtures = await fetchWorldCupFixtures()

    expect(fixtures).toEqual([{ fixture: { id: 1 } }])
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://v3.football.api-sports.io/fixtures?league=1&season=2026')
    expect(options.headers['x-apisports-key']).toBe('test-key')
  })

  it('throws if the API key is not configured', async () => {
    vi.stubEnv('API_FOOTBALL_KEY', '')

    await expect(fetchWorldCupFixtures()).rejects.toThrow('API_FOOTBALL_KEY')
  })

  it('throws if the response is not ok', async () => {
    vi.stubEnv('API_FOOTBALL_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }))

    await expect(fetchWorldCupFixtures()).rejects.toThrow('429')
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run lib/api-football/client.test.ts`
Expected: FAIL with "Cannot find module './client'"

- [ ] **Step 4: Write minimal implementation**

```typescript
import type { ApiFixture, ApiFixturesResponse } from './types'

const BASE_URL = 'https://v3.football.api-sports.io'
const WORLD_CUP_LEAGUE_ID = 1
const WORLD_CUP_SEASON = 2026

export async function fetchWorldCupFixtures(): Promise<ApiFixture[]> {
  const apiKey = process.env.API_FOOTBALL_KEY
  if (!apiKey) {
    throw new Error('API_FOOTBALL_KEY is not set')
  }

  const url = `${BASE_URL}/fixtures?league=${WORLD_CUP_LEAGUE_ID}&season=${WORLD_CUP_SEASON}`
  const res = await fetch(url, {
    headers: { 'x-apisports-key': apiKey },
  })

  if (!res.ok) {
    throw new Error(`API-Football request failed: ${res.status}`)
  }

  const body = (await res.json()) as ApiFixturesResponse
  return body.response
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run lib/api-football/client.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 6: Commit**

```bash
git add lib/api-football/types.ts lib/api-football/client.ts lib/api-football/client.test.ts
git commit -m "feat: add API-Football types and fixtures client"
```

---

### Task 6: `/api/fixtures` route

**Files:**
- Create: `vitest.config.ts`
- Create: `app/api/fixtures/route.ts`
- Test: `app/api/fixtures/route.test.ts`

This is the first task whose test imports a file (`route.ts`) that itself uses the `@/*` path alias. Every prior test file used relative imports only, so the alias was never exercised under Vitest before now — `tsconfig.json` declares `@/*` for the TypeScript compiler, but Vitest does its own module resolution and doesn't read `tsconfig.json` `paths` unless told to. Without a Vitest config resolving that alias, loading `route.ts` fails with `Cannot find package '@/lib/api-football/types'`, even though the code is otherwise correct.

- [ ] **Step 0: Add a Vitest config resolving the `@/*` alias**

```typescript
import path from 'node:path'

import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
})
```

This mirrors `tsconfig.json`'s `"@/*": ["./*"]` mapping so `@/lib/...` and `@/components/...` resolve the same way under Vitest as they do for the TypeScript compiler and Next.js itself. Every later task in this plan that imports app code via `@/` in a test relies on this file existing.

- [ ] **Step 0.5: Add a `__resetCacheForTests` test utility to `lib/cache.ts`**

**Modify:** `lib/cache.ts` — add this export alongside the existing `store`/`inFlight` declarations:

```typescript
export function __resetCacheForTests(): void {
  store.clear()
  inFlight.clear()
}
```

Why this is needed here and wasn't needed in Task 4: `lib/cache.test.ts` avoided cross-test state leakage by giving every test its own unique cache key (`key-a`, `key-b`, ...). This route hardcodes a single real cache key (`'fixtures'`), so both tests below are forced to share it — without a reset between them, the first test's cached entry (fresh, 1-hour idle TTL) is still valid when the second test runs moments later, so the second test's simulated upstream failure never actually gets exercised. `__resetCacheForTests` clears both maps so each test starts from a clean slate.

- [ ] **Step 1: Write the failing test**

```typescript
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/api-football/client', () => ({
  fetchWorldCupFixtures: vi.fn(),
}))

import { fetchWorldCupFixtures } from '@/lib/api-football/client'
import { __resetCacheForTests } from '@/lib/cache'
import { GET } from './route'

describe('GET /api/fixtures', () => {
  beforeEach(() => {
    __resetCacheForTests()
  })

  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('returns fixtures from the upstream client on first call', async () => {
    vi.mocked(fetchWorldCupFixtures).mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    expect(body.fixtures).toEqual([])
    expect(body.stale).toBe(false)
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(1)
  })

  it('returns an empty, stale payload instead of throwing when upstream fails and no cache exists', async () => {
    vi.mocked(fetchWorldCupFixtures).mockRejectedValue(new Error('upstream down'))

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.fixtures).toEqual([])
    expect(body.stale).toBe(true)
  })

  it('uses the 10min live TTL instead of the 1h idle TTL once cached data shows a match in progress', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(0)

    const liveFixture = {
      fixture: { id: 1, date: '2026-07-02T00:00:00Z', status: { long: 'First Half', short: '1H' as const, elapsed: 10 } },
      league: { round: 'Round of 16' },
      teams: {
        home: { id: 1, name: 'Team A', logo: '', winner: null },
        away: { id: 2, name: 'Team B', logo: '', winner: null },
      },
      goals: { home: 0, away: 0 },
    }
    vi.mocked(fetchWorldCupFixtures).mockResolvedValue([liveFixture])

    await GET()
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(1)

    vi.setSystemTime(60 * 1000)
    await GET()
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(1)

    vi.setSystemTime(91 * 1000)
    await GET()
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(2)
  })
})
```

This last test is the one piece of wiring that neither Task 4's tests (which use a hardcoded TTL number, never `resolveTtl`) nor the two tests above (which both hit the idle-TTL branch on a cold, empty cache) actually exercise: that a *live* fixture in cache genuinely makes the next call use the 10-minute window instead of the 1h one. If `resolveTtl` or `isLive` ever silently broke (e.g. a future change to `ApiFixture`'s status shape), the two simpler tests above would keep passing while live-match detection quietly stopped working — this test is what would catch that.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run app/api/fixtures/route.test.ts`
Expected: FAIL with "Cannot find module './route'"

- [ ] **Step 3: Write minimal implementation**

```typescript
import { NextResponse } from 'next/server'

import type { ApiFixture } from '@/lib/api-football/types'
import { fetchWorldCupFixtures } from '@/lib/api-football/client'
import { isLive } from '@/lib/api-football/types'
import { getCached, peekCached } from '@/lib/cache'

const CACHE_KEY = 'fixtures'
const LIVE_TTL_MS = 10 * 60 * 1000
const IDLE_TTL_MS = 60 * 60 * 1000

function resolveTtl(): number {
  const cached = peekCached<ApiFixture[]>(CACHE_KEY)
  const hasLiveMatch = cached?.data.some(isLive) ?? false
  return hasLiveMatch ? LIVE_TTL_MS : IDLE_TTL_MS
}

export async function GET() {
  try {
    const result = await getCached(CACHE_KEY, resolveTtl(), fetchWorldCupFixtures)
    return NextResponse.json({
      fixtures: result.data,
      updatedAt: result.updatedAt,
      stale: result.stale,
    })
  } catch (error) {
    console.error('Failed to load fixtures, serving empty/stale response:', error)
    return NextResponse.json({ fixtures: [], updatedAt: null, stale: true })
  }
}
```

Note the `console.error` here: without it, a genuine bug (e.g. a future change accidentally breaking `resolveTtl`) and a legitimate upstream API outage would be indistinguishable in production — both silently produce the same 200 response. This is cheap observability, not a behavior change.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run app/api/fixtures/route.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add vitest.config.ts lib/cache.ts app/api/fixtures/route.ts app/api/fixtures/route.test.ts
git commit -m "feat: add /api/fixtures route with lazy live/idle refresh"
```

---

### Task 7: `useFixtures` polling hook

**Files:**
- Create: `lib/hooks/useFixtures.ts`

No dedicated unit test for this one — per the design spec, automated tests are scoped to the bracket math (Tasks 2-3) and the cache/client/route logic (Tasks 4-6); this hook is thin glue over `fetch` + `setInterval` and gets manually verified once a page uses it (Task 10).

- [ ] **Step 1: Implement the hook**

```typescript
'use client'

import { useEffect, useState } from 'react'

import type { ApiFixture } from '@/lib/api-football/types'

const POLL_INTERVAL_MS = 30 * 1000

interface FixturesState {
  fixtures: ApiFixture[]
  loading: boolean
}

export function useFixtures(): FixturesState {
  const [fixtures, setFixtures] = useState<ApiFixture[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const res = await fetch('/api/fixtures')
      const body = (await res.json()) as { fixtures: ApiFixture[] }
      if (!cancelled) {
        setFixtures(body.fixtures)
        setLoading(false)
      }
    }

    load()
    const interval = setInterval(load, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  return { fixtures, loading }
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/hooks/useFixtures.ts
git commit -m "feat: add client-side fixtures polling hook"
```

---

### Task 8: Bracket sub-components

**Files:**
- Create: `components/Bracket/BracketSlot.tsx`
- Create: `components/Bracket/BracketConnector.tsx`

- [ ] **Step 1: Implement the slot component**

```typescript
import type { ApiTeam } from '@/lib/api-football/types'
import type { Point } from '@/lib/bracket/layout'

interface BracketSlotProps {
  position: Point
  team: ApiTeam | null
}

export function BracketSlot({ position, team }: BracketSlotProps) {
  if (!team) {
    return (
      <g transform={`translate(${position.x}, ${position.y})`}>
        <circle r={18} className="fill-none stroke-gray-600" strokeDasharray="4 3" />
      </g>
    )
  }

  return (
    <g transform={`translate(${position.x}, ${position.y})`}>
      <image href={team.logo} x={-14} y={-14} width={28} height={28} />
      <text y={30} textAnchor="middle" className="fill-gray-200 text-[10px]">
        {team.name}
      </text>
    </g>
  )
}
```

- [ ] **Step 2: Implement the connector component**

```typescript
import { connectorPath } from '@/lib/bracket/layout'
import type { Point } from '@/lib/bracket/layout'

interface BracketConnectorProps {
  from: Point
  to: Point
  color: string
}

export function BracketConnector({ from, to, color }: BracketConnectorProps) {
  return <path d={connectorPath(from, to)} stroke={color} fill="none" strokeWidth={1.5} />
}
```

- [ ] **Step 3: Commit**

```bash
git add components/Bracket/BracketSlot.tsx components/Bracket/BracketConnector.tsx
git commit -m "feat: add bracket slot and connector components"
```

---

### Task 9: Bracket assembly component

**Files:**
- Create: `components/Bracket/Bracket.tsx`

This is the component that turns a flat fixtures list into rings + connectors, applying the round mapping (Task 2), the geometry (Task 3), and the pairing/ordering rule described in "Important implementation notes" above.

Note the `nextRing.length > 0` guard in the code below: early in the tournament, a round's fixtures may not be published by the API yet even though the previous round already has fixtures (e.g. Round of 32 is set but Round of 16 pairings aren't known yet). Without this guard, `slotPosition` would be called with `slotCount=0`, producing `NaN` coordinates and a silently broken (invisible) connector line — not a crash, just a bad `d` attribute on the SVG path. Skipping the connector entirely in that case is correct: there's nothing real to connect to yet.

- [ ] **Step 1: Implement the component**

```typescript
'use client'

import { BRACKET_ROUNDS, ringIndexForRound } from '@/lib/bracket/rounds'
import { pairSlotForNextRound, slotPosition } from '@/lib/bracket/layout'
import type { ApiFixture } from '@/lib/api-football/types'
import { BracketConnector } from './BracketConnector'
import { BracketSlot } from './BracketSlot'

const QUADRANT_COLORS = ['#e11d48', '#eab308', '#22c55e', '#3b82f6']

interface BracketProps {
  fixtures: ApiFixture[]
}

function fixturesByRing(fixtures: ApiFixture[]): ApiFixture[][] {
  const rings: ApiFixture[][] = BRACKET_ROUNDS.map(() => [])

  for (const fixture of fixtures) {
    const ringIndex = ringIndexForRound(fixture.league.round)
    if (ringIndex === null) continue
    rings[ringIndex].push(fixture)
  }

  for (const ring of rings) {
    ring.sort((a, b) => a.fixture.date.localeCompare(b.fixture.date))
  }

  return rings
}

export function Bracket({ fixtures }: BracketProps) {
  const rings = fixturesByRing(fixtures)

  return (
    <svg viewBox="-450 -450 900 900" className="h-full w-full">
      <circle r={40} className="fill-yellow-500" />
      {rings.map((ring, ringIndex) =>
        ring.flatMap((fixture, slotIndex) => {
          const slotCount = ring.length * 2
          const homePos = slotPosition(ringIndex, slotIndex * 2, slotCount)
          const awayPos = slotPosition(ringIndex, slotIndex * 2 + 1, slotCount)
          const quadrant = Math.floor((slotIndex / ring.length) * QUADRANT_COLORS.length)
          const color = QUADRANT_COLORS[quadrant] ?? QUADRANT_COLORS[0]

          const nextRing = rings[ringIndex + 1]
          const connectors = nextRing && nextRing.length > 0
            ? [
                <BracketConnector
                  key={`${fixture.fixture.id}-connector`}
                  from={homePos}
                  to={slotPosition(ringIndex + 1, pairSlotForNextRound(slotIndex), nextRing.length)}
                  color={color}
                />,
              ]
            : []

          return [
            <BracketSlot key={`${fixture.fixture.id}-home`} position={homePos} team={fixture.teams.home} />,
            <BracketSlot key={`${fixture.fixture.id}-away`} position={awayPos} team={fixture.teams.away} />,
            ...connectors,
          ]
        })
      )}
    </svg>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/Bracket/Bracket.tsx
git commit -m "feat: assemble bracket rings and connectors from fixtures"
```

---

### Task 10: Home page

**Files:**
- Modify: `app/page.tsx`

Note `contentClass="!h-full !w-full"` on `TransformComponent` below, alongside `wrapperClass`: `react-zoom-pan-pinch` renders two nested divs — an outer wrapper and an inner content div — and only the wrapper stretches to fill its parent by default. Without also sizing the inner content div, it collapses to the browser's default intrinsic size (a tiny ~300x300 box in the corner) regardless of the SVG's own `h-full w-full` classes, since those percentages have nothing real to resolve against. This was caught by actually loading the page in a browser, not by `tsc`/`eslint`/unit tests — none of those catch a CSS layout bug.

- [ ] **Step 0: Add a shared `StatusScreen` component**

**Create:** `components/StatusScreen.tsx`

```typescript
interface StatusScreenProps {
  message: string
}

export function StatusScreen({ message }: StatusScreenProps) {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-950">
      <p className="text-center text-gray-400">{message}</p>
    </div>
  )
}
```

Full-height, dark-background, centered message — used for every loading/empty state across all three pages (home, `/live`, `/calendrier`). Extracted after the same "bare `<p>`, no background, no centering" visual defect was found and fixed twice independently (once here, once on `/live`) — a third occurrence on `/calendrier` would have meant fixing the identical bug a third time in three places.

- [ ] **Step 1: Implement the page**

```typescript
'use client'

import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'

import { Bracket } from '@/components/Bracket/Bracket'
import { StatusScreen } from '@/components/StatusScreen'
import { useFixtures } from '@/lib/hooks/useFixtures'

export default function HomePage() {
  const { fixtures, loading } = useFixtures()

  if (loading) {
    return <StatusScreen message="Chargement du tableau..." />
  }

  return (
    <div className="h-screen w-full bg-gray-950">
      <TransformWrapper minScale={0.5} maxScale={3}>
        <TransformComponent wrapperClass="!h-screen !w-full" contentClass="!h-full !w-full">
          <Bracket fixtures={fixtures} />
        </TransformComponent>
      </TransformWrapper>
    </div>
  )
}
```

- [ ] **Step 2: Manual verification**

```bash
npm run dev
```

Open `http://localhost:3000`. Expected: dark background, an SVG bracket renders (empty rings if `API_FOOTBALL_KEY` isn't set yet — that's expected until Task 14's env setup), pinch/scroll zooms, drag pans.

- [ ] **Step 3: Commit**

```bash
git add components/StatusScreen.tsx app/page.tsx
git commit -m "feat: render circular bracket on home page"
```

---

### Task 11: Match card component

**Files:**
- Create: `components/MatchCard.tsx`

Non-live matches show `STATUS_LABELS_FR[status.short]` rather than the API's raw `status.long` string: API-Football returns status text in English ("Not Started", "Match Finished"), which would clash with the rest of this site's French UI (loading states, nav, empty states). The map is keyed by `FixtureStatusShort` (a closed union), so TypeScript enforces every status code has a French label — no silent fallback to English text.

- [ ] **Step 1: Implement the component**

```typescript
import { isLive } from '@/lib/api-football/types'
import type { ApiFixture, FixtureStatusShort } from '@/lib/api-football/types'

const STATUS_LABELS_FR: Record<FixtureStatusShort, string> = {
  TBD: 'Horaire à confirmer',
  NS: 'Pas encore commencé',
  '1H': '1ère mi-temps',
  HT: 'Mi-temps',
  '2H': '2e mi-temps',
  ET: 'Prolongation',
  BT: 'Pause prolongation',
  P: 'Tirs au but',
  SUSP: 'Suspendu',
  INT: 'Interrompu',
  FT: 'Terminé',
  AET: 'Terminé (a.p.)',
  PEN: 'Terminé (t.a.b.)',
  PST: 'Reporté',
  CANC: 'Annulé',
  ABD: 'Abandonné',
  AWD: 'Forfait',
  WO: 'Forfait',
}

interface MatchCardProps {
  fixture: ApiFixture
}

export function MatchCard({ fixture }: MatchCardProps) {
  const { teams, goals, fixture: fixtureInfo } = fixture
  const live = isLive(fixture)

  return (
    <div className="flex items-center justify-between rounded-lg bg-gray-900 p-4 text-gray-100">
      <div className="flex items-center gap-2">
        <img src={teams.home.logo} alt={teams.home.name} className="h-6 w-6" />
        <span>{teams.home.name}</span>
      </div>
      <div className="text-center">
        <p className="text-lg font-semibold">
          {goals.home ?? '-'} : {goals.away ?? '-'}
        </p>
        <p className="text-xs text-gray-400">
          {live ? `${fixtureInfo.status.elapsed}'` : STATUS_LABELS_FR[fixtureInfo.status.short]}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span>{teams.away.name}</span>
        <img src={teams.away.logo} alt={teams.away.name} className="h-6 w-6" />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/MatchCard.tsx
git commit -m "feat: add match card component"
```

---

### Task 12: `/live` page

**Files:**
- Create: `app/live/page.tsx`

- [ ] **Step 1: Implement the page**

```typescript
'use client'

import { isLive } from '@/lib/api-football/types'
import { MatchCard } from '@/components/MatchCard'
import { StatusScreen } from '@/components/StatusScreen'
import { useFixtures } from '@/lib/hooks/useFixtures'

export default function LivePage() {
  const { fixtures, loading } = useFixtures()
  const liveFixtures = fixtures.filter(isLive)

  if (loading) {
    return <StatusScreen message="Chargement..." />
  }

  if (liveFixtures.length === 0) {
    return <StatusScreen message="Aucun match en cours pour le moment." />
  }

  return (
    <div className="flex flex-col gap-3 p-6">
      {liveFixtures.map((fixture) => (
        <MatchCard key={fixture.fixture.id} fixture={fixture} />
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Manual verification**

With `npm run dev` running, open `http://localhost:3000/live`. Expected: the empty-state message shows when `API_FOOTBALL_KEY` isn't set yet or no match is live.

- [ ] **Step 3: Commit**

```bash
git add app/live/page.tsx
git commit -m "feat: add /live page for in-progress matches"
```

---

### Task 13: `/calendrier` page

**Files:**
- Create: `app/calendrier/page.tsx`

`groupByDate` sorts fixtures within each day, and the render sorts the day-groups themselves (`.sort(([dayA], [dayB]) => dayA.localeCompare(dayB))`) before mapping: nothing upstream (the API response, the cache, `useFixtures`) guarantees fixtures arrive in chronological order, so without this explicit sort a page whose entire purpose is showing matches in date order could render days out of sequence depending on incidental API response ordering.

- [ ] **Step 1: Implement the page**

```typescript
'use client'

import type { ApiFixture } from '@/lib/api-football/types'
import { MatchCard } from '@/components/MatchCard'
import { StatusScreen } from '@/components/StatusScreen'
import { useFixtures } from '@/lib/hooks/useFixtures'

function groupByDate(fixtures: ApiFixture[]): Map<string, ApiFixture[]> {
  const groups = new Map<string, ApiFixture[]>()
  for (const fixture of fixtures) {
    const day = fixture.fixture.date.slice(0, 10)
    const existing = groups.get(day) ?? []
    existing.push(fixture)
    groups.set(day, existing)
  }

  for (const dayFixtures of groups.values()) {
    dayFixtures.sort((a, b) => a.fixture.date.localeCompare(b.fixture.date))
  }

  return groups
}

export default function CalendrierPage() {
  const { fixtures, loading } = useFixtures()
  const upcoming = fixtures.filter((fixture) => fixture.fixture.status.short === 'NS')
  const groups = groupByDate(upcoming)

  if (loading) {
    return <StatusScreen message="Chargement..." />
  }

  if (upcoming.length === 0) {
    return <StatusScreen message="Aucun match à venir pour le moment." />
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {Array.from(groups.entries())
        .sort(([dayA], [dayB]) => dayA.localeCompare(dayB))
        .map(([day, dayFixtures]) => (
          <section key={day}>
            <h2 className="mb-2 text-sm font-semibold uppercase text-gray-400">{day}</h2>
            <div className="flex flex-col gap-3">
              {dayFixtures.map((fixture) => (
                <MatchCard key={fixture.fixture.id} fixture={fixture} />
              ))}
            </div>
          </section>
        ))}
    </div>
  )
}
```

- [ ] **Step 2: Manual verification**

Open `http://localhost:3000/calendrier`. Expected: matches grouped by date, or the empty-state message.

- [ ] **Step 3: Commit**

```bash
git add app/calendrier/page.tsx
git commit -m "feat: add /calendrier page grouped by date"
```

---

### Task 14: Navigation, dark theme, and env setup

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/globals.css`
- Create: `.env.local.example`

Nav links use `next/link`'s `Link`, not plain `<a>`: every page is a `'use client'` component driving a 30-second polling hook, so a plain `<a>` would force a full browser reload on every nav click (refetching the whole JS bundle, remounting the tree, restarting the polling `useEffect` from a blank/loading state). `Link` gives client-side navigation with no such reset.

- [ ] **Step 1: Update the root layout with navigation**

```typescript
import type { Metadata } from 'next'
import Link from 'next/link'

import './globals.css'

export const metadata: Metadata = {
  title: 'Coupe du Monde Live',
  description: 'Suivi en direct de la Coupe du Monde 2026',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-gray-950 text-gray-100">
        <nav className="flex gap-4 border-b border-gray-800 p-4">
          <Link href="/">Bracket</Link>
          <Link href="/live">Live</Link>
          <Link href="/calendrier">Calendrier</Link>
        </nav>
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 2: Create the env example file**

```bash
API_FOOTBALL_KEY=your-api-sports-io-key-here
```

- [ ] **Step 3: Verify `.env.local` (the real, git-ignored file) is excluded**

```bash
grep -q "^\.env" .gitignore && echo "already ignored" || echo ".env*" >> .gitignore
```

`create-next-app` ignores `.env*` by default, so this should print `already ignored`.

- [ ] **Step 4: Commit**

```bash
git add app/layout.tsx .env.local.example .gitignore
git commit -m "feat: add navigation and API key env example"
```

---

### Task 15: Full manual smoke test

**Files:** none — verification only.

- [ ] **Step 1: Get a real API-Football key**

Sign up at https://dashboard.api-football.com/register (free tier), copy the key into a real `.env.local`:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and paste the real key in place of `your-api-sports-io-key-here`.

- [ ] **Step 2: Run the full test suite**

```bash
npm run test
```

Expected: all tests from Tasks 2, 3, 4, 5, 6 pass (18 tests total).

- [ ] **Step 3: Manual browser walkthrough**

```bash
npm run dev
```

- Open `http://localhost:3000` — bracket renders with real World Cup 2026 teams (or empty rings + no crash if the tournament data for a given round isn't published yet by the API).
- Open `http://localhost:3000/live` — shows live matches if any are in progress right now, otherwise the empty-state message.
- Open `http://localhost:3000/calendrier` — shows upcoming matches grouped by date.
- Open browser dev tools → Network tab, confirm a request to `/api/fixtures` fires roughly every 30 seconds on each page.
- Resize the browser to a mobile width (or use device emulation) on the home page and confirm pinch/scroll-zoom and drag-pan work on the bracket.

- [ ] **Step 4: Commit any fixes found during the smoke test, if needed**

If the smoke test surfaces a bug, fix it, re-run the relevant automated test if one covers that logic, and commit the fix with a message describing what was wrong — do not skip this step even if the fix feels trivial.
