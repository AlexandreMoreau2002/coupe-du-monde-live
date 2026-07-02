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
