CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phone TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client','courier','admin')),
  salt TEXT NOT NULL,
  password_hash BLOB NOT NULL
) STRICT;

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  image_url TEXT NOT NULL,
  is_active INTEGER NOT NULL CHECK (is_active IN (0,1)),
  category TEXT NOT NULL,
  weight TEXT NOT NULL DEFAULT '',
  is_popular INTEGER NOT NULL DEFAULT 0,
  is_new INTEGER NOT NULL DEFAULT 0,
  alcoholic INTEGER NOT NULL DEFAULT 0,
  signature INTEGER NOT NULL DEFAULT 0,
  deleted INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  courier_id INTEGER REFERENCES users(id),
  delivery_address TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  delivery_fee_cents INTEGER NOT NULL CHECK (delivery_fee_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents > 0),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','assigned','in_progress','delivered','cancelled')),
  cancel_reason TEXT,
  created_at TEXT NOT NULL,
  CHECK (status IN ('new','cancelled') OR courier_id IS NOT NULL),
  CHECK (status <> 'cancelled' OR length(trim(coalesce(cancel_reason,''))) > 0)
) STRICT;

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id),
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  alcoholic INTEGER NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  line_total_cents INTEGER GENERATED ALWAYS AS (price_cents * quantity) STORED,
  UNIQUE (order_id, product_id)
) STRICT;

CREATE INDEX orders_by_owner ON orders(user_id, id);
CREATE INDEX orders_by_courier ON orders(courier_id, id);
CREATE INDEX session_expiry ON sessions(expires_at);
PRAGMA user_version = 1;
