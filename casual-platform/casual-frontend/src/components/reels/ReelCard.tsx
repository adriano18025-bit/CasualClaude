'use client'

import {
  useRef, useEffect, useState, useCallback
} from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Volume2, VolumeX, Share2,
  BadgeCheck, MapPin, ChevronRight
} from 'lucide-react'
import { clsx } from 'clsx'
import { Reel, reelsService } from '@/lib/services/reels.service'

interface ReelCardProps {
  reel:      Reel
  isActive:  boolean          // true when this reel is centered in viewport
  onNext?:   () => void
}

const WA_ICON = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
)

const TG_ICON = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
  </svg>
)

export default function ReelCard ({ reel, isActive, onNext }: ReelCardProps) {
  const videoRef   = useRef<HTMLVideoElement>(null)
  const [muted,    setMuted]    = useState(true)
  const [paused,   setPaused]   = useState(false)
  const [progress, setProgress] = useState(0)
  const [shared,   setShared]   = useState(false)
  const viewRegistered = useRef(false)

  // ── Autoplay / pause based on visibility ──────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (isActive) {
      video.currentTime = 0
      video.play().catch(() => {})
      setPaused(false)

      // Register view once per activation
      if (!viewRegistered.current) {
        viewRegistered.current = true
        reelsService.registerView(reel.id)
      }
    } else {
      video.pause()
      video.currentTime = 0
      viewRegistered.current = false
    }
  }, [isActive, reel.id])

  // ── Progress bar ──────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const onTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100)
      }
    }
    video.addEventListener('timeupdate', onTimeUpdate)
    return () => video.removeEventListener('timeupdate', onTimeUpdate)
  }, [])

  // ── Tap to play/pause ─────────────────────────────────────
  const handleTap = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) { video.play(); setPaused(false) }
    else              { video.pause(); setPaused(true) }
  }, [])

  // ── Mute toggle ───────────────────────────────────────────
  const handleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }

  // ── Share ─────────────────────────────────────────────────
  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation()
    const url = `${window.location.origin}/profiles/${reel.profile_id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: reel.stage_name, url })
      } else {
        await navigator.clipboard.writeText(url)
        setShared(true)
        setTimeout(() => setShared(false), 2000)
      }
    } catch {}
  }

  // ── Contact ───────────────────────────────────────────────
  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!reel.whatsapp) return
    const msg = encodeURIComponent(`Hola ${reel.stage_name}, te vi en CASUAL 💫`)
    window.open(`https://wa.me/${reel.whatsapp.replace(/\D/g,'')}?text=${msg}`, '_blank')
  }

  const handleTelegram = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!reel.telegram) return
    window.open(`https://t.me/${reel.telegram.replace('@','')}`, '_blank')
  }

  const location = [reel.city, reel.district].filter(Boolean).join(' / ')

  return (
    <div
      className="relative w-full h-[100dvh] flex-shrink-0 overflow-hidden bg-black"
      onClick={handleTap}
    >
      {/* ── Video ──────────────────────────────────────────── */}
      <video
        ref={videoRef}
        src={reel.video_url}
        poster={reel.thumbnail_url || undefined}
        loop
        muted={muted}
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* ── Gradient overlays ─────────────────────────────── */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

      {/* ── Pause indicator ───────────────────────────────── */}
      <AnimatePresence>
        {paused && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1   }}
            exit={{    opacity: 0, scale: 1.2  }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <rect x="6" y="4" width="4" height="16" rx="1"/>
                <rect x="14" y="4" width="4" height="16" rx="1"/>
              </svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Right action bar ──────────────────────────────── */}
      <div
        className="absolute right-3 bottom-32 flex flex-col items-center gap-5"
        onClick={e => e.stopPropagation()}
      >
        {/* Mute */}
        <ActionBtn onClick={handleMute} label={muted ? 'Activar sonido' : 'Silenciar'}>
          {muted
            ? <VolumeX  size={22} className="text-white" />
            : <Volume2  size={22} className="text-white" />
          }
        </ActionBtn>

        {/* Share */}
        <ActionBtn onClick={handleShare} label="Compartir">
          <Share2 size={22} className="text-white" />
          <AnimatePresence>
            {shared && (
              <motion.span
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0  }}
                exit={{    opacity: 0         }}
                className="absolute -left-16 text-xs text-white bg-black/70 px-2 py-1 rounded-lg whitespace-nowrap"
              >
                ¡Copiado!
              </motion.span>
            )}
          </AnimatePresence>
        </ActionBtn>

        {/* WhatsApp */}
        {reel.whatsapp && (
          <ActionBtn onClick={handleWhatsApp} label="WhatsApp" color="bg-[#25D366]/20 border-[#25D366]/40">
            <WA_ICON />
          </ActionBtn>
        )}

        {/* Telegram */}
        {reel.telegram && (
          <ActionBtn onClick={handleTelegram} label="Telegram" color="bg-[#229ED9]/20 border-[#229ED9]/40">
            <TG_ICON />
          </ActionBtn>
        )}
      </div>

      {/* ── Bottom info ───────────────────────────────────── */}
      <div
        className="absolute bottom-0 left-0 right-0 px-4 pb-6 pt-16"
        onClick={e => e.stopPropagation()}
      >
        {/* Profile link */}
        <Link
          href={`/profiles/${reel.profile_id}`}
          className="inline-flex items-center gap-2 mb-2 group"
        >
          <div className="w-9 h-9 rounded-full bg-primary-dim border-2 border-primary/40 overflow-hidden flex-shrink-0">
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-xs font-bold text-primary">
                {reel.stage_name?.[0]?.toUpperCase()}
              </span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-white">{reel.stage_name}</span>
              {reel.is_verified && (
                <BadgeCheck size={14} className="text-primary flex-shrink-0" />
              )}
            </div>
            {location && (
              <div className="flex items-center gap-1 mt-0.5">
                <MapPin size={10} className="text-white/60" />
                <span className="text-xs text-white/60">{location}</span>
              </div>
            )}
          </div>
          <ChevronRight size={14} className="text-white/50 ml-1 group-hover:text-white/80 transition-colors" />
        </Link>

        {/* Caption */}
        {reel.caption && (
          <p className="text-sm text-white/90 leading-relaxed line-clamp-2 mb-2 max-w-xs">
            {reel.caption}
          </p>
        )}

        {/* Stats row */}
        <div className="flex items-center gap-4 text-xs text-white/50">
          <span>{reel.views_count.toLocaleString()} vistas</span>
          <span>·</span>
          <span>{reel.likes_count.toLocaleString()} likes</span>
        </div>
      </div>

      {/* ── Progress bar ──────────────────────────────────── */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/20">
        <div
          className="h-full bg-primary transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

// Small helper
function ActionBtn ({
  onClick, label, children, color
}: {
  onClick:  (e: React.MouseEvent) => void
  label:    string
  children: React.ReactNode
  color?:   string
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={onClick}
      aria-label={label}
      className={clsx(
        'relative w-11 h-11 rounded-full flex items-center justify-center',
        'border backdrop-blur-sm transition-colors',
        color || 'bg-white/10 border-white/20 hover:bg-white/20'
      )}
    >
      {children}
    </motion.button>
  )
}
