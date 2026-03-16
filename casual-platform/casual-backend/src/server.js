'use strict'

require('dotenv').config()

const Fastify        = require('fastify')
const cors           = require('@fastify/cors')
const helmet         = require('@fastify/helmet')
const jwt            = require('@fastify/jwt')
const cookie         = require('@fastify/cookie')
const rateLimit      = require('@fastify/rate-limit')
const swagger        = require('@fastify/swagger')
const swaggerUi      = require('@fastify/swagger-ui')

const authMiddleware = require('./middlewares/auth.middleware')
const errorHandler   = require('./middlewares/error.handler')
const authRoutes     = require('./modules/auth/auth.routes')

const { getPool }    = require('./config/db')

const PREFIX = process.env.API_PREFIX || '/api/v1'
const PORT   = parseInt(process.env.PORT || '4000')
const HOST   = process.env.HOST || '0.0.0.0'

// ---- Build app ----
async function buildApp () {
  const fastify = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
      transport: process.env.NODE_ENV !== 'production'
        ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss' } }
        : undefined
    },
    trustProxy: true
  })

  // ---- Plugins ----

  await fastify.register(helmet, {
    contentSecurityPolicy: false  // handled by frontend
  })

  await fastify.register(cors, {
    origin:      process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods:     ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
  })

  await fastify.register(cookie, {
    secret: process.env.COOKIE_SECRET || 'casual-cookie-secret-change-me'
  })

  await fastify.register(jwt, {
    secret: {
      private: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
      public:  process.env.JWT_ACCESS_SECRET || 'dev-access-secret'
    },
    sign: { algorithm: 'HS256' }
  })

  await fastify.register(rateLimit, {
    global:     true,
    max:        parseInt(process.env.RATE_LIMIT_MAX || '100'),
    timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '60000'),
    keyGenerator: (req) => req.ip
  })

  // ---- Swagger docs ----
  await fastify.register(swagger, {
    openapi: {
      info: {
        title:       'CASUAL API',
        description: 'API REST para la plataforma CASUAL',
        version:     '1.0.0'
      },
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
        }
      },
      security: [{ bearerAuth: [] }]
    }
  })

  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: { docExpansion: 'list', deepLinking: false }
  })

  // ---- Auth middleware (decorators) ----
  await fastify.register(authMiddleware)

  // ---- Error handler ----
  fastify.setErrorHandler(errorHandler)

  // ---- Health check ----
  fastify.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  }))

  // ---- Routes ----
  await fastify.register(authRoutes, { prefix: `${PREFIX}/auth` })

  await fastify.register(require('./modules/profiles/profiles.routes'), { prefix: `${PREFIX}/profiles` })
  await fastify.register(require('./modules/posts/posts.routes'),       { prefix: `${PREFIX}/posts` })

  // Future modules:
  // await fastify.register(require('./modules/reels/reels.routes'),       { prefix: `${PREFIX}/reels` })
  // await fastify.register(require('./modules/payments/payments.routes'), { prefix: `${PREFIX}/payments` })
  // await fastify.register(require('./modules/media/media.routes'),       { prefix: `${PREFIX}/media` })

  return fastify
}

// ---- Start server ----
async function start () {
  let app
  try {
    app = await buildApp()

    // Test DB connection
    await getPool().query('SELECT 1')
    app.log.info('[DB] Connected to PostgreSQL')

    await app.listen({ port: PORT, host: HOST })
    app.log.info(`[Server] Running on http://${HOST}:${PORT}`)
    app.log.info(`[Docs]   Swagger UI → http://localhost:${PORT}/docs`)
  } catch (err) {
    console.error('[Server] Fatal error:', err)
    process.exit(1)
  }

  // Graceful shutdown
  const shutdown = async (signal) => {
    app.log.info(`[Server] ${signal} received — shutting down...`)
    await app.close()
    await getPool().end()
    process.exit(0)
  }

  process.on('SIGINT',  () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

start()
