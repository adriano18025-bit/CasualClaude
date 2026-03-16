'use strict'

const { query, withTransaction } = require('../../config/db')

// ============================================================
// CREATE PROFILE
// Se llama una sola vez cuando una escort completa su registro
// ============================================================

async function createProfile (userId, data) {
  // 1. Verify user is escort and doesn't have a profile yet
  const { rows: userRows } = await query(
    'SELECT role FROM users WHERE id = $1',
    [userId]
  )

  if (!userRows[0]) {
    const err = new Error('Usuario no encontrado')
    err.statusCode = 404
    throw err
  }

  if (userRows[0].role !== 'escort') {
    const err = new Error('Solo las escorts pueden crear un perfil')
    err.statusCode = 403
    throw err
  }

  const { rows: existing } = await query(
    'SELECT id FROM profiles WHERE user_id = $1',
    [userId]
  )

  if (existing.length > 0) {
    const err = new Error('Ya tienes un perfil creado')
    err.statusCode = 409
    throw err
  }

  const {
    stage_name, age, nationality, bio,
    height_cm, weight_kg, eye_color, hair_color, body_type,
    categories, languages,
    country, city, district,
    whatsapp, telegram, phone,
    show_whatsapp, show_telegram, show_phone
  } = data

  return withTransaction(async (client) => {
    // Insert profile
    const { rows } = await client.query(
      `INSERT INTO profiles (
         user_id, stage_name, age, nationality, bio,
         height_cm, weight_kg, eye_color, hair_color, body_type,
         categories, languages
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        userId, stage_name, age, nationality || null, bio || null,
        height_cm || null, weight_kg || null, eye_color || null,
        hair_color || null, body_type || null,
        categories || [], languages || []
      ]
    )
    const profile = rows[0]

    // Insert location (all optional)
    if (country || city || district) {
      await client.query(
        `INSERT INTO locations (profile_id, country, city, district)
         VALUES ($1, $2, $3, $4)`,
        [profile.id, country || null, city || null, district || null]
      )
    }

    // Insert contact info
    await client.query(
      `INSERT INTO contact_info
         (profile_id, whatsapp, telegram, phone, show_whatsapp, show_telegram, show_phone)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        profile.id,
        whatsapp || null, telegram || null, phone || null,
        show_whatsapp ?? true, show_telegram ?? true, show_phone ?? false
      ]
    )

    return profile
  })
}

// ============================================================
// UPDATE PROFILE
// ============================================================

async function updateProfile (userId, data) {
  // Get profile owned by this user
  const { rows } = await query(
    'SELECT id FROM profiles WHERE user_id = $1',
    [userId]
  )

  if (rows.length === 0) {
    const err = new Error('Perfil no encontrado')
    err.statusCode = 404
    throw err
  }

  const profileId = rows[0].id

  const {
    stage_name, age, nationality, bio,
    height_cm, weight_kg, eye_color, hair_color, body_type,
    categories, languages,
    country, city, district,
    whatsapp, telegram, phone,
    show_whatsapp, show_telegram, show_phone
  } = data

  return withTransaction(async (client) => {
    // Build dynamic SET clause for profiles
    const profileFields = []
    const profileValues = []
    let idx = 1

    const addField = (col, val) => {
      if (val !== undefined) {
        profileFields.push(`${col} = $${idx++}`)
        profileValues.push(val)
      }
    }

    addField('stage_name',  stage_name)
    addField('age',         age)
    addField('nationality', nationality)
    addField('bio',         bio)
    addField('height_cm',   height_cm)
    addField('weight_kg',   weight_kg)
    addField('eye_color',   eye_color)
    addField('hair_color',  hair_color)
    addField('body_type',   body_type)
    addField('categories',  categories)
    addField('languages',   languages)

    if (profileFields.length > 0) {
      profileValues.push(profileId)
      await client.query(
        `UPDATE profiles SET ${profileFields.join(', ')}, updated_at = NOW()
         WHERE id = $${idx}`,
        profileValues
      )
    }

    // Upsert location
    if (country !== undefined || city !== undefined || district !== undefined) {
      await client.query(
        `INSERT INTO locations (profile_id, country, city, district)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (profile_id) DO UPDATE
           SET country = $2, city = $3, district = $4, updated_at = NOW()`,
        [profileId, country || null, city || null, district || null]
      )
    }

    // Upsert contact info
    const hasContact = [whatsapp, telegram, phone, show_whatsapp, show_telegram, show_phone]
      .some(v => v !== undefined)

    if (hasContact) {
      await client.query(
        `INSERT INTO contact_info
           (profile_id, whatsapp, telegram, phone, show_whatsapp, show_telegram, show_phone)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (profile_id) DO UPDATE
           SET whatsapp      = COALESCE($2, contact_info.whatsapp),
               telegram      = COALESCE($3, contact_info.telegram),
               phone         = COALESCE($4, contact_info.phone),
               show_whatsapp = COALESCE($5, contact_info.show_whatsapp),
               show_telegram = COALESCE($6, contact_info.show_telegram),
               show_phone    = COALESCE($7, contact_info.show_phone)`,
        [
          profileId,
          whatsapp ?? null, telegram ?? null, phone ?? null,
          show_whatsapp ?? null, show_telegram ?? null, show_phone ?? null
        ]
      )
    }

    // Return updated profile
    const { rows: updated } = await client.query(
      `SELECT p.*, l.country, l.city, l.district,
              ci.whatsapp, ci.telegram, ci.phone,
              ci.show_whatsapp, ci.show_telegram, ci.show_phone
       FROM profiles p
       LEFT JOIN locations l     ON l.profile_id = p.id
       LEFT JOIN contact_info ci ON ci.profile_id = p.id
       WHERE p.id = $1`,
      [profileId]
    )
    return updated[0]
  })
}

