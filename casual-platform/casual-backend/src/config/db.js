'use strict'

const { Pool } = require('pg')

let pool

function getPool () {
  if (!pool) {
    pool = new Pool({
      host:     process.env.DB_HOST     || 'localhost',
      port:     parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME     || 'casual_db',
      user:     process.env.DB_USER     || 'casual_user',
      password: process.env.DB_PASSWORD || '',
      max:      parseInt(process.env.DB_POOL_MAX || '20'),
      idleTimeoutMillis:    30000,
      connectionTimeoutMillis: 3000,
      ssl: process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: true }
        : false
    })

    pool.on('error', (err) => {
      console.error('[DB] Pool error:', err.message)
    })
  }
  return pool
}

// Simple query helper
async function query (sql, params = []) {
  const client = getPool()
  try {
    const result = await client.query(sql, params)
    return result
  } catch (err) {
    console.error('[DB] Query error:', err.message)
    console.error('[DB] SQL:', sql.slice(0, 120))
    throw err
  }
}

// Transaction helper
async function withTransaction (fn) {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

module.exports = { getPool, query, withTransaction }
