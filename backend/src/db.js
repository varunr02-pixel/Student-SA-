import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DATA_DIR = process.env.VERCEL ? '/tmp' : path.resolve(__dirname, '../data');
const LOCAL_STORE_PATH = path.join(LOCAL_DATA_DIR, 'samskruthi-store.json');
const SCHEMA_SQL_PATH = path.resolve(__dirname, '../database/schema.sql');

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

function hasMysqlConfig() {
  return Boolean(
    process.env.MYSQL_URL ||
      (process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME)
  );
}

let mysqlPool = null;
let mysqlReady = false;

function getMysqlPool() {
  if (!hasMysqlConfig()) return null;
  if (!mysqlPool) {
    if (process.env.MYSQL_URL) {
      mysqlPool = mysql.createPool({
        uri: process.env.MYSQL_URL,
        charset: 'utf8mb4',
        connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 5,
        waitForConnections: true,
      });
    } else {
      const useSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';
      mysqlPool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME,
        charset: 'utf8mb4',
        connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 5,
        waitForConnections: true,
        ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
      });
    }
  }
  return mysqlPool;
}

function parseJsonCol(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

async function ensureMysqlInitialized(conn) {
  if (mysqlReady) return;
  const schemaSql = fs.readFileSync(SCHEMA_SQL_PATH, 'utf8');
  const statements = schemaSql
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of statements) {
    await conn.query(stmt);
  }
  const [rows] = await conn.query('SELECT COUNT(*) AS cnt FROM batches');
  if (Number(rows[0]?.cnt || 0) === 0) {
    await writeStateToMysql(conn, createSeedState());
  }
  mysqlReady = true;
}

async function readStateFromMysql(conn) {
  const [
    [batchesRows],
    [studentsRows],
    [attRows],
    [repRows],
    [plannerRows],
    [ttRows],
    [feeRows],
    [auditRows],
    [noticeRows],
    [bioRows],
  ] = await Promise.all([
    conn.query('SELECT * FROM batches'),
    conn.query('SELECT * FROM students ORDER BY sort_order ASC'),
    conn.query('SELECT * FROM attendance_records ORDER BY sort_order ASC'),
    conn.query('SELECT * FROM weekly_reports ORDER BY sort_order ASC'),
    conn.query('SELECT * FROM academic_planners'),
    conn.query('SELECT * FROM timetable_slots ORDER BY sort_order ASC'),
    conn.query('SELECT * FROM fee_installments ORDER BY sort_order ASC'),
    conn.query('SELECT * FROM audit_logs ORDER BY sort_order ASC'),
    conn.query('SELECT * FROM notices ORDER BY sort_order ASC'),
    conn.query('SELECT phone FROM biometric_phones'),
  ]);

  return {
    batches: batchesRows.map((b) => ({
      id: b.id,
      name: b.name,
      board: b.board,
      grade: b.grade,
      defaultFee: Number(b.default_fee) || 0,
      subjects: parseJsonCol(b.subjects_json, []),
    })),
    students: studentsRows.map((s) => ({
      id: s.id,
      admissionNo: s.admission_no,
      fullName: s.full_name,
      fatherName: s.father_name,
      board: s.board,
      grade: s.grade,
      batchId: s.batch_id,
      schoolName: s.school_name,
      joiningDate: s.joining_date,
      primaryPhone: s.primary_phone,
      secondaryPhone: s.secondary_phone || undefined,
      concessionAmount: Number(s.concession_amount) || 0,
      subjects: parseJsonCol(s.subjects_json, []),
      biometricPin: s.biometric_pin,
      biometricEnrolled: Boolean(s.biometric_enrolled),
      portalPin: s.portal_pin,
      notes: s.notes || '',
      customTimetableEnabled: Boolean(s.custom_timetable_enabled),
      active: Boolean(s.active),
    })),
    attendance: attRows.map((a) => ({
      id: a.id,
      studentId: a.student_id,
      date: a.date,
      checkInTime: a.check_in_time || undefined,
      checkOutTime: a.check_out_time || undefined,
      method: a.method,
      status: a.status,
    })),
    reports: repRows.map((r) => ({
      id: r.id,
      studentId: r.student_id,
      weekLabel: r.week_label,
      weekStart: r.week_start,
      weekEnd: r.week_end,
      status: r.status,
      entries: parseJsonCol(r.entries_json, []),
      overallFeedback: r.overall_feedback || undefined,
      updatedAt: r.updated_at,
    })),
    academicPlanners: plannerRows.map((p) => ({
      studentId: p.student_id,
      initialStageLabel: p.initial_stage_label,
      initialScore: Number(p.initial_score) || 0,
      initialNote: p.initial_note || '',
      currentStage: p.current_stage,
      currentNote: p.current_note || '',
      targetGoal: p.target_goal || '',
      subjectPlans: parseJsonCol(p.subject_plans_json, []),
      updatedAt: p.updated_at,
    })),
    timetable: ttRows.map((t) => ({
      id: t.id,
      batchId: t.batch_id,
      studentId: t.student_id || undefined,
      day: t.day,
      startTime: t.start_time,
      endTime: t.end_time,
      subject: t.subject,
      faculty: t.faculty,
      room: t.room || undefined,
      status: t.status,
      note: t.note || undefined,
    })),
    fees: feeRows.map((f) => ({
      id: f.id,
      studentId: f.student_id,
      title: f.title,
      grossAmount: Number(f.gross_amount) || 0,
      concessionAmount: Number(f.concession_amount) || 0,
      netAmount: Number(f.net_amount) || 0,
      dueDate: f.due_date,
      status: f.status,
      paidDate: f.paid_date || undefined,
      paymentMode: f.payment_mode || undefined,
      transactionRef: f.transaction_ref || undefined,
      receiptNo: f.receipt_no || undefined,
      confirmedBy: f.confirmed_by || undefined,
    })),
    auditLogs: auditRows.map((l) => ({
      id: l.id,
      timestamp: l.timestamp,
      adminName: l.admin_name,
      studentId: l.student_id,
      studentName: l.student_name,
      admissionNo: l.admission_no,
      installmentId: l.installment_id,
      installmentTitle: l.installment_title,
      netAmount: Number(l.net_amount) || 0,
      paymentMode: l.payment_mode,
      transactionRef: l.transaction_ref,
      receiptNo: l.receipt_no,
    })),
    notices: noticeRows.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      targetBatchId: n.target_batch_id,
      date: n.date,
      pinned: Boolean(n.pinned),
      createdAt: n.created_at,
    })),
    biometricPhones: bioRows.map((b) => b.phone),
  };
}

