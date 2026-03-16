-- ============================================================
-- CASUAL PLATFORM - Performance Indexes
-- Migration: 002_indexes.sql
-- ============================================================

-- ---- USERS ----
CREATE INDEX idx_users_email       ON users (email);
CREATE INDEX idx_users_role        ON users (role);
CREATE INDEX idx_users_provider    ON users (provider, provider_id);
CREATE INDEX idx_users_active      ON users (is_active) WHERE is_active = TRUE;

-- ---- PROFILES ----
CREATE INDEX idx_profiles_user_id  ON profiles (user_id);
CREATE INDEX idx_profiles_active   ON profiles (is_active) WHERE is_active = TRUE;
CREATE INDEX idx_profiles_premium  ON profiles (is_premium, is_active);
CREATE INDEX idx_profiles_rating   ON profiles (rating_avg DESC);
CREATE INDEX idx_profiles_cats     ON profiles USING GIN (categories);
CREATE INDEX idx_profiles_langs    ON profiles USING GIN (languages);

-- Full-text search on stage_name + bio
CREATE INDEX idx_profiles_fts ON profiles
  USING GIN (to_tsvector('spanish', coalesce(stage_name, '') || ' ' || coalesce(bio, '')));

-- ---- LOCATIONS ----
CREATE INDEX idx_locations_profile ON locations (profile_id);
CREATE INDEX idx_locations_city    ON locations (city, country);

-- ---- POSTS ----
CREATE INDEX idx_posts_user_id     ON posts (user_id);
CREATE INDEX idx_posts_profile_id  ON posts (profile_id);
CREATE INDEX idx_posts_status      ON posts (status);
CREATE INDEX idx_posts_active      ON posts (status, expires_at) WHERE status = 'active';
CREATE INDEX idx_posts_featured    ON posts (is_featured, created_at DESC) WHERE is_featured = TRUE;
CREATE INDEX idx_posts_category    ON posts (category, status);
CREATE INDEX idx_posts_created     ON posts (created_at DESC);
CREATE INDEX idx_posts_tags        ON posts USING GIN (tags);

-- Full-text search on posts
CREATE INDEX idx_posts_fts ON posts
  USING GIN (to_tsvector('spanish', coalesce(title, '') || ' ' || coalesce(description, '')));

-- ---- MEDIA ----
CREATE INDEX idx_media_post_id     ON media (post_id, sort_order);
CREATE INDEX idx_media_profile_id  ON media (profile_id, is_cover);
CREATE INDEX idx_media_type        ON media (type);

-- ---- REELS ----
CREATE INDEX idx_reels_user_id     ON reels (user_id);
CREATE INDEX idx_reels_profile_id  ON reels (profile_id);
CREATE INDEX idx_reels_active      ON reels (is_active, created_at DESC) WHERE is_active = TRUE;
CREATE INDEX idx_reels_views       ON reels (views_count DESC);

-- ---- MEMBERSHIPS ----
CREATE INDEX idx_memberships_user  ON memberships (user_id);
CREATE INDEX idx_memberships_status ON memberships (status, expires_at);

-- ---- PAYMENTS ----
CREATE INDEX idx_payments_user     ON payments (user_id, created_at DESC);
CREATE INDEX idx_payments_status   ON payments (status);
CREATE INDEX idx_payments_gateway  ON payments (gateway, gateway_tx_id);

-- ---- REVIEWS ----
CREATE INDEX idx_reviews_profile   ON reviews (profile_id, is_visible);
CREATE INDEX idx_reviews_reviewer  ON reviews (reviewer_id);

-- ---- FAVORITES ----
CREATE INDEX idx_favorites_user    ON favorites (user_id, created_at DESC);
CREATE INDEX idx_favorites_profile ON favorites (profile_id);

-- ---- NOTIFICATIONS ----
CREATE INDEX idx_notifications_user   ON notifications (user_id, is_read, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications (user_id) WHERE is_read = FALSE;

-- ---- REPORTS ----
CREATE INDEX idx_reports_status    ON reports (status, created_at DESC);
CREATE INDEX idx_reports_reporter  ON reports (reporter_id);

-- ---- POST VIEWS ----
CREATE INDEX idx_post_views_post   ON post_views (post_id, viewed_at DESC);
CREATE INDEX idx_post_views_user   ON post_views (user_id) WHERE user_id IS NOT NULL;

-- ---- BOOSTS ----
CREATE INDEX idx_boosts_post_id  ON boosts (post_id);
CREATE INDEX idx_boosts_active   ON boosts (status, expires_at) WHERE status = 'completed';

