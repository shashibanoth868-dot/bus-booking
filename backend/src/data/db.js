// BUS360 data layer.
// Primary: Node's built-in node:sqlite (Node >= 22.5, stable in 24) — no
// native dependency to install. Fallback: a JSON file store with the exact
// same interface, used automatically if node:sqlite is unavailable or when
// DB_PATH ends in .json. Demo seed data (see seed.js) is inserted on first run.
const fs = require('fs');
const path = require('path');
const seed = require('./seed');

const TABLES = {
  users: { numeric: [], boolean: [], json: [] },
  cities: { numeric: ['lat', 'lng'], boolean: ['small'], json: ['aliases'] },
  operators: { numeric: ['rating'], boolean: ['demo'], json: [] },
  buses: {
    numeric: ['arrivalDayOffset', 'durationMinutes', 'durationHours', 'price', 'rating', 'ratingsCount', 'totalSeats', 'distanceKm'],
    boolean: ['ac', 'demo', 'generated'],
    json: ['amenities', 'boardingPoints', 'droppingPoints'],
  },
  bookings: { numeric: ['totalPrice', 'total'], boolean: [], json: ['seatNumbers', 'seats', 'passengers', 'details'] },
  flights: { numeric: ['departureMins', 'arrivalMins', 'dayOffset', 'durationMins', 'km', 'price', 'stops'], boolean: ['refundable', 'demo'], json: [] },
  trains: { numeric: ['departureMins', 'arrivalMins', 'dayOffset', 'durationMins', 'km'], boolean: ['pantry', 'demo'], json: ['classes'] },
  hotels: { numeric: ['stars', 'rating', 'ratingCount', 'pricePerNight', 'hue'], boolean: ['demo'], json: ['amenities', 'rooms'] },
  metros: { numeric: ['stationCount'], boolean: ['demo'], json: ['lines'] },
  payments: { numeric: ['amount'], boolean: ['demo'], json: [] },
  offers: { numeric: ['discountValue', 'minAmount'], boolean: ['active', 'demo'], json: [] },
};
// Column set per table = union of seed fields + fields written by routes.
const FIELDS = {
  users: ['id', 'name', 'email', 'phone', 'salt', 'passwordHash', 'tokenHash', 'createdAt'],
  cities: ['id', 'name', 'display', 'state', 'district', 'code', 'aliases', 'lat', 'lng', 'small'],
  operators: ['id', 'name', 'type', 'state', 'rating', 'demo'],
  buses: ['id', 'operatorId', 'operator', 'from', 'to', 'fromCode', 'toCode', 'category', 'busType', 'ac',
    'departureTime', 'arrivalTime', 'arrivalDayOffset', 'durationMinutes', 'durationHours', 'price', 'distanceKm', 'generated',
    'rating', 'ratingsCount', 'totalSeats', 'seatLayout', 'amenities', 'boardingPoints', 'droppingPoints', 'service', 'demo'],
  bookings: ['id', 'pnr', 'userId', 'busId', 'date', 'seatNumbers', 'seats', 'passengers', 'passengerName',
    'phone', 'email', 'boardingPoint', 'droppingPoint', 'totalPrice', 'total', 'status', 'paymentStatus',
    'paymentId', 'createdAt', 'cancelledAt',
    'type', 'itemId', 'title', 'meta', 'sub', 'details', 'operator', 'category', 'from', 'to', 'departure', 'arrival'],
  flights: ['id', 'type', 'from', 'to', 'fromCode', 'toCode', 'fromAirport', 'toAirport', 'airline', 'flightNo',
    'departure', 'arrival', 'departureMins', 'arrivalMins', 'dayOffset', 'duration', 'durationMins', 'km',
    'price', 'stops', 'stopCity', 'baggage', 'refundable', 'demo'],
  trains: ['id', 'type', 'number', 'name', 'kind', 'from', 'to', 'fromCode', 'toCode', 'fromStation', 'toStation',
    'departure', 'arrival', 'departureMins', 'arrivalMins', 'dayOffset', 'duration', 'durationMins', 'km',
    'classes', 'pantry', 'runsOn', 'demo'],
  hotels: ['id', 'type', 'name', 'city', 'area', 'stars', 'rating', 'ratingCount', 'pricePerNight', 'amenities', 'rooms', 'hue', 'demo'],
  metros: ['id', 'city', 'name', 'lines', 'stationCount', 'demo'],
  payments: ['id', 'bookingId', 'userId', 'amount', 'method', 'status', 'provider', 'transactionId', 'createdAt', 'demo'],
  offers: ['id', 'code', 'title', 'discountType', 'discountValue', 'minAmount', 'description', 'active', 'demo'],
};
const col = (field) => field.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

