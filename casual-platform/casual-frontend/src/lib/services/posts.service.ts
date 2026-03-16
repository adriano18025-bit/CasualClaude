import api from '@/lib/api'

export interface Post {
  id:             string
  title:          string
  description:    string
  category:       string
  tags:           string[]
  views_count:    number
  published_at:   string
  is_boosted:     boolean
  profile_id:     string
  stage_name:     string
  age:            number
  is_premium:     boolean
  is_verified:    boolean
  rating_avg:     number
  city:           string | null
  district:       string | null
  cover_url:      string | null
  cover_thumbnail:string | null
  whatsapp?:      string | null
  telegram?:      string | null
  media?:         MediaItem[]
  contact_clicks: number
}

export interface MediaItem {
  id:            string
  url:           string
  thumbnail_url: string | null
  type:          'photo' | 'video'
  is_cover:      boolean
  sort_order:    number
}

export interface Profile {
  id:            string
  stage_name:    string
  age:           number
  nationality:   string | null
  bio:           string | null
  height_cm:     number | null
  weight_kg:     number | null
  eye_color:     string | null
  hair_color:    string | null
  body_type:     string | null
  categories:    string[]
  languages:     string[]
  is_premium:    boolean
  is_verified:   boolean
  rating_avg:    number
  reviews_count: number
  views_count:   number
  last_seen:     string
  city:          string | null
  district:      string | null
  country:       string | null
  whatsapp:      string | null
  telegram:      string | null
  phone:         string | null
  media:         MediaItem[]
  recent_reviews: Review[]
}

export interface Review {
  rating:     number
  comment:    string | null
  created_at: string
}

export interface ListPostsParams {
  city?:     string
  category?: string
  age_min?:  number
  age_max?:  number
  q?:        string
  page?:     number
  limit?:    number
  sort?:     'recent' | 'popular' | 'rating'
}

export interface PaginatedPosts {
  data:       Post[]
  pagination: {
    total:    number
    page:     number
    limit:    number
    pages:    number
    has_next: boolean
  }
}

export const postsService = {
  list: async (params: ListPostsParams = {}): Promise<PaginatedPosts> => {
    const res = await api.get('/posts', { params })
    return res.data
  },

  get: async (id: string): Promise<Post> => {
    const res = await api.get(`/posts/${id}`)
    return res.data
  },

  registerContactClick: async (id: string) => {
    await api.post(`/posts/${id}/contact-click`).catch(() => {})
  },
}

export const profilesService = {
  get: async (id: string): Promise<Profile> => {
    const res = await api.get(`/profiles/${id}`)
    return res.data
  },
}
