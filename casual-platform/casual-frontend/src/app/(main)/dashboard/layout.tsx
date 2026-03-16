'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import {
  LayoutDashboard, User, FileText, PlusCircle,
  CreditCard, BarChart2, LogOut, Zap, ChevronRight, Film
} from 'lucide-react'
import { useAuthStore } from '@/lib/store/auth.store'

const NAV = [
  { href: '/dashboard',            icon: LayoutDashboard, label: 'Resumen',    exact: true  },
  { href: '/dashboard/stats',      icon: BarChart2,       label: 'Estadísticas'             },
  { href: '/dashboard/profile',    icon: User,            label: 'Mi perfil'                },
  { href: '/dashboard/posts',      icon: FileText,        label: 'Mis anuncios'             },
  { href: '/dashboard/posts/new',  icon: PlusCircle,      label: 'Nuevo anuncio'            },
  { href: '/dashboard/membership', icon: CreditCard,      label: 'Membresía'                },
  { href: '/dashboard/reels',      icon: Film,            label: 'Mis Reels'                },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router   = useRouter()
  const { user, isAuthenticated, logout } = useAuthStore()

  // Guard: only escorts
  useEffect(() => {
    if (!isAuthenticated) { router.replace('/auth/login');   return }
    if (user?.role !== 'escort' && user?.role !== 'admin') {
      router.replace('/')
    }
  }, [isAuthenticated, user])

  if (!isAuthenticated || !user) return null

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href)

  return (
    <div className="min-h-dvh flex">

      {/* ── Sidebar (desktop) ───────────────────────── */}
      <aside className="hidden md:flex flex-col w-60 flex-shrink-0
                        border-r border-border-subtle bg-bg-surface
                        fixed left-0 top-0 bottom-0 z-40">

        {/* Logo */}
        <div className="px-6 py-5 border-b border-border-subtle">
          <Link href="/" className="font-display text-2xl font-bold text-primary">
            CASUAL
          </Link>
          <p className="text-xs text-text-muted mt-0.5">Panel de escort</p>
        </div>

        {/* User pill */}
        <div className="mx-4 mt-4 p-3 rounded-xl bg-bg-elevated flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-dim border border-primary/30
                          flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-primary">
              {user.full_name?.[0]?.toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{user.full_name}</p>
            <p className="text-xs text-text-muted truncate">{user.email}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
          {NAV.map(({ href, icon: Icon, label, exact }) => {
            const active = isActive(href, exact)
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200',
                  active
                    ? 'bg-primary-dim text-primary font-medium'
                    : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated'
                )}
              >
                <Icon size={16} />
                {label}
                {active && <ChevronRight size={14} className="ml-auto" />}
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="px-3 pb-5">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm
                       text-text-muted hover:text-error hover:bg-bg-elevated transition-all duration-200"
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Mobile top bar ───────────────────────────── */}
      <div className="md:hidden fixed top-0 inset-x-0 z-50 h-14
                      border-b border-border-subtle bg-bg-surface/90 backdrop-blur-xl
                      flex items-center justify-between px-4">
        <Link href="/" className="font-display text-xl font-bold text-primary">CASUAL</Link>
        <span className="text-xs text-text-muted">Panel escort</span>
      </div>

      {/* ── Mobile bottom nav ────────────────────────── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 h-16
                      border-t border-border-subtle bg-bg-base/90 backdrop-blur-xl
                      flex items-center justify-around px-2">
        {NAV.filter(n => !n.href.includes('/new')).map(({ href, icon: Icon, label, exact }) => {
          const active = isActive(href, exact)
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex flex-col items-center gap-1 px-2 py-2 rounded-xl transition-all duration-200',
                active ? 'text-primary' : 'text-text-muted'
              )}
            >
              <Icon size={19} strokeWidth={active ? 2.5 : 1.75} />
              <span className="text-[9px] font-medium leading-none">{label.split(' ')[0]}</span>
            </Link>
          )
        })}
        <button
          onClick={logout}
          className="flex flex-col items-center gap-1 px-2 py-2 text-text-muted"
        >
          <LogOut size={19} strokeWidth={1.75} />
          <span className="text-[9px] font-medium">Salir</span>
        </button>
      </nav>

      {/* ── Main content ────────────────────────────── */}
      <main className="flex-1 md:ml-60 pt-14 md:pt-0 pb-20 md:pb-0 min-h-dvh">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0  }}
          transition={{ duration: 0.3, ease: [0.16,1,0.3,1] }}
          className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto"
        >
          {children}
        </motion.div>
      </main>
    </div>
  )
}
