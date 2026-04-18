/**
 * @fileoverview Expense Tracker – Express REST API
 *
 * Endpoints:
 *   GET    /api/health
 *   GET    /api/categories
 *   GET    /api/expenses            ?month=&year=&category_id=&limit=&offset=
 *   POST   /api/expenses
 *   PUT    /api/expenses/:id
 *   DELETE /api/expenses/:id
 *   GET    /api/reports/monthly     ?year=
 *   GET    /api/reports/by-category ?month=&year=
 *   GET    /api/reports/trend       ?months=6
 */

'use strict';

require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const { body, param, query, validationResult } = require('express-validator');

const { query: dbQuery, healthCheck, closePool } = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

// ============================================================
// Middleware
// ============================================================
// Temporarily disabled for cross-device LAN connectivity troubleshooting
// app.use(helmet()); 

app.use(cors({
  origin: true, // Echoes back the requesting origin
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));

// ============================================================
// Helpers
// ============================================================

/**
 * Validate express-validator result and short-circuit with 422.
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

/** Wrap async route handlers so Express catches promise rejections. */
const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ============================================================
// Routes – Root
// ============================================================
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'SpendWise API is running!',
    endpoints: {
      health: '/api/health',
      categories: '/api/categories',
      expenses: '/api/expenses',
      reports: '/api/reports/trend'
    }
  });
});

// ============================================================
// Routes – Health
// ============================================================
app.get('/api/health', asyncHandler(async (_req, res) => {
  await healthCheck();
  res.json({ success: true, message: 'Database connection OK', timestamp: new Date() });
}));

// ============================================================
// Routes – Categories
// ============================================================
app.get('/api/categories', asyncHandler(async (_req, res) => {
  const rows = await dbQuery(
    'SELECT id, name, icon, color FROM categories ORDER BY name ASC'
  );
  res.json({ success: true, data: rows });
}));

// ============================================================
// Routes – Expenses
// ============================================================

/** GET /api/expenses */
app.get(
  '/api/expenses',
  [
    query('month').optional().isInt({ min: 1, max: 12 }).withMessage('month must be 1-12'),
    query('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Invalid year'),
    query('category_id').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const {
      month, year,
      category_id,
      limit  = 50,
      offset = 0,
    } = req.query;

    let sql = `
      SELECT
        e.id, e.title, e.amount, e.note,
        DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date,
        e.created_at,
        c.id   AS category_id,
        c.name AS category_name,
        c.icon AS category_icon,
        c.color AS category_color
      FROM expenses e
      JOIN categories c ON c.id = e.category_id
      WHERE 1=1
    `;
    const params = [];

    if (month && year) {
      sql += ' AND MONTH(e.expense_date) = ? AND YEAR(e.expense_date) = ?';
      params.push(Number(month), Number(year));
    }
    if (category_id) {
      sql += ' AND e.category_id = ?';
      params.push(Number(category_id));
    }

    sql += ' ORDER BY e.expense_date DESC, e.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const rows = await dbQuery(sql, params);

    // Total count (for pagination metadata)
    let countSql = `
      SELECT COUNT(*) AS total FROM expenses e WHERE 1=1
    `;
    const countParams = [];
    if (month && year) {
      countSql += ' AND MONTH(e.expense_date) = ? AND YEAR(e.expense_date) = ?';
      countParams.push(Number(month), Number(year));
    }
    if (category_id) {
      countSql += ' AND e.category_id = ?';
      countParams.push(Number(category_id));
    }
    const [{ total }] = await dbQuery(countSql, countParams);

    res.json({ success: true, data: rows, meta: { total, limit, offset } });
  })
);

