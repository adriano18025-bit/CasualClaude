'use strict'

const bcrypt        = require('bcryptjs')
const { randomUUID } = require('crypto')
const { query, withTransaction } = require('../../config/db')
const { sendVerificationEmail, sendPasswordResetEmail } = require('../../config/email')

const BCRYPT_ROUNDS = 12

// ---- helpers ----

function buildTokenPayload (user) {
  return {
    sub:   user.id,
    email: user.email,
    role:  user.role
  }
}

// ---- REGISTER ----

async function register (data, fastify) {
  const { full_name, email, phone, password, age_confirmed, role = 'user' } = data

  // 1. Check duplicate email
  const { rows: existing } = await query(
    'SELECT id FROM users WHERE email = $1',
    [email]
  )
  if (existing.length > 0) {
    const err = new Error('Este email ya está registrado')
    err.statusCode = 409
    throw err
  }

  // 2. Hash password
  const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  // 3. Create user + verification token in transaction
  const verifyToken = randomUUID()

  const user = await withTransaction(async (client) => {
    // Insert user
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, age_verified, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, full_name, email, role`,
      [full_name, email, phone || null, password_hash, age_confirmed, role]
    )
    const newUser = rows[0]

    // Store verification token (expires 24h)
    await client.query(
      `INSERT INTO age_verifications (user_id, ip_address, expires_at)
       VALUES ($1, '0.0.0.0', NOW() + INTERVAL '24 hours')`,
      [newUser.id]
    )

    // Store email verify token in notifications table (reusing jsonb data field)
    await client.query(
      `INSERT INTO notifications (user_id, type, title, body, data)
       VALUES ($1, 'email_verify', 'Verifica tu email', $2, $3)`,
      [
        newUser.id,
        `Hola ${full_name}, verifica tu cuenta.`,
        JSON.stringify({ token: verifyToken, expires_at: new Date(Date.now() + 86400000) })
      ]
    )

    return newUser
  })

  // 4. Send verification email (non-blocking)
  sendVerificationEmail(email, full_name, verifyToken).catch(err => {
    console.error('[Auth] Failed to send verification email:', err.message)
  })

  // 5. Issue tokens immediately (user can use app, just not post)
  const accessToken  = fastify.jwt.sign(buildTokenPayload(user), { expiresIn: process.env.JWT_ACCESS_EXPIRES  || '15m' })
  const refreshToken = fastify.jwt.sign({ sub: user.id, type: 'refresh' }, { expiresIn: process.env.JWT_REFRESH_EXPIRES || '30d' })

  return {
    user:  { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
    accessToken,
    refreshToken
  }
}

// ---- LOGIN ----

async function login (data, fastify) {
  const { email, password } = data

  // 1. Find user
  const { rows } = await query(
    `SELECT id, full_name, email, role, password_hash, is_active, is_banned, is_verified
     FROM users
     WHERE email = $1 AND provider = 'email'`,
    [email]
  )

  const user = rows[0]

  // Constant-time failure (prevent user enumeration)
  if (!user) {
    await bcrypt.compare(password, '$2b$12$invalidhashfortimingattackprevention000000000000000000')
    const err = new Error('Email o contraseña incorrectos')
    err.statusCode = 401
    throw err
  }

  if (user.is_banned) {
    const err = new Error('Esta cuenta ha sido suspendida')
    err.statusCode = 403
    throw err
  }

  if (!user.is_active) {
    const err = new Error('Esta cuenta está desactivada')
    err.statusCode = 403
    throw err
  }

  // 2. Verify password
  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) {
    const err = new Error('Email o contraseña incorrectos')
    err.statusCode = 401
    throw err
  }

  // 3. Update last login
  await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id])

  // 4. Issue tokens
  const accessToken  = fastify.jwt.sign(buildTokenPayload(user), { expiresIn: process.env.JWT_ACCESS_EXPIRES  || '15m' })
  const refreshToken = fastify.jwt.sign({ sub: user.id, type: 'refresh' }, { expiresIn: process.env.JWT_REFRESH_EXPIRES || '30d' })

  return {
    user: {
      id:          user.id,
      full_name:   user.full_name,
      email:       user.email,
      role:        user.role,
      is_verified: user.is_verified
    },
    accessToken,
    refreshToken
  }
}

// ---- GOOGLE OAUTH ----

async function googleAuth (idToken, fastify) {
  const { OAuth2Client } = require('google-auth-library')
  const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)

  // Verify Google token
  let payload
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    })
    payload = ticket.getPayload()
  } catch {
    const err = new Error('Token de Google inválido')
    err.statusCode = 401
    throw err
  }

  const { sub: googleId, email, name, picture } = payload

  // Upsert user
  const { rows } = await query(
    `INSERT INTO users (full_name, email, avatar_url, provider, provider_id, is_verified, age_verified)
     VALUES ($1, $2, $3, 'google', $4, TRUE, FALSE)
     ON CONFLICT (email) DO UPDATE
       SET full_name   = EXCLUDED.full_name,
           avatar_url  = EXCLUDED.avatar_url,
           provider_id = EXCLUDED.provider_id,
           updated_at  = NOW()
     RETURNING id, full_name, email, role, is_verified, age_verified`,
    [name, email, picture, googleId]
  )

  const user = rows[0]

  if (!user.age_verified) {
    // Return partial token — frontend must redirect to age verification
    return {
      requires_age_verification: true,
      user: { id: user.id, email: user.email }
    }
  }

  const accessToken  = fastify.jwt.sign(buildTokenPayload(user), { expiresIn: process.env.JWT_ACCESS_EXPIRES  || '15m' })
  const refreshToken = fastify.jwt.sign({ sub: user.id, type: 'refresh' }, { expiresIn: process.env.JWT_REFRESH_EXPIRES || '30d' })

  return {
    user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
    accessToken,
    refreshToken
  }
}

// ---- REFRESH TOKEN ----

async function refreshTokens (token, fastify) {
  let payload
  try {
    payload = fastify.jwt.verify(token)
  } catch {
    const err = new Error('Refresh token inválido o expirado')
    err.statusCode = 401
    throw err
  }

  if (payload.type !== 'refresh') {
    const err = new Error('Token inválido')
    err.statusCode = 401
    throw err
  }

  // Fetch fresh user data
  const { rows } = await query(
    'SELECT id, full_name, email, role, is_active, is_banned FROM users WHERE id = $1',
    [payload.sub]
  )

  const user = rows[0]
  if (!user || !user.is_active || user.is_banned) {
    const err = new Error('Usuario no disponible')
    err.statusCode = 401
    throw err
  }

  const accessToken  = fastify.jwt.sign(buildTokenPayload(user), { expiresIn: process.env.JWT_ACCESS_EXPIRES  || '15m' })
  const newRefreshToken = fastify.jwt.sign({ sub: user.id, type: 'refresh' }, { expiresIn: process.env.JWT_REFRESH_EXPIRES || '30d' })

  return { accessToken, refreshToken: newRefreshToken }
}

// ---- VERIFY EMAIL ----

async function verifyEmail (token) {
  // Find notification with this token
  const { rows } = await query(
    `SELECT n.user_id, n.data
     FROM notifications n
     WHERE n.type = 'email_verify'
       AND n.data->>'token' = $1
       AND (n.data->>'expires_at')::timestamptz > NOW()
     LIMIT 1`,
    [token]
  )

  if (rows.length === 0) {
    const err = new Error('Token inválido o expirado')
    err.statusCode = 400
    throw err
  }

  const { user_id } = rows[0]

  await withTransaction(async (client) => {
    await client.query(
      'UPDATE users SET is_verified = TRUE WHERE id = $1',
      [user_id]
    )
    await client.query(
      `DELETE FROM notifications WHERE user_id = $1 AND type = 'email_verify'`,
      [user_id]
    )
  })

  return { message: 'Email verificado correctamente' }
}

// ---- FORGOT PASSWORD ----

async function forgotPassword (email) {
  const { rows } = await query(
    'SELECT id, full_name FROM users WHERE email = $1 AND provider = $2',
    [email, 'email']
  )

  // Always return success (prevent email enumeration)
  if (rows.length === 0) return { message: 'Si el email existe, recibirás instrucciones.' }

  const user  = rows[0]
  const token = randomUUID()

  // Store reset token in notifications
  await query(
    `INSERT INTO notifications (user_id, type, title, body, data)
     VALUES ($1, 'password_reset', 'Recuperación de contraseña', 'Token de reset', $2)
     ON CONFLICT DO NOTHING`,
    [
      user.id,
      JSON.stringify({ token, expires_at: new Date(Date.now() + 3600000) })  // 1 hour
    ]
  )

  sendPasswordResetEmail(email, user.full_name, token).catch(err => {
    console.error('[Auth] Failed to send reset email:', err.message)
  })

  return { message: 'Si el email existe, recibirás instrucciones.' }
}

// ---- RESET PASSWORD ----

async function resetPassword ({ token, password }) {
  const { rows } = await query(
    `SELECT user_id FROM notifications
     WHERE type = 'password_reset'
       AND data->>'token' = $1
       AND (data->>'expires_at')::timestamptz > NOW()
     LIMIT 1`,
    [token]
  )

  if (rows.length === 0) {
    const err = new Error('Token inválido o expirado')
    err.statusCode = 400
    throw err
  }

  const { user_id } = rows[0]
  const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  await withTransaction(async (client) => {
    await client.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [password_hash, user_id]
    )
    await client.query(
      `DELETE FROM notifications WHERE user_id = $1 AND type = 'password_reset'`,
      [user_id]
    )
  })

  return { message: 'Contraseña actualizada correctamente' }
}

// ---- CONFIRM AGE (+18) ----

async function confirmAge (userId, ipAddress) {
  await query(
    `UPDATE users SET age_verified = TRUE WHERE id = $1`,
    [userId]
  )

  await query(
    `INSERT INTO age_verifications (user_id, ip_address)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, ipAddress]
  )

  return { message: 'Edad verificada correctamente' }
}

// ---- GET ME ----

async function getMe (userId) {
  const { rows } = await query(
    `SELECT
       u.id, u.full_name, u.email, u.phone, u.avatar_url,
       u.role, u.is_verified, u.age_verified, u.created_at,
       p.id           AS profile_id,
       p.stage_name,
       p.is_premium,
       m.plan         AS membership_plan,
       m.status       AS membership_status,
       m.expires_at   AS membership_expires_at
     FROM users u
     LEFT JOIN profiles    p ON p.user_id = u.id
     LEFT JOIN memberships m ON m.user_id = u.id AND m.status = 'active'
     WHERE u.id = $1`,
    [userId]
  )

  if (rows.length === 0) {
    const err = new Error('Usuario no encontrado')
    err.statusCode = 404
    throw err
  }

  return rows[0]
}

module.exports = {
  register,
  login,
  googleAuth,
  refreshTokens,
  verifyEmail,
  forgotPassword,
  resetPassword,
  confirmAge,
  getMe
}