async function writeStateToMysql(conn, state) {
  const tables = [
    'batches',
    'students',
    'attendance_records',
    'weekly_reports',
    'academic_planners',
    'timetable_slots',
    'fee_installments',
    'audit_logs',
    'notices',
    'biometric_phones',
  ];
  for (const tbl of tables) {
    await conn.query(`DELETE FROM ${tbl}`);
  }

  if (state.batches?.length) {
    await conn.query(
      'INSERT INTO batches (id, name, board, grade, default_fee, subjects_json) VALUES ?',
      [
        state.batches.map((b) => [
          b.id,
          b.name,
          b.board,
          b.grade,
          Number(b.defaultFee) || 0,
          JSON.stringify(b.subjects || []),
        ]),
      ]
    );
  }

  if (state.students?.length) {
    await conn.query(
      `INSERT INTO students (id, admission_no, full_name, father_name, board, grade, batch_id, school_name, joining_date, primary_phone, secondary_phone, concession_amount, subjects_json, biometric_pin, biometric_enrolled, portal_pin, notes, custom_timetable_enabled, active, sort_order) VALUES ?`,
      [
        state.students.map((s, idx) => [
          s.id,
          s.admissionNo,
          s.fullName,
          s.fatherName,
          s.board,
          s.grade,
          s.batchId,
          s.schoolName || '',
          s.joiningDate || '',
          s.primaryPhone,
          s.secondaryPhone || null,
          Number(s.concessionAmount) || 0,
          JSON.stringify(s.subjects || []),
          s.biometricPin || '1001',
          s.biometricEnrolled ? 1 : 0,
          s.portalPin || '1234',
          s.notes || '',
          s.customTimetableEnabled ? 1 : 0,
          s.active === false ? 0 : 1,
          idx,
        ]),
      ]
    );
  }

  if (state.attendance?.length) {
    await conn.query(
      `INSERT INTO attendance_records (id, student_id, date, check_in_time, check_out_time, method, status, sort_order) VALUES ?`,
      [
        state.attendance.map((a, idx) => [
          a.id,
          a.studentId,
          a.date,
          a.checkInTime || null,
          a.checkOutTime || null,
          a.method,
          a.status,
          idx,
        ]),
      ]
    );
  }

  if (state.reports?.length) {
    await conn.query(
      `INSERT INTO weekly_reports (id, student_id, week_label, week_start, week_end, status, entries_json, overall_feedback, updated_at, sort_order) VALUES ?`,
      [
        state.reports.map((r, idx) => [
          r.id,
          r.studentId,
          r.weekLabel,
          r.weekStart || '',
          r.weekEnd || '',
          r.status,
          JSON.stringify(r.entries || []),
          r.overallFeedback || null,
          r.updatedAt || '',
          idx,
        ]),
      ]
    );
  }

  if (state.academicPlanners?.length) {
    await conn.query(
      `INSERT INTO academic_planners (student_id, initial_stage_label, initial_score, initial_note, current_stage, current_note, target_goal, subject_plans_json, updated_at) VALUES ?`,
      [
        state.academicPlanners.map((p) => [
          p.studentId,
          p.initialStageLabel || 'Not Assessed Yet',
          Number(p.initialScore) || 0,
          p.initialNote || '',
          p.currentStage || 'Initial Assessment',
          p.currentNote || '',
          p.targetGoal || '',
          JSON.stringify(p.subjectPlans || []),
          p.updatedAt || '',
        ]),
      ]
    );
  }

  if (state.timetable?.length) {
    await conn.query(
      `INSERT INTO timetable_slots (id, batch_id, student_id, day, start_time, end_time, subject, faculty, room, status, note, sort_order) VALUES ?`,
      [
        state.timetable.map((t, idx) => [
          t.id,
          t.batchId,
          t.studentId || null,
          t.day,
          t.startTime,
          t.endTime,
          t.subject,
          t.faculty,
          t.room || null,
          t.status || 'Scheduled',
          t.note || null,
          idx,
        ]),
      ]
    );
  }

  if (state.fees?.length) {
    await conn.query(
      `INSERT INTO fee_installments (id, student_id, title, gross_amount, concession_amount, net_amount, due_date, status, paid_date, payment_mode, transaction_ref, receipt_no, confirmed_by, sort_order) VALUES ?`,
      [
        state.fees.map((f, idx) => [
          f.id,
          f.studentId,
          f.title,
          Number(f.grossAmount) || 0,
          Number(f.concessionAmount) || 0,
          Number(f.netAmount) || 0,
          f.dueDate,
          f.status,
          f.paidDate || null,
          f.paymentMode || null,
          f.transactionRef || null,
          f.receiptNo || null,
          f.confirmedBy || null,
          idx,
        ]),
      ]
    );
  }

  if (state.auditLogs?.length) {
    await conn.query(
      `INSERT INTO audit_logs (id, timestamp, admin_name, student_id, student_name, admission_no, installment_id, installment_title, net_amount, payment_mode, transaction_ref, receipt_no, sort_order) VALUES ?`,
      [
        state.auditLogs.map((l, idx) => [
          l.id,
          l.timestamp,
          l.adminName,
          l.studentId,
          l.studentName,
          l.admissionNo,
          l.installmentId,
          l.installmentTitle,
          Number(l.netAmount) || 0,
          l.paymentMode,
          l.transactionRef,
          l.receiptNo,
          idx,
        ]),
      ]
    );
  }

  if (state.notices?.length) {
    await conn.query(
      `INSERT INTO notices (id, title, message, type, target_batch_id, date, pinned, created_at, sort_order) VALUES ?`,
      [
        state.notices.map((n, idx) => [
          n.id,
          n.title,
          n.message,
          n.type,
          n.targetBatchId,
          n.date,
          n.pinned ? 1 : 0,
          n.createdAt,
          idx,
        ]),
      ]
    );
  }

  if (state.biometricPhones?.length) {
    await conn.query('INSERT INTO biometric_phones (phone) VALUES ?', [
      state.biometricPhones.map((p) => [p]),
    ]);
  }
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
  if (hasMysqlConfig()) return 'mysql';
  if (process.env.VERCEL) return 'vercel-tmp';
  return 'local-file';
}

