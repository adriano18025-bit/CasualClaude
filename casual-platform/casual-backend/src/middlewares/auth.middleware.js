'use strict'

const fp = require('fastify-plugin')

// Decorate fastify with authenticate + role guard
async function authMiddleware (fastify) {

  // ---- authenticate: verifies JWT from Authorization header ----
  fastify.decorate('authenticate', async function (req, reply) {
    try {
      await req.jwtVerify()
    } catch (err) {
      reply.status(401).send({ error: 'No autorizado', message: 'Token inválido o expirado' })
    }
  })

  // ---- requireRole: checks user has one of the allowed roles ----
  fastify.decorate('requireRole', function (...roles) {
    return async function (req, reply) {
      try {
        await req.jwtVerify()
      } catch {
        return reply.status(401).send({ error: 'No autorizado' })
      }

      if (!roles.includes(req.user.role)) {
        return reply.status(403).send({ error: 'Acceso denegado', message: 'No tienes permisos para esta acción' })
      }
    }
  })

  // ---- requireAgeVerified: user must have confirmed +18 ----
  fastify.decorate('requireAgeVerified', async function (req, reply) {
    try {
      await req.jwtVerify()
    } catch {
      return reply.status(401).send({ error: 'No autorizado' })
    }

    // Fetch age_verified from DB (JWT doesn't carry it to keep token small)
    const { query } = require('../config/db')
    const { rows } = await query(
      'SELECT age_verified FROM users WHERE id = $1',
      [req.user.sub]
    )

    if (!rows[0]?.age_verified) {
      return reply.status(403).send({
        error:                     'Verificación de edad requerida',
        requires_age_verification: true
      })
    }
  })

  // ---- optionalAuth: attaches user if token present, doesn't fail if not ----
  fastify.decorate('optionalAuth', async function (req) {
    try {
      await req.jwtVerify()
    } catch {
      // no-op — user stays unauthenticated
    }
  })
}

module.exports = fp(authMiddleware)
