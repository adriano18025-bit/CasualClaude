'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Eye, MousePointerClick, FileText, Zap,
  CreditCard, PlusCircle, ArrowRight, AlertCircle
} from 'lucide-react'
import { dashboardService, MyProfile, MyPost } from '@/lib/services/dashboard.service'

const card = {
  hidden: { opacity: 0, y: 16 },
  show:   (i: number) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.07, ease: [0.16,1,0.3,1] }
  }),
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [posts,   setPosts]   = useState<MyPost[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      dashboardService.getMyProfile().catch(() => null),
      dashboardService.getMyPosts().catch(() => []),
    ]).then(([p, po]) => {
      setProfile(p)
      setPosts(po)
    }).finally(() => setLoading(false))
  }, [])

  const totalViews  = posts.reduce((s, p) => s + p.views_count, 0)
  const totalClicks = posts.reduce((s, p) => s + p.contact_clicks, 0)
  const activePosts = posts.filter(p => p.status === 'active').length
  const conversion  = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : '0'

  const membershipOk = profile?.has_active_membership
  const daysLeft = profile?.membership_expires_at
    ? Math.max(0, Math.ceil((new Date(profile.membership_expires_at).getTime() - Date.now()) / 86400000))
    : 0

  if (loading) return <DashboardSkeleton />

  return (
    <div className="flex flex-col gap-6">

      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-text-primary">
          Bienvenida{profile?.stage_name ? `, ${profile.stage_name}` : ''} 👋
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Aquí tienes un resumen de tu actividad
        </p>
      </div>

      {/* Membership alert */}
      {!membershipOk && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-start gap-3 p-4 rounded-xl
                     bg-primary-dim border border-primary/30"
        >
          <AlertCircle size={18} className="text-primary flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary">Sin membresía activa</p>
            <p className="text-xs text-text-secondary mt-0.5">
              Necesitas una membresía para publicar anuncios (S/. 40 / 30 días)
            </p>
          </div>
          <Link
            href="/dashboard/membership"
            className="flex-shrink-0 text-xs font-semibold text-primary hover:underline"
          >
            Activar →
          </Link>
        </motion.div>
      )}

      {/* Membership active - days left */}
      {membershipOk && daysLeft <= 7 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-3 p-4 rounded-xl
                     bg-warning/10 border border-warning/30"
        >
          <AlertCircle size={18} className="text-warning flex-shrink-0" />
          <p className="text-sm text-text-secondary flex-1">
            Tu membresía vence en <span className="text-warning font-semibold">{daysLeft} días</span>
          </p>
          <Link href="/dashboard/membership" className="text-xs text-warning font-semibold hover:underline">
            Renovar →
          </Link>
        </motion.div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Vistas totales',   value: totalViews.toLocaleString(),  icon: Eye,               color: 'text-blue-400'  },
          { label: 'Clics contacto',   value: totalClicks.toLocaleString(), icon: MousePointerClick, color: 'text-primary'   },
          { label: 'Anuncios activos', value: activePosts,                  icon: FileText,          color: 'text-success'   },
          { label: 'Conversión',       value: `${conversion}%`,             icon: Zap,               color: 'text-warning'   },
        ].map(({ label, value, icon: Icon, color }, i) => (
          <motion.div
            key={label}
            custom={i}
            variants={card}
            initial="hidden"
            animate="show"
            className="card-surface p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">{label}</span>
              <Icon size={15} className={color} />
            </div>
            <p className="font-display text-2xl font-bold text-text-primary">{value}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <QuickAction
          href="/dashboard/posts/new"
          icon={<PlusCircle size={20} className="text-primary" />}
          title="Nuevo anuncio"
          desc="Publica un nuevo anuncio"
          index={0}
        />
        <QuickAction
          href="/dashboard/profile"
          icon={<Eye size={20} className="text-blue-400" />}
          title="Editar perfil"
          desc="Actualiza tu información"
          index={1}
        />
        <QuickAction
          href="/dashboard/membership"
          icon={<CreditCard size={20} className="text-warning" />}
          title={membershipOk ? `Membresía activa (${daysLeft}d)` : 'Activar membresía'}
          desc={membershipOk ? 'Renueva o gestiona tu plan' : 'S/. 40 por 30 días'}
          index={2}
        />
      </div>

      {/* Recent posts */}
      {posts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="card-surface p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-text-primary text-sm">Anuncios recientes</h2>
            <Link href="/dashboard/posts" className="text-xs text-primary hover:underline flex items-center gap-1">
              Ver todos <ArrowRight size={12} />
            </Link>
          </div>
          <div className="flex flex-col divide-y divide-border-subtle">
            {posts.slice(0, 4).map(post => (
              <div key={post.id} className="py-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-bg-elevated overflow-hidden flex-shrink-0">
                  {post.cover_url
                    ? <img src={post.cover_url} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-lg opacity-30">💫</div>
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary truncate font-medium">{post.title}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-text-muted flex items-center gap-1">
                      <Eye size={11} /> {post.views_count}
                    </span>
                    <span className="text-xs text-text-muted flex items-center gap-1">
                      <MousePointerClick size={11} /> {post.contact_clicks}
                    </span>
                  </div>
                </div>
                <StatusBadge status={post.status} />
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}

function QuickAction({ href, icon, title, desc, index }: {
  href: string; icon: React.ReactNode; title: string; desc: string; index: number
}) {
  return (
    <motion.div custom={index} variants={card} initial="hidden" animate="show">
      <Link
        href={href}
        className="flex items-center gap-4 p-4 card-surface rounded-2xl
                   hover:border-border-medium hover:-translate-y-0.5
                   transition-all duration-200 group"
      >
        <div className="w-10 h-10 rounded-xl bg-bg-elevated flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-text-primary truncate">{title}</p>
          <p className="text-xs text-text-muted truncate">{desc}</p>
        </div>
        <ArrowRight size={15} className="text-text-muted group-hover:text-text-primary flex-shrink-0 transition-colors" />
      </Link>
    </motion.div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:  'bg-success/15 text-success',
    paused:  'bg-warning/15 text-warning',
    expired: 'bg-text-muted/15 text-text-muted',
    banned:  'bg-error/15 text-error',
    draft:   'bg-text-muted/15 text-text-muted',
  }
  const labels: Record<string, string> = {
    active: 'Activo', paused: 'Pausado', expired: 'Expirado',
    banned: 'Suspendido', draft: 'Borrador',
  }
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${map[status] || ''}`}>
      {labels[status] || status}
    </span>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      <div className="h-8 bg-bg-elevated rounded w-1/3" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array(4).fill(0).map((_, i) => <div key={i} className="h-24 bg-bg-elevated rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {Array(3).fill(0).map((_, i) => <div key={i} className="h-20 bg-bg-elevated rounded-2xl" />)}
      </div>
    </div>
  )
}
