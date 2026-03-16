'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import PostForm from '@/components/dashboard/PostForm'
import MediaUploader from '@/components/dashboard/MediaUploader'
import { dashboardService, MyPost } from '@/lib/services/dashboard.service'

export default function EditPostPage() {
  const { id }   = useParams<{ id: string }>()
  const router   = useRouter()
  const [post,    setPost]    = useState<MyPost | null>(null)
  const [media,   setMedia]   = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [fetching,setFetching]= useState(true)

  useEffect(() => {
    Promise.all([
      dashboardService.getMyPosts(),
      dashboardService.getPostMedia(id).catch(() => []),
    ]).then(([posts, m]) => {
      const found = posts.find(p => p.id === id)
      if (!found) { toast.error('Anuncio no encontrado'); router.back(); return }
      setPost(found)
      setMedia(m)
    }).finally(() => setFetching(false))
  }, [id])

  const handleSubmit = async (data: {
    title: string; description: string; category: string; tags: string[]
  }) => {
    setLoading(true)
    try {
      await dashboardService.updatePost(id, data)
      toast.success('Anuncio actualizado')
      router.push('/dashboard/posts')
    } catch {
      toast.error('Error al actualizar el anuncio')
    } finally {
      setLoading(false)
    }
  }

  if (fetching) return (
    <div className="flex flex-col gap-4 max-w-2xl animate-pulse">
      <div className="h-8 bg-bg-elevated rounded w-1/3" />
      <div className="h-96 bg-bg-elevated rounded-2xl" />
    </div>
  )

  if (!post) return null

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors mb-4"
        >
          <ChevronLeft size={16} /> Volver
        </button>
        <h1 className="font-display text-2xl font-bold text-text-primary">Editar anuncio</h1>
      </div>

      {/* Form */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0  }}
        className="card-surface p-6"
      >
        <PostForm
          defaultValues={{
            title:       post.title,
            category:    post.category,
          }}
          loading={loading}
          onSubmit={handleSubmit}
          submitLabel="Guardar cambios"
        />
      </motion.div>

      {/* Media */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0  }}
        transition={{ delay: 0.1 }}
        className="card-surface p-6"
      >
        <h2 className="text-sm font-semibold text-text-primary mb-4">Fotos y videos</h2>
        <MediaUploader postId={id} existing={media} />
      </motion.div>
    </div>
  )
}
