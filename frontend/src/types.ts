export type BoardType = 'State' | 'CBSE' | 'ICSE';

export interface Batch {
  id: string;
  name: string;
  board: BoardType;
  grade: string;
  defaultFee: number;
  subjects: string[];
}

export interface Student {
  id: string;
  admissionNo: string;
  fullName: string;
  fatherName: string;
  board: BoardType;
  grade: string;
  batchId: string;
  schoolName: string;
  joiningDate: string;
  primaryPhone: string;
  secondaryPhone?: string;
  concessionAmount: number;
  subjects: string[];
  biometricPin: string;
  biometricEnrolled: boolean;
  portalPin: string;
  notes?: string;
  customTimetableEnabled?: boolean;
  active: boolean;
}

export type AttendanceMethod = 'Biometric Scan' | 'Admin Manual';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  method: AttendanceMethod;
  status: 'Checked In' | 'Checked Out' | 'Absent';
}

export interface SubjectReportEntry {
  subject: string;
  marks: number;
  maxMarks: number;
  classesAttended: number;
  totalClasses: number;
  homeworkStatus: 'Completed' | 'Partial' | 'Pending';
  remarks: string;
}

export interface WeeklyReport {
  id: string;
  studentId: string;
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  status: 'Draft' | 'Published';
  entries: SubjectReportEntry[];
  overallFeedback?: string;
  updatedAt: string;
}

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface TimetableSlot {
  id: string;
  batchId: string;
  studentId?: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  subject: string;
  faculty: string;
  room?: string;
  status: 'Scheduled' | 'Rescheduled' | 'Cancelled';
  note?: string;
}

export type PaymentMode = 'UPI / GPay / PhonePe' | 'Cash' | 'Bank Transfer' | 'Card';

export interface FeeInstallment {
  id: string;
  studentId: string;
  title: string;
  grossAmount: number;
  concessionAmount: number;
  netAmount: number;
  dueDate: string; // YYYY-MM-DD
  status: 'Paid' | 'Pending';
  paidDate?: string;
  paymentMode?: PaymentMode;
  transactionRef?: string;
  receiptNo?: string;
  confirmedBy?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  adminName: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  installmentId: string;
  installmentTitle: string;
  netAmount: number;
  paymentMode: PaymentMode;
  transactionRef: string;
  receiptNo: string;
}

export interface Notice {
  id: string;
  title: string;
  message: string;
  type: 'Holiday' | 'Exam' | 'PTM' | 'General';
  targetBatchId: string; // 'ALL' or batch.id
  date: string;
  pinned: boolean;
  createdAt: string;
}

export interface AuthSession {
  role: 'admin' | 'parent';
  phone?: string;
  adminName?: string;
  selectedStudentId?: string;
}