const DB_PATH = process.env.DB_PATH
  || (process.env.VERCEL ? '/tmp/bus360.sqlite' : path.join(__dirname, 'bus360.sqlite'));
let kind = 'json';
let sqlite = null;
let jsonData = null;
let jsonPath = DB_PATH.endsWith('.json') ? DB_PATH : `${DB_PATH}.json`;

function encode(table, obj) {
  const spec = TABLES[table];
  const out = {};
  for (const f of FIELDS[table]) {
    let v = obj[f];
    if (v === undefined) v = null;
    if (v !== null && spec.json.includes(f)) v = JSON.stringify(v);
    if (v !== null && spec.boolean.includes(f)) v = v ? 1 : 0;
    out[f] = v;
  }
  return out;
}
function decode(table, row) {
  if (!row) return null;
  const spec = TABLES[table];
  const out = {};
  for (const f of FIELDS[table]) {
    let v = row[col(f)] !== undefined ? row[col(f)] : row[f];
    if (v === undefined) v = null;
    if (v !== null && spec.json.includes(f) && typeof v === 'string') { try { v = JSON.parse(v); } catch { v = []; } }
    if (v !== null && spec.boolean.includes(f)) v = !!v;
    out[f] = v;
  }
  return out;
}

function initSqlite() {
  const { DatabaseSync } = require('node:sqlite'); // throws on old Node -> JSON fallback
  if (DB_PATH !== ':memory:') fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  sqlite = new DatabaseSync(DB_PATH);
  for (const table of Object.keys(TABLES)) {
    const cols = FIELDS[table].map((f) => {
      // Booleans must be INTEGER: a TEXT column would store 0 as '0' (truthy).
      const type = TABLES[table].numeric.includes(f) ? 'REAL'
        : TABLES[table].boolean.includes(f) ? 'INTEGER' : 'TEXT';
      return `"${col(f)}" ${type}${f === 'id' ? ' PRIMARY KEY' : ''}`;
    });
    sqlite.exec(`CREATE TABLE IF NOT EXISTS "${table}" (${cols.join(', ')})`);
    // Migrate existing DBs: add any columns introduced after first seed.
    const existing = new Set(sqlite.prepare(`PRAGMA table_info("${table}")`).all().map((r) => r.name));
    FIELDS[table].forEach((f) => {
      if (!existing.has(col(f))) {
        const type = TABLES[table].numeric.includes(f) ? 'REAL'
          : TABLES[table].boolean.includes(f) ? 'INTEGER' : 'TEXT';
        sqlite.exec(`ALTER TABLE "${table}" ADD COLUMN "${col(f)}" ${type}`);
      }
    });
  }
  kind = 'sqlite';
}
function initJson() {
  kind = 'json';
  try { jsonData = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch { jsonData = {}; }
  for (const t of Object.keys(TABLES)) if (!Array.isArray(jsonData[t])) jsonData[t] = [];
}
function saveJson() {
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(jsonData, null, 2));
}

if (DB_PATH.endsWith('.json')) initJson();
else {
  try { initSqlite(); } catch (err) {
    console.warn(`node:sqlite unavailable (${err.message}); falling back to JSON store at ${jsonPath}`);
    jsonPath = DB_PATH === ':memory:' ? jsonPath : `${DB_PATH}.json`;
    initJson();
  }
}

