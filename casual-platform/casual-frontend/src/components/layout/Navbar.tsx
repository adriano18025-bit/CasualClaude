'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Search, Film, PlusSquare, User } from 'lucide-react'
import { clsx } from 'clsx'
import { useAuthStore } from '@/lib/store/auth.store'

const NAV_ITEMS = [
  { href: '/',        icon: Home,       label: 'Feed'    },
  { href: '/reels',   icon: Film,       label: 'Reels'   },
  { href: '/search',  icon: Search,     label: 'Buscar'  },
  { href: '/post/new',icon: PlusSquare, label: 'Publicar'},
]

export default function Navbar() {
  const pathname = usePathname()
  const { user, isAuthenticated, logout } = useAuthStore()

  return (
    <>
      {/* ── Desktop top bar ──────────────────────────────── */}
      <header className="hidden md:flex fixed top-0 inset-x-0 z-50 h-16
                         border-b border-border-subtle bg-bg-base/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto w-full px-6 flex items-center justify-between">

          {/* Logo */}
          <Link href="/" className="font-display text-2xl font-bold text-primary tracking-wide">
            CASUAL
          </Link>

          {/* Nav links */}
          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
              const active = pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  className={clsx(
                    'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200',
                    active
                      ? 'text-primary bg-primary-dim'
                      : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated'
                  )}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              )
            })}
          </nav>

          {/* Auth actions */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {user?.role === 'escort' && (
                  <Link
                    href="/dashboard"
                    className="text-xs text-text-muted hover:text-text-primary transition-colors"
                  >
                    Panel
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="text-xs text-text-muted hover:text-error transition-colors"
                >
                  Salir
                </button>
                <div className="w-8 h-8 rounded-full bg-primary-dim border border-primary/30
                                flex items-center justify-center">
                  <User size={15} className="text-primary" />
                </div>
              </div>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="text-sm text-text-muted hover:text-text-primary transition-colors px-3 py-2"
                >
                  Entrar
                </Link>
                <Link
                  href="/auth/register"
                  className="text-sm font-semibold text-white px-4 py-2 rounded-xl
                             bg-gradient-to-r from-primary to-primary-hover
                             hover:shadow-glow-sm transition-all duration-200"
                >
                  Registro
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Mobile bottom nav ────────────────────────────── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 h-16
                      border-t border-border-subtle bg-bg-base/90 backdrop-blur-xl
                      flex items-center justify-around px-2">
        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all duration-200',
                active ? 'text-primary' : 'text-text-muted'
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 1.75} />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          )
        })}

        {/* Profile / login icon */}
        <Link
          href={isAuthenticated ? '/dashboard' : '/auth/login'}
          className={clsx(
            'flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all duration-200',
            pathname.startsWith('/dashboard') ? 'text-primary' : 'text-text-muted'
          )}
        >
          <User size={20} strokeWidth={1.75} />
          <span className="text-[10px] font-medium">
            {isAuthenticated ? 'Panel' : 'Entrar'}
          </span>
        </Link>
      </nav>
    </>
  )
}
