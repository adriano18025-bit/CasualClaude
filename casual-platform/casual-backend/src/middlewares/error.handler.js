'use strict'

function errorHandler (err, req, reply) {
  const statusCode = err.statusCode || err.status || 500

  // Zod / validation errors
  if (err.name === 'ZodError') {
    return reply.status(422).send({
      error:   'Validation error',
      details: err.errors
    })
  }

  // Fastify JWT errors
  if (err.code === 'FST_JWT_NO_AUTHORIZATION_IN_HEADER' ||
      err.code === 'FST_JWT_AUTHORIZATION_TOKEN_EXPIRED' ||
      err.code === 'FST_JWT_AUTHORIZATION_TOKEN_INVALID') {
    return reply.status(401).send({ error: 'No autorizado', message: err.message })
  }

  // PostgreSQL unique violation
  if (err.code === '23505') {
    return reply.status(409).send({ error: 'Conflicto', message: 'El recurso ya existe' })
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    return reply.status(400).send({ error: 'Referencia inválida', message: 'Recurso relacionado no encontrado' })
  }

  // Known business errors (thrown with statusCode)
  if (statusCode < 500) {
    return reply.status(statusCode).send({ error: err.message })
  }

  // Unknown server error
  req.log.error({ err }, 'Unhandled error')
  return reply.status(500).send({
    error: 'Error interno del servidor',
    ...(process.env.NODE_ENV !== 'production' && { detail: err.message })
  })
}

module.exports = errorHandler
