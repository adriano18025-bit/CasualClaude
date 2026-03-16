'use strict'

const { query, withTransaction } = require('../../config/db')

// ============================================================
// CHECK MEMBERSHIP ACTIVE
// El usuario debe tener una membresía activa (plan único S/. 40)
// ============================================================

async function checkMembership (userId) {
  const { rows } = await query(
    `SELECT id FROM memberships
     WHERE user_id = $1 AND status = 'active' AND expires_at > NOW()
     LIMIT 1`,
    [userId]
  )

  if (rows.length === 0) {
    const err = new Error('Necesitas una membresía activa para publicar anuncios (S/. 40)')
    err.statusCode = 403
    err.payment_required = true
    throw err
  }
}

// ============================================================
// CREATE POST
// ============================================================

async function createPost (userId, data) {
  // 1. Must be escort with a profile
  const { rows: profileRows } = await query(
    `SELECT p.id FROM profiles p
     INNER JOIN users u ON u.id = p.user_id
     WHERE p.user_id = $1 AND u.role = 'escort' AND p.is_active = TRUE`,
    [userId]
  )

  if (profileRows.length === 0) {
    const err = new Error('Debes tener un perfil activo para publicar anuncios')
    err.statusCode = 403
    throw err
  }

  const profileId = profileRows[0].id

  // 2. Check active membership
  await checkMembership(userId)

  // 3. Expiry = 30 days from publication
  const expiryDays = 30

  // 4. Insert post
  const { rows } = await query(
    `INSERT INTO posts (
       user_id, profile_id, title, description, category, tags,
       status, expires_at, published_at
     ) VALUES ($1,$2,$3,$4,$5,$6,'active', NOW() + INTERVAL '${expiryDays} days', NOW())
     RETURNING *`,
    [
      userId, profileId,
      data.title, data.description,
      data.category, data.tags || []
    ]
  )

  return rows[0]
}

// ============================================================
// UPDATE POST
// ============================================================

async function updatePost (userId, postId, data) {
  // Verify ownership
  const { rows } = await query(
    'SELECT id, status FROM posts WHERE id = $1 AND user_id = $2',
    [postId, userId]
  )

  if (rows.length === 0) {
    const err = new Error('Anuncio no encontrado')
    err.statusCode = 404
    throw err
  }

  if (rows[0].status === 'expired' || rows[0].status === 'banned') {
    const err = new Error('No puedes editar un anuncio expirado o suspendido')
    err.statusCode = 403
    throw err
  }

  const fields = []
  const values = []
  let idx = 1

  const add = (col, val) => {
    if (val !== undefined) { fields.push(`${col} = $${idx++}`); values.push(val) }
  }

  add('title',       data.title)
  add('description', data.description)
  add('category',    data.category)
  add('tags',        data.tags)
  add('status',      data.status)

  if (fields.length === 0) {
    return rows[0]
  }

  values.push(postId)
  const { rows: updated } = await query(
    `UPDATE posts SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = $${idx} RETURNING *`,
    values
  )

  return updated[0]
}

// ============================================================
// DELETE POST
// ============================================================

async function deletePost (userId, postId) {
  const { rows } = await query(
    'DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id',
    [postId, userId]
  )

  if (rows.length === 0) {
    const err = new Error('Anuncio no encontrado')
    err.statusCode = 404
    throw err
  }

  return { message: 'Anuncio eliminado correctamente' }
}

// ============================================================
// GET POST (public)
// ============================================================

async function getPost (postId) {
  const { rows } = await query(
    `SELECT
       po.id, po.title, po.description, po.category, po.tags,
       po.views_count, po.contact_clicks,
       CASE WHEN b.id IS NOT NULL AND b.expires_at > NOW() THEN TRUE ELSE FALSE END AS is_boosted,
       po.published_at, po.expires_at,
       p.id          AS profile_id,
       p.stage_name,
       p.age,
       p.is_premium,
       p.is_verified,
       p.rating_avg,
       l.country, l.city, l.district,
       CASE WHEN ci.show_whatsapp THEN ci.whatsapp ELSE NULL END AS whatsapp,
       CASE WHEN ci.show_telegram THEN ci.telegram ELSE NULL END AS telegram,
       CASE WHEN ci.show_phone    THEN ci.phone    ELSE NULL END AS phone,
       (SELECT json_agg(
          json_build_object(
            'id',            m.id,
            'url',           m.url,
            'thumbnail_url', m.thumbnail_url,
            'type',          m.type,
            'is_cover',      m.is_cover,
            'sort_order',    m.sort_order
          ) ORDER BY m.is_cover DESC, m.sort_order ASC
        )
        FROM media m
        WHERE m.post_id = po.id AND m.is_approved = TRUE
       ) AS media
     FROM posts po
     INNER JOIN profiles    p  ON p.id  = po.profile_id
     LEFT  JOIN locations   l  ON l.profile_id  = p.id
     LEFT  JOIN contact_info ci ON ci.profile_id = p.id
     LEFT  JOIN boosts       b  ON b.post_id = po.id AND b.status = 'completed' AND b.expires_at > NOW()
     WHERE po.id = $1
       AND po.status = 'active'
       AND p.is_active = TRUE
       AND (po.expires_at IS NULL OR po.expires_at > NOW())`,
    [postId]
  )

  if (rows.length === 0) {
    const err = new Error('Anuncio no encontrado')
    err.statusCode = 404
    throw err
  }

  // Increment views (non-blocking)
  query('UPDATE posts SET views_count = views_count + 1 WHERE id = $1', [postId])
    .catch(() => {})

  return rows[0]
}

