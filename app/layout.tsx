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
