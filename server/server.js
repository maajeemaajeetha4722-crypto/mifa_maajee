import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

const DIST = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 10_000) throw Object.assign(new Error('Request too large'), { status: 413 });
  }
  try {
    return JSON.parse(body) ?? {};
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || expected === 'change-me') return false;
  const a = Buffer.from(req.headers.authorization ?? '');
  const b = Buffer.from(`Bearer ${expected}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

const STATUSES = ['new', 'contacted', 'closed'];
const isId = (n) => Number.isInteger(n) && n >= 1 && n <= 2147483647;
const text = (v) => String(v ?? '').trim();

function checkProduct(input) {
  const name = text(input.name);
  const description = text(input.description);
  const details = text(input.details);
  const packSize = text(input.packSize);
  const price = Number(input.price);
  if (name.length < 2 || name.length > 100) return { error: 'Name must be 2 to 100 characters.' };
  if (!description || description.length > 300) return { error: 'Short description is required (up to 300 characters).' };
  if (details.length > 3000) return { error: 'Full description is too long.' };
  if (!packSize || packSize.length > 50) return { error: 'Pack size is required.' };
  if (text(input.price) === '' || !(price >= 0 && price < 1e8)) return { error: 'Enter a valid price.' };
  return { values: [name, description, details, packSize, price, Boolean(input.inStock)] };
}

// productOptional lets the admin keep an enquiry whose product was deleted.
function checkEnquiry(input, productOptional = false) {
  const name = text(input.name);
  const phone = text(input.phone);
  const message = text(input.message);
  const quantity = Number(input.quantity);
  const productId = productOptional && !input.productId ? null : Number(input.productId);
  if (name.length < 2 || name.length > 100) return { error: 'Please enter your name.' };
  if (!/^[0-9+\- ]{7,20}$/.test(phone)) return { error: 'Please enter a valid phone number.' };
  if (productId !== null && !isId(productId)) return { error: 'Please choose a product.' };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) return { error: 'Quantity must be between 1 and 100000.' };
  if (message.length > 1000) return { error: 'Message is too long.' };
  return { values: [name, phone, productId, quantity, message] };
}

const PRODUCT_COLUMNS = 'id, name, description, details, pack_size, price, in_stock';

async function api(req, res, path) {
  const [, resource, rawId, extra] = path.match(/^\/api\/(products|enquiries)(?:\/(\d+))?(\/.*)?$/) ?? [];
  const id = rawId === undefined ? null : Number(rawId);
  if (!resource || extra || (id !== null && !isId(id))) return send(res, 404, { error: 'Not found' });

  const { method } = req;
  const isPublic =
    (resource === 'products' && method === 'GET') ||
    (resource === 'enquiries' && method === 'POST' && id === null);
  if (!isPublic && !isAdmin(req)) return send(res, 401, { error: 'Wrong password.' });

  // Send the single affected row, or 404 if there was none.
  const one = (rows, status = 200) =>
    rows.length ? send(res, status, rows[0]) : send(res, 404, { error: 'Record not found.' });

  if (method === 'DELETE' && id !== null) {
    // resource is limited to the two table names by the pattern above
    const { rows } = await pool.query(`DELETE FROM ${resource} WHERE id = $1 RETURNING id`, [id]);
    return one(rows);
  }

  if (resource === 'products') {
    if (method === 'GET') {
      if (id !== null) return one((await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = $1`, [id])).rows);
      return send(res, 200, (await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY id`)).rows);
    }
    if ((method === 'POST' && id === null) || (method === 'PUT' && id !== null)) {
      const { values, error } = checkProduct(await readJson(req));
      if (error) return send(res, 400, { error });
      const sql = id === null
        ? `INSERT INTO products (name, description, details, pack_size, price, in_stock)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`
        : `UPDATE products SET name = $1, description = $2, details = $3, pack_size = $4, price = $5, in_stock = $6
           WHERE id = $7 RETURNING id`;
      const { rows } = await pool.query(sql, id === null ? values : [...values, id]);
      return one(rows, id === null ? 201 : 200);
    }
  } else {
    if (method === 'GET' && id === null) {
      const { rows } = await pool.query(
        `SELECT e.id, e.name, e.phone, e.product_id, p.name AS product, e.quantity, e.message, e.status, e.created_at
           FROM enquiries e LEFT JOIN products p ON p.id = e.product_id
          ORDER BY e.created_at DESC LIMIT 500`,
      );
      return send(res, 200, rows);
    }
    if (method === 'POST' && id === null) {
      const { values, error } = checkEnquiry(await readJson(req));
      if (error) return send(res, 400, { error });
      const { rows } = await pool.query(
        'INSERT INTO enquiries (name, phone, product_id, quantity, message) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        values,
      );
      return one(rows, 201);
    }
    if (method === 'PUT' && id !== null) {
      const input = await readJson(req);
      const { values, error } = checkEnquiry(input, true);
      if (error) return send(res, 400, { error });
      if (!STATUSES.includes(input.status)) return send(res, 400, { error: 'Choose a valid status.' });
      const { rows } = await pool.query(
        `UPDATE enquiries SET name = $1, phone = $2, product_id = $3, quantity = $4, message = $5, status = $6
          WHERE id = $7 RETURNING id`,
        [...values, input.status, id],
      );
      return one(rows);
    }
  }
  send(res, 404, { error: 'Not found' });
}

// Serves the built React app (after `npm run build`).
async function serveStatic(res, path) {
  let file = resolve(join(DIST, path));
  if (!file.startsWith(DIST + sep) || !extname(file)) file = join(DIST, 'index.html');
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname.startsWith('/api/')) await api(req, res, pathname);
    else await serveStatic(res, pathname);
  } catch (err) {
    if (err.code === '23505') return send(res, 409, { error: 'A product with that name already exists.' });
    if (err.code === '23503') return send(res, 400, { error: 'That product no longer exists.' });
    if (!err.status) console.error(err);
    send(res, err.status ?? 500, { error: err.status ? err.message : 'Something went wrong.' });
  }
}).listen(process.env.PORT || 4000, () => console.log(`Running on http://localhost:${process.env.PORT || 4000}`));