export async function testDatabaseConnection() {
  const pool = getMysqlPool();
  if (!pool) {
    return {
      ok: true,
      mode: getStorageMode(),
      persistentDb: false,
      message: 'MySQL credentials not set yet; using local fallback storage.',
    };
  }
  const conn = await pool.getConnection();
  try {
    await ensureMysqlInitialized(conn);
    await conn.query('SELECT 1');
    return {
      ok: true,
      mode: 'mysql',
      persistentDb: true,
      message: 'Connected to MySQL database successfully.',
    };
  } finally {
    conn.release();
  }
}

export async function readState() {
  const pool = getMysqlPool();
  if (pool) {
    const conn = await pool.getConnection();
    try {
      await ensureMysqlInitialized(conn);
      return await readStateFromMysql(conn);
    } finally {
      conn.release();
    }
  }
  return readLocalStore();
}

export async function mutateState(mutator) {
  const pool = getMysqlPool();
  if (pool) {
    const conn = await pool.getConnection();
    try {
      await ensureMysqlInitialized(conn);
      await conn.query("SELECT GET_LOCK('samskruthi_academy_write', 10)");
      await conn.beginTransaction();
      const current = await readStateFromMysql(conn);
      const outcome = await mutator(current);
      const nextState = outcome?.state ?? current;
      await writeStateToMysql(conn, nextState);
      await conn.commit();
      return { state: nextState, result: outcome?.result };
    } catch (err) {
      await conn.rollback().catch(() => {});
      throw err;
    } finally {
      await conn.query("SELECT RELEASE_LOCK('samskruthi_academy_write')").catch(() => {});
      conn.release();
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
