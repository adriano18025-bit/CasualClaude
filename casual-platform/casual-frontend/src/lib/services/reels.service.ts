import api from '@/lib/api'

export interface Reel {
  id:            string
  video_url:     string
  thumbnail_url: string | null
  caption:       string | null
  duration_secs: number | null
  views_count:   number
  likes_count:   number
  created_at:    string
  profile_id:    string
  stage_name:    string
  is_verified:   boolean
  is_premium:    boolean
  city:          string | null
  district:      string | null
  whatsapp:      string | null
  telegram:      string | null
}

export interface ReelsFeedResponse {
  data:        Reel[]
  next_cursor: string | null
  has_more:    boolean
}

export const reelsService = {
  getFeed: async (cursor?: string | null, limit = 10): Promise<ReelsFeedResponse> => {
    const params: Record<string, any> = { limit }
    if (cursor) params.cursor = cursor
    const res = await api.get('/reels', { params })
    return res.data
  },

  registerView: async (id: string) => {
    await api.post(`/reels/${id}/view`).catch(() => {})
  },

  uploadReel: async (file: File, caption?: string) => {
    const form = new FormData()
    form.append('file', file)
    if (caption) form.append('caption', caption)
    const res = await api.post('/reels/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  deleteReel: async (id: string) => {
    const res = await api.delete(`/reels/${id}`)
    return res.data
  },

  getMyReels: async () => {
    const res = await api.get('/reels/mine')
    return res.data
  },
}
