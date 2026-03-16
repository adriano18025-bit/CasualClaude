'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import PostCard   from '@/components/feed/PostCard'
import FilterBar, { FeedFilters } from '@/components/feed/FilterBar'
import PostCardSkeleton from '@/components/feed/PostCardSkeleton'
import { useFeed } from '@/hooks/useFeed'

export default function FeedPage() {
  const [filters, setFilters] = useState<FeedFilters>({ sort: 'recent' })
  const { posts, loading, loadingMore, hasMore, loadMore } = useFeed(filters)

  // Infinite scroll sentinel
  const sentinelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore() },
      { rootMargin: '200px' }
    )
    if (sentinelRef.current) obs.observe(sentinelRef.current)
    return () => obs.disconnect()
  }, [loadMore])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">

      {/* Hero text */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0  }}
        transition={{ duration: 0.5, ease: [0.16,1,0.3,1] }}
        className="mb-6"
      >
        <h1 className="font-display text-display-lg text-text-primary">
          Encuentra tu{' '}
          <span className="text-primary italic">acompañante</span>
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          {posts.length > 0 && !loading
            ? `${posts.length}+ perfiles disponibles`
            : 'Descubre perfiles verificados cerca de ti'}
        </p>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="mb-6"
      >
        <FilterBar filters={filters} onChange={setFilters} />
      </motion.div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {posts.map((post, i) => (
              <PostCard key={post.id} post={post} index={i} />
            ))}
          </div>

          {/* Infinite scroll sentinel */}
          <div ref={sentinelRef} className="h-4 mt-4" />

          {/* Loading more */}
          {loadingMore && (
            <div className="flex justify-center py-8">
              <div className="flex gap-1.5">
                {[0,1,2].map(i => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 rounded-full bg-primary"
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 0.6, delay: i * 0.1, repeat: Infinity }}
                  />
                ))}
              </div>
            </div>
          )}

          {!hasMore && posts.length > 0 && (
            <p className="text-center text-xs text-text-muted py-8">
              Has visto todos los anuncios disponibles
            </p>
          )}
        </>
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-24 gap-4"
    >
      <div className="text-5xl opacity-30">🔍</div>
      <div className="text-center">
        <p className="text-text-secondary font-medium">No se encontraron anuncios</p>
        <p className="text-xs text-text-muted mt-1">Intenta con otros filtros o ciudad</p>
      </div>
    </motion.div>
  )
}
