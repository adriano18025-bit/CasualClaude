'use strict'

const authService = require('./auth.service')
const {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema
} = require('./auth.schema')

async function authRoutes (fastify, opts) {
  // ---- POST /auth/register ----
  fastify.post('/register', {
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    schema: {
      tags: ['Auth'],
      summary: 'Registro de nuevo usuario',
      body: {
        type: 'object',
        required: ['full_name', 'email', 'password', 'age_confirmed'],
        properties: {
          full_name:     { type: 'string' },
          email:         { type: 'string', format: 'email' },
          phone:         { type: 'string' },
          password:      { type: 'string' },
          age_confirmed: { type: 'boolean' }
        }
      }
    }
  }, async (req, reply) => {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Validation error',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const result = await authService.register(parsed.data, fastify)

    // Set refresh token in httpOnly cookie
    reply.setCookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path:     '/api/v1/auth',
      maxAge:   60 * 60 * 24 * 30  // 30 days
    })

    return reply.status(201).send({
      user:         result.user,
      access_token: result.accessToken
    })
  })

  // ---- POST /auth/login ----
  fastify.post('/login', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: {
      tags: ['Auth'],
      summary: 'Login con email y contraseña'
    }
  }, async (req, reply) => {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Validation error',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const result = await authService.login(parsed.data, fastify)

    reply.setCookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path:     '/api/v1/auth',
      maxAge:   60 * 60 * 24 * 30
    })

    return reply.send({
      user:         result.user,
      access_token: result.accessToken
    })
  })

  // ---- POST /auth/google ----
  fastify.post('/google', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: { tags: ['Auth'], summary: 'Login / registro con Google' }
  }, async (req, reply) => {
    const parsed = googleAuthSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({ error: 'id_token requerido' })
    }

    const result = await authService.googleAuth(parsed.data.id_token, fastify)

    if (result.requires_age_verification) {
      return reply.status(200).send(result)
    }

    reply.setCookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path:     '/api/v1/auth',
      maxAge:   60 * 60 * 24 * 30
    })

    return reply.send({
      user:         result.user,
      access_token: result.accessToken
    })
  })

  // ---- POST /auth/refresh ----
  fastify.post('/refresh', {
    schema: { tags: ['Auth'], summary: 'Renovar access token' }
  }, async (req, reply) => {
    const token = req.cookies?.refresh_token
    if (!token) {
      return reply.status(401).send({ error: 'Refresh token no encontrado' })
    }

    const result = await authService.refreshTokens(token, fastify)

    reply.setCookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path:     '/api/v1/auth',
      maxAge:   60 * 60 * 24 * 30
    })

    return reply.send({ access_token: result.accessToken })
  })

  // ---- POST /auth/logout ----
  fastify.post('/logout', {
    schema: { tags: ['Auth'], summary: 'Cerrar sesión' }
  }, async (req, reply) => {
    reply.clearCookie('refresh_token', { path: '/api/v1/auth' })
    return reply.send({ message: 'Sesión cerrada correctamente' })
  })

  // ---- GET /auth/verify-email ----
  fastify.get('/verify-email', {
    schema: {
      tags: ['Auth'],
      summary: 'Verificar email con token',
      querystring: { type: 'object', properties: { token: { type: 'string' } } }
    }
  }, async (req, reply) => {
    const parsed = verifyEmailSchema.safeParse(req.query)
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Token requerido' })
    }

    const result = await authService.verifyEmail(parsed.data.token)
    return reply.send(result)
  })

  // ---- POST /auth/forgot-password ----
  fastify.post('/forgot-password', {
    config: { rateLimit: { max: 3, timeWindow: '5 minutes' } },
    schema: { tags: ['Auth'], summary: 'Solicitar recuperación de contraseña' }
  }, async (req, reply) => {
    const parsed = forgotPasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({ error: 'Email inválido' })
    }

    const result = await authService.forgotPassword(parsed.data.email)
    return reply.send(result)
  })

  // ---- POST /auth/reset-password ----
  fastify.post('/reset-password', {
    config: { rateLimit: { max: 5, timeWindow: '5 minutes' } },
    schema: { tags: ['Auth'], summary: 'Restablecer contraseña con token' }
  }, async (req, reply) => {
    const parsed = resetPasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Validation error',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const result = await authService.resetPassword(parsed.data)
    return reply.send(result)
  })

  // ---- POST /auth/confirm-age ----
  fastify.post('/confirm-age', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Auth'], summary: 'Confirmar verificación de edad +18' }
  }, async (req, reply) => {
    const result = await authService.confirmAge(
      req.user.sub,
      req.ip
    )
    return reply.send(result)
  })

  // ---- GET /auth/me ----
  fastify.get('/me', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Auth'], summary: 'Obtener datos del usuario autenticado' }
  }, async (req, reply) => {
    const result = await authService.getMe(req.user.sub)
    return reply.send(result)
  })
}

module.exports = authRoutes
