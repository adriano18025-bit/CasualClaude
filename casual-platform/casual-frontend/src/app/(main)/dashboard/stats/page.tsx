'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, MousePointerClick, TrendingUp, FileText, Zap } from 'lucide-react'
import { dashboardService, StatsData, MyPost } from '@/lib/services/dashboard.service'

export default function StatsPage() {
  const [stats,   setStats]   = useState<StatsData | null>(null)
  const [posts,   setPosts]   = useState<MyPost[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      dashboardService.getStats(),
      dashboardService.getMyPosts().catch(() => []),
    ]).then(([s, p]) => {
      setStats(s)
      setPosts(p)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex flex-col gap-6 animate-pulse">
      <div className="h-8 bg-bg-elevated rounded w-1/3" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array(4).fill(0).map((_, i) => <div key={i} className="h-24 bg-bg-elevated rounded-2xl" />)}
      </div>
      <div className="h-48 bg-bg-elevated rounded-2xl" />
    </div>
  )

  if (!stats) return null

  const topPosts = [...posts]
    .sort((a, b) => b.views_count - a.views_count)
    .slice(0, 5)

  const maxViews = Math.max(...posts.map(p => p.views_count), 1)

  return (
    <div className="flex flex-col gap-6">

      <div>
        <h1 className="font-display text-2xl font-bold text-text-primary">Estadísticas</h1>
        <p className="text-sm text-text-secondary mt-0.5">Rendimiento de tus anuncios</p>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Vistas totales',   value: stats.total_views.toLocaleString(),  icon: Eye,               color: 'text-blue-400',  bg: 'bg-blue-400/10'  },
          { label: 'Clics de contacto',value: stats.total_clicks.toLocaleString(), icon: MousePointerClick, color: 'text-primary',   bg: 'bg-primary/10'   },
          { label: 'Anuncios activos', value: stats.posts_active,                  icon: FileText,          color: 'text-success',   bg: 'bg-success/10'   },
          { label: 'Tasa conversión',  value: `${stats.conversion_rate}%`,         icon: TrendingUp,        color: 'text-warning',   bg: 'bg-warning/10'   },
        ].map(({ label, value, icon: Icon, color, bg }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0  }}
            transition={{ delay: i * 0.07, duration: 0.35 }}
            className="card-surface p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted leading-tight">{label}</span>
              <div className={`w-7 h-7 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon size={14} className={color} />
              </div>
            </div>
            <p className="font-display text-2xl font-bold text-text-primary">{value}</p>
          </motion.div>
        ))}
      </div>

      {/* Top posts by views */}
      {topPosts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0  }}
          transition={{ delay: 0.3 }}
          className="card-surface p-5"
        >
          <h2 className="text-sm font-semibold text-text-primary mb-5">
            Rendimiento por anuncio
          </h2>
          <div className="flex flex-col gap-4">
            {topPosts.map((post, i) => {
              const viewPct  = Math.round((post.views_count  / maxViews) * 100)
              const clickPct = post.views_count > 0
                ? Math.round((post.contact_clicks / post.views_count) * 100)
                : 0

              return (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0   }}
                  transition={{ delay: 0.35 + i * 0.06 }}
                  className="flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-text-muted w-4 flex-shrink-0">#{i+1}</span>
                      <div className="w-8 h-8 rounded-lg bg-bg-elevated overflow-hidden flex-shrink-0">
                        {post.cover_url
                          ? <img src={post.cover_url} alt="" className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center text-sm opacity-20">💫</div>
                        }
                      </div>
                      <p className="text-sm text-text-primary truncate font-medium">{post.title}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 text-xs text-text-muted">
                      <span className="flex items-center gap-1">
                        <Eye size={11}/>{post.views_count}
                      </span>
                      <span className="flex items-center gap-1">
                        <MousePointerClick size={11}/>{post.contact_clicks}
                      </span>
                    </div>
                  </div>

                  {/* Bar */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-bg-elevated rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${viewPct}%` }}
                        transition={{ delay: 0.5 + i * 0.06, duration: 0.6, ease: [0.16,1,0.3,1] }}
                        className="h-full bg-blue-400/70 rounded-full"
                      />
                    </div>
                    <span className="text-[10px] text-text-muted w-8 text-right">{clickPct}%</span>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0  }}
        transition={{ delay: 0.45 }}
        className="card-surface p-5"
      >
        <h2 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
          <Zap size={15} className="text-warning" />
          Consejos para más visibilidad
        </h2>
        <div className="flex flex-col gap-3">
          {[
            'Agrega al menos 5 fotos de buena calidad para destacar',
            'Usa el boost (S/. 10) para aparecer primero en el feed',
            'Actualiza tu bio con palabras clave que los clientes buscan',
            'Responde rápido al primer mensaje — mejora tu reputación',
          ].map((tip, i) => (
            <div key={i} className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-warning/20 text-warning text-[10px]
                               font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                {i + 1}
              </span>
              <p className="text-sm text-text-secondary leading-relaxed">{tip}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
