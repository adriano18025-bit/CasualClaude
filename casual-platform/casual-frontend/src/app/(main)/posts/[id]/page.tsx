'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  MapPin, Star, BadgeCheck, ChevronLeft,
  MessageCircle, Send, Eye, Heart
} from 'lucide-react'
import toast from 'react-hot-toast'
import { postsService, Post } from '@/lib/services/posts.service'

const WHATSAPP_ICON = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
)

const TELEGRAM_ICON = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
  </svg>
)

export default function PostDetailPage() {
  const { id }   = useParams<{ id: string }>()
  const router   = useRouter()
  const [post,    setPost]    = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeImg, setActiveImg] = useState(0)
  const [liked, setLiked]    = useState(false)

  useEffect(() => {
    postsService.get(id)
      .then(setPost)
      .catch(() => toast.error('Anuncio no encontrado'))
      .finally(() => setLoading(false))
  }, [id])

  const handleContact = (type: 'whatsapp' | 'telegram') => {
    if (!post) return
    postsService.registerContactClick(post.id)

    if (type === 'whatsapp' && post.whatsapp) {
      const msg = encodeURIComponent(`Hola ${post.stage_name}, te contacto desde CASUAL 💫`)
      window.open(`https://wa.me/${post.whatsapp.replace(/\D/g,'')}?text=${msg}`, '_blank')
    }
    if (type === 'telegram' && post.telegram) {
      window.open(`https://t.me/${post.telegram.replace('@','')}`, '_blank')
    }
  }

  const media = post?.media || []
  const location = [post?.city, post?.district].filter(Boolean).join(' / ')

  if (loading) return <PostDetailSkeleton />

  if (!post) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <p className="text-text-secondary">Anuncio no disponible</p>
      <button onClick={() => router.back()} className="text-primary text-sm">Volver</button>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-8">

      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary
                   transition-colors mb-5"
      >
        <ChevronLeft size={16} /> Volver
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10">

        {/* ── Left: Media gallery ─────────────────────── */}
        <div className="flex flex-col gap-3">
          {/* Main image */}
          <motion.div
            key={activeImg}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-bg-surface"
          >
            {media[activeImg]?.url ? (
              <Image
                src={media[activeImg].url}
                alt={post.stage_name}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-6xl opacity-10">💫</span>
              </div>
            )}
          </motion.div>

          {/* Thumbnails */}
          {media.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {media.map((m, i) => (
                <button
                  key={m.id}
                  onClick={() => setActiveImg(i)}
                  className={`relative flex-shrink-0 w-16 h-20 rounded-xl overflow-hidden
                              transition-all duration-200
                              ${i === activeImg ? 'ring-2 ring-primary' : 'opacity-60 hover:opacity-100'}`}
                >
                  <Image
                    src={m.thumbnail_url || m.url}
                    alt=""
                    fill
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Right: Info ──────────────────────────────── */}
        <div className="flex flex-col gap-5">

          {/* Header */}
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="font-display text-2xl font-bold text-text-primary">
                    {post.stage_name}
                  </h1>
                  {post.is_verified && (
                    <BadgeCheck size={20} className="text-primary flex-shrink-0" />
                  )}
                </div>
                <p className="text-text-secondary text-sm">{post.age} años</p>
              </div>

              {/* Like */}
              <button
                onClick={() => setLiked(!liked)}
                className="w-10 h-10 rounded-xl bg-bg-surface border border-border-subtle
                           flex items-center justify-center transition-all duration-200
                           hover:border-primary/40"
              >
                <Heart
                  size={18}
                  className={liked ? 'text-primary fill-primary' : 'text-text-muted'}
                />
              </button>
            </div>

            {/* Location */}
            {location && (
              <div className="flex items-center gap-1.5 mt-2 text-sm text-text-muted">
                <MapPin size={14} className="text-primary" />
                {location}
              </div>
            )}

            {/* Stats */}
            <div className="flex items-center gap-4 mt-3">
              {post.rating_avg > 0 && (
                <div className="flex items-center gap-1.5">
                  <Star size={14} className="text-primary" fill="#FF1A5E" />
                  <span className="text-sm font-medium text-text-primary">
                    {post.rating_avg.toFixed(1)}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-text-muted">
                <Eye size={14} />
                <span className="text-xs">{post.views_count} vistas</span>
              </div>
            </div>
          </div>

          {/* Category */}
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-medium
                             bg-primary-dim text-primary border border-primary/20 capitalize">
              {post.category}
            </span>
            {post.tags?.map(tag => (
              <span key={tag} className="px-3 py-1 rounded-full text-xs
                                         bg-bg-surface border border-border-subtle text-text-muted capitalize">
                {tag}
              </span>
            ))}
          </div>

          {/* Description */}
          <div>
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
              Descripción
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
              {post.description}
            </p>
          </div>

          {/* Contact buttons */}
          <div className="flex flex-col gap-3 pt-2">
            {post.whatsapp && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => handleContact('whatsapp')}
                className="flex items-center justify-center gap-3 w-full py-3.5 rounded-xl
                           bg-[#25D366] hover:bg-[#20BD5C] text-white font-semibold text-sm
                           transition-colors duration-200"
              >
                <WHATSAPP_ICON />
                Contactar por WhatsApp
              </motion.button>
            )}

            {post.telegram && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => handleContact('telegram')}
                className="flex items-center justify-center gap-3 w-full py-3.5 rounded-xl
                           bg-[#229ED9] hover:bg-[#1A8FC4] text-white font-semibold text-sm
                           transition-colors duration-200"
              >
                <TELEGRAM_ICON />
                Contactar por Telegram
              </motion.button>
            )}
          </div>

          {/* View full profile */}
          <Link
            href={`/profiles/${post.profile_id}`}
            className="flex items-center justify-center gap-2 py-3 rounded-xl
                       border border-border-medium text-text-secondary text-sm font-medium
                       hover:border-border-strong hover:text-text-primary transition-all duration-200"
          >
            Ver perfil completo
          </Link>
        </div>
      </div>
    </div>
  )
}

function PostDetailSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 animate-pulse">
      <div className="h-5 w-20 bg-bg-elevated rounded mb-5" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="aspect-[3/4] bg-bg-elevated rounded-2xl" />
        <div className="flex flex-col gap-4">
          <div className="h-8 bg-bg-elevated rounded w-2/3" />
          <div className="h-4 bg-bg-elevated rounded w-1/3" />
          <div className="h-24 bg-bg-elevated rounded" />
          <div className="h-12 bg-bg-elevated rounded-xl" />
          <div className="h-12 bg-bg-elevated rounded-xl" />
        </div>
      </div>
    </div>
  )
}
