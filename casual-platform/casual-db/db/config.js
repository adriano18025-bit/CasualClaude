// ============================================================
// CASUAL PLATFORM - Database Configuration
// db/config.js
// ============================================================

const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

// ---- Connection Pool ----
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'casual_db',
  user:     process.env.DB_USER     || 'casual_user',
  password: process.env.DB_PASSWORD || '',
  max:      20,          // max pool connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: true }
    : false,
});

// Set RLS context on every new connection
pool.on('connect', (client) => {
  client.query("SET app.current_user_id = ''");
  client.query("SET app.current_user_role = 'anonymous'");
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected pool error:', err.message);
});

// ---- Query helper ----
async function query(sql, params = []) {
  const start = Date.now();
  try {
    const result = await pool.query(sql, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'production' && duration > 200) {
      console.warn(`[DB] Slow query (${duration}ms):`, sql.slice(0, 80));
    }
    return result;
  } catch (err) {
    console.error('[DB] Query error:', err.message, '\nSQL:', sql);
    throw err;
  }
}

// ---- Transaction helper ----
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ---- Set RLS context (call after auth) ----
async function setUserContext(client, userId, userRole) {
  await client.query(`SELECT set_config('app.current_user_id', $1, TRUE)`, [userId || '']);
  await client.query(`SELECT set_config('app.current_user_role', $1, TRUE)`, [userRole || 'anonymous']);
}

// ---- Migration runner ----
async function runMigrations() {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  // Create migrations tracking table
  await query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id         SERIAL PRIMARY KEY,
      filename   VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `);

  for (const file of files) {
    const { rows } = await query(
      'SELECT id FROM _migrations WHERE filename = $1',
      [file]
    );
    if (rows.length > 0) continue;

    console.log(`[DB] Applying migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');

    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query(
        'INSERT INTO _migrations (filename) VALUES ($1)',
        [file]
      );
    });

    console.log(`[DB] ✓ ${file}`);
  }

  console.log('[DB] All migrations up to date.');
}

module.exports = { pool, query, withTransaction, setUserContext, runMigrations };
