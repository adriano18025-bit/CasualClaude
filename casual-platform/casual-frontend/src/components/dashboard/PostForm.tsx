'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import Button from '@/components/ui/Button'
import { VALID_CATEGORIES } from '@/lib/constants'

const schema = z.object({
  title:       z.string().min(5, 'Mínimo 5 caracteres').max(150),
  description: z.string().min(20, 'Mínimo 20 caracteres').max(3000),
  category:    z.enum(VALID_CATEGORIES as [string, ...string[]], { errorMap: () => ({ message: 'Selecciona una categoría' }) }),
  tags:        z.string().optional(),   // comma-separated string → split to array on submit
})

type FormData = z.infer<typeof schema>

interface PostFormProps {
  defaultValues?: Partial<FormData>
  loading:        boolean
  onSubmit:       (data: { title: string; description: string; category: string; tags: string[] }) => void
  submitLabel?:   string
}

export default function PostForm({ defaultValues, loading, onSubmit, submitLabel = 'Publicar ahora' }: PostFormProps) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues || {},
  })

  const selectedCategory = watch('category')
  const description      = watch('description') || ''

  const handleFormSubmit = (data: FormData) => {
    const tags = data.tags
      ? data.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
      : []
    onSubmit({ title: data.title, description: data.description, category: data.category, tags })
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-6">

      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-text-secondary uppercase tracking-wide">
          Título del anuncio
        </label>
        <input
          {...register('title')}
          placeholder="Ej: Elena - Modelo elite disponible en Miraflores"
          className={clsx(
            'w-full bg-bg-elevated border rounded-xl px-4 py-3 text-sm text-text-primary',
            'placeholder-text-muted focus:outline-none transition-colors',
            errors.title ? 'border-error' : 'border-border-subtle focus:border-border-medium'
          )}
        />
        {errors.title && <p className="text-xs text-error">{errors.title.message}</p>}
      </div>

      {/* Category */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-text-secondary uppercase tracking-wide">
          Categoría
        </label>
        <div className="flex flex-wrap gap-2">
          {VALID_CATEGORIES.map(cat => (
            <label key={cat} className="cursor-pointer">
              <input type="radio" value={cat} {...register('category')} className="sr-only" />
              <motion.span
                whileTap={{ scale: 0.95 }}
                className={clsx(
                  'inline-flex px-4 py-2 rounded-full text-sm font-medium capitalize transition-all duration-200',
                  selectedCategory === cat
                    ? 'bg-primary text-white shadow-glow-sm'
                    : 'bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-primary'
                )}
              >
                {cat}
              </motion.span>
            </label>
          ))}
        </div>
        {errors.category && <p className="text-xs text-error">{errors.category.message}</p>}
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-text-secondary uppercase tracking-wide">
            Descripción
          </label>
          <span className={clsx('text-xs', description.length > 2800 ? 'text-error' : 'text-text-muted')}>
            {description.length}/3000
          </span>
        </div>
        <textarea
          {...register('description')}
          rows={6}
          placeholder="Descríbete a ti misma, tus servicios, disponibilidad, etc."
          className={clsx(
            'w-full bg-bg-elevated border rounded-xl px-4 py-3 text-sm text-text-primary',
            'placeholder-text-muted focus:outline-none transition-colors resize-none leading-relaxed',
            errors.description ? 'border-error' : 'border-border-subtle focus:border-border-medium'
          )}
        />
        {errors.description && <p className="text-xs text-error">{errors.description.message}</p>}
      </div>

      {/* Tags */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-text-secondary uppercase tracking-wide">
          Etiquetas <span className="text-text-muted font-normal normal-case">(separadas por coma, opcional)</span>
        </label>
        <input
          {...register('tags')}
          placeholder="Ej: independiente, bilingual, outcall"
          className="w-full bg-bg-elevated border border-border-subtle rounded-xl px-4 py-3
                     text-sm text-text-primary placeholder-text-muted
                     focus:outline-none focus:border-border-medium transition-colors"
        />
      </div>

      <Button type="submit" loading={loading}>
        {submitLabel}
      </Button>
    </form>
  )
}
