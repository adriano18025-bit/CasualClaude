'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReelCard from '@/components/reels/ReelCard'
import { reelsService, Reel } from '@/lib/services/reels.service'

export default function ReelsPage() {
  const [reels,      setReels]      = useState<Reel[]>([])
  const [activeIdx,  setActiveIdx]  = useState(0)
  const [loading,    setLoading]    = useState(true)
  const [loadingMore,setLoadingMore]= useState(false)
  const [cursor,     setCursor]     = useState<string | null>(null)
  const [hasMore,    setHasMore]    = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)
  const cardRefs     = useRef<(HTMLDivElement | null)[]>([])

  // ── Initial load ─────────────────────────────────────────
  useEffect(() => {
    reelsService.getFeed(null, 5).then(res => {
      setReels(res.data)
      setCursor(res.next_cursor)
      setHasMore(res.has_more)
    }).finally(() => setLoading(false))
  }, [])

  // ── Load more when near end ───────────────────────────────
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || !cursor) return
    setLoadingMore(true)
    try {
      const res = await reelsService.getFeed(cursor, 5)
      setReels(prev => [...prev, ...res.data])
      setCursor(res.next_cursor)
      setHasMore(res.has_more)
    } finally {
      setLoadingMore(false)
    }
  }, [cursor, hasMore, loadingMore])

  // ── Intersection Observer — detect active reel ───────────
  useEffect(() => {
    if (reels.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const idx = cardRefs.current.indexOf(entry.target as HTMLDivElement)
            if (idx !== -1) {
              setActiveIdx(idx)
              // Load more when 2 reels from end
              if (idx >= reels.length - 2) loadMore()
            }
          }
        })
      },
      {
        root:       containerRef.current,
        threshold:  0.65,   // 65% visible = active
      }
    )

    cardRefs.current.forEach(el => { if (el) observer.observe(el) })
    return () => observer.disconnect()
  }, [reels, loadMore])

  // ── Lock body scroll when reels open ────────────────────
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  if (loading) return <ReelsSplash />

  if (reels.length === 0) return <EmptyReels />

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-30 bg-black overflow-y-scroll snap-y snap-mandatory"
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
    >
      <style>{`
        div::-webkit-scrollbar { display: none; }
      `}</style>

      {reels.map((reel, i) => (
        <div
          key={reel.id}
          ref={el => { cardRefs.current[i] = el }}
          className="snap-start snap-always"
          style={{ height: '100dvh' }}
        >
          <ReelCard
            reel={reel}
            isActive={i === activeIdx}
          />
        </div>
      ))}

      {/* Loading more indicator */}
      {loadingMore && (
        <div
          className="flex items-center justify-center snap-start"
          style={{ height: '100dvh' }}
        >
          <div className="flex gap-1.5">
            {[0,1,2].map(i => (
              <motion.div
                key={i}
                className="w-2 h-2 rounded-full bg-primary"
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 0.6, delay: i * 0.1, repeat: Infinity }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Header overlay — CASUAL wordmark */}
      <div className="fixed top-0 left-0 right-0 z-40 px-4 pt-3 flex items-center justify-between pointer-events-none">
        <span className="font-display text-xl font-bold text-white drop-shadow-lg">
          Reels
        </span>
        <span className="text-xs text-white/50 font-medium">
          {activeIdx + 1} / {reels.length}
        </span>
      </div>
    </div>
  )
}

function ReelsSplash() {
  return (
    <div className="fixed inset-0 z-30 bg-black flex items-center justify-center">
      <motion.div
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="flex flex-col items-center gap-4"
      >
        <span className="font-display text-4xl font-bold text-primary">CASUAL</span>
        <div className="flex gap-1.5">
          {[0,1,2].map(i => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 0.8, delay: i * 0.2, repeat: Infinity }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  )
}

function EmptyReels() {
  return (
    <div className="fixed inset-0 z-30 bg-black flex flex-col items-center justify-center gap-4">
      <span className="text-5xl">🎬</span>
      <p className="text-white/60 text-sm">No hay reels disponibles todavía</p>
    </div>
  )
}
