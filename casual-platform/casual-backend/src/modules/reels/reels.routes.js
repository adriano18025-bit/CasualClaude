'use strict'

const reelsService = require('./reels.service')

async function reelsRoutes (fastify) {

  // ── GET /reels  →  Public feed (cursor pagination) ──────
  fastify.get('/', {
    preHandler: [fastify.optionalAuth],
    schema: {
      tags: ['Reels'],
      summary: 'Feed de reels (scroll infinito)',
      querystring: {
        type: 'object',
        properties: {
          limit:  { type: 'integer', minimum: 1, maximum: 20 },
          cursor: { type: 'string' }
        }
      }
    }
  }, async (req, reply) => {
    const limit  = parseInt(req.query.limit  || '10')
    const cursor = req.query.cursor || null
    const result = await reelsService.getReelsFeed({ limit, cursor })
    return reply.send(result)
  })

  // ── GET /reels/mine  →  Escort's own reels ──────────────
  fastify.get('/mine', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Reels'], summary: 'Mis reels' }
  }, async (req, reply) => {
    const reels = await reelsService.getMyReels(req.user.sub)
    return reply.send(reels)
  })

  // ── POST /reels/upload  →  Upload reel video ────────────
  fastify.post('/upload', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Reels'], summary: 'Subir reel (multipart)' }
  }, async (req, reply) => {
    const data = await req.file()
    if (!data) {
      return reply.status(400).send({ error: 'No se recibió ningún archivo' })
    }

    const buffer  = await data.toBuffer()
    const caption = req.body?.caption || ''

    const file = {
      buffer,
      mimetype: data.mimetype,
      size:     buffer.length,
      filename: data.filename
    }

    const reel = await reelsService.uploadReel(req.user.sub, file, caption)
    return reply.status(201).send(reel)
  })

  // ── POST /reels/:id/view  →  Register view ───────────────
  fastify.post('/:id/view', {
    schema: {
      tags: ['Reels'],
      summary: 'Registrar vista de reel',
      params: { type: 'object', properties: { id: { type: 'string', format: 'uuid' } } }
    }
  }, async (req, reply) => {
    const result = await reelsService.incrementViews(req.params.id)
    return reply.send(result)
  })

  // ── POST /reels/:id/like  →  Like reel ───────────────────
  fastify.post('/:id/like', {
    preHandler: [fastify.optionalAuth],
    schema: { tags: ['Reels'], summary: 'Like a reel' }
  }, async (req, reply) => {
    const result = await reelsService.toggleLike(req.params.id, req.user?.sub || null)
    return reply.send(result)
  })

  // ── DELETE /reels/:id  →  Delete own reel ────────────────
  fastify.delete('/:id', {
    preHandler: [fastify.authenticate],
    schema: { tags: ['Reels'], summary: 'Eliminar reel' }
  }, async (req, reply) => {
    const result = await reelsService.deleteReel(req.user.sub, req.params.id)
    return reply.send(result)
  })
}

module.exports = reelsRoutes
