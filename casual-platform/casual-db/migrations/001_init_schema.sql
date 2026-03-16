-- ============================================================
-- CASUAL PLATFORM - Database Schema
-- Migration: 001_init_schema.sql
-- PostgreSQL 15+
-- ============================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";       -- fuzzy search
CREATE EXTENSION IF NOT EXISTS "unaccent";      -- accent-insensitive search

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('user', 'escort', 'admin', 'moderator');
CREATE TYPE membership_plan AS ENUM ('standard');  -- Plan único S/. 40
CREATE TYPE membership_status AS ENUM ('active', 'expired', 'cancelled', 'pending');
CREATE TYPE post_status AS ENUM ('draft', 'active', 'paused', 'expired', 'banned');
CREATE TYPE media_type AS ENUM ('photo', 'video', 'reel');
CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
CREATE TYPE report_status AS ENUM ('pending', 'reviewed', 'resolved', 'dismissed');
CREATE TYPE auth_provider AS ENUM ('email', 'google', 'apple');

-- ============================================================
-- TABLE: users
-- Core authentication & account data
-- ============================================================

CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name       VARCHAR(120) NOT NULL,
  email           VARCHAR(255) UNIQUE NOT NULL,
  phone           VARCHAR(30),
  password_hash   TEXT,
  avatar_url      TEXT,
  role            user_role NOT NULL DEFAULT 'user',
  provider        auth_provider NOT NULL DEFAULT 'email',
  provider_id     VARCHAR(255),                      -- Google/Apple OAuth ID
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,    -- email verified
  age_verified    BOOLEAN NOT NULL DEFAULT FALSE,    -- +18 verification
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_banned       BOOLEAN NOT NULL DEFAULT FALSE,
  ban_reason      TEXT,
  last_login_at   TIMESTAMP WITH TIME ZONE,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT users_email_check CHECK (email ~* '^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+[.][A-Za-z]+$'),
  CONSTRAINT users_phone_check CHECK (phone IS NULL OR phone ~ '^\+?[0-9]{7,20}$')
);

-- ============================================================
-- TABLE: profiles
-- Public escort profile data
-- ============================================================

CREATE TABLE profiles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stage_name      VARCHAR(80) NOT NULL,
  age             SMALLINT CHECK (age >= 18 AND age <= 80),
  nationality     VARCHAR(60),
  bio             TEXT,
  height_cm       SMALLINT,
  weight_kg       SMALLINT,
  eye_color       VARCHAR(30),
  hair_color      VARCHAR(30),
  body_type       VARCHAR(40),
  categories      TEXT[] DEFAULT '{}',              -- ['elite', 'vip', 'casual']
  languages       TEXT[] DEFAULT '{}',              -- ['es', 'en', 'pt']
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_premium      BOOLEAN NOT NULL DEFAULT FALSE,   -- boosted/highlighted
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,   -- ID/photo verified
  rating_avg      DECIMAL(3,2) DEFAULT 0.00,
  reviews_count   INTEGER DEFAULT 0,
  views_count     INTEGER DEFAULT 0,
  last_seen       TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT profiles_user_unique UNIQUE (user_id)
);

-- ============================================================
-- TABLE: locations
-- Ubicacion de texto del perfil (completamente opcional)
-- Formato mostrado: "Ciudad / Distrito"  ej: Trujillo / Victor Larco
-- ============================================================

CREATE TABLE locations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  country         VARCHAR(80),
  city            VARCHAR(100),
  district        VARCHAR(100),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT locations_profile_unique UNIQUE (profile_id)
);

-- ============================================================
-- TABLE: contact_info
-- Contact details (WhatsApp, Telegram, Phone)
-- ============================================================

CREATE TABLE contact_info (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  whatsapp        VARCHAR(30),
  telegram        VARCHAR(80),
  phone           VARCHAR(30),
  website         VARCHAR(255),
  show_phone      BOOLEAN NOT NULL DEFAULT FALSE,
  show_whatsapp   BOOLEAN NOT NULL DEFAULT TRUE,
  show_telegram   BOOLEAN NOT NULL DEFAULT TRUE,

  CONSTRAINT contact_profile_unique UNIQUE (profile_id)
);

-- ============================================================
-- TABLE: posts
-- Escort advertisements / listings
-- ============================================================

CREATE TABLE posts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title           VARCHAR(150) NOT NULL,
  description     TEXT NOT NULL,
  status          post_status NOT NULL DEFAULT 'draft',
  category        VARCHAR(60),
  tags            TEXT[] DEFAULT '{}',
  is_featured     BOOLEAN NOT NULL DEFAULT FALSE,   -- paid feature
  price_from      DECIMAL(10,2),                   -- optional rate display
  currency        CHAR(3) DEFAULT 'USD',
  views_count     INTEGER DEFAULT 0,
  contact_clicks  INTEGER DEFAULT 0,
  expires_at      TIMESTAMP WITH TIME ZONE,
  published_at    TIMESTAMP WITH TIME ZONE,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: media
