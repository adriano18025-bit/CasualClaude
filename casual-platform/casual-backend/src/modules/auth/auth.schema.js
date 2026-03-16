'use strict'

const { z } = require('zod')

const registerSchema = z.object({
  full_name: z
    .string()
    .min(2,  'El nombre debe tener al menos 2 caracteres')
    .max(120, 'El nombre no puede superar 120 caracteres')
    .trim(),

  email: z
    .string()
    .email('Email inválido')
    .toLowerCase()
    .trim(),

  phone: z
    .string()
    .regex(/^\+?[0-9]{7,20}$/, 'Número de teléfono inválido')
    .optional(),

  password: z
    .string()
    .min(8,  'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña no puede superar 72 caracteres')
    .regex(/[A-Z]/,  'Debe incluir al menos una mayúscula')
    .regex(/[0-9]/,  'Debe incluir al menos un número'),

  role: z
    .enum(['user', 'escort'], { errorMap: () => ({ message: 'Rol inválido' }) })
    .default('user'),

  age_confirmed: z
    .boolean()
    .refine(v => v === true, 'Debes confirmar que tienes 18 años o más')
})

const loginSchema = z.object({
  email: z
    .string()
    .email('Email inválido')
    .toLowerCase()
    .trim(),

  password: z
    .string()
    .min(1, 'La contraseña es requerida')
})

const googleAuthSchema = z.object({
  id_token: z
    .string()
    .min(1, 'Token de Google requerido')
})

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .email('Email inválido')
    .toLowerCase()
    .trim()
})

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token requerido'),

  password: z
    .string()
    .min(8,  'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña no puede superar 72 caracteres')
    .regex(/[A-Z]/,  'Debe incluir al menos una mayúscula')
    .regex(/[0-9]/,  'Debe incluir al menos un número')
})

const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Token requerido')
})

module.exports = {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema
}
