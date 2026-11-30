-- =============================================================================
-- PostgreSQL Mastery Practice Database Setup
-- Run inside SQL Shell (psql) connected to postgres_mastery:
--   CREATE DATABASE postgres_mastery;
--   \c postgres_mastery
--   \i F:/Upskill_Me/PostgreSQL/practice_setup.sql
-- =============================================================================

\set ON_ERROR_STOP on

BEGIN;

-- Clean reset so this script can be re-run safely anytime
DROP TABLE IF EXISTS page_views CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS customers CASCADE;

-- 1. Customers
CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  city TEXT NOT NULL,
  loyalty_points INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Products (Includes JSONB specs + TEXT[] tags)
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL CHECK (price > 0),
  stock INT NOT NULL CHECK (stock >= 0),
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  tags TEXT[] NOT NULL DEFAULT '{}'
);

CREATE INDEX idx_products_specs_gin ON products USING GIN (specs jsonb_path_ops);

-- 3. Orders
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  total_amount NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'PAID', 'SHIPPED', 'CANCELLED')),
  ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_cust_date ON orders (customer_id, ordered_at DESC);

-- 4. Product Reviews (Includes Generated tsvector + GIN for Full-Text Search)
CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english', comment)) STORED
);

CREATE INDEX idx_reviews_fts ON reviews USING GIN (search_vector);

-- 5. Daily Page Views (For Upsert / ON CONFLICT practice)
CREATE TABLE page_views (
  page_slug TEXT NOT NULL,
  view_date DATE NOT NULL,
  views INT NOT NULL DEFAULT 0,
  PRIMARY KEY (page_slug, view_date)
);

-- Seed Sample Data
INSERT INTO customers (full_name, email, city, loyalty_points) VALUES
  ('Aarav Sharma', 'aarav@example.com', 'Kolkata', 120),
  ('Priya Nair', 'priya@example.com', 'Bengaluru', 340),
  ('Rohan Verma', 'rohan@example.com', 'Mumbai', 50),
  ('Sneha Das', 'sneha@example.com', 'Kolkata', 500);

INSERT INTO products (name, category, price, stock, specs, tags) VALUES
  ('Mechanical Keyboard', 'Peripherals', 4999.00, 25, '{"brand": "Keychron", "wireless": true, "switches": "brown"}', ARRAY['gaming', 'wireless', 'rgb']),
  ('4K Monitor 27"', 'Displays', 28999.00, 10, '{"brand": "LG", "refresh_hz": 144, "panel": "IPS"}', ARRAY['4k', 'office', 'gaming']),
  ('USB-C Hub', 'Accessories', 1499.00, 60, '{"brand": "Anker", "ports": 7, "pd_watts": 100}', ARRAY['laptop', 'travel']),
  ('Noise Cancelling Headphones', 'Audio', 12999.00, 15, '{"brand": "Sony", "wireless": true, "battery_hrs": 30}', ARRAY['audio', 'wireless', 'travel']);

INSERT INTO orders (customer_id, total_amount, status, ordered_at) VALUES
  (1, 4999.00, 'PAID', NOW() - INTERVAL '5 days'),
  (1, 1499.00, 'SHIPPED', NOW() - INTERVAL '2 days'),
  (2, 28999.00, 'PAID', NOW() - INTERVAL '3 days'),
  (2, 12999.00, 'PENDING', NOW() - INTERVAL '1 day'),
  (3, 1499.00, 'CANCELLED', NOW() - INTERVAL '4 days'),
  (4, 33998.00, 'SHIPPED', NOW());

INSERT INTO reviews (product_id, customer_id, rating, comment) VALUES
  (1, 1, 5, 'Amazing tactile switches and wireless battery lasts weeks!'),
  (1, 2, 4, 'Great keyboard for coding, slightly loud at night.'),
  (2, 2, 5, 'Crisp 4K display, zero dead pixels, fast delivery.'),
  (4, 4, 3, 'Good sound quality but the headband feels tight after hours.');

INSERT INTO page_views (page_slug, view_date, views) VALUES
  ('/products/keyboard', CURRENT_DATE, 42),
  ('/products/monitor', CURRENT_DATE, 19);

COMMIT;

-- Quick verification output
\dt
SELECT 'Setup complete! Customers: ' || (SELECT COUNT(*) FROM customers) || ', Products: ' || (SELECT COUNT(*) FROM products) || ', Orders: ' || (SELECT COUNT(*) FROM orders) || ', Reviews: ' || (SELECT COUNT(*) FROM reviews) AS status;
