'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Eye, MousePointerClick, Pencil,
  Trash2, Pause, Play, Zap, MoreVertical, X
} from 'lucide-react'
import toast from 'react-hot-toast'
import { dashboardService, MyPost } from '@/lib/services/dashboard.service'
import { StatusBadge } from '../page'

export default function MyPostsPage() {
  const [posts,    setPosts]    = useState<MyPost[]>([])
  const [loading,  setLoading]  = useState(true)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    dashboardService.getMyPosts()
      .then(setPosts)
      .finally(() => setLoading(false))
  }, [])

  const handleToggleStatus = async (post: MyPost) => {
    const newStatus = post.status === 'active' ? 'paused' : 'active'
    try {
      await dashboardService.updatePost(post.id, { status: newStatus })
      setPosts(prev => prev.map(p => p.id === post.id ? { ...p, status: newStatus } : p))
      toast.success(newStatus === 'active' ? 'Anuncio activado' : 'Anuncio pausado')
    } catch {
      toast.error('Error al actualizar el anuncio')
    }
    setMenuOpen(null)
  }

  const handleDelete = async (id: string) => {
    setDeleting(id)
    try {
      await dashboardService.deletePost(id)
      setPosts(prev => prev.filter(p => p.id !== id))
      toast.success('Anuncio eliminado')
    } catch {
      toast.error('Error al eliminar el anuncio')
    } finally {
      setDeleting(null)
      setMenuOpen(null)
    }
  }

  const handleBoost = async (post: MyPost) => {
    try {
      const res = await dashboardService.createBoostPayment(post.id)
      if (res.checkout_url) window.location.href = res.checkout_url
    } catch {
      toast.error('Error al iniciar el pago de boost')
    }
    setMenuOpen(null)
  }

  const expiresIn = (expiresAt: string) => {
    const days = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000)
    if (days < 0)  return 'Expirado'
    if (days === 0) return 'Expira hoy'
    return `${days}d restantes`
  }

  return (
    <div className="flex flex-col gap-6">

      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">Mis anuncios</h1>
          <p className="text-sm text-text-secondary mt-0.5">
            {posts.length} anuncio{posts.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/dashboard/posts/new"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl
                     bg-gradient-to-r from-primary to-primary-hover
                     text-white text-sm font-semibold
                     hover:shadow-glow-sm transition-all duration-200"
        >
          <Plus size={16} />
          Nuevo anuncio
        </Link>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="h-24 bg-bg-elevated rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyPosts />
      ) : (
        <div className="flex flex-col gap-3">
          <AnimatePresence>
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0  }}
                exit={{    opacity: 0, x: -20 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
                className="card-surface p-4 flex items-center gap-4"
              >
                {/* Cover */}
                <div className="w-14 h-14 rounded-xl bg-bg-elevated overflow-hidden flex-shrink-0">
                  {post.cover_url
                    ? <img src={post.cover_url} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-xl opacity-20">💫</div>
                  }
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="text-sm font-semibold text-text-primary truncate">{post.title}</p>
                    <StatusBadge status={post.status} />
                  </div>
                  <div className="flex items-center gap-4 text-xs text-text-muted flex-wrap">
                    <span className="flex items-center gap-1"><Eye size={11}/>{post.views_count} vistas</span>
                    <span className="flex items-center gap-1"><MousePointerClick size={11}/>{post.contact_clicks} clics</span>
                    {post.expires_at && (
                      <span className="capitalize">{expiresIn(post.expires_at)}</span>
                    )}
                  </div>
                </div>

                {/* Actions menu */}
                <div className="relative flex-shrink-0">
                  <button
                    onClick={() => setMenuOpen(menuOpen === post.id ? null : post.id)}
                    className="w-8 h-8 rounded-lg bg-bg-elevated flex items-center justify-center
                               text-text-muted hover:text-text-primary transition-colors"
                  >
                    {menuOpen === post.id ? <X size={15}/> : <MoreVertical size={15}/>}
                  </button>

                  <AnimatePresence>
                    {menuOpen === post.id && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.92, y: -4 }}
                        animate={{ opacity: 1, scale: 1,    y: 0  }}
                        exit={{    opacity: 0, scale: 0.92, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-10 z-20 w-44
                                   bg-bg-surface border border-border-medium rounded-xl
                                   shadow-card overflow-hidden"
                      >
                        {/* Edit */}
                        <Link
                          href={`/dashboard/posts/${post.id}/edit`}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-text-secondary
                                     hover:bg-bg-elevated hover:text-text-primary transition-colors"
                          onClick={() => setMenuOpen(null)}
                        >
                          <Pencil size={14}/> Editar
                        </Link>

                        {/* Toggle status */}
                        {(post.status === 'active' || post.status === 'paused') && (
                          <button
                            onClick={() => handleToggleStatus(post)}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-text-secondary
                                       hover:bg-bg-elevated hover:text-text-primary transition-colors"
                          >
                            {post.status === 'active'
                              ? <><Pause size={14}/> Pausar</>
                              : <><Play  size={14}/> Activar</>
                            }
                          </button>
                        )}

                        {/* Boost */}
                        {post.status === 'active' && (
                          <button
                            onClick={() => handleBoost(post)}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-primary
                                       hover:bg-primary-dim transition-colors"
                          >
                            <Zap size={14}/> Boost · S/. 10
                          </button>
                        )}

                        <div className="h-px bg-border-subtle mx-3" />

                        {/* Delete */}
                        <button
                          onClick={() => handleDelete(post.id)}
                          disabled={deleting === post.id}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-error
                                     hover:bg-error/10 transition-colors disabled:opacity-40"
                        >
                          <Trash2 size={14}/>
                          {deleting === post.id ? 'Eliminando...' : 'Eliminar'}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

function EmptyPosts() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-16 h-16 rounded-2xl bg-bg-elevated flex items-center justify-center">
        <FileText size={28} className="text-text-muted" />
      </div>
      <div className="text-center">
        <p className="text-text-secondary font-medium">Sin anuncios todavía</p>
        <p className="text-xs text-text-muted mt-1">Crea tu primer anuncio para empezar</p>
      </div>
      <Link
        href="/dashboard/posts/new"
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl
                   bg-gradient-to-r from-primary to-primary-hover
                   text-white text-sm font-semibold hover:shadow-glow-sm transition-all"
      >
        <Plus size={15}/> Crear anuncio
      </Link>
    </div>
  )
}

// eslint-disable-next-line
function FileText(props: any) { return <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg> }
