'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Mail, Phone, Lock, ChevronLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'

import Input    from '@/components/ui/Input'
import Button   from '@/components/ui/Button'
import { authService } from '@/lib/services/auth.service'
import { useAuthStore } from '@/lib/store/auth.store'

// ── Validation ────────────────────────────────────────────
const schema = z.object({
  full_name: z.string().min(2, 'Mínimo 2 caracteres'),
  email:     z.string().email('Email inválido'),
  phone:     z.string().regex(/^\+?[0-9]{7,20}$/, 'Número inválido').optional().or(z.literal('')),
  password:  z.string()
    .min(8, 'Mínimo 8 caracteres')
    .regex(/[A-Z]/, 'Debe incluir una mayúscula')
    .regex(/[0-9]/, 'Debe incluir un número'),
  age_confirmed: z.boolean().refine(v => v, 'Debes confirmar tu edad'),
  role: z.enum(['user', 'escort']),
})
type FormData = z.infer<typeof schema>

const item = {
  hidden: { opacity: 0, y: 12 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16,1,0.3,1] } },
}
const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }

export default function RegisterPage() {
  const router  = useRouter()
  const setUser = useAuthStore((s) => s.setUser)
  const [loading,  setLoading]  = useState(false)
  const [role, setRole]         = useState<'user' | 'escort'>('user')

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'user', age_confirmed: false },
  })

  const ageConfirmed = watch('age_confirmed')

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const res = await authService.register({ ...data, role })
      setUser(res.user, res.access_token)
      toast.success('¡Cuenta creada! Bienvenida ✨')
      router.replace(role === 'escort' ? '/dashboard/profile/create' : '/')
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Error al crear la cuenta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1   }}
        transition={{ duration: 0.4, ease: [0.16,1,0.3,1] }}
      >
        {/* Back */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
          >
            <ChevronLeft size={14} />
            Volver
          </Link>
        </motion.div>

        {/* Heading */}
        <motion.div variants={container} initial="hidden" animate="show" className="mb-7">
          <motion.h1 variants={item} className="font-display text-display-md text-text-primary">
            Crear cuenta
          </motion.h1>
          <motion.p variants={item} className="text-sm text-text-secondary mt-1">
            Completa tus datos para comenzar
          </motion.p>
        </motion.div>

        {/* Role selector */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-7 p-1 bg-bg-elevated rounded-xl flex gap-1"
        >
          {(['user', 'escort'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => { setRole(r); setValue('role', r) }}
              className={clsx(
                'flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                role === r
                  ? 'bg-primary text-white shadow-glow-sm'
                  : 'text-text-muted hover:text-text-secondary'
              )}
            >
              {r === 'user' ? '🔍 Explorar' : '💫 Soy escort'}
            </button>
          ))}
        </motion.div>

        {/* Form */}
        <motion.form
          onSubmit={handleSubmit(onSubmit)}
          variants={container} initial="hidden" animate="show"
          className="flex flex-col gap-7"
        >
          <motion.div variants={item}>
            <Input
              label="Nombre completo"
              icon={<User size={16} />}
              error={errors.full_name?.message}
              {...register('full_name')}
            />
          </motion.div>

          <motion.div variants={item}>
            <Input
              label="Email"
              type="email"
              icon={<Mail size={16} />}
              error={errors.email?.message}
              {...register('email')}
            />
          </motion.div>

          <motion.div variants={item}>
            <Input
              label="Teléfono (opcional)"
              type="tel"
              icon={<Phone size={16} />}
              error={errors.phone?.message}
              {...register('phone')}
            />
          </motion.div>

          <motion.div variants={item}>
            <Input
              label="Contraseña"
              type="password"
              icon={<Lock size={16} />}
              error={errors.password?.message}
              {...register('password')}
            />
            {/* Password hints */}
            <div className="mt-2 flex gap-3 text-xs text-text-muted">
              <span>8+ caracteres</span>
              <span>·</span>
              <span>Una mayúscula</span>
              <span>·</span>
              <span>Un número</span>
            </div>
          </motion.div>

          {/* Age confirmation */}
          <motion.div variants={item}>
            <label className="flex items-start gap-3 cursor-pointer group">
              <div className="relative mt-0.5">
                <input
                  type="checkbox"
                  className="sr-only"
                  {...register('age_confirmed')}
                />
                <div className={clsx(
                  'w-4 h-4 rounded border transition-all duration-200 flex items-center justify-center',
                  ageConfirmed
                    ? 'bg-primary border-primary'
                    : 'border-border-medium group-hover:border-border-strong'
                )}>
                  {ageConfirmed && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-xs text-text-muted leading-relaxed">
                Confirmo que tengo{' '}
                <span className="text-text-secondary font-medium">18 años o más</span>{' '}
                y acepto los{' '}
                <a href="/terms" className="text-primary hover:underline">Términos de uso</a>
              </span>
            </label>
            {errors.age_confirmed && (
              <p className="mt-1.5 text-xs text-error">{errors.age_confirmed.message}</p>
            )}
          </motion.div>

          <motion.div variants={item}>
            <Button type="submit" loading={loading}>
              Crear cuenta
            </Button>
          </motion.div>
        </motion.form>

        {/* Divider */}
        <div className="my-6 divider-text">o continúa con</div>

        {/* Google */}
        <Button
          variant="social"
          type="button"
          onClick={() => window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/auth/google/redirect`}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
            <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
          </svg>
          Continuar con Google
        </Button>

        {/* Login link */}
        <p className="mt-6 text-center text-sm text-text-muted">
          ¿Ya tienes cuenta?{' '}
          <Link href="/auth/login" className="text-primary hover:underline font-medium">
            Inicia sesión
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
