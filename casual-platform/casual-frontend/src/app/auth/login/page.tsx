'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Mail, Lock } from 'lucide-react'
import toast from 'react-hot-toast'

import Input    from '@/components/ui/Input'
import Button   from '@/components/ui/Button'
import { authService } from '@/lib/services/auth.service'
import { useAuthStore } from '@/lib/store/auth.store'

// ── Validation ────────────────────────────────────────────
const schema = z.object({
  email:    z.string().email('Email inválido'),
  password: z.string().min(1, 'Contraseña requerida'),
})
type FormData = z.infer<typeof schema>

// ── Stagger animation ─────────────────────────────────────
const item = {
  hidden: { opacity: 0, y: 14 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16,1,0.3,1] } },
}
const container = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.08 } },
}

export default function LoginPage() {
  const router  = useRouter()
  const setUser = useAuthStore((s) => s.setUser)
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const res = await authService.login(data)
      setUser(res.user, res.access_token)
      toast.success(`Bienvenida, ${res.user.full_name.split(' ')[0]} ✨`)
      router.replace('/')
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Credenciales incorrectas')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = () => {
    // Google OAuth — redirect to backend
    window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/auth/google/redirect`
  }

  return (
    <div className="auth-container">
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1   }}
        transition={{ duration: 0.4, ease: [0.16,1,0.3,1] }}
      >
        {/* Logo */}
        <motion.div variants={item} initial="hidden" animate="show" className="mb-8">
          <span className="font-display text-3xl font-bold text-primary tracking-wide">
            CASUAL
          </span>
        </motion.div>

        {/* Heading */}
        <motion.div
          variants={container} initial="hidden" animate="show"
          className="mb-8 flex flex-col gap-1"
        >
          <motion.h1 variants={item} className="font-display text-display-md text-text-primary">
            Inicia sesión
          </motion.h1>
          <motion.p variants={item} className="text-sm text-text-secondary">
            Bienvenida de vuelta a la comunidad Casual
          </motion.p>
        </motion.div>

        {/* Form */}
        <motion.form
          onSubmit={handleSubmit(onSubmit)}
          variants={container} initial="hidden" animate="show"
          className="flex flex-col gap-7"
        >
          <motion.div variants={item}>
            <Input
              label="Email o teléfono"
              type="email"
              icon={<Mail size={16} />}
              error={errors.email?.message}
              {...register('email')}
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
            <div className="mt-2 text-right">
              <Link
                href="/auth/forgot-password"
                className="text-xs text-text-muted hover:text-primary transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
          </motion.div>

          <motion.div variants={item}>
            <Button type="submit" loading={loading}>
              Iniciar sesión
            </Button>
          </motion.div>
        </motion.form>

        {/* Divider */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="my-6"
        >
          <div className="divider-text">o continúa con</div>
        </motion.div>

        {/* Google */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
        >
          <Button variant="social" onClick={handleGoogle} type="button">
            {/* Google SVG */}
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
              <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
              <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
              <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
            </svg>
            Continuar con Google
          </Button>
        </motion.div>

        {/* Sign up link */}
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-6 text-center text-sm text-text-muted"
        >
          ¿No tienes cuenta?{' '}
          <Link href="/auth/register" className="text-primary hover:underline font-medium">
            Regístrate
          </Link>
        </motion.p>
      </motion.div>
    </div>
  )
}
