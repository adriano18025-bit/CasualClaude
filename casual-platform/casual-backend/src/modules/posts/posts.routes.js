'use strict'

const postsService = require('./posts.service')
const {
  createPostSchema,
  updatePostSchema,
  listPostsQuerySchema
} = require('../profiles/profiles.schema')

async function postsRoutes (fastify) {

  // ---- GET /posts  →  Public feed with filters (no auth) ----
  fastify.get('/', {
    preHandler: [fastify.optionalAuth],
    schema: {
      tags:    ['Posts'],
      summary: 'Feed público de anuncios',
      querystring: {
        type: 'object',
        properties: {
          city:     { type: 'string' },
          category: { type: 'string' },
          age_min:  { type: 'integer' },
          age_max:  { type: 'integer' },
          q:        { type: 'string' },
          page:     { type: 'integer' },
          limit:    { type: 'integer' },
          sort:     { type: 'string', enum: ['recent', 'popular', 'rating'] }
        }
      }
    }
  }, async (req, reply) => {
    const parsed = listPostsQuerySchema.safeParse(req.query)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Parámetros inválidos',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const result = await postsService.listPosts(parsed.data)
    return reply.send(result)
  })

  // ---- GET /posts/mine  →  Escort's own posts (dashboard) ----
  fastify.get('/mine', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Posts'], summary: 'Mis anuncios (panel de escort)' }
  }, async (req, reply) => {
    const posts = await postsService.getMyPosts(req.user.sub)
    return reply.send(posts)
  })

  // ---- GET /posts/:id  →  Single post (no auth) ----
  fastify.get('/:id', {
    preHandler: [fastify.optionalAuth],
    schema: {
      tags:    ['Posts'],
      summary: 'Ver anuncio completo',
      params: {
        type: 'object',
        properties: { id: { type: 'string', format: 'uuid' } }
      }
    }
  }, async (req, reply) => {
    const post = await postsService.getPost(req.params.id)
    return reply.send(post)
  })

  // ---- POST /posts  →  Create post (escort only) ----
  fastify.post('/', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Posts'], summary: 'Crear nuevo anuncio' }
  }, async (req, reply) => {
    const parsed = createPostSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Validation error',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const post = await postsService.createPost(req.user.sub, parsed.data)
    return reply.status(201).send(post)
  })

  // ---- PATCH /posts/:id  →  Update own post ----
  fastify.patch('/:id', {
    preHandler: [fastify.authenticate],
    schema: {
      tags:    ['Posts'],
      summary: 'Editar anuncio',
      params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } }
    }
  }, async (req, reply) => {
    const parsed = updatePostSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(422).send({
        error:   'Validation error',
        details: parsed.error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
      })
    }

    const post = await postsService.updatePost(req.user.sub, req.params.id, parsed.data)
    return reply.send(post)
  })

  // ---- DELETE /posts/:id  →  Delete own post ----
  fastify.delete('/:id', {
    preHandler: [fastify.authenticate],
    schema: {
      tags:    ['Posts'],
      summary: 'Eliminar anuncio',
      params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } }
    }
  }, async (req, reply) => {
    const result = await postsService.deletePost(req.user.sub, req.params.id)
    return reply.send(result)
  })

  // ---- POST /posts/:id/contact-click  →  Track WhatsApp/Telegram tap ----
  fastify.post('/:id/contact-click', {
    schema: {
      tags:    ['Posts'],
      summary: 'Registrar clic en botón de contacto',
      params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } }
    }
  }, async (req, reply) => {
    const result = await postsService.registerContactClick(req.params.id)
    return reply.send(result)
  })
}

module.exports = postsRoutes
