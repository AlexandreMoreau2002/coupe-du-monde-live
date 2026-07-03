import type { Metadata } from 'next'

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
          <a href="/">Bracket</a>
          <a href="/live">Live</a>
          <a href="/calendrier">Calendrier</a>
        </nav>
        {children}
      </body>
    </html>
  )
}
