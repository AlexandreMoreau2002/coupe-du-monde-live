'use client'

import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'

import { Bracket } from '@/components/Bracket/Bracket'
import { StatusScreen } from '@/components/StatusScreen'
import { useFixtures } from '@/lib/hooks/useFixtures'

export default function HomePage() {
  const { fixtures, loading } = useFixtures()

  if (loading) return <StatusScreen message="Chargement du tableau..." />

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#070706]">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#c9a484]/7 px-4 py-2 sm:px-7">
        <span className="hidden text-[9px] uppercase tracking-[.12em] text-[#f0ece4]/25 sm:block">Phase à élimination directe</span>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="world-cup-pulse h-[5px] w-[5px] rounded-full bg-[#c9a484]"/>
          <span className="text-[9.5px] tracking-[.07em] text-[#c9a484]">Tableau 2026</span>
        </div>
      </div>

      <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <div className="pointer-events-none absolute aspect-square w-[55vmin] rounded-full bg-[radial-gradient(circle,rgba(178,140,110,.08)_0%,transparent_65%)]"/>
        <TransformWrapper minScale={.65} maxScale={3} centerOnInit>
          <TransformComponent wrapperClass="!h-full !w-full" contentClass="!h-full !w-full !items-center !justify-center">
            <div className="h-[min(96vw,78vh)] w-[min(96vw,78vh)] sm:h-[min(87vw,80vh)] sm:w-[min(87vw,80vh)]">
              <Bracket fixtures={fixtures}/>
            </div>
          </TransformComponent>
        </TransformWrapper>
      </main>

      <footer className="flex shrink-0 flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-[#c9a484]/7 px-5 py-2 text-[9px] tracking-[.09em] text-[#f0ece4]/30">
        <Legend color="#c9a484" label="Qualifié"/>
        <Legend color="#2b2b28" label="À venir"/>
        <Legend color="#181816" label="Éliminé"/>
        <span className="hidden text-[#f0ece4]/15 md:inline">· 32 équipes · 5 tours · Finale au centre</span>
      </footer>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="flex items-center gap-1.5"><span className="h-px w-[18px]" style={{ backgroundColor: color }}/>{label}</span>
}
