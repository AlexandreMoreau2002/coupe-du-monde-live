import Link from 'next/link'

const LINKS = [
  { href: '/', label: 'Bracket' },
  { href: '/live', label: 'Live' },
  { href: '/calendrier', label: 'Calendrier' },
]

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="flex min-w-0 items-center gap-3">
        <span className="font-display truncate text-[11px] font-semibold uppercase tracking-[.2em] text-[#c9a484] sm:text-xs">FIFA World Cup 2026</span>
        <span className="hidden text-[10px] tracking-[.07em] text-[#f0ece4]/25 lg:inline">USA · Canada · Mexique</span>
      </div>
      <nav className="flex shrink-0 items-center gap-3 text-[10px] tracking-[.08em] text-[#f0ece4]/55 sm:gap-5 sm:text-xs">
        {LINKS.map(({ href, label }) => <Link key={href} href={href} className="transition-colors hover:text-[#c9a484]">{label}</Link>)}
      </nav>
    </header>
  )
}
