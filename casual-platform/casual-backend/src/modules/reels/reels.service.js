'use strict'

const { query, withTransaction } = require('../../config/db')
const { uploadVideo, uploadImage, validateVideoFile } = require('../../config/storage')

// ============================================================
// GET REELS FEED (public, paginated)
// ============================================================

async function getReelsFeed ({ limit = 10, cursor = null }) {
  // cursor-based pagination (by created_at) for smooth infinite scroll
  const cursorClause = cursor
    ? `AND r.created_at < $3`
    : ''

  const values = [true, true]
  if (cursor) values.push(cursor)

  const { rows } = await query(
    `SELECT
       r.id,
       r.video_url,
       r.thumbnail_url,
       r.caption,
       r.duration_secs,
       r.views_count,
       r.likes_count,
       r.created_at,
       p.id           AS profile_id,
       p.stage_name,
       p.is_verified,
       p.is_premium,
       l.city,
       l.district,
       CASE WHEN ci.show_whatsapp THEN ci.whatsapp ELSE NULL END AS whatsapp,
       CASE WHEN ci.show_telegram THEN ci.telegram ELSE NULL END AS telegram
     FROM reels r
     INNER JOIN profiles    p  ON p.id = r.profile_id
     LEFT  JOIN locations   l  ON l.profile_id = p.id
     LEFT  JOIN contact_info ci ON ci.profile_id = p.id
     WHERE r.is_active   = $1
       AND r.is_approved = $2
       AND p.is_active   = TRUE
       ${cursorClause}
     ORDER BY r.created_at DESC
     LIMIT ${limit}`,
    values
  )

  return {
    data:        rows,
    next_cursor: rows.length === limit ? rows[rows.length - 1].created_at : null,
    has_more:    rows.length === limit
  }
}

// ============================================================
// UPLOAD REEL
// ============================================================

async function uploadReel (userId, file, caption) {
  // 1. Verify escort with active membership
  const { rows: check } = await query(
    `SELECT p.id AS profile_id
     FROM profiles p
     INNER JOIN users u ON u.id = p.user_id
     INNER JOIN memberships m ON m.user_id = u.id
     WHERE p.user_id = $1
       AND u.role    = 'escort'
       AND p.is_active = TRUE
       AND m.status  = 'active'
       AND m.expires_at > NOW()
     LIMIT 1`,
    [userId]
  )

  if (check.length === 0) {
    const err = new Error('Necesitas una membresía activa para subir Reels')
    err.statusCode = 403
    throw err
  }

  const profileId = check[0].profile_id

  // 2. Validate file
  validateVideoFile(file.mimetype, file.size)

  // 3. Upload video to R2
  const { url: videoUrl, key: videoKey } = await uploadVideo(
    file.buffer, file.mimetype, { folder: 'reels' }
  )

  // 4. Generate thumbnail from first frame (placeholder — in production use FFmpeg Lambda)
  // For now store null; a background job would generate it
  const thumbnailUrl = null

  // 5. Insert reel
  const { rows } = await query(
    `INSERT INTO reels
       (user_id, profile_id, video_url, thumbnail_url, caption, is_active, is_approved)
     VALUES ($1, $2, $3, $4, $5, TRUE, TRUE)
     RETURNING id, video_url, thumbnail_url, caption, created_at`,
    [userId, profileId, videoUrl, thumbnailUrl, caption || null]
  )

  return rows[0]
}

// ============================================================
// INCREMENT VIEWS
// ============================================================

async function incrementViews (reelId) {
  await query(
    'UPDATE reels SET views_count = views_count + 1 WHERE id = $1',
    [reelId]
  )
  return { ok: true }
}

// ============================================================
// TOGGLE LIKE
// ============================================================

async function toggleLike (reelId, userId) {
  // We track likes in a simple way — increment/decrement counter
  // In production you'd have a reel_likes junction table
  const { rows } = await query(
    'SELECT likes_count FROM reels WHERE id = $1',
    [reelId]
  )
  if (rows.length === 0) {
    const err = new Error('Reel no encontrado')
    err.statusCode = 404
    throw err
  }

  // For now just return liked: true (frontend manages local state)
  return { liked: true, likes_count: rows[0].likes_count + 1 }
}

// ============================================================
// GET MY REELS (escort dashboard)
// ============================================================

async function getMyReels (userId) {
  const { rows } = await query(
    `SELECT
       r.id, r.video_url, r.thumbnail_url, r.caption,
       r.views_count, r.likes_count, r.is_active, r.created_at
     FROM reels r
     WHERE r.user_id = $1
     ORDER BY r.created_at DESC`,
    [userId]
  )
  return rows
}

// ============================================================
// DELETE REEL
// ============================================================

async function deleteReel (userId, reelId) {
  const { rows } = await query(
    'DELETE FROM reels WHERE id = $1 AND user_id = $2 RETURNING id',
    [reelId, userId]
  )
  if (rows.length === 0) {
    const err = new Error('Reel no encontrado')
    err.statusCode = 404
    throw err
  }
  return { message: 'Reel eliminado' }
}

module.exports = {
  getReelsFeed,
  uploadReel,
  incrementViews,
  toggleLike,
  getMyReels,
  deleteReel
}
