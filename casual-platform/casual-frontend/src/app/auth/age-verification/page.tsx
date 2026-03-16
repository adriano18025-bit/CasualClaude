'use client'

import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Cookies from 'js-cookie'
import { ShieldCheck, X } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function AgeVerificationPage() {
  const router = useRouter()

  const handleConfirm = () => {
    // Store local flag so overlay doesn't re-appear this session
    Cookies.set('age_ok', '1', { expires: 365 })
    router.replace('/')
  }

  const handleExit = () => {
    window.location.href = 'https://www.google.com'
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-4"
         style={{ background: 'radial-gradient(ellipse 100% 80% at 50% 0%, rgba(255,26,94,0.06) 0%, transparent 60%)' }}>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm card-surface p-10 flex flex-col items-center text-center gap-6"
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="w-16 h-16 rounded-2xl bg-primary-dim flex items-center justify-center"
        >
          <ShieldCheck size={32} className="text-primary" />
        </motion.div>

        {/* Text */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="flex flex-col gap-2"
        >
          <h1 className="font-display text-2xl font-bold text-text-primary">
            Verificación de edad
          </h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            Debes tener{' '}
            <span className="text-primary font-semibold">18 años o más</span>{' '}
            para acceder a este sitio.
          </p>
        </motion.div>

        {/* Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="w-full flex flex-col gap-3"
        >
          <Button onClick={handleConfirm} variant="primary">
            Tengo 18 años o más
          </Button>

          <button
            onClick={handleExit}
            className="flex items-center justify-center gap-2 py-2.5 text-sm text-text-muted hover:text-text-secondary transition-colors"
          >
            <X size={14} />
            Salir
          </button>
        </motion.div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-xs text-text-muted"
        >
          CASUAL · Al entrar aceptas nuestra{' '}
          <a href="/privacy" className="text-primary hover:underline">
            Política de Privacidad
          </a>
        </motion.p>
      </motion.div>
    </div>
  )
}