-- Photos and videos for posts/profiles
-- ============================================================

CREATE TABLE media (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id         UUID REFERENCES posts(id) ON DELETE CASCADE,
  profile_id      UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type            media_type NOT NULL DEFAULT 'photo',
  url             TEXT NOT NULL,
  thumbnail_url   TEXT,
  blur_url        TEXT,                             -- blurred preview (free users)
  width           INTEGER,
  height          INTEGER,
  duration_secs   INTEGER,                          -- for videos
  file_size_kb    INTEGER,
  sort_order      SMALLINT DEFAULT 0,
  is_cover        BOOLEAN NOT NULL DEFAULT FALSE,   -- main profile/post image
  is_private      BOOLEAN NOT NULL DEFAULT FALSE,   -- requires membership to view
  is_approved     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT media_owner_check CHECK (post_id IS NOT NULL OR profile_id IS NOT NULL)
);

-- ============================================================
-- TABLE: reels
-- TikTok-style vertical short videos
-- ============================================================

CREATE TABLE reels (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  video_url       TEXT NOT NULL,
  thumbnail_url   TEXT,
  caption         TEXT,
  duration_secs   INTEGER,
  views_count     INTEGER DEFAULT 0,
  likes_count     INTEGER DEFAULT 0,
  shares_count    INTEGER DEFAULT 0,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_approved     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: memberships
-- User subscription plans
-- ============================================================

CREATE TABLE memberships (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan          membership_plan NOT NULL DEFAULT 'standard',
  status        membership_status NOT NULL DEFAULT 'pending',
  price         DECIMAL(10,2) NOT NULL DEFAULT 40.00,
  currency      CHAR(3) NOT NULL DEFAULT 'PEN',     -- Soles peruanos
  starts_at     TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at    TIMESTAMP WITH TIME ZONE,           -- starts_at + 30 days
  cancelled_at  TIMESTAMP WITH TIME ZONE,
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: boosts
-- Pago de S/. 10 para aparecer primero en el feed
-- ============================================================

CREATE TABLE boosts (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id     UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  price       DECIMAL(10,2) NOT NULL DEFAULT 10.00,
  currency    CHAR(3) NOT NULL DEFAULT 'PEN',
  status      payment_status NOT NULL DEFAULT 'pending',
  starts_at   TIMESTAMP WITH TIME ZONE,
  expires_at  TIMESTAMP WITH TIME ZONE,             -- starts_at + 7 days
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: payments
-- Payment transactions
-- ============================================================

CREATE TABLE payments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  membership_id   UUID REFERENCES memberships(id),
  gateway         VARCHAR(40) NOT NULL,             -- 'stripe', 'paypal', 'crypto'
  gateway_tx_id   VARCHAR(255),                     -- external transaction ID
  amount          DECIMAL(10,2) NOT NULL,
  currency        CHAR(3) NOT NULL DEFAULT 'USD',
  status          payment_status NOT NULL DEFAULT 'pending',
  description     TEXT,
  metadata        JSONB DEFAULT '{}',               -- raw gateway response
  ip_address      INET,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: reviews
-- User reviews for escort profiles
-- ============================================================

CREATE TABLE reviews (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reviewer_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating          SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment         TEXT,
  is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,   -- verified client
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT reviews_unique_per_user UNIQUE (reviewer_id, profile_id)
);

-- ============================================================
-- TABLE: favorites
-- Saved profiles by users
-- ============================================================

CREATE TABLE favorites (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT favorites_unique UNIQUE (user_id, profile_id)
);

-- ============================================================
-- TABLE: reports
-- Content moderation reports
-- ============================================================

CREATE TABLE reports (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  reported_post_id    UUID REFERENCES posts(id) ON DELETE CASCADE,
  reason              VARCHAR(80) NOT NULL,         -- 'spam', 'underage', 'fake', 'abuse'
  details             TEXT,
  status              report_status NOT NULL DEFAULT 'pending',
  reviewed_by         UUID REFERENCES users(id),
  reviewed_at         TIMESTAMP WITH TIME ZONE,
  created_at          TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT reports_target_check CHECK (
    reported_profile_id IS NOT NULL OR reported_post_id IS NOT NULL
  )
);

-- ============================================================
-- TABLE: notifications
-- In-app notification system
-- ============================================================

CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        VARCHAR(60) NOT NULL,                 -- 'new_review', 'post_expired', 'payment_ok'
  title       VARCHAR(120) NOT NULL,
  body        TEXT,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  data        JSONB DEFAULT '{}',                   -- contextual payload
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- TABLE: age_verifications
-- Track +18 verification sessions
-- ============================================================

CREATE TABLE age_verifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  ip_address  INET NOT NULL,
  user_agent  TEXT,
  verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '1 year'
);

-- ============================================================
-- TABLE: post_views
-- Track individual post views (analytics)
-- ============================================================

CREATE TABLE post_views (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id     UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  ip_address  INET,
  user_agent  TEXT,
  viewed_at   TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
