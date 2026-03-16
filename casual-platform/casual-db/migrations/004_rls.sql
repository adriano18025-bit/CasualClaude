-- ============================================================
-- CASUAL PLATFORM - Row Level Security (RLS)
-- Migration: 004_rls.sql
-- Protects data at the database level
-- ============================================================

-- Enable RLS on sensitive tables
ALTER TABLE users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE media           ENABLE ROW LEVEL SECURITY;
ALTER TABLE reels           ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_info    ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships     ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications   ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites       ENABLE ROW LEVEL SECURITY;

-- ---- USERS ----
-- Users can only read/update their own record
CREATE POLICY users_select_own ON users
  FOR SELECT USING (id = current_setting('app.current_user_id', TRUE)::UUID);

CREATE POLICY users_update_own ON users
  FOR UPDATE USING (id = current_setting('app.current_user_id', TRUE)::UUID);

-- Admins can see all
CREATE POLICY users_admin_all ON users
  FOR ALL USING (
    current_setting('app.current_user_role', TRUE) IN ('admin', 'moderator')
  );

-- ---- PROFILES ----
-- Public profiles are visible to everyone
CREATE POLICY profiles_select_public ON profiles
  FOR SELECT USING (is_active = TRUE);

-- Users manage their own profile
CREATE POLICY profiles_manage_own ON profiles
  FOR ALL USING (
    user_id = current_setting('app.current_user_id', TRUE)::UUID
  );

-- ---- POSTS ----
-- Active posts are public
CREATE POLICY posts_select_active ON posts
  FOR SELECT USING (status = 'active');

-- Owners manage their own posts
CREATE POLICY posts_manage_own ON posts
  FOR ALL USING (
    user_id = current_setting('app.current_user_id', TRUE)::UUID
  );

-- ---- MEDIA ----
-- Public media on active posts/profiles
CREATE POLICY media_select_public ON media
  FOR SELECT USING (
    is_private = FALSE AND is_approved = TRUE
  );

-- ---- NOTIFICATIONS ----
-- Users see only their notifications
CREATE POLICY notifications_own ON notifications
  FOR ALL USING (
    user_id = current_setting('app.current_user_id', TRUE)::UUID
  );

-- ---- MEMBERSHIPS ----
CREATE POLICY memberships_own ON memberships
  FOR SELECT USING (
    user_id = current_setting('app.current_user_id', TRUE)::UUID
  );

-- ---- PAYMENTS ----
CREATE POLICY payments_own ON payments
  FOR SELECT USING (
    user_id = current_setting('app.current_user_id', TRUE)::UUID
  );

-- ---- FAVORITES ----
CREATE POLICY favorites_own ON favorites
  FOR ALL USING (
    user_id = current_setting('app.current_user_id', TRUE)::UUID
  );
