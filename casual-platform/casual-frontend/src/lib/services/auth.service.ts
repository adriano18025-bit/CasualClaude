import api from '@/lib/api'

export interface RegisterData {
  full_name:     string
  email:         string
  phone?:        string
  password:      string
  age_confirmed: boolean
  role:          'user' | 'escort'
}

export interface LoginData {
  email:    string
  password: string
}

export const authService = {
  register: async (data: RegisterData) => {
    const res = await api.post('/auth/register', data)
    return res.data
  },

  login: async (data: LoginData) => {
    const res = await api.post('/auth/login', data)
    return res.data
  },

  googleAuth: async (idToken: string) => {
    const res = await api.post('/auth/google', { id_token: idToken })
    return res.data
  },

  confirmAge: async () => {
    const res = await api.post('/auth/confirm-age')
    return res.data
  },

  forgotPassword: async (email: string) => {
    const res = await api.post('/auth/forgot-password', { email })
    return res.data
  },

  resetPassword: async (token: string, password: string) => {
    const res = await api.post('/auth/reset-password', { token, password })
    return res.data
  },

  me: async () => {
    const res = await api.get('/auth/me')
    return res.data
  },
}
