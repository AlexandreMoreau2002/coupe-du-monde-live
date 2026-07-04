import type { Metadata } from 'next'
import { Inter, Josefin_Sans } from 'next/font/google'

import { SiteHeader } from '@/components/SiteHeader'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const josefinSans = Josefin_Sans({ subsets: ['latin'], variable: '--font-display' })

export const metadata: Metadata = {
  title: 'Coupe du Monde Live',
  description: 'Suivi en direct de la Coupe du Monde 2026',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${josefinSans.variable}`}>
      <body className="flex min-h-dvh flex-col bg-[#070706] text-[#f0ece4]">
        <SiteHeader />
        {children}
      </body>
    </html>
  )
}
