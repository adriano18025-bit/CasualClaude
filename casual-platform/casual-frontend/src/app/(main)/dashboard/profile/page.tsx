'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { Power } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '@/components/ui/Button'
import Input  from '@/components/ui/Input'
import { dashboardService, MyProfile } from '@/lib/services/dashboard.service'
import { VALID_CATEGORIES } from '@/lib/constants'

const LANGUAGES = [
  { code: 'es', label: 'Español' }, { code: 'en', label: 'Inglés' },
  { code: 'pt', label: 'Portugués' }, { code: 'fr', label: 'Francés' },
  { code: 'it', label: 'Italiano' }, { code: 'de', label: 'Alemán' },
]

const schema = z.object({
  stage_name:    z.string().min(2).max(80),
  age:           z.coerce.number().int().min(18).max(80),
  nationality:   z.string().max(60).optional(),
  bio:           z.string().max(1000).optional(),
  height_cm:     z.coerce.number().int().min(140).max(220).optional().or(z.literal('')),
  weight_kg:     z.coerce.number().int().min(40).max(150).optional().or(z.literal('')),
  eye_color:     z.string().max(30).optional(),
  hair_color:    z.string().max(30).optional(),
  body_type:     z.string().max(40).optional(),
  city:          z.string().max(100).optional(),
  district:      z.string().max(100).optional(),
  country:       z.string().max(80).optional(),
  whatsapp:      z.string().optional(),
  telegram:      z.string().optional(),
  show_whatsapp: z.boolean().default(true),
  show_telegram: z.boolean().default(true),
  show_phone:    z.boolean().default(false),
})
type FormData = z.infer<typeof schema>

