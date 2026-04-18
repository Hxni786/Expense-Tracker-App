-- ------------------------------------------------------------
-- Seed Realistic Expenses for Trending Charts
-- ------------------------------------------------------------
USE expense_tracker;

-- Clear previous test data to keep it clean
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE expenses;
SET FOREIGN_KEY_CHECKS = 1;

-- Seed expenses spanning the last 6 months
INSERT INTO expenses (title, amount, category_id, expense_date, note)
VALUES
  -- 5 Months Ago (Oct 2025 approx)
  ('Monthly Utilities', 120.00, 6, DATE_SUB(CURDATE(), INTERVAL 5 MONTH), 'Electricity and Water'),
  ('Grocery Shopping', 85.50, 9, DATE_SUB(CURDATE(), INTERVAL 5 MONTH), 'Pantry stock'),
  ('Dinner at Bistro', 45.00, 1, DATE_SUB(CURDATE(), INTERVAL 5 MONTH), 'Weekend dine out'),
  
  -- 4 Months Ago (Nov 2025)
  ('New Shoes', 110.00, 3, DATE_SUB(CURDATE(), INTERVAL 4 MONTH), 'Nike Running'),
  ('Shared Cab', 15.20, 2, DATE_SUB(CURDATE(), INTERVAL 4 MONTH), 'To office'),
  ('Hospital Visit', 200.00, 5, DATE_SUB(CURDATE(), INTERVAL 4 MONTH), 'Checkup'),
  ('Internet Bill', 60.00, 6, DATE_SUB(CURDATE(), INTERVAL 4 MONTH), 'Fiber line'),

  -- 3 Months Ago (Jan 2026 approx)
  ('Movie Night', 30.00, 4, DATE_SUB(CURDATE(), INTERVAL 3 MONTH), 'Action film'),
  ('Gas Refill', 55.40, 2, DATE_SUB(CURDATE(), INTERVAL 3 MONTH), 'Full tank'),
  ('Weekly Groceries', 95.00, 9, DATE_SUB(CURDATE(), INTERVAL 3 MONTH), 'Veggies and meat'),
  ('Coffee with friends', 12.00, 1, DATE_SUB(CURDATE(), INTERVAL 3 MONTH), 'Latte'),

  -- 2 Months Ago (Feb 2026)
  ('Subscription Service', 14.99, 4, DATE_SUB(CURDATE(), INTERVAL 2 MONTH), 'Netflix'),
  ('Pharmacy', 22.50, 5, DATE_SUB(CURDATE(), INTERVAL 2 MONTH), 'Vitamin C'),
  ('Course Fee', 150.00, 7, DATE_SUB(CURDATE(), INTERVAL 2 MONTH), 'React Native Masterclass'),
  ('Dining Out', 78.00, 1, DATE_SUB(CURDATE(), INTERVAL 2 MONTH), 'Birthday dinner'),

  -- 1 Month Ago (Mar 2026)
  ('Electricity Bill', 135.00, 6, DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 'High AC usage'),
  ('Weekend Trip', 450.00, 8, DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 'Cabin rental'),
  ('Gasoline', 48.00, 2, DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 'Commute'),
  ('Supermarket', 110.00, 9, DATE_SUB(CURDATE(), INTERVAL 1 MONTH), 'Monthly supplies'),

  -- Current Month
  ('Lunch at Cafe', 18.50, 1, CURDATE(), 'Quick bite'),
  ('Gym Membership', 45.00, 5, CURDATE(), 'Monthly fee'),
  ('New Headphones', 89.00, 3, CURDATE(), 'Wireless pair');
