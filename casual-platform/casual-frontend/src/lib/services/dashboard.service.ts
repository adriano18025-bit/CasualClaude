import api from '@/lib/api'

// ── Types ────────────────────────────────────────────────

export interface MyPost {
  id:             string
  title:          string
  category:       string
  status:         'active' | 'paused' | 'expired' | 'draft' | 'banned'
  views_count:    number
  contact_clicks: number
  published_at:   string
  expires_at:     string
  created_at:     string
  cover_url:      string | null
  media_count:    number
}

export interface MyProfile {
  id:                       string
  stage_name:               string
  age:                      number
  nationality:              string | null
  bio:                      string | null
  height_cm:                number | null
  weight_kg:                number | null
  eye_color:                string | null
  hair_color:               string | null
  body_type:                string | null
  categories:               string[]
  languages:                string[]
  is_active:                boolean
  is_premium:               boolean
  is_verified:              boolean
  rating_avg:               number
  views_count:              number
  country:                  string | null
  city:                     string | null
  district:                 string | null
  whatsapp:                 string | null
  telegram:                 string | null
  phone:                    string | null
  show_whatsapp:            boolean
  show_telegram:            boolean
  show_phone:               boolean
  has_active_membership:    boolean
  membership_expires_at:    string | null
  active_posts_count:       number
}

export interface CreatePostData {
  title:       string
  description: string
  category:    string
  tags?:       string[]
}

export interface UpdatePostData extends Partial<CreatePostData> {
  status?: 'active' | 'paused'
}

export interface StatsData {
  total_views:         number
  total_clicks:        number
  views_last_7_days:   number[]
  clicks_last_7_days:  number[]
  posts_active:        number
  posts_expired:       number
  conversion_rate:     number
}

// ── Dashboard service ────────────────────────────────────

export const dashboardService = {

  // Profile
  getMyProfile: async (): Promise<MyProfile> => {
    const res = await api.get('/profiles/me')
    return res.data
  },

  updateProfile: async (data: Partial<MyProfile>): Promise<MyProfile> => {
    const res = await api.patch('/profiles/me', data)
    return res.data
  },

  toggleProfileStatus: async (is_active: boolean) => {
    const res = await api.patch('/profiles/me/status', { is_active })
    return res.data
  },

  // Posts
  getMyPosts: async (): Promise<MyPost[]> => {
    const res = await api.get('/posts/mine')
    return res.data
  },

  createPost: async (data: CreatePostData): Promise<MyPost> => {
    const res = await api.post('/posts', data)
    return res.data
  },

  updatePost: async (id: string, data: UpdatePostData): Promise<MyPost> => {
    const res = await api.patch(`/posts/${id}`, data)
    return res.data
  },

  deletePost: async (id: string) => {
    const res = await api.delete(`/posts/${id}`)
    return res.data
  },

  // Media upload
  uploadMedia: async (postId: string, file: File, isCover = false): Promise<void> => {
    const form = new FormData()
    form.append('file', file)
    form.append('post_id', postId)
    form.append('is_cover', String(isCover))
    await api.post('/media/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  getPostMedia: async (postId: string) => {
    const res = await api.get(`/media/post/${postId}`)
    return res.data
  },

  deleteMedia: async (mediaId: string) => {
    const res = await api.delete(`/media/${mediaId}`)
    return res.data
  },

  setCoverMedia: async (mediaId: string, postId: string) => {
    const res = await api.patch(`/media/${mediaId}/cover`, { post_id: postId })
    return res.data
  },

  // Stats (computed from posts data)
  getStats: async (): Promise<StatsData> => {
    const posts: MyPost[] = await dashboardService.getMyPosts()
    const total_views  = posts.reduce((s, p) => s + p.views_count, 0)
    const total_clicks = posts.reduce((s, p) => s + p.contact_clicks, 0)
    const posts_active  = posts.filter(p => p.status === 'active').length
    const posts_expired = posts.filter(p => p.status === 'expired').length
    const conversion_rate = total_views > 0
      ? parseFloat(((total_clicks / total_views) * 100).toFixed(1))
      : 0
    // Placeholder day arrays — replace with real endpoint when available
    return {
      total_views, total_clicks,
      views_last_7_days:  Array(7).fill(0),
      clicks_last_7_days: Array(7).fill(0),
      posts_active, posts_expired, conversion_rate,
    }
  },

  // Membership
  createMembershipPayment: async () => {
    const res = await api.post('/payments/membership')
    return res.data   // { checkout_url, payment_id }
  },

  // Boost
  createBoostPayment: async (postId: string) => {
    const res = await api.post('/payments/boost', { post_id: postId })
    return res.data   // { checkout_url, payment_id }
  },
}
