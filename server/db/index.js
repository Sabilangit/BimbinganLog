import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

function loadEnvFile() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env)) process.env[k] = v;
  }
}

loadEnvFile();

let pool = null;
let sqlite = null;
let currentMode = null;

export function getDbMode() {
  if (currentMode) return currentMode;
  const url = process.env.DATABASE_URL?.trim();
  return url && !url.startsWith('sqlite:') ? 'postgres' : 'sqlite';
}

function normalizeSqlForSqlite(sql, params) {
  const bound = [];
  const converted = sql
    .replace(/\bILIKE\b/gi, 'LIKE')
    .replace(/\bNOW\(\)/gi, "(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))")
    .replace(/\$([1-9]\d*)/g, (_, num) => {
      const idx = Number(num) - 1;
      const val = params[idx];
      if (typeof val === 'boolean') bound.push(val ? 1 : 0);
      else bound.push(val === undefined ? null : val);
      return '?';
    });
  return { sql: converted, params: bound };
}

function normalizeRow(row) {
  if (!row) return row;
  if ('is_read' in row && typeof row.is_read === 'number') {
    return { ...row, is_read: row.is_read === 1 };
  }
  return row;
}

export async function initDb() {
  const mode = getDbMode();
  currentMode = mode;

  if (mode === 'postgres') {
    if (!pool) {
      pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    }
    const ddl = fs.readFileSync(path.join(__dirname, 'migrations', '001_init.sql'), 'utf8');
    await pool.query(ddl);
    return;
  }

  if (!sqlite) {
    const target = process.env.SQLITE_PATH || path.join(__dirname, 'bimbinganlog.sqlite');
    if (target !== ':memory:') fs.mkdirSync(path.dirname(target), { recursive: true });
    sqlite = new DatabaseSync(target);
    sqlite.exec('PRAGMA foreign_keys = ON;');
  }
  const ddl = fs.readFileSync(path.join(__dirname, 'migrations', '001_init.sqlite.sql'), 'utf8');
  sqlite.exec(ddl);
}

export async function query(sql, params = []) {
  if (!currentMode) await initDb();
  if (currentMode === 'postgres') {
    const res = await pool.query(sql, params);
    return res.rows;
  }
  const { sql: s, params: p } = normalizeSqlForSqlite(sql, params);
  const stmt = sqlite.prepare(s);
  return stmt.all(...p).map(normalizeRow);
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

export async function execute(sql, params = []) {
  if (!currentMode) await initDb();
  if (currentMode === 'postgres') {
    const res = await pool.query(sql, params);
    return { rowCount: res.rowCount, rows: res.rows };
  }
  const { sql: s, params: p } = normalizeSqlForSqlite(sql, params);
  const stmt = sqlite.prepare(s);
  if (/\bRETURNING\b/i.test(s)) {
    const rows = stmt.all(...p).map(normalizeRow);
    return { rowCount: rows.length, rows };
  }
  const info = stmt.run(...p);
  return { rowCount: info.changes, rows: [] };
}

export async function closeDb() {
  if (pool) {
    await pool.end();
    pool = null;
  }
  if (sqlite) {
    sqlite.close();
    sqlite = null;
  }
  currentMode = null;
}
