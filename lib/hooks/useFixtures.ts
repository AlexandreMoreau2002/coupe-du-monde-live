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