const db = {
  get kind() { return kind; },
  path: kind === 'sqlite' ? DB_PATH : jsonPath,
  all(table) {
    if (kind === 'sqlite') return sqlite.prepare(`SELECT * FROM "${table}"`).all().map((r) => decode(table, r));
    return jsonData[table].map((r) => ({ ...r }));
  },
  getById(table, id) {
    if (kind === 'sqlite') return decode(table, sqlite.prepare(`SELECT * FROM "${table}" WHERE id = ?`).get(String(id)));
    return jsonData[table].find((r) => r.id === id) || null;
  },
  find(table, pred) { return db.all(table).filter(pred); },
  findOne(table, pred) { return db.all(table).find(pred) || null; },
  count(table) {
    if (kind === 'sqlite') return sqlite.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get().n;
    return jsonData[table].length;
  },
  insert(table, obj) {
    const row = encode(table, obj);
    if (kind === 'sqlite') {
      const fields = FIELDS[table];
      sqlite.prepare(`INSERT INTO "${table}" (${fields.map((f) => `"${col(f)}"`).join(',')}) VALUES (${fields.map(() => '?').join(',')})`)
        .run(...fields.map((f) => row[f]));
    } else { jsonData[table].push({ ...obj }); saveJson(); }
    return db.getById(table, obj.id);
  },
  insertMany(table, objs) {
    if (kind === 'sqlite') {
      sqlite.exec('BEGIN');
      try { objs.forEach((o) => db.insert(table, o)); sqlite.exec('COMMIT'); }
      catch (e) { sqlite.exec('ROLLBACK'); throw e; }
    } else { objs.forEach((o) => jsonData[table].push({ ...o })); saveJson(); }
  },
  update(table, id, patch) {
    const current = db.getById(table, id);
    if (!current) return null;
    const merged = { ...current, ...patch, id };
    if (kind === 'sqlite') {
      const row = encode(table, merged);
      const fields = FIELDS[table].filter((f) => f !== 'id');
      sqlite.prepare(`UPDATE "${table}" SET ${fields.map((f) => `"${col(f)}" = ?`).join(', ')} WHERE id = ?`)
        .run(...fields.map((f) => row[f]), String(id));
    } else {
      const i = jsonData[table].findIndex((r) => r.id === id);
      jsonData[table][i] = merged; saveJson();
    }
    return db.getById(table, id);
  },
  remove(table, id) {
    if (kind === 'sqlite') return sqlite.prepare(`DELETE FROM "${table}" WHERE id = ?`).run(String(id)).changes > 0;
    const before = jsonData[table].length;
    jsonData[table] = jsonData[table].filter((r) => r.id !== id);
    if (jsonData[table].length !== before) { saveJson(); return true; }
    return false;
  },
  // Test helper: wipe user-generated rows and reseed demo catalog.
  reset() {
    for (const t of Object.keys(TABLES)) {
      if (kind === 'sqlite') sqlite.exec(`DELETE FROM "${t}"`);
      else jsonData[t] = [];
    }
    if (kind === 'json') saveJson();
    seedIfEmpty();
  },
};

function seedIfEmpty() {
  if (db.count('cities') === 0) {
    db.insertMany('cities', seed.CITIES);
    db.insertMany('operators', seed.OPERATORS);
    db.insertMany('offers', seed.OFFERS);
    db.insertMany('buses', seed.generateBuses());
    return true;
  }
  // Existing DB: add catalog rows introduced later (new cities etc.) and
  // backfill coordinates, without touching bookings/users.
  const haveCities = new Map(db.all('cities').map((c) => [c.name, c]));
  const missingCities = [];
  seed.CITIES.forEach((c) => {
    const cur = haveCities.get(c.name);
    if (!cur) { if (!db.getById('cities', c.id)) missingCities.push(c); }
    else if (cur.lat == null && c.lat != null) db.update('cities', cur.id, { lat: c.lat, lng: c.lng, district: c.district || null, display: c.display || c.name });
  });
  if (missingCities.length) db.insertMany('cities', missingCities);
  const haveOps = new Set(db.all('operators').map((o) => o.name));
  seed.OPERATORS.forEach((o) => { if (!haveOps.has(o.name) && !db.getById('operators', o.id)) db.insert('operators', o); });
  const haveOffers = new Set(db.all('offers').map((o) => o.code));
  seed.OFFERS.forEach((o) => { if (!haveOffers.has(o.code) && !db.getById('offers', o.id)) db.insert('offers', o); });
  return false;
}
seedIfEmpty();

module.exports = db;
