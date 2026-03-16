'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Film, Upload, X, ChevronLeft, CheckCircle2, Loader2 } from 'lucide-react'
import { clsx } from 'clsx'
import toast from 'react-hot-toast'
import Button from '@/components/ui/Button'
import { reelsService } from '@/lib/services/reels.service'

const MAX_SIZE_MB = 200
const ACCEPTED    = 'video/mp4,video/webm,video/quicktime'

export default function UploadReelPage() {
  const router   = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  const [file,      setFile]      = useState<File | null>(null)
  const [preview,   setPreview]   = useState<string | null>(null)
  const [caption,   setCaption]   = useState('')
  const [dragOver,  setDragOver]  = useState(false)
  const [uploading, setUploading] = useState(false)
  const [done,      setDone]      = useState(false)

  const handleFile = (f: File) => {
    if (f.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`El video no puede superar ${MAX_SIZE_MB}MB`)
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    try {
      await reelsService.uploadReel(file, caption || undefined)
      setDone(true)
      toast.success('¡Reel publicado!')
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Error al subir el reel')
    } finally {
      setUploading(false)
    }
  }

  const clearFile = () => {
    setFile(null)
    if (preview) URL.revokeObjectURL(preview)
    setPreview(null)
  }

  // ── Success screen ────────────────────────────────────────
  if (done) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
          className="w-20 h-20 rounded-full bg-primary-dim flex items-center justify-center"
        >
          <CheckCircle2 size={40} className="text-primary" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="text-center"
        >
          <h2 className="font-display text-2xl font-bold text-text-primary">¡Reel publicado!</h2>
          <p className="text-sm text-text-secondary mt-1">Tu video ya está visible en el feed</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex gap-3"
        >
          <button
            onClick={() => router.push('/reels')}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold
                       hover:shadow-glow-sm transition-all"
          >
            Ver Reels
          </button>
          <button
            onClick={() => { setDone(false); clearFile(); setCaption('') }}
            className="px-5 py-2.5 rounded-xl border border-border-medium
                       text-text-secondary text-sm hover:border-border-strong transition-all"
          >
            Subir otro
          </button>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 max-w-lg">

      {/* Header */}
      <div>
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors mb-4"
        >
          <ChevronLeft size={16} /> Volver
        </button>
        <h1 className="font-display text-2xl font-bold text-text-primary">Subir Reel</h1>
        <p className="text-sm text-text-secondary mt-0.5">
          Videos verticales · MP4 o WebM · Máx. {MAX_SIZE_MB}MB
        </p>
      </div>

      {/* Drop zone / Preview */}
      <AnimatePresence mode="wait">
        {!file ? (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{    opacity: 0 }}
            onDragOver={e => { e.preventDefault(); setDragOver(true)  }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={clsx(
              'flex flex-col items-center justify-center gap-4 cursor-pointer',
              'border-2 border-dashed rounded-2xl transition-all duration-200',
              'aspect-[9/16] max-h-[70vh]',
              dragOver
                ? 'border-primary bg-primary-dim'
                : 'border-border-medium hover:border-border-strong bg-bg-elevated'
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED}
              className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <div className="w-16 h-16 rounded-2xl bg-bg-surface flex items-center justify-center">
              <Film size={28} className={dragOver ? 'text-primary' : 'text-text-muted'} />
            </div>
            <div className="text-center px-6">
              <p className="text-sm font-medium text-text-primary">
                {dragOver ? 'Suelta aquí' : 'Toca para seleccionar video'}
              </p>
              <p className="text-xs text-text-muted mt-1">
                Formato vertical recomendado (9:16)
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1   }}
            exit={{    opacity: 0             }}
            className="relative aspect-[9/16] max-h-[70vh] rounded-2xl overflow-hidden bg-black"
          >
            <video
              src={preview!}
              controls
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            {/* Remove button */}
            <button
              onClick={clearFile}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70
                         flex items-center justify-center hover:bg-black/90 transition-colors"
            >
              <X size={16} className="text-white" />
            </button>
            {/* File info */}
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
              <p className="text-xs text-white/80 truncate">{file.name}</p>
              <p className="text-xs text-white/50">
                {(file.size / (1024 * 1024)).toFixed(1)} MB
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Caption */}
      <AnimatePresence>
        {file && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{    opacity: 0       }}
            className="flex flex-col gap-1.5"
          >
            <label className="text-xs font-medium text-text-secondary uppercase tracking-wide">
              Descripción <span className="text-text-muted font-normal normal-case">(opcional)</span>
            </label>
            <textarea
              value={caption}
              onChange={e => setCaption(e.target.value)}
              rows={3}
              maxLength={300}
              placeholder="Cuéntale algo al mundo... ✨"
              className="w-full bg-bg-elevated border border-border-subtle rounded-xl px-4 py-3
                         text-sm text-text-primary placeholder-text-muted
                         focus:outline-none focus:border-border-medium resize-none transition-colors"
            />
            <div className="flex justify-between">
              <p className="text-xs text-text-muted">Máx. 300 caracteres</p>
              <p className="text-xs text-text-muted">{caption.length}/300</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload button */}
      {file && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button onClick={handleUpload} loading={uploading} type="button">
            {uploading
              ? 'Subiendo...'
              : <><Upload size={16} /> Publicar Reel</>
            }
          </Button>
        </motion.div>
      )}
    </div>
  )
}
