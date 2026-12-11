// HeatAlert API — Node.js + Express + MySQL
require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'heatstroke_project',
  waitForConnections: true,
  connectionLimit: 10,
});

function parsePatients(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const list = JSON.parse(raw || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function publicUser(u) {
  const { password, push_token, ...rest } = u;
  return { ...rest, patient: parsePatients(u.patient) };
}

// Verify email + password. Old rows stored the plain password: accept once, then store a bcrypt hash.
async function authenticate(email, password) {
  if (!email || !password) return null;
  const [rows] = await pool.query('SELECT * FROM `user` WHERE `email` = ?', [email]);
  const user = rows[0];
  if (!user) return null;
  const stored = String(user.password || '');
  if (stored.startsWith('$2')) {
    return (await bcrypt.compare(password, stored)) ? user : null;
  }
  if (stored !== password) return null;
  await pool.query('UPDATE `user` SET `password` = ? WHERE `id` = ?', [await bcrypt.hash(password, 10), user.id]);
  return user;
}

// Every route except /login and /sign needs { auth: { email, password } } in the body
async function requireUser(req, res, next) {
  try {
    const { email, password } = req.body.auth || {};
    const user = await authenticate(email, password);
    if (!user) return res.status(401).send('Invalid credentials');
    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
}

const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.post('/login', wrap(async (req, res) => {
  const user = await authenticate(req.body.email, req.body.password);
  if (!user) return res.status(401).send('Invalid credentials');
  res.json(publicUser(user));
}));

app.post('/sign', wrap(async (req, res) => {
  const { name, email, password, tel } = req.body;
  if (!name || !email || !password) return res.status(400).send('name, email and password are required');
  const [dup] = await pool.query('SELECT `id` FROM `user` WHERE `email` = ?', [email]);
  if (dup.length) return res.status(409).send('Email already registered');
  await pool.query(
    "INSERT INTO `user` (`name`, `email`, `password`, `tel`, `Thai`, `Alert`, `patient`) VALUES (?, ?, ?, ?, '1', '1', '[]')",
    [name, email, await bcrypt.hash(password, 10), tel || '']
  );
  res.json({ success: true });
}));

// Add (index = -1) or edit (index >= 0) a patient. The list is read from the DB, not trusted from the client.
app.post('/addpatient', requireUser, wrap(async (req, res) => {
  const { patient, clock_num, recipt_num } = req.body;
  const index = Number(req.body.index ?? -1);
  if (!patient || !clock_num || !recipt_num) return res.status(400).send('patient, clock_num and recipt_num are required');

  const [clocks] = await pool.query('SELECT 1 FROM `clock` WHERE `clock_num` = ? AND `recipt_num` = ?', [clock_num, recipt_num]);
  if (clocks.length === 0) return res.status(404).send('Watch not found (check watch number and receipt number)');

  const list = parsePatients(req.user.patient);
  const entry = { patient, clock_num, recipt_num };
  let ind;
  if (index === -1) {
    ind = list.findIndex(p => p.clock_num === clock_num && p.recipt_num === recipt_num);
    if (ind === -1) { list.push(entry); ind = list.length - 1; } else list[ind] = entry;
  } else {
    if (index < 0 || index >= list.length) return res.status(400).send('Invalid index');
    list[index] = entry;
    ind = index;
  }
  await pool.query('UPDATE `user` SET `patient` = ? WHERE `id` = ?', [JSON.stringify(list), req.user.id]);
  res.json({ success: true, ind });
}));

app.post('/delpatient', requireUser, wrap(async (req, res) => {
  const index = Number(req.body.index);
  const list = parsePatients(req.user.patient);
  if (!(index >= 0 && index < list.length)) return res.status(400).send('Invalid index');
  list.splice(index, 1);
  await pool.query('UPDATE `user` SET `patient` = ? WHERE `id` = ?', [JSON.stringify(list), req.user.id]);
  res.json({ success: true, ind: index });
}));

// Latest watch reading + heatstroke risk written by python/heatstroke.py
app.post('/getclockdata', requireUser, wrap(async (req, res) => {
  const { clock_num, recipt_num } = req.body;
  const owns = parsePatients(req.user.patient).some(p => p.clock_num === clock_num && p.recipt_num === recipt_num);
  if (!owns) return res.status(403).send('This watch is not in your patient list');
  const [rows] = await pool.query(
    'SELECT `data`, `risk`, `updated_at` FROM `clock` WHERE `clock_num` = ? AND `recipt_num` = ?',
    [clock_num, recipt_num]
  );
  if (rows.length !== 1) return res.status(404).send('Watch not found');
  let data = {};
  try { data = typeof rows[0].data === 'string' ? JSON.parse(rows[0].data || '{}') : (rows[0].data || {}); } catch { data = {}; }
  res.json({ ...data, risk: rows[0].risk, updated_at: rows[0].updated_at });
}));

app.post('/settings', requireUser, wrap(async (req, res) => {
  const { name, tel, Thai, Alert } = req.body;
  await pool.query(
    'UPDATE `user` SET `name` = ?, `tel` = ?, `Thai` = ?, `Alert` = ? WHERE `id` = ?',
    [name ?? req.user.name, tel ?? req.user.tel, Thai ? '1' : '0', Alert ? '1' : '0', req.user.id]
  );
  const [rows] = await pool.query('SELECT * FROM `user` WHERE `id` = ?', [req.user.id]);
  res.json(publicUser(rows[0]));
}));

// Expo push token of this phone, used by python/heatstroke.py to send heatstroke alerts
app.post('/pushtoken', requireUser, wrap(async (req, res) => {
  await pool.query('UPDATE `user` SET `push_token` = ? WHERE `id` = ?', [req.body.token || null, req.user.id]);
  res.json({ success: true });
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Database error');
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, '0.0.0.0', () => console.log(`HeatAlert API on http://0.0.0.0:${PORT}`));