/** POST /api/expenses */
app.post(
  '/api/expenses',
  [
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 120 }),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be > 0'),
    body('category_id').isInt({ min: 1 }).withMessage('Valid category required'),
    body('expense_date').isDate().withMessage('Date must be YYYY-MM-DD'),
    body('note').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { title, amount, category_id, expense_date, note = null } = req.body;

    const result = await dbQuery(
      `INSERT INTO expenses (title, amount, category_id, expense_date, note)
       VALUES (?, ?, ?, ?, ?)`,
      [title, amount, category_id, expense_date, note]
    );

    const [newExpense] = await dbQuery(
      `SELECT e.*, c.name AS category_name, c.icon AS category_icon, c.color AS category_color
       FROM expenses e JOIN categories c ON c.id = e.category_id
       WHERE e.id = ?`,
      [result.insertId]
    );

    res.status(201).json({ success: true, data: newExpense });
  })
);

/** PUT /api/expenses/:id */
app.put(
  '/api/expenses/:id',
  [
    param('id').isInt({ min: 1 }),
    body('title').optional().trim().notEmpty().isLength({ max: 120 }),
    body('amount').optional().isFloat({ min: 0.01 }),
    body('category_id').optional().isInt({ min: 1 }),
    body('expense_date').optional().isDate(),
    body('note').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const fields = ['title', 'amount', 'category_id', 'expense_date', 'note'];
    const updates = [];
    const params  = [];

    fields.forEach(f => {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = ?`);
        params.push(req.body[f]);
      }
    });

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    params.push(id);
    const result = await dbQuery(
      `UPDATE expenses SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const [updated] = await dbQuery(
      `SELECT e.*, c.name AS category_name, c.icon AS category_icon, c.color AS category_color
       FROM expenses e JOIN categories c ON c.id = e.category_id WHERE e.id = ?`,
      [id]
    );

    res.json({ success: true, data: updated });
  })
);

/** DELETE /api/expenses/:id */
app.delete(
  '/api/expenses/:id',
  [param('id').isInt({ min: 1 })],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const result = await dbQuery('DELETE FROM expenses WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    res.json({ success: true, message: 'Expense deleted successfully' });
  })
);

// ============================================================
// Routes – Reports
// ============================================================

/** GET /api/reports/by-category?month=&year= */
app.get(
  '/api/reports/by-category',
  [
    query('month').isInt({ min: 1, max: 12 }).withMessage('month 1-12 required'),
    query('year').isInt({ min: 2000, max: 2100 }).withMessage('year required'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { month, year } = req.query;

    const rows = await dbQuery(
      `SELECT
         c.id, c.name, c.icon, c.color,
         COUNT(e.id)  AS transaction_count,
         SUM(e.amount) AS total_amount
       FROM categories c
       LEFT JOIN expenses e
         ON e.category_id = c.id
         AND MONTH(e.expense_date) = ?
         AND YEAR(e.expense_date)  = ?
       GROUP BY c.id
       ORDER BY total_amount DESC`,
      [Number(month), Number(year)]
    );

    const grandTotal = rows.reduce((s, r) => s + (Number(r.total_amount) || 0), 0);

    const data = rows.map(r => ({
      ...r,
      total_amount:      Number(r.total_amount) || 0,
      percentage: grandTotal > 0
        ? +((Number(r.total_amount) / grandTotal) * 100).toFixed(1)
        : 0,
    }));

    res.json({ success: true, data, meta: { grandTotal, month, year } });
  })
);

/** GET /api/reports/trend?months=6 */
app.get(
  '/api/reports/trend',
  [query('months').optional().isInt({ min: 1, max: 24 }).toInt()],
  validate,
  asyncHandler(async (req, res) => {
    const months = parseInt(req.query.months || '6', 10);
    const trend = [];

    for (let i = 0; i < months; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();

      const [row] = await dbQuery(
        `SELECT SUM(amount) AS total_amount, COUNT(id) AS transaction_count 
         FROM expenses 
         WHERE MONTH(expense_date) = ? AND YEAR(expense_date) = ?`,
        [m, y]
      );

      trend.unshift({
        year: y,
        month: m,
        total_amount: row.total_amount ? Number(row.total_amount) : 0,
        transaction_count: row.transaction_count || 0,
      });
    }

    res.json({ success: true, data: trend });
  })
);

