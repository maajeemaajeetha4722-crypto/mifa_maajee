-- Safe to run again: it upgrades an existing database and keeps your data.
CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  pack_size   TEXT NOT NULL,
  price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  in_stock    BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS enquiries (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  phone      TEXT NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 20),
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  quantity   INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
  message    TEXT NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE products  ADD COLUMN IF NOT EXISTS details TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS status  TEXT NOT NULL DEFAULT 'new'
  CHECK (status IN ('new', 'contacted', 'closed'));

-- Sample products, added only when the table is empty.
INSERT INTO products (name, description, pack_size, price, details)
SELECT * FROM (VALUES
  ('Groundnut Oil', 'Wood-pressed, nutty aroma. Good for frying and everyday cooking.', '1 litre', 260,
   'Pressed from selected groundnuts. Store in a cool, dry place away from sunlight.'),
  ('Sesame Oil', 'Slow-pressed gingelly oil for tempering, pickles and dressings.', '1 litre', 420,
   'A rich, aromatic oil for South Indian cooking and pickling.'),
  ('Coconut Oil', 'Pressed from sun-dried copra. For cooking and hair care.', '1 litre', 380,
   'May turn solid in cold weather. This is natural.'),
  ('Mustard Oil', 'Sharp, pungent oil for pickles and regional cooking.', '1 litre', 230,
   'Strong flavour suited to pickles, fish and vegetable dishes.')
) AS sample
WHERE NOT EXISTS (SELECT 1 FROM products);