// ============================================================
// LIST POSTS (public feed with filters)
// ============================================================

async function listPosts (filters) {
  const {
    city, category, age_min = 18, age_max = 80,
    q, page = 1, limit = 20, sort = 'recent'
  } = filters

  const offset = (page - 1) * limit
  const conditions = [
    `po.status = 'active'`,
    `p.is_active = TRUE`,
    `(po.expires_at IS NULL OR po.expires_at > NOW())`,
    `p.age BETWEEN $1 AND $2`
  ]
  const values = [age_min, age_max]
  let idx = 3

  if (city) {
    conditions.push(`unaccent(lower(l.city)) ILIKE '%' || unaccent(lower($${idx})) || '%'`)
    values.push(city)
    idx++
  }

  if (category) {
    conditions.push(`po.category = $${idx}`)
    values.push(category)
    idx++
  }

  if (q) {
    conditions.push(
      `(to_tsvector('spanish', coalesce(po.title,'') || ' ' || coalesce(po.description,'') || ' ' || coalesce(p.stage_name,''))
        @@ plainto_tsquery('spanish', $${idx}))`
    )
    values.push(q)
    idx++
  }

  const orderMap = {
    recent:  'is_boosted DESC, po.published_at DESC',
    popular: 'is_boosted DESC, po.views_count DESC',
    rating:  'is_boosted DESC, p.rating_avg DESC'
  }
  const orderBy = orderMap[sort] || orderMap.recent

  const whereClause = conditions.join(' AND ')

  // Count total (for pagination)
  const countQuery = `
    SELECT COUNT(*) AS total
    FROM posts po
    INNER JOIN profiles    p  ON p.id = po.profile_id
    LEFT  JOIN locations   l  ON l.profile_id = p.id
    LEFT  JOIN boosts      b  ON b.post_id = po.id AND b.status = 'completed' AND b.expires_at > NOW()
    WHERE ${whereClause}`

  const dataQuery = `
    SELECT
      po.id, po.title, po.description, po.category, po.tags,
      po.views_count, po.published_at,
      CASE WHEN b.id IS NOT NULL AND b.expires_at > NOW() THEN TRUE ELSE FALSE END AS is_boosted,
      p.id          AS profile_id,
      p.stage_name,
      p.age,
      p.is_premium,
      p.is_verified,
      p.rating_avg,
      l.city,
      l.district,
      (SELECT url FROM media
       WHERE post_id = po.id AND is_cover = TRUE AND is_approved = TRUE
       LIMIT 1) AS cover_url,
      (SELECT thumbnail_url FROM media
       WHERE post_id = po.id AND is_cover = TRUE AND is_approved = TRUE
       LIMIT 1) AS cover_thumbnail
    FROM posts po
    INNER JOIN profiles    p  ON p.id = po.profile_id
    LEFT  JOIN locations   l  ON l.profile_id = p.id
    LEFT  JOIN boosts      b  ON b.post_id = po.id AND b.status = 'completed' AND b.expires_at > NOW()
    WHERE ${whereClause}
    ORDER BY ${orderBy}
    LIMIT $${idx} OFFSET $${idx + 1}`

  values.push(limit, offset)

  const [countResult, dataResult] = await Promise.all([
    query(countQuery, values.slice(0, -2)),
    query(dataQuery,  values)
  ])

  const total = parseInt(countResult.rows[0].total)

  return {
    data:       dataResult.rows,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      has_next: page * limit < total
    }
  }
}

// ============================================================
// GET MY POSTS (escort's own panel)
// ============================================================

async function getMyPosts (userId) {
  const { rows } = await query(
    `SELECT
       po.id, po.title, po.category, po.status,
       po.views_count, po.contact_clicks,
       po.published_at, po.expires_at, po.created_at,
       (SELECT url FROM media
        WHERE post_id = po.id AND is_cover = TRUE
        LIMIT 1) AS cover_url,
       (SELECT COUNT(*) FROM media WHERE post_id = po.id) AS media_count
     FROM posts po
     INNER JOIN profiles p ON p.id = po.profile_id
     WHERE po.user_id = $1
     ORDER BY po.created_at DESC`,
    [userId]
  )

  return rows
}

// ============================================================
// REGISTER CONTACT CLICK (WhatsApp / Telegram tap)
// ============================================================

async function registerContactClick (postId) {
  await query(
    'UPDATE posts SET contact_clicks = contact_clicks + 1 WHERE id = $1',
    [postId]
  )
  return { ok: true }
}

module.exports = {
  createPost,
  updatePost,
  deletePost,
  getPost,
  listPosts,
  getMyPosts,
  registerContactClick
}
