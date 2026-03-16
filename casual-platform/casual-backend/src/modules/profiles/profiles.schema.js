'use strict'

const { z } = require('zod')

// ============================================================
// PROFILE SCHEMAS
// ============================================================

const createProfileSchema = z.object({
  stage_name:  z.string().min(2, 'Mínimo 2 caracteres').max(80).trim(),
  age:         z.number().int().min(18, 'Debes tener al menos 18 años').max(80),
  nationality: z.string().max(60).trim().optional(),
  bio:         z.string().max(1000).trim().optional(),
  height_cm:   z.number().int().min(140).max(220).optional(),
  weight_kg:   z.number().int().min(40).max(150).optional(),
  eye_color:   z.string().max(30).trim().optional(),
  hair_color:  z.string().max(30).trim().optional(),
  body_type:   z.string().max(40).trim().optional(),
  categories:  z.array(z.string().max(40)).max(5).default([]),
  languages:   z.array(z.string().length(2)).max(8).default([]),

  // Ubicación (todo opcional)
  country:     z.string().max(80).trim().optional(),
  city:        z.string().max(100).trim().optional(),
  district:    z.string().max(100).trim().optional(),

  // Contacto (todo opcional)
  whatsapp:       z.string().regex(/^\+?[0-9]{7,20}$/).optional().nullable(),
  telegram:       z.string().max(80).trim().optional().nullable(),
  phone:          z.string().regex(/^\+?[0-9]{7,20}$/).optional().nullable(),
  show_whatsapp:  z.boolean().default(true),
  show_telegram:  z.boolean().default(true),
  show_phone:     z.boolean().default(false)
})

const updateProfileSchema = createProfileSchema.partial()

// ============================================================
// POST (ANUNCIO) SCHEMAS
// ============================================================

const VALID_CATEGORIES = ['elite', 'vip', 'casual', 'masajes', 'webcam', 'trans', 'parejas']

const createPostSchema = z.object({
  title:       z.string().min(5, 'Mínimo 5 caracteres').max(150).trim(),
  description: z.string().min(20, 'Mínimo 20 caracteres').max(3000).trim(),
  category:    z.enum(VALID_CATEGORIES, { errorMap: () => ({ message: 'Categoría inválida' }) }),
  tags:        z.array(z.string().max(30)).max(10).default([])
})

const updatePostSchema = createPostSchema.partial().extend({
  status: z.enum(['active', 'paused']).optional()
})

// ============================================================
// FILTER / SEARCH SCHEMAS
// ============================================================

const listPostsQuerySchema = z.object({
  city:     z.string().max(100).optional(),
  category: z.enum(VALID_CATEGORIES).optional(),
  age_min:  z.coerce.number().int().min(18).max(80).default(18),
  age_max:  z.coerce.number().int().min(18).max(80).default(80),
  q:        z.string().max(100).optional(),
  page:     z.coerce.number().int().min(1).default(1),
  limit:    z.coerce.number().int().min(1).max(50).default(20),
  sort:     z.enum(['recent', 'popular', 'rating']).default('recent')
})

module.exports = {
  createProfileSchema,
  updateProfileSchema,
  createPostSchema,
  updatePostSchema,
  listPostsQuerySchema,
  VALID_CATEGORIES
}