/** GET /api/reports/monthly?year= */
app.get(
  '/api/reports/monthly',
  [query('year').optional().isInt({ min: 2000, max: 2100 }).toInt()],
  validate,
  asyncHandler(async (req, res) => {
    const year = req.query.year || new Date().getFullYear();

    const rows = await dbQuery(
      `SELECT
         MONTH(e.expense_date) AS month,
         COUNT(e.id)           AS transaction_count,
         SUM(e.amount)         AS total_amount
       FROM expenses e
       WHERE YEAR(e.expense_date) = ?
       GROUP BY MONTH(e.expense_date)
       ORDER BY month ASC`,
      [Number(year)]
    );

    // Fill missing months with 0
    const monthly = Array.from({ length: 12 }, (_, i) => {
      const found = rows.find(r => r.month === i + 1);
      return {
        month: i + 1,
        total_amount: found ? Number(found.total_amount) : 0,
        transaction_count: found ? found.transaction_count : 0,
      };
    });

    res.json({ success: true, data: monthly, meta: { year } });
  })
);

// ============================================================
// Routes – Budgets
// ============================================================

/** GET /api/budgets?month=&year= — fetch all category budgets for a period */
app.get(
  '/api/budgets',
  [
    query('month').isInt({ min: 1, max: 12 }).withMessage('month 1-12 required'),
    query('year').isInt({ min: 2000, max: 2100 }).withMessage('year required'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { month, year } = req.query;
     const rows = await dbQuery(
      `SELECT b.id, b.category_id, b.month, b.year, b.amount,
              c.name AS category_name, c.icon AS category_icon, c.color AS category_color
       FROM budgets b
       JOIN categories c ON c.id = b.category_id
       WHERE b.month = ? AND b.year = ?
       ORDER BY c.name ASC`,
      [Number(month), Number(year)]
    );
    res.json({ success: true, data: rows });
  })
);

/** POST /api/budgets — upsert a budget for a category/month/year */
app.post(
  '/api/budgets',
  [
    body('category_id').isInt({ min: 1 }),
    body('month').isInt({ min: 1, max: 12 }),
    body('year').isInt({ min: 2000, max: 2100 }),
    body('amount').isFloat({ min: 0 }).withMessage('Amount must be >= 0'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { category_id, month, year, amount } = req.body;

    if (amount === 0) {
      // Remove budget when set to 0
      await dbQuery(
        'DELETE FROM budgets WHERE category_id = ? AND month = ? AND year = ?',
        [category_id, month, year]
      );
      return res.json({ success: true, message: 'Budget removed' });
    }

    // Upsert pattern: insert or update on duplicate key
    await dbQuery(
      `INSERT INTO budgets (category_id, month, year, amount)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE amount = VALUES(amount)`,
      [Number(category_id), Number(month), Number(year), Number(amount)]
    );

    const [budget] = await dbQuery(
      `SELECT b.*, c.name AS category_name, c.icon, c.color
       FROM budgets b JOIN categories c ON c.id = b.category_id
       WHERE b.category_id = ? AND b.month = ? AND b.year = ?`,
      [Number(category_id), Number(month), Number(year)]
    );

    res.status(201).json({ success: true, data: budget });
  })
);

// ============================================================
// Error Handling Middleware
// ============================================================
// 404 catch-all
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[BACKEND ERROR]', err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error.',
    // In dev mode, it's helpful to see the actual error
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

// ============================================================
// Start Server
// ============================================================
// Listen on 0.0.0.0 to ensure accessibility over LAN (192.168.x.x)
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅  Expense Tracker API running on http://0.0.0.0:${PORT}`);
  console.log(`📡  Local Network access: http://192.168.100.55:${PORT}`);
});

// Graceful shutdown
async function shutdown(signal) {
  console.log(`\n${signal} received – shutting down gracefully…`);
  server.close(async () => {
    await closePool();
    console.log('Database pool closed. Bye!');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

module.exports = app; // For testing