// ============================================================
// GET PUBLIC PROFILE (for any visitor)
// ============================================================

async function getPublicProfile (profileId) {
  const { rows } = await query(
    `SELECT
       p.id, p.stage_name, p.age, p.nationality, p.bio,
       p.height_cm, p.weight_kg, p.eye_color, p.hair_color, p.body_type,
       p.categories, p.languages,
       p.is_premium, p.is_verified, p.rating_avg, p.reviews_count, p.views_count,
       p.last_seen,
       l.country, l.city, l.district,
       CASE WHEN ci.show_whatsapp THEN ci.whatsapp  ELSE NULL END AS whatsapp,
       CASE WHEN ci.show_telegram THEN ci.telegram  ELSE NULL END AS telegram,
       CASE WHEN ci.show_phone    THEN ci.phone     ELSE NULL END AS phone,
       -- media: cover photo
       (SELECT json_agg(
          json_build_object('id', m.id, 'url', m.url, 'thumbnail_url', m.thumbnail_url,
                            'type', m.type, 'is_cover', m.is_cover, 'sort_order', m.sort_order)
          ORDER BY m.is_cover DESC, m.sort_order ASC
        )
        FROM media m
        WHERE m.profile_id = p.id AND m.is_approved = TRUE AND m.is_private = FALSE
       ) AS media,
       -- last 3 reviews
       (SELECT json_agg(
          json_build_object('rating', r.rating, 'comment', r.comment, 'created_at', r.created_at)
          ORDER BY r.created_at DESC
        )
        FROM (SELECT * FROM reviews WHERE profile_id = p.id AND is_visible = TRUE
              ORDER BY created_at DESC LIMIT 3) r
       ) AS recent_reviews
     FROM profiles p
     LEFT JOIN locations     l  ON l.profile_id  = p.id
     LEFT JOIN contact_info  ci ON ci.profile_id = p.id
     WHERE p.id = $1 AND p.is_active = TRUE`,
    [profileId]
  )

  if (rows.length === 0) {
    const err = new Error('Perfil no encontrado')
    err.statusCode = 404
    throw err
  }

  // Increment views (non-blocking)
  query('UPDATE profiles SET views_count = views_count + 1 WHERE id = $1', [profileId])
    .catch(() => {})

  return rows[0]
}

// ============================================================
// GET MY PROFILE (escort sees own full profile)
// ============================================================

async function getMyProfile (userId) {
  const { rows } = await query(
    `SELECT
       p.*,
       l.country, l.city, l.district,
       ci.whatsapp, ci.telegram, ci.phone,
       ci.show_whatsapp, ci.show_telegram, ci.show_phone,
       CASE WHEN m.id IS NOT NULL AND m.expires_at > NOW() THEN TRUE ELSE FALSE END AS has_active_membership,
       m.expires_at   AS membership_expires_at,
       (SELECT COUNT(*) FROM posts WHERE profile_id = p.id AND status = 'active') AS active_posts_count
     FROM profiles p
     LEFT JOIN locations     l  ON l.profile_id  = p.id
     LEFT JOIN contact_info  ci ON ci.profile_id = p.id
     LEFT JOIN memberships   m  ON m.user_id = p.user_id AND m.status = 'active'
     WHERE p.user_id = $1`,
    [userId]
  )

  if (rows.length === 0) {
    const err = new Error('Aún no tienes un perfil creado')
    err.statusCode = 404
    throw err
  }

  return rows[0]
}

// ============================================================
// TOGGLE PROFILE ACTIVE STATUS
// ============================================================

async function toggleProfileStatus (userId, isActive) {
  const { rows } = await query(
    `UPDATE profiles SET is_active = $1, updated_at = NOW()
     WHERE user_id = $2
     RETURNING id, is_active`,
    [isActive, userId]
  )

  if (rows.length === 0) {
    const err = new Error('Perfil no encontrado')
    err.statusCode = 404
    throw err
  }

  return rows[0]
}

module.exports = {
  createProfile,
  updateProfile,
  getPublicProfile,
  getMyProfile,
  toggleProfileStatus
}
