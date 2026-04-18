/**
 * @fileoverview MySQL connection pool and query helpers.
 *
 * Uses mysql2/promise for async/await support and a pool for
 * efficient connection reuse across concurrent API requests.
 */

'use strict';

require('dotenv').config();
const mysql = require('mysql2/promise');

// -----------------------------------------------------------
// Pool configuration
// -----------------------------------------------------------
const pool = mysql.createPool({
  host:               process.env.DB_HOST     || '127.0.0.1',
  port:     parseInt(process.env.DB_PORT      || '3306', 10),
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'expense_tracker',
  waitForConnections: true,
  connectionLimit:    parseInt(process.env.DB_POOL_LIMIT || '10', 10),
  queueLimit:         0,
  // Keep connections alive
  enableKeepAlive:    true,
  keepAliveInitialDelay: 0,
  // Automatically convert DECIMAL/BIGINT to JS numbers
  decimalNumbers: true,
});

// -----------------------------------------------------------
// Exports
// -----------------------------------------------------------

/**
 * Execute a parameterised query and return rows + fields.
 *
 * @param {string}  sql    - Parameterised SQL string
 * @param {Array}   [params=[]] - Bound parameters
 * @returns {Promise<Array>} Array of row objects
 *
 * @example
 * const rows = await query('SELECT * FROM expenses WHERE id = ?', [id]);
 */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * Verify the database connection by running a lightweight ping.
 *
 * @returns {Promise<void>}
 * @throws  Will throw if the database is unreachable.
 */
async function healthCheck() {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
}

/**
 * Gracefully drain the connection pool (call on process exit).
 *
 * @returns {Promise<void>}
 */
async function closePool() {
  await pool.end();
}

module.exports = { pool, query, healthCheck, closePool };
