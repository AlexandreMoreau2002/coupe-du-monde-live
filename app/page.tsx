'use client'

import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'

import { Bracket } from '@/components/Bracket/Bracket'
import { useFixtures } from '@/lib/hooks/useFixtures'

export default function HomePage() {
  const { fixtures, loading } = useFixtures()

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-950">
        <p className="text-center text-gray-400">Chargement du tableau...</p>
      </div>
    )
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
