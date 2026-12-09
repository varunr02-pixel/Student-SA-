import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import {
  INITIAL_ATTENDANCE,
  INITIAL_AUDIT_LOGS,
  INITIAL_BATCHES,
  INITIAL_FEES,
  INITIAL_NOTICES,
  INITIAL_STUDENTS,
  INITIAL_TIMETABLE,
  INITIAL_WEEKLY_REPORTS,
} from './seedData.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DATA_DIR = process.env.VERCEL ? '/tmp' : path.resolve(__dirname, '../data');
const LOCAL_STORE_PATH = path.join(LOCAL_DATA_DIR, 'samskruthi-store.json');

export function createSeedState() {
  return {
    batches: structuredClone(INITIAL_BATCHES),
    students: structuredClone(INITIAL_STUDENTS),
    attendance: structuredClone(INITIAL_ATTENDANCE),
    reports: structuredClone(INITIAL_WEEKLY_REPORTS),
    timetable: structuredClone(INITIAL_TIMETABLE),
    fees: structuredClone(INITIAL_FEES),
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
    notices: structuredClone(INITIAL_NOTICES),
    academicPlanners: [],
    biometricPhones: [],
  };
}

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
let pool = null;
let pgReady = false;

function getPool() {
  if (!DATABASE_URL) return null;
  if (!pool) {
    const needsSsl =
      DATABASE_URL.includes('sslmode=require') ||
      DATABASE_URL.includes('neon.tech') ||
      DATABASE_URL.includes('supabase') ||
      DATABASE_URL.includes('azure.com') ||
      Boolean(process.env.VERCEL);

    pool = new Pool({
      connectionString: DATABASE_URL,
      ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }
  return pool;
}

async function ensurePgInitialized(client) {
  if (pgReady) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS academy_state (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  const seed = createSeedState();
  await client.query(
    `INSERT INTO academy_state (id, data)
     VALUES ('default', $1::jsonb)
     ON CONFLICT (id) DO NOTHING;`,
    [JSON.stringify(seed)]
  );
  pgReady = true;
}

function readLocalStore() {
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      return JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf8'));
    }
  } catch {
    // fall through to seed
  }
  const seed = createSeedState();
  writeLocalStore(seed);
  return seed;
}

function writeLocalStore(data) {
  fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function getStorageMode() {
  if (DATABASE_URL) return 'postgres';
  if (process.env.VERCEL) return 'vercel-tmp';
  return 'local-file';
}

export async function readState() {
  const pgPool = getPool();
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await ensurePgInitialized(client);
      const res = await client.query(`SELECT data FROM academy_state WHERE id = 'default'`);
      if (res.rows[0]?.data) return res.rows[0].data;
      const seed = createSeedState();
      await client.query(
        `INSERT INTO academy_state (id, data) VALUES ('default', $1::jsonb)
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
        [JSON.stringify(seed)]
      );
      return seed;
    } finally {
      client.release();
    }
  }
  return readLocalStore();
}

export async function mutateState(mutator) {
  const pgPool = getPool();
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await ensurePgInitialized(client);
      await client.query('BEGIN');
      const res = await client.query(
        `SELECT data FROM academy_state WHERE id = 'default' FOR UPDATE`
      );
      const current = res.rows[0]?.data || createSeedState();
      const outcome = await mutator(current);
      const nextState = outcome?.state ?? current;
      await client.query(
        `UPDATE academy_state SET data = $1::jsonb, updated_at = NOW() WHERE id = 'default'`,
        [JSON.stringify(nextState)]
      );
      await client.query('COMMIT');
      return { state: nextState, result: outcome?.result };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  const current = readLocalStore();
  const outcome = await mutator(current);
  const nextState = outcome?.state ?? current;
  writeLocalStore(nextState);
  return { state: nextState, result: outcome?.result };
}

export async function resetStateToSeed() {
  const seed = createSeedState();
  await mutateState(() => ({ state: seed, result: seed }));
  return seed;
}
