'use client'

import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, X, Star, Loader2, ImagePlus } from 'lucide-react'
import { clsx } from 'clsx'
import toast from 'react-hot-toast'
import { dashboardService } from '@/lib/services/dashboard.service'

interface MediaItem {
  id:            string
  url:           string
  thumbnail_url: string | null
  is_cover:      boolean
  type:          'photo' | 'video'
}

interface MediaUploaderProps {
  postId:     string
  existing?:  MediaItem[]
  onChange?:  (media: MediaItem[]) => void
}

const MAX_FILES    = 15
const ACCEPTED     = 'image/jpeg,image/png,image/webp,video/mp4,video/webm'

export default function MediaUploader({ postId, existing = [], onChange }: MediaUploaderProps) {
  const [media,     setMedia]     = useState<MediaItem[]>(existing)
  const [uploading, setUploading] = useState(false)
  const [dragOver,  setDragOver]  = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const update = (next: MediaItem[]) => {
    setMedia(next)
    onChange?.(next)
  }

  const uploadFiles = useCallback(async (files: File[]) => {
    if (media.length + files.length > MAX_FILES) {
      toast.error(`Máximo ${MAX_FILES} archivos por anuncio`)
      return
    }

    setUploading(true)
    try {
      for (let i = 0; i < files.length; i++) {
        const file    = files[i]
        const isCover = media.length === 0 && i === 0
        await dashboardService.uploadMedia(postId, file, isCover)
      }
      // Refresh media list
      const fresh = await dashboardService.getPostMedia(postId)
      update(fresh)
      toast.success(`${files.length} archivo(s) subido(s)`)
    } catch {
      toast.error('Error al subir archivos')
    } finally {
      setUploading(false)
    }
  }, [media, postId])

  const handleFiles = (files: FileList | null) => {
    if (!files) return
    uploadFiles(Array.from(files))
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  const handleDelete = async (id: string) => {
    try {
      await dashboardService.deleteMedia(id)
      update(media.filter(m => m.id !== id))
    } catch {
      toast.error('Error al eliminar')
    }
  }

  const handleSetCover = async (id: string) => {
    try {
      await dashboardService.setCoverMedia(id, postId)
      update(media.map(m => ({ ...m, is_cover: m.id === id })))
      toast.success('Foto de portada actualizada')
    } catch {
      toast.error('Error al cambiar portada')
    }
  }

  return (
    <div className="flex flex-col gap-4">

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true)  }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        className={clsx(
          'relative flex flex-col items-center justify-center gap-3',
          'border-2 border-dashed rounded-2xl p-8 cursor-pointer',
          'transition-all duration-200',
          dragOver
            ? 'border-primary bg-primary-dim'
            : 'border-border-medium hover:border-border-strong bg-bg-elevated hover:bg-bg-elevated',
          uploading && 'pointer-events-none opacity-60'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          multiple
          className="hidden"
          onChange={e => handleFiles(e.target.files)}
        />

        {uploading ? (
          <Loader2 size={28} className="text-primary animate-spin" />
        ) : (
          <ImagePlus size={28} className={dragOver ? 'text-primary' : 'text-text-muted'} />
        )}

        <div className="text-center">
          <p className="text-sm font-medium text-text-primary">
            {uploading ? 'Subiendo archivos...' : 'Subir fotos o videos'}
          </p>
          <p className="text-xs text-text-muted mt-1">
            Arrastra aquí o toca para seleccionar · Máx. {MAX_FILES} archivos · JPG, PNG, MP4
          </p>
        </div>
      </div>

      {/* Media grid */}
      {media.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
          <AnimatePresence>
            {media.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1   }}
                exit={{    opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="relative group aspect-square rounded-xl overflow-hidden bg-bg-elevated"
              >
                <img
                  src={item.thumbnail_url || item.url}
                  alt=""
                  className="w-full h-full object-cover"
                />

                {/* Cover badge */}
                {item.is_cover && (
                  <div className="absolute top-1.5 left-1.5 bg-primary text-white
                                  text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-1">
                    <Star size={8} fill="white" /> Portada
                  </div>
                )}

                {/* Overlay actions */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100
                                transition-opacity duration-200 flex items-center justify-center gap-2">
                  {!item.is_cover && (
                    <button
                      onClick={() => handleSetCover(item.id)}
                      title="Usar como portada"
                      className="w-7 h-7 rounded-full bg-primary/90 flex items-center justify-center
                                 hover:bg-primary transition-colors"
                    >
                      <Star size={13} className="text-white" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    title="Eliminar"
                    className="w-7 h-7 rounded-full bg-error/90 flex items-center justify-center
                               hover:bg-error transition-colors"
                  >
                    <X size={13} className="text-white" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {media.length > 0 && (
        <p className="text-xs text-text-muted">
          {media.length}/{MAX_FILES} archivos · Toca la ⭐ para cambiar la foto de portada
        </p>
      )}
    </div>
  )
}
