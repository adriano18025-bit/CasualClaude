'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Mail, ChevronLeft, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

import Input  from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { authService } from '@/lib/services/auth.service'

const schema = z.object({ email: z.string().email('Email inválido') })
type FormData = z.infer<typeof schema>

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [sent,    setSent]    = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async ({ email }: FormData) => {
    setLoading(true)
    try {
      await authService.forgotPassword(email)
      setSent(true)
    } catch {
      toast.error('Error al enviar el correo')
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
        <div className="mb-6">
          <Link href="/auth/login" className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors">
            <ChevronLeft size={14} /> Volver
          </Link>
        </div>

        {!sent ? (
          <>
            <div className="mb-8">
              <h1 className="font-display text-display-md text-text-primary">Recuperar contraseña</h1>
              <p className="text-sm text-text-secondary mt-1">
                Te enviaremos las instrucciones por email
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-7">
              <Input
                label="Email"
                type="email"
                icon={<Mail size={16} />}
                error={errors.email?.message}
                {...register('email')}
              />
              <Button type="submit" loading={loading}>
                Enviar instrucciones
              </Button>
            </form>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1   }}
            className="flex flex-col items-center text-center gap-5 py-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-primary-dim flex items-center justify-center">
              <CheckCircle2 size={28} className="text-primary" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-text-primary">¡Correo enviado!</h2>
              <p className="text-sm text-text-secondary mt-2 leading-relaxed">
                Revisa tu bandeja de entrada y sigue las instrucciones para restablecer tu contraseña.
              </p>
            </div>
            <Link href="/auth/login" className="text-sm text-primary hover:underline">
              Volver al inicio de sesión
            </Link>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
