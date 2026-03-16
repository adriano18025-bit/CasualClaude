'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CreditCard, CheckCircle2, Clock, Zap,
  Shield, RefreshCw, FileText
} from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '@/components/ui/Button'
import { dashboardService, MyProfile } from '@/lib/services/dashboard.service'

const MEMBERSHIP_PERKS = [
  { icon: FileText, text: 'Anuncios ilimitados activos' },
  { icon: Clock,    text: 'Anuncios visibles por 30 días' },
  { icon: Shield,   text: 'Perfil verificado visible' },
  { icon: Zap,      text: 'Acceso a boost por S/. 10' },
]

export default function MembershipPage() {
  const [profile,    setProfile]   = useState<MyProfile | null>(null)
  const [loading,    setLoading]   = useState(false)
  const [fetching,   setFetching]  = useState(true)

  useEffect(() => {
    dashboardService.getMyProfile()
      .then(setProfile)
      .catch(() => {})
      .finally(() => setFetching(false))
  }, [])

  const handlePay = async () => {
    setLoading(true)
    try {
      const res = await dashboardService.createMembershipPayment()
      if (res.checkout_url) {
        window.location.href = res.checkout_url
      } else {
        toast.error('No se pudo iniciar el pago')
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Error al procesar el pago')
    } finally {
      setLoading(false)
    }
  }

  const isActive  = profile?.has_active_membership
  const expiresAt = profile?.membership_expires_at
  const daysLeft  = expiresAt
    ? Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000))
    : 0

  if (fetching) return (
    <div className="max-w-lg animate-pulse flex flex-col gap-4">
      <div className="h-8 bg-bg-elevated rounded w-1/3" />
      <div className="h-64 bg-bg-elevated rounded-2xl" />
    </div>
  )

  return (
    <div className="flex flex-col gap-6 max-w-lg">

      <div>
        <h1 className="font-display text-2xl font-bold text-text-primary">Membresía</h1>
        <p className="text-sm text-text-secondary mt-0.5">
          Un único plan para publicar en CASUAL
        </p>
      </div>

      {/* Status card */}
      {isActive ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1   }}
          className="p-5 rounded-2xl bg-success/10 border border-success/30 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 size={24} className="text-success" />
          </div>
          <div>
            <p className="font-semibold text-text-primary">Membresía activa</p>
            <p className="text-sm text-text-secondary mt-0.5">
              {daysLeft > 0
                ? `Vence en ${daysLeft} días · ${new Date(expiresAt!).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })}`
                : 'Expira hoy'}
            </p>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1   }}
          className="p-5 rounded-2xl bg-primary-dim border border-primary/30 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
            <CreditCard size={24} className="text-primary" />
          </div>
          <div>
            <p className="font-semibold text-text-primary">Sin membresía activa</p>
            <p className="text-sm text-text-secondary mt-0.5">Activa tu membresía para publicar anuncios</p>
          </div>
        </motion.div>
      )}

      {/* Plan card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0  }}
        transition={{ delay: 0.1 }}
        className="card-surface p-6 flex flex-col gap-5"
      >
        {/* Price */}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Plan estándar</p>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold text-text-primary">S/. 40</span>
              <span className="text-text-muted text-sm">/ 30 días</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary-dim flex items-center justify-center">
            <CreditCard size={22} className="text-primary" />
          </div>
        </div>

        <div className="h-px bg-border-subtle" />

        {/* Perks */}
        <div className="flex flex-col gap-3">
          {MEMBERSHIP_PERKS.map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-bg-elevated flex items-center justify-center flex-shrink-0">
                <Icon size={14} className="text-primary" />
              </div>
              <span className="text-sm text-text-secondary">{text}</span>
            </div>
          ))}
        </div>

        <div className="h-px bg-border-subtle" />

        {/* Boost info */}
        <div className="p-3.5 rounded-xl bg-bg-elevated flex items-center gap-3">
          <Zap size={16} className="text-warning flex-shrink-0" />
          <p className="text-xs text-text-secondary">
            Potencia cualquier anuncio por <span className="text-warning font-semibold">S/. 10</span> y
            aparece primero en el feed durante 7 días
          </p>
        </div>

        {/* CTA */}
        <Button onClick={handlePay} loading={loading}>
          {isActive ? (
            <><RefreshCw size={15} /> Renovar membresía</>
          ) : (
            <><CreditCard size={15} /> Activar por S/. 40</>
          )}
        </Button>

        <p className="text-xs text-text-muted text-center">
          Pago seguro · Se activa inmediatamente tras la confirmación
        </p>
      </motion.div>

      {/* Boost section */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0  }}
        transition={{ delay: 0.2 }}
        className="card-surface p-5 flex flex-col gap-3"
      >
        <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
          <Zap size={16} className="text-warning" />
          Boost de anuncio
        </h2>
        <p className="text-sm text-text-secondary leading-relaxed">
          Paga <strong className="text-text-primary">S/. 10</strong> por anuncio y
          aparece en las primeras posiciones del feed durante <strong className="text-text-primary">7 días</strong>.
          Puedes activar el boost desde la sección{' '}
          <a href="/dashboard/posts" className="text-primary hover:underline">Mis anuncios</a>.
        </p>
      </motion.div>
    </div>
  )
}
