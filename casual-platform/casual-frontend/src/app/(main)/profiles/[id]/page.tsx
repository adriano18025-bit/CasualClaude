'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  MapPin, Star, BadgeCheck, ChevronLeft,
  Eye, Clock, Globe, Ruler, Weight
} from 'lucide-react'
import toast from 'react-hot-toast'
import { profilesService, Profile } from '@/lib/services/posts.service'

const FLAG: Record<string, string> = {
  peruana: '🇵🇪', colombiana: '🇨🇴', venezolana: '🇻🇪',
  argentina: '🇦🇷', brasileña: '🇧🇷', chilena: '🇨🇱', mexicana: '🇲🇽',
}

function getFlag(nationality?: string | null) {
  if (!nationality) return ''
  return FLAG[nationality.toLowerCase()] || '🌎'
}

const LANG_NAMES: Record<string, string> = {
  es: 'Español', en: 'Inglés', pt: 'Portugués',
  fr: 'Francés', it: 'Italiano', de: 'Alemán',
}

export default function ProfilePage() {
  const { id }   = useParams<{ id: string }>()
  const router   = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeImg, setActiveImg] = useState(0)

  useEffect(() => {
    profilesService.get(id)
      .then(setProfile)
      .catch(() => toast.error('Perfil no encontrado'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <ProfileSkeleton />
  if (!profile) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <p className="text-text-secondary">Perfil no disponible</p>
      <button onClick={() => router.back()} className="text-primary text-sm">Volver</button>
    </div>
  )

  const photos = profile.media?.filter(m => m.type === 'photo') || []
  const location = [profile.city, profile.district].filter(Boolean).join(' / ')
  const lastSeen = new Date(profile.last_seen)
  const minutesAgo = Math.floor((Date.now() - lastSeen.getTime()) / 60000)
  const isOnline = minutesAgo < 30

  const handleContact = (type: 'whatsapp' | 'telegram') => {
    if (type === 'whatsapp' && profile.whatsapp) {
      const msg = encodeURIComponent(`Hola ${profile.stage_name}, te contacto desde CASUAL 💫`)
      window.open(`https://wa.me/${profile.whatsapp.replace(/\D/g,'')}?text=${msg}`, '_blank')
    }
    if (type === 'telegram' && profile.telegram) {
      window.open(`https://t.me/${profile.telegram.replace('@','')}`, '_blank')
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-8">

      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary
                   transition-colors mb-5"
      >
        <ChevronLeft size={16} /> Perfil
      </button>

      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-6 lg:gap-8">

        {/* ── Left column ─────────────────────────────── */}
        <div className="flex flex-col gap-4">
          {/* Main photo */}
          <motion.div
            key={activeImg}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-bg-surface"
          >
            {photos[activeImg]?.url ? (
              <Image src={photos[activeImg].url} alt={profile.stage_name} fill className="object-cover" priority />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-6xl opacity-10">💫</span>
              </div>
            )}

            {/* Online indicator */}
            <div className="absolute top-3 left-3 flex items-center gap-1.5
                            bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full">
              <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-success' : 'bg-text-muted'}`} />
              <span className="text-xs text-white">
                {isOnline ? 'En línea' : minutesAgo < 1440
                  ? `Hace ${Math.floor(minutesAgo/60)}h`
                  : `Hace ${Math.floor(minutesAgo/1440)}d`}
              </span>
            </div>
          </motion.div>

          {/* Thumbnails */}
          {photos.length > 1 && (
            <div className="grid grid-cols-4 gap-1.5">
              {photos.slice(0, 8).map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setActiveImg(i)}
                  className={`relative aspect-square rounded-lg overflow-hidden transition-all
                    ${i === activeImg ? 'ring-2 ring-primary' : 'opacity-60 hover:opacity-100'}`}
                >
                  <Image src={p.thumbnail_url || p.url} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Contact — desktop */}
          <div className="hidden md:flex flex-col gap-2.5">
            <ContactButtons profile={profile} onContact={handleContact} />
          </div>
        </div>

        {/* ── Right column ─────────────────────────────── */}
        <div className="flex flex-col gap-5">

          {/* Name + badges */}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl font-bold text-text-primary">
                {profile.stage_name}
              </h1>
              {profile.nationality && (
                <span className="text-xl">{getFlag(profile.nationality)}</span>
              )}
              {profile.is_verified && (
                <BadgeCheck size={20} className="text-primary" />
              )}
            </div>

            <div className="flex items-center gap-4 mt-2 flex-wrap">
              <span className="text-text-secondary text-sm">{profile.age} años</span>
              {profile.nationality && (
                <span className="text-text-muted text-sm">{profile.nationality}</span>
              )}
              {location && (
                <div className="flex items-center gap-1 text-text-muted text-sm">
                  <MapPin size={13} className="text-primary" />
                  {location}
                </div>
              )}
            </div>

            {/* Stats row */}
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              {profile.rating_avg > 0 && (
                <div className="flex items-center gap-1.5">
                  <Star size={14} className="text-primary" fill="#FF1A5E" />
                  <span className="text-sm font-medium">{profile.rating_avg.toFixed(1)}</span>
                  <span className="text-xs text-text-muted">({profile.reviews_count} reseñas)</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-text-muted">
                <Eye size={13} />
                <span className="text-xs">{profile.views_count.toLocaleString()} vistas</span>
              </div>
            </div>
          </div>

          {/* Categories */}
          {profile.categories?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {profile.categories.map(cat => (
                <span key={cat} className="px-3 py-1 rounded-full text-xs font-medium capitalize
                                           bg-primary-dim text-primary border border-primary/20">
                  {cat}
                </span>
              ))}
            </div>
          )}

          {/* Bio */}
          {profile.bio && (
            <div>
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
                Sobre mí
              </h2>
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                {profile.bio}
              </p>
            </div>
          )}

          {/* Physical details */}
          {(profile.height_cm || profile.weight_kg || profile.eye_color || profile.hair_color || profile.body_type) && (
            <div>
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                Características
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {profile.height_cm && <DetailPill icon={<Ruler size={13}/>} label="Altura" value={`${profile.height_cm} cm`} />}
                {profile.weight_kg && <DetailPill icon={<Weight size={13}/>} label="Peso" value={`${profile.weight_kg} kg`} />}
                {profile.eye_color && <DetailPill label="Ojos" value={profile.eye_color} />}
                {profile.hair_color && <DetailPill label="Cabello" value={profile.hair_color} />}
                {profile.body_type && <DetailPill label="Complexión" value={profile.body_type} />}
              </div>
            </div>
          )}

          {/* Languages */}
          {profile.languages?.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
                Idiomas
              </h2>
              <div className="flex flex-wrap gap-2">
                {profile.languages.map(lang => (
                  <span key={lang} className="flex items-center gap-1.5 px-3 py-1 rounded-full
                                               text-xs bg-bg-surface border border-border-subtle text-text-secondary">
                    <Globe size={11} />
                    {LANG_NAMES[lang] || lang.toUpperCase()}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          {profile.recent_reviews?.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                Reseñas recientes
              </h2>
              <div className="flex flex-col gap-3">
                {profile.recent_reviews.map((r, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-bg-surface border border-border-subtle">
                    <div className="flex items-center gap-1 mb-1.5">
                      {Array.from({ length: 5 }).map((_, si) => (
                        <Star key={si} size={12}
                          className={si < r.rating ? 'text-primary' : 'text-text-muted'}
                          fill={si < r.rating ? '#FF1A5E' : 'none'}
                        />
                      ))}
                    </div>
                    {r.comment && (
                      <p className="text-sm text-text-secondary leading-relaxed">{r.comment}</p>
                    )}
                    <p className="text-xs text-text-muted mt-1.5">
                      {new Date(r.created_at).toLocaleDateString('es-PE', { day:'numeric', month:'long', year:'numeric' })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contact — mobile */}
          <div className="md:hidden flex flex-col gap-2.5 pt-2">
            <ContactButtons profile={profile} onContact={handleContact} />
          </div>
        </div>
      </div>
    </div>
  )
}

function DetailPill({ icon, label, value }: { icon?: React.ReactNode, label: string, value: string }) {
  return (
    <div className="flex flex-col gap-0.5 p-3 rounded-xl bg-bg-surface border border-border-subtle">
      <span className="text-[10px] text-text-muted uppercase tracking-wide flex items-center gap-1">
        {icon}{label}
      </span>
      <span className="text-sm text-text-primary font-medium capitalize">{value}</span>
    </div>
  )
}

function ContactButtons({ profile, onContact }: { profile: Profile, onContact: (t: 'whatsapp'|'telegram') => void }) {
  return (
    <>
      {profile.whatsapp && (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => onContact('whatsapp')}
          className="flex items-center justify-center gap-3 w-full py-3.5 rounded-xl
                     bg-[#25D366] hover:bg-[#20BD5C] text-white font-semibold text-sm
                     transition-colors duration-200"
        >
          WhatsApp
        </motion.button>
      )}
      {profile.telegram && (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => onContact('telegram')}
          className="flex items-center justify-center gap-3 w-full py-3.5 rounded-xl
                     bg-[#229ED9] hover:bg-[#1A8FC4] text-white font-semibold text-sm
                     transition-colors duration-200"
        >
          Telegram
        </motion.button>
      )}
    </>
  )
}

function ProfileSkeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 animate-pulse">
      <div className="h-5 w-20 bg-bg-elevated rounded mb-5" />
      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-6">
        <div className="aspect-[3/4] bg-bg-elevated rounded-2xl" />
        <div className="flex flex-col gap-4">
          <div className="h-8 bg-bg-elevated rounded w-1/2" />
          <div className="h-4 bg-bg-elevated rounded w-1/3" />
          <div className="h-32 bg-bg-elevated rounded" />
        </div>
      </div>
    </div>
  )
}
