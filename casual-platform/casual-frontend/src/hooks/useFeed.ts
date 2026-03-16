'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { postsService, Post, ListPostsParams } from '@/lib/services/posts.service'

export function useFeed(filters: ListPostsParams = {}) {
  const [posts,     setPosts]     = useState<Post[]>([])
  const [loading,   setLoading]   = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore,   setHasMore]   = useState(true)
  const [error,     setError]     = useState<string | null>(null)
  const pageRef = useRef(1)
  const filtersKey = JSON.stringify(filters)

  const load = useCallback(async (page: number, replace: boolean) => {
    try {
      if (page === 1) setLoading(true)
      else setLoadingMore(true)

      const res = await postsService.list({ ...filters, page, limit: 20 })

      setPosts(prev => replace ? res.data : [...prev, ...res.data])
      setHasMore(res.pagination.has_next)
      pageRef.current = page
    } catch {
      setError('Error al cargar los anuncios')
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [filtersKey]) // eslint-disable-line

  // Reset on filter change
  useEffect(() => {
    pageRef.current = 1
    setPosts([])
    setHasMore(true)
    setError(null)
    load(1, true)
  }, [filtersKey]) // eslint-disable-line

  const loadMore = () => {
    if (!loadingMore && hasMore) load(pageRef.current + 1, false)
  }

  return { posts, loading, loadingMore, hasMore, error, loadMore }
}
