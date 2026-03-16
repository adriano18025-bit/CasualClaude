'use client'

import { useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { clsx } from 'clsx'
import { motion, AnimatePresence } from 'framer-motion'
import { VALID_CATEGORIES } from '@/lib/constants'

export interface FeedFilters {
  q?:        string
  city?:     string
  category?: string
  sort?:     'recent' | 'popular' | 'rating'
}

interface FilterBarProps {
  filters:   FeedFilters
  onChange:  (f: FeedFilters) => void
}

const SORT_OPTIONS = [
  { value: 'recent',  label: 'Recientes' },
  { value: 'popular', label: 'Populares' },
  { value: 'rating',  label: 'Mejor valoradas' },
] as const

export default function FilterBar({ filters, onChange }: FilterBarProps) {
  const [showFilters, setShowFilters] = useState(false)
  const [localCity,   setLocalCity]   = useState(filters.city || '')

  const set = (partial: Partial<FeedFilters>) =>
    onChange({ ...filters, ...partial })

  const hasActiveFilters = !!(filters.city || filters.category)

  return (
    <div className="flex flex-col gap-3">

      {/* Search + toggle */}
      <div className="flex gap-2">
        {/* Search input */}
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Buscar..."
            value={filters.q || ''}
            onChange={e => set({ q: e.target.value || undefined })}
            className="w-full bg-bg-surface border border-border-subtle rounded-xl
                       pl-9 pr-4 py-2.5 text-sm text-text-primary placeholder-text-muted
                       focus:outline-none focus:border-border-medium transition-colors"
          />
          {filters.q && (
            <button
              onClick={() => set({ q: undefined })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={clsx(
            'flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm transition-all duration-200',
            showFilters || hasActiveFilters
              ? 'border-primary text-primary bg-primary-dim'
              : 'border-border-subtle text-text-muted bg-bg-surface hover:border-border-medium'
          )}
        >
          <SlidersHorizontal size={15} />
          <span className="hidden sm:inline">Filtros</span>
          {hasActiveFilters && (
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
          )}
        </button>
      </div>

      {/* Sort pills */}
      <div className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
        {SORT_OPTIONS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => set({ sort: value })}
            className={clsx(
              'flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
              (filters.sort || 'recent') === value
                ? 'bg-primary text-white'
                : 'bg-bg-surface border border-border-subtle text-text-muted hover:text-text-primary'
            )}
          >
            {label}
          </button>
        ))}

        {/* Category pills */}
        {VALID_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => set({ category: filters.category === cat ? undefined : cat })}
            className={clsx(
              'flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-all duration-200',
              filters.category === cat
                ? 'bg-primary text-white'
                : 'bg-bg-surface border border-border-subtle text-text-muted hover:text-text-primary'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Expanded filters panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{    opacity: 0, height: 0    }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-bg-surface border border-border-subtle rounded-xl flex flex-col gap-4">
              {/* City */}
              <div>
                <label className="text-xs text-text-muted mb-2 block">Ciudad</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ej: Lima, Trujillo..."
                    value={localCity}
                    onChange={e => setLocalCity(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && set({ city: localCity || undefined })}
                    className="flex-1 bg-bg-elevated border border-border-subtle rounded-lg
                               px-3 py-2 text-sm text-text-primary placeholder-text-muted
                               focus:outline-none focus:border-border-medium transition-colors"
                  />
                  <button
                    onClick={() => set({ city: localCity || undefined })}
                    className="px-4 py-2 bg-primary text-white text-sm rounded-lg
                               hover:bg-primary-hover transition-colors"
                  >
                    Aplicar
                  </button>
                </div>
              </div>

              {/* Clear */}
              {hasActiveFilters && (
                <button
                  onClick={() => {
                    setLocalCity('')
                    onChange({ sort: filters.sort })
                  }}
                  className="text-xs text-error hover:text-error/80 transition-colors self-start"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
