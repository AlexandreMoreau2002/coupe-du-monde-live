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
