-- Samskruthi Academy — MySQL 8 / MariaDB Schema (Hostinger & Azure MySQL Ready)
-- Always uses utf8mb4 so Rupee (₹) symbols and Unicode dashes (–) store cleanly.

CREATE TABLE IF NOT EXISTS batches (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  board VARCHAR(20) NOT NULL,
  grade VARCHAR(40) NOT NULL,
  default_fee INT NOT NULL DEFAULT 0,
  subjects_json JSON NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS students (
  id VARCHAR(64) PRIMARY KEY,
  admission_no VARCHAR(64) NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  father_name VARCHAR(160) NOT NULL,
  board VARCHAR(20) NOT NULL,
  grade VARCHAR(40) NOT NULL,
  batch_id VARCHAR(64) NOT NULL,
  school_name VARCHAR(200) NOT NULL,
  joining_date VARCHAR(20) NOT NULL,
  primary_phone VARCHAR(20) NOT NULL,
  secondary_phone VARCHAR(20) NULL,
  concession_amount INT NOT NULL DEFAULT 0,
  subjects_json JSON NOT NULL,
  biometric_pin VARCHAR(20) NOT NULL DEFAULT '1001',
  biometric_enrolled TINYINT(1) NOT NULL DEFAULT 1,
  portal_pin VARCHAR(20) NOT NULL DEFAULT '1234',
  notes TEXT NULL,
  custom_timetable_enabled TINYINT(1) NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance_records (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL,
  date VARCHAR(20) NOT NULL,
  check_in_time VARCHAR(20) NULL,
  check_out_time VARCHAR(20) NULL,
  method VARCHAR(40) NOT NULL,
  status VARCHAR(30) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS weekly_reports (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL,
  week_label VARCHAR(160) NOT NULL,
  week_start VARCHAR(20) NOT NULL,
  week_end VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL,
  entries_json JSON NOT NULL,
  overall_feedback TEXT NULL,
  updated_at VARCHAR(40) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS academic_planners (
  student_id VARCHAR(64) PRIMARY KEY,
  initial_stage_label VARCHAR(80) NOT NULL,
  initial_score INT NOT NULL DEFAULT 0,
  initial_note TEXT NULL,
  current_stage VARCHAR(80) NOT NULL,
  current_note TEXT NULL,
  target_goal VARCHAR(255) NULL,
  subject_plans_json JSON NOT NULL,
  updated_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS timetable_slots (
  id VARCHAR(64) PRIMARY KEY,
  batch_id VARCHAR(64) NOT NULL,
  student_id VARCHAR(64) NULL,
  day VARCHAR(12) NOT NULL,
  start_time VARCHAR(20) NOT NULL,
  end_time VARCHAR(20) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  faculty VARCHAR(120) NOT NULL,
  room VARCHAR(80) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Scheduled',
  note TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fee_installments (
  id VARCHAR(64) PRIMARY KEY,
  student_id VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  gross_amount INT NOT NULL DEFAULT 0,
  concession_amount INT NOT NULL DEFAULT 0,
  net_amount INT NOT NULL DEFAULT 0,
  due_date VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL,
  paid_date VARCHAR(20) NULL,
  payment_mode VARCHAR(60) NULL,
  transaction_ref VARCHAR(120) NULL,
  receipt_no VARCHAR(64) NULL,
  confirmed_by VARCHAR(120) NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  timestamp VARCHAR(40) NOT NULL,
  admin_name VARCHAR(120) NOT NULL,
  student_id VARCHAR(64) NOT NULL,
  student_name VARCHAR(160) NOT NULL,
  admission_no VARCHAR(64) NOT NULL,
  installment_id VARCHAR(64) NOT NULL,
  installment_title VARCHAR(200) NOT NULL,
  net_amount INT NOT NULL DEFAULT 0,
  payment_mode VARCHAR(60) NOT NULL,
  transaction_ref VARCHAR(120) NOT NULL,
  receipt_no VARCHAR(64) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notices (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(30) NOT NULL,
  target_batch_id VARCHAR(64) NOT NULL,
  date VARCHAR(20) NOT NULL,
  pinned TINYINT(1) NOT NULL DEFAULT 0,
  created_at VARCHAR(20) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS biometric_phones (
  phone VARCHAR(20) PRIMARY KEY
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
