-- ============================================================
-- Expense Tracker Database Schema
-- MySQL 8.0+
-- ============================================================

CREATE DATABASE IF NOT EXISTS expense_tracker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE expense_tracker;

-- ------------------------------------------------------------
-- Categories Table
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  name        VARCHAR(50)     NOT NULL,
  icon        VARCHAR(10)     NOT NULL DEFAULT '💰',
  color       VARCHAR(7)      NOT NULL DEFAULT '#6C63FF',
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_category_name (name)
) ENGINE=InnoDB;

-- Seed default categories
INSERT IGNORE INTO categories (name, icon, color) VALUES
  ('Food & Dining',   '🍔', '#FF6B6B'),
  ('Transport',       '🚗', '#4ECDC4'),
  ('Shopping',        '🛍️', '#45B7D1'),
  ('Entertainment',   '🎬', '#96CEB4'),
  ('Health',          '💊', '#FF8B94'),
  ('Utilities',       '⚡', '#FFEAA7'),
  ('Education',       '📚', '#A29BFE'),
  ('Travel',          '✈️', '#FD79A8'),
  ('Groceries',       '🛒', '#55EFC4'),
  ('Other',           '📦', '#B2BEC3');

-- ------------------------------------------------------------
-- Expenses Table
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expenses (
  id           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  title        VARCHAR(120)     NOT NULL,
  amount       DECIMAL(12, 2)   NOT NULL,
  category_id  INT UNSIGNED     NOT NULL,
  note         TEXT,
  expense_date DATE             NOT NULL DEFAULT (CURDATE()),
  created_at   TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_expense_date        (expense_date),
  KEY idx_category_id         (category_id),
  KEY idx_amount              (amount),
  CONSTRAINT fk_expense_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Budget Table (monthly budgets per category)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS budgets (
  id           INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  category_id  INT UNSIGNED   NOT NULL,
  month        TINYINT        NOT NULL COMMENT '1-12',
  year         SMALLINT       NOT NULL,
  amount       DECIMAL(12,2)  NOT NULL,
  created_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_budget (category_id, month, year),
  CONSTRAINT fk_budget_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Useful Views
-- ------------------------------------------------------------

-- Monthly summary view
CREATE OR REPLACE VIEW v_monthly_summary AS
SELECT
  YEAR(e.expense_date)  AS year,
  MONTH(e.expense_date) AS month,
  c.id                  AS category_id,
  c.name                AS category_name,
  c.icon                AS category_icon,
  c.color               AS category_color,
  COUNT(e.id)           AS transaction_count,
  SUM(e.amount)         AS total_amount
FROM expenses e
JOIN categories c ON c.id = e.category_id
GROUP BY YEAR(e.expense_date), MONTH(e.expense_date), c.id;