export default function ProfileEditPage() {
  const [profile,    setProfile]    = useState<MyProfile | null>(null)
  const [loading,    setLoading]    = useState(false)
  const [fetching,   setFetching]   = useState(true)
  const [categories, setCategories] = useState<string[]>([])
  const [languages,  setLanguages]  = useState<string[]>([])

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const bio = watch('bio') || ''

  useEffect(() => {
    dashboardService.getMyProfile().then(p => {
      setProfile(p)
      setCategories(p.categories || [])
      setLanguages(p.languages   || [])
      reset({
        stage_name:    p.stage_name,
        age:           p.age,
        nationality:   p.nationality   || '',
        bio:           p.bio           || '',
        height_cm:     p.height_cm     || '',
        weight_kg:     p.weight_kg     || '',
        eye_color:     p.eye_color     || '',
        hair_color:    p.hair_color    || '',
        body_type:     p.body_type     || '',
        city:          p.city          || '',
        district:      p.district      || '',
        country:       p.country       || '',
        whatsapp:      p.whatsapp      || '',
        telegram:      p.telegram      || '',
        show_whatsapp: p.show_whatsapp,
        show_telegram: p.show_telegram,
        show_phone:    p.show_phone,
      })
    }).catch(() => toast.error('Error al cargar perfil'))
      .finally(() => setFetching(false))
  }, [])

  const toggleCategory = (cat: string) =>
    setCategories(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat])

  const toggleLanguage = (lang: string) =>
    setLanguages(prev => prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang])

  const handleToggleActive = async () => {
    if (!profile) return
    try {
      await dashboardService.toggleProfileStatus(!profile.is_active)
      setProfile(p => p ? { ...p, is_active: !p.is_active } : p)
      toast.success(profile.is_active ? 'Perfil desactivado' : 'Perfil activado')
    } catch { toast.error('Error al cambiar estado') }
  }

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      await dashboardService.updateProfile({
        ...data,
        categories,
        languages,
        height_cm: data.height_cm ? Number(data.height_cm) : undefined,
        weight_kg: data.weight_kg ? Number(data.weight_kg) : undefined,
      })
      toast.success('Perfil actualizado')
    } catch { toast.error('Error al guardar los cambios') }
    finally { setLoading(false) }
  }

  if (fetching) return (
    <div className="flex flex-col gap-4 max-w-2xl animate-pulse">
      <div className="h-8 bg-bg-elevated rounded w-1/3" />
      {Array(4).fill(0).map((_, i) => <div key={i} className="h-32 bg-bg-elevated rounded-2xl" />)}
    </div>
  )

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">Mi perfil</h1>
          <p className="text-sm text-text-secondary mt-0.5">Así te verán los clientes</p>
        </div>
        {profile && (
          <button
            onClick={handleToggleActive}
            className={clsx(
              'flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 border',
              profile.is_active
                ? 'border-success/40 text-success bg-success/10 hover:bg-success/20'
                : 'border-border-medium text-text-muted hover:border-border-strong'
            )}
          >
            <Power size={13} />
            {profile.is_active ? 'Perfil activo' : 'Perfil inactivo'}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">

        {/* Basic info */}
        <Section title="Información básica">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input label="Nombre artístico" error={errors.stage_name?.message} {...register('stage_name')} />
            <Input label="Edad" type="number" error={errors.age?.message} {...register('age')} />
            <Input label="Nacionalidad" {...register('nationality')} />
            <Input label="Altura (cm)" type="number" {...register('height_cm')} />
            <Input label="Peso (kg)" type="number" {...register('weight_kg')} />
            <Input label="Color de ojos" {...register('eye_color')} />
            <Input label="Color de cabello" {...register('hair_color')} />
            <Input label="Complexión" {...register('body_type')} />
          </div>
          <div className="mt-4">
            <div className="flex justify-between mb-1.5">
              <label className="text-xs font-medium text-text-secondary uppercase tracking-wide">Bio</label>
              <span className={clsx('text-xs', bio.length > 900 ? 'text-error' : 'text-text-muted')}>
                {bio.length}/1000
              </span>
            </div>
            <textarea
              {...register('bio')}
              rows={4}
              placeholder="Descríbete a ti misma..."
              className="w-full bg-bg-elevated border border-border-subtle rounded-xl px-4 py-3
                         text-sm text-text-primary placeholder-text-muted
                         focus:outline-none focus:border-border-medium resize-none transition-colors"
            />
          </div>
        </Section>

        {/* Categories */}
        <Section title="Categorías">
          <div className="flex flex-wrap gap-2">
            {VALID_CATEGORIES.map(cat => (
              <button
                key={cat} type="button" onClick={() => toggleCategory(cat)}
                className={clsx(
                  'px-4 py-2 rounded-full text-sm font-medium capitalize transition-all duration-200',
                  categories.includes(cat)
                    ? 'bg-primary text-white'
                    : 'bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-primary'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </Section>

        {/* Languages */}
        <Section title="Idiomas">
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map(({ code, label }) => (
              <button
                key={code} type="button" onClick={() => toggleLanguage(code)}
                className={clsx(
                  'px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
                  languages.includes(code)
                    ? 'bg-primary text-white'
                    : 'bg-bg-elevated border border-border-subtle text-text-muted hover:text-text-primary'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </Section>

        {/* Location */}
        <Section title="Ubicación (opcional)">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <Input label="País" {...register('country')} />
            <Input label="Ciudad" placeholder="Trujillo" {...register('city')} />
            <Input label="Distrito" placeholder="Victor Larco" {...register('district')} />
          </div>
          <p className="text-xs text-text-muted mt-2">
            Se mostrará como: <span className="text-text-secondary">Trujillo / Victor Larco</span>
          </p>
        </Section>

        {/* Contact */}
        <Section title="Contacto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input label="WhatsApp (con código país)" placeholder="+51987654321" {...register('whatsapp')} />
            <Input label="Telegram" placeholder="@usuario" {...register('telegram')} />
          </div>
          <div className="flex flex-col gap-3 mt-4">
            {[
              { field: 'show_whatsapp' as const, label: 'Mostrar WhatsApp en perfil' },
              { field: 'show_telegram' as const, label: 'Mostrar Telegram en perfil' },
              { field: 'show_phone'    as const, label: 'Mostrar teléfono en perfil' },
            ].map(({ field, label }) => (
              <label key={field} className="flex items-center gap-3 cursor-pointer">
                <div className="relative">
                  <input type="checkbox" className="sr-only peer" {...register(field)} />
                  <div className="w-9 h-5 bg-bg-elevated border border-border-medium rounded-full
                                  peer-checked:bg-primary peer-checked:border-primary transition-all" />
                  <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-text-muted rounded-full
                                  peer-checked:translate-x-4 peer-checked:bg-white transition-transform" />
                </div>
                <span className="text-sm text-text-secondary">{label}</span>
              </label>
            ))}
          </div>
        </Section>

        <Button type="submit" loading={loading}>
          Guardar cambios
        </Button>
      </form>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0  }}
      className="card-surface p-5 flex flex-col gap-4"
    >
      <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wider">{title}</h2>
      {children}
    </motion.div>
  )
}
