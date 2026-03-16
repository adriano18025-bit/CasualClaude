-- ============================================================
-- CASUAL PLATFORM - Seed Data (Development Only)
-- seeds/001_seed_dev.sql
-- ⚠️  DO NOT RUN IN PRODUCTION
-- ============================================================

-- Admin user
INSERT INTO users (id, full_name, email, password_hash, role, is_verified, age_verified)
VALUES (
  'a0000000-0000-0000-0000-000000000001',
  'Admin Casual',
  'admin@casual.com',
  '$2b$12$PLACEHOLDER_HASH',   -- bcrypt hash of 'Admin123!'
  'admin',
  TRUE,
  TRUE
);

-- Test escort user
INSERT INTO users (id, full_name, email, password_hash, role, is_verified, age_verified)
VALUES (
  'a0000000-0000-0000-0000-000000000002',
  'Elena Rodriguez',
  'elena@test.com',
  '$2b$12$PLACEHOLDER_HASH',
  'escort',
  TRUE,
  TRUE
);

-- Test regular user
INSERT INTO users (id, full_name, email, password_hash, role, is_verified, age_verified)
VALUES (
  'a0000000-0000-0000-0000-000000000003',
  'Carlos Mendez',
  'carlos@test.com',
  '$2b$12$PLACEHOLDER_HASH',
  'user',
  TRUE,
  TRUE
);

-- Profile for Elena
INSERT INTO profiles (
  id, user_id, stage_name, age, nationality, bio,
  height_cm, weight_kg, eye_color, hair_color, body_type,
  categories, languages, is_active, is_premium, is_verified
) VALUES (
  'b0000000-0000-0000-0000-000000000001',
  'a0000000-0000-0000-0000-000000000002',
  'Elena Rodriguez',
  24,
  'Colombiana',
  'International model and companion. Exploring the world of luxury, one city at a time. Let''s create an unforgettable story together.',
  170, 55, 'café', 'castaño oscuro', 'delgada',
  ARRAY['elite', 'vip'],
  ARRAY['es', 'en'],
  TRUE, TRUE, TRUE
);

-- Location for Elena
INSERT INTO locations (profile_id, country, city, district)
VALUES (
  'b0000000-0000-0000-0000-000000000001',
  'Colombia', 'Bogotá', 'Chapinero'
);

-- Contact info for Elena
INSERT INTO contact_info (profile_id, whatsapp, telegram, show_whatsapp, show_telegram)
VALUES (
  'b0000000-0000-0000-0000-000000000001',
  '+51987654321',
  '@elena_casual',
  TRUE, TRUE
);

-- Free membership for Elena
INSERT INTO memberships (user_id, plan, status, expires_at)
VALUES (
  'a0000000-0000-0000-0000-000000000002',
  'premium', 'active',
  NOW() + INTERVAL '30 days'
);

-- Sample active post
INSERT INTO posts (
  id, user_id, profile_id, title, description, status, category, is_featured
) VALUES (
  'c0000000-0000-0000-0000-000000000001',
  'a0000000-0000-0000-0000-000000000002',
  'b0000000-0000-0000-0000-000000000001',
  'Elena - Modelo Elite en Bogotá',
  'Evening vibes in the city. Ready for cocktails and meaningful conversations 🌙',
  'active',
  'elite',
  TRUE
);
