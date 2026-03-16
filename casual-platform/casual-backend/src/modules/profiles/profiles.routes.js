'use strict'

const profilesService = require('./profiles.service')
const {
  createProfileSchema,
  updateProfileSchema
} = require('./profiles.schema')

async function profilesRoutes (fastify) {

  // ---- POST /profiles  →  Create profile (escort only, once) ----
  fastify.post('/', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Profiles'], summary: 'Crear perfil de escort' }
  }, async (req, reply) => {
    const parsed = createProfileSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Validation error',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const profile = await profilesService.createProfile(req.user.sub, parsed.data)
    return reply.status(201).send(profile)
  })

  // ---- GET /profiles/me  →  Own profile (escort dashboard) ----
  fastify.get('/me', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Profiles'], summary: 'Ver mi perfil completo' }
  }, async (req, reply) => {
    const profile = await profilesService.getMyProfile(req.user.sub)
    return reply.send(profile)
  })

  // ---- PATCH /profiles/me  →  Update own profile ----
  fastify.patch('/me', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Profiles'], summary: 'Actualizar mi perfil' }
  }, async (req, reply) => {
    const parsed = updateProfileSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Validation error',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const profile = await profilesService.updateProfile(req.user.sub, parsed.data)
    return reply.send(profile)
  })

  // ---- PATCH /profiles/me/status  →  Pause / activate profile ----
  fastify.patch('/me/status', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Profiles'], summary: 'Activar o pausar mi perfil' }
  }, async (req, reply) => {
    const { is_active } = req.body
    if (typeof is_active !== 'boolean') {
      return reply.status(422).send({ error: 'is_active debe ser true o false' })
    }

    const result = await profilesService.toggleProfileStatus(req.user.sub, is_active)
    return reply.send(result)
  })

  // ---- GET /profiles/:id  →  Public profile (no auth required) ----
  fastify.get('/:id', {
    preHandler: [fastify.optionalAuth],
    schema: {
      tags: ['Profiles'],
      summary: 'Ver perfil público de una escort',
      params: {
        type: 'object',
        properties: { id: { type: 'string', format: 'uuid' } }
      }
    }
  }, async (req, reply) => {
    const profile = await profilesService.getPublicProfile(req.params.id)
    return reply.send(profile)
  })
}

module.exports = profilesRoutes
