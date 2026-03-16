-- ============================================================
-- CASUAL PLATFORM - Functions, Views & Procedures
-- Migration: 003_functions.sql
-- ============================================================

-- ============================================================
-- FUNCTION: update_profile_rating
-- Recalculates average rating after each review
-- ============================================================

CREATE OR REPLACE FUNCTION update_profile_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET
    rating_avg    = (SELECT AVG(rating)::DECIMAL(3,2) FROM reviews WHERE profile_id = NEW.profile_id AND is_visible = TRUE),
    reviews_count = (SELECT COUNT(*) FROM reviews WHERE profile_id = NEW.profile_id AND is_visible = TRUE)
  WHERE id = NEW.profile_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_review_rating
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_profile_rating();

-- ============================================================
-- FUNCTION: increment_post_views
-- Atomically increment view counter
-- ============================================================

CREATE OR REPLACE FUNCTION increment_post_views(p_post_id UUID, p_user_id UUID, p_ip INET)
RETURNS VOID AS $$
BEGIN
  -- Insert view record
  INSERT INTO post_views (post_id, user_id, ip_address)
  VALUES (p_post_id, p_user_id, p_ip);

  -- Increment counter on post
  UPDATE posts SET views_count = views_count + 1 WHERE id = p_post_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- FUNCTION: increment_reel_views
-- ============================================================

CREATE OR REPLACE FUNCTION increment_reel_views(p_reel_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE reels SET views_count = views_count + 1 WHERE id = p_reel_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- FUNCTION: search_profiles
-- Full-text search with filters
-- ============================================================

CREATE OR REPLACE FUNCTION search_profiles(
  p_query     TEXT DEFAULT NULL,
  p_city      TEXT DEFAULT NULL,
  p_category  TEXT DEFAULT NULL,
  p_age_min   SMALLINT DEFAULT 18,
  p_age_max   SMALLINT DEFAULT 80,
  p_limit     INTEGER DEFAULT 20,
  p_offset    INTEGER DEFAULT 0
)
RETURNS TABLE (
  profile_id  UUID,
  stage_name  VARCHAR,
  age         SMALLINT,
  city        VARCHAR,
  cover_url   TEXT,
  is_premium  BOOLEAN,
  rating_avg  DECIMAL,
  rank        REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.stage_name,
    p.age,
    l.city,
    (SELECT url FROM media WHERE profile_id = p.id AND is_cover = TRUE LIMIT 1),
    p.is_premium,
    p.rating_avg,
    CASE WHEN p_query IS NOT NULL THEN
      ts_rank(
        to_tsvector('spanish', coalesce(p.stage_name,'') || ' ' || coalesce(p.bio,'')),
        plainto_tsquery('spanish', p_query)
      )
    ELSE 1.0 END AS rank
  FROM profiles p
  LEFT JOIN locations l ON l.profile_id = p.id
  WHERE
    p.is_active = TRUE
    AND p.age BETWEEN p_age_min AND p_age_max
    AND (p_city IS NULL     OR unaccent(lower(l.city)) ILIKE '%' || unaccent(lower(p_city)) || '%')
    AND (p_category IS NULL OR p_category = ANY(p.categories))
    AND (p_query IS NULL    OR to_tsvector('spanish', coalesce(p.stage_name,'') || ' ' || coalesce(p.bio,''))
                               @@ plainto_tsquery('spanish', p_query))
  ORDER BY p.is_premium DESC, rank DESC, p.rating_avg DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- FUNCTION: expire_old_posts
-- Called by cron to expire posts past their expiry date
-- ============================================================

CREATE OR REPLACE FUNCTION expire_old_posts()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE posts
  SET status = 'expired'
  WHERE status = 'active'
    AND expires_at IS NOT NULL
    AND expires_at < NOW();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- VIEW: v_active_posts_with_media
-- Active posts with cover photo for feed
-- ============================================================

CREATE OR REPLACE VIEW v_active_posts_with_media AS
SELECT
  po.id             AS post_id,
  po.title,
  po.description,
  po.category,
  CASE WHEN b.id IS NOT NULL AND b.expires_at > NOW() THEN TRUE ELSE FALSE END AS is_boosted,
  po.views_count,
  po.created_at,
  pr.id             AS profile_id,
  pr.stage_name,
  pr.age,
  pr.is_premium,
  pr.is_verified,
  pr.rating_avg,
  l.city,
  l.country,
  (
    SELECT url FROM media
    WHERE post_id = po.id AND is_cover = TRUE
    LIMIT 1
  ) AS cover_url
FROM posts po
INNER JOIN profiles pr ON pr.id = po.profile_id
LEFT  JOIN locations l  ON l.profile_id = pr.id
LEFT  JOIN boosts b ON b.post_id = po.id AND b.status = 'completed' AND b.expires_at > NOW()
WHERE
  po.status = 'active'
  AND pr.is_active = TRUE
  AND (po.expires_at IS NULL OR po.expires_at > NOW());

-- ============================================================
-- VIEW: v_reels_feed
-- Active reels for the TikTok-style feed
-- ============================================================

CREATE OR REPLACE VIEW v_reels_feed AS
SELECT
  r.id,
  r.video_url,
  r.thumbnail_url,
  r.caption,
  r.duration_secs,
  r.views_count,
  r.likes_count,
  r.created_at,
  pr.id           AS profile_id,
  pr.stage_name,
  pr.is_verified,
  pr.is_premium,
  l.city,
  l.country,
  ci.whatsapp,
  ci.telegram
FROM reels r
INNER JOIN profiles pr ON pr.id = r.profile_id
LEFT  JOIN locations l  ON l.profile_id = pr.id
LEFT  JOIN contact_info ci ON ci.profile_id = pr.id
WHERE
  r.is_active   = TRUE
  AND r.is_approved = TRUE
  AND pr.is_active  = TRUE
ORDER BY r.created_at DESC;

-- ============================================================
-- VIEW: v_profile_public
-- Safe public profile view (no sensitive data)
-- ============================================================

CREATE OR REPLACE VIEW v_profile_public AS
SELECT
  p.id,
  p.stage_name,
  p.age,
  p.nationality,
  p.bio,
  p.height_cm,
  p.weight_kg,
  p.body_type,
  p.eye_color,
  p.hair_color,
  p.categories,
  p.languages,
  p.is_premium,
  p.is_verified,
  p.rating_avg,
  p.reviews_count,
  p.views_count,
  p.last_seen,
  l.city,
  l.country,
  ci.whatsapp,
  ci.telegram,
  ci.phone,
  ci.show_phone,
  ci.show_whatsapp,
  ci.show_telegram
FROM profiles p
LEFT JOIN locations l     ON l.profile_id = p.id
LEFT JOIN contact_info ci ON ci.profile_id = p.id
WHERE p.is_active = TRUE;
