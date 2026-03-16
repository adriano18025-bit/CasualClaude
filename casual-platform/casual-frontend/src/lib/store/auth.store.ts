import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import Cookies from 'js-cookie'
import api from '@/lib/api'

interface User {
  id:              string
  full_name:       string
  email:           string
  role:            'user' | 'escort' | 'admin'
  is_verified:     boolean
  age_verified:    boolean
  profile_id?:     string
  membership_plan?: string
}

interface AuthState {
  user:            User | null
  isLoading:       boolean
  isAuthenticated: boolean
  setUser:         (user: User, token: string) => void
  logout:          () => void
  refreshUser:     () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user:            null,
      isLoading:       false,
      isAuthenticated: false,

      setUser: (user, token) => {
        Cookies.set('access_token', token, {
          expires:  1 / 96, // 15 minutes
          secure:   process.env.NODE_ENV === 'production',
          sameSite: 'strict',
        })
        set({ user, isAuthenticated: true })
      },

      logout: async () => {
        try { await api.post('/auth/logout') } catch {}
        Cookies.remove('access_token')
        set({ user: null, isAuthenticated: false })
        window.location.href = '/auth/login'
      },

      refreshUser: async () => {
        try {
          set({ isLoading: true })
          const { data } = await api.get('/auth/me')
          set({ user: data, isAuthenticated: true })
        } catch {
          set({ user: null, isAuthenticated: false })
        } finally {
          set({ isLoading: false })
        }
      },
    }),
    {
      name:    'casual-auth',
      partialize: (s) => ({ user: s.user, isAuthenticated: s.isAuthenticated }),
    }
  )
)
