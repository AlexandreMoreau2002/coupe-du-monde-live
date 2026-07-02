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

export function __resetCacheForTests(): void {
  store.clear()
  inFlight.clear()
}
