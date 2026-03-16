import type { Metadata } from 'next'
import { Playfair_Display, DM_Sans } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import '../styles/globals.css'

const playfair = Playfair_Display({
  subsets:  ['latin'],
  weight:   ['600', '700'],
  style:    ['normal', 'italic'],
  variable: '--font-playfair',
  display:  'swap',
})

const dmSans = DM_Sans({
  subsets:  ['latin'],
  weight:   ['300', '400', '500', '600'],
  variable: '--font-dm-sans',
  display:  'swap',
})

export const metadata: Metadata = {
  title:       { default: 'CASUAL', template: '%s | CASUAL' },
  description: 'La plataforma de encuentros premium',
  robots:      { index: false, follow: false }, // no indexar en buscadores
  icons:       { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${playfair.variable} ${dmSans.variable}`}>
      <body className="font-body">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1E0F17',
              color:      '#F5EEF1',
              border:     '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              fontSize:   '14px',
              fontFamily: 'var(--font-dm-sans)',
            },
            success: { iconTheme: { primary: '#FF1A5E', secondary: '#0D0608' } },
            error:   { iconTheme: { primary: '#EF4444', secondary: '#0D0608' } },
          }}
        />
      </body>
    </html>
  )
}
