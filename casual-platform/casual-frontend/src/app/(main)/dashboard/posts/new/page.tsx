'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ChevronLeft, ImagePlus } from 'lucide-react'
import toast from 'react-hot-toast'
import PostForm from '@/components/dashboard/PostForm'
import MediaUploader from '@/components/dashboard/MediaUploader'
import { dashboardService } from '@/lib/services/dashboard.service'

export default function NewPostPage() {
  const router   = useRouter()
  const [loading,  setLoading]  = useState(false)
  const [postId,   setPostId]   = useState<string | null>(null)
  const [step,     setStep]     = useState<'form' | 'media'>('form')

  const handleSubmit = async (data: {
    title: string; description: string; category: string; tags: string[]
  }) => {
    setLoading(true)
    try {
      const post = await dashboardService.createPost(data)
      setPostId(post.id)
      setStep('media')
      toast.success('¡Anuncio creado! Ahora sube tus fotos')
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Error al crear el anuncio'
      if (err?.response?.data?.payment_required) {
        toast.error('Necesitas una membresía activa para publicar')
        router.push('/dashboard/membership')
      } else {
        toast.error(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl">

      {/* Header */}
      <div>
        <button
          onClick={() => step === 'media' ? setStep('form') : router.back()}
          className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary
                     transition-colors mb-4"
        >
          <ChevronLeft size={16} /> Volver
        </button>
        <h1 className="font-display text-2xl font-bold text-text-primary">Nuevo anuncio</h1>

        {/* Steps indicator */}
        <div className="flex items-center gap-3 mt-3">
          {['Información', 'Fotos'].map((s, i) => {
            const active  = (i === 0 && step === 'form') || (i === 1 && step === 'media')
            const done    = i === 0 && step === 'media'
            return (
              <div key={s} className="flex items-center gap-2">
                {i > 0 && <div className="w-8 h-px bg-border-subtle" />}
                <div className="flex items-center gap-1.5">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold
                    ${active ? 'bg-primary text-white' : done ? 'bg-success text-white' : 'bg-bg-elevated text-text-muted'}`}>
                    {done ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs ${active ? 'text-text-primary font-medium' : 'text-text-muted'}`}>{s}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Step 1: Form */}
      {step === 'form' && (
        <motion.div
          key="form"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0   }}
          transition={{ duration: 0.3 }}
          className="card-surface p-6"
        >
          <PostForm loading={loading} onSubmit={handleSubmit} submitLabel="Continuar →" />
        </motion.div>
      )}

      {/* Step 2: Media */}
      {step === 'media' && postId && (
        <motion.div
          key="media"
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0  }}
          transition={{ duration: 0.3 }}
          className="flex flex-col gap-4"
        >
          <div className="card-surface p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-xl bg-primary-dim flex items-center justify-center">
                <ImagePlus size={18} className="text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-text-primary">Sube tus fotos</p>
                <p className="text-xs text-text-muted">La primera foto será tu portada</p>
              </div>
            </div>
            <MediaUploader postId={postId} />
          </div>

          <button
            onClick={() => router.push('/dashboard/posts')}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-primary-hover
                       text-white font-semibold text-sm hover:shadow-glow-sm transition-all"
          >
            Finalizar y ver mis anuncios
          </button>
        </motion.div>
      )}
    </div>
  )
}
