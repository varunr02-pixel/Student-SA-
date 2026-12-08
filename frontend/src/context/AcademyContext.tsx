import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AttendanceMethod,
  AttendanceRecord,
  AuditLogEntry,
  AuthSession,
  Batch,
  FeeInstallment,
  Notice,
  PaymentMode,
  Student,
  TimetableSlot,
  WeeklyReport,
} from '../types';
import {
  INITIAL_ATTENDANCE,
  INITIAL_AUDIT_LOGS,
  INITIAL_BATCHES,
  INITIAL_FEES,
  INITIAL_NOTICES,
  INITIAL_STUDENTS,
  INITIAL_TIMETABLE,
  INITIAL_WEEKLY_REPORTS,
} from '../data/seedData';
import { addMonthsISO, formatTimeNow, getTodayISO } from '../utils';

interface AcademyState {
  batches: Batch[];
  students: Student[];
  attendance: AttendanceRecord[];
  reports: WeeklyReport[];
  timetable: TimetableSlot[];
  fees: FeeInstallment[];
  auditLogs: AuditLogEntry[];
  notices: Notice[];
  biometricPhones: string[]; // phone numbers that enabled WebAuthn / device biometric unlock
}

const STORAGE_KEY = 'samskruthi_academy_frontend_v1';
const SESSION_KEY = 'samskruthi_academy_session_v1';

function loadInitialSession(): AuthSession | null {
  try {
    localStorage.removeItem(SESSION_KEY);
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as AuthSession;
  } catch {
    // ignore storage errors
  }
  return null;
}

function loadInitialState(): AcademyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AcademyState;
  } catch {
    // ignore storage errors
  }
  return {
    batches: INITIAL_BATCHES,
    students: INITIAL_STUDENTS,
    attendance: INITIAL_ATTENDANCE,
    reports: INITIAL_WEEKLY_REPORTS,
    timetable: INITIAL_TIMETABLE,
    fees: INITIAL_FEES,
    auditLogs: INITIAL_AUDIT_LOGS,
    notices: INITIAL_NOTICES,
    biometricPhones: ['9876543210'],
  };
}

interface AcademyContextValue extends AcademyState {
  session: AuthSession | null;
  loginAsAdmin: () => void;
  loginAsParent: (phone: string, pin?: string, viaBiometric?: boolean) => { ok: boolean; error?: string };
  selectChild: (studentId: string | undefined) => void;
  logout: () => void;
  togglePhoneBiometric: (phone: string) => void;
  addStudent: (student: Omit<Student, 'id' | 'admissionNo' | 'active'> & { admissionNo?: string }) => Student;
  updateStudent: (id: string, patch: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  addBatch: (batch: Omit<Batch, 'id'>) => Batch;
  updateBatch: (id: string, patch: Partial<Batch>) => void;
  deleteBatch: (id: string) => { ok: boolean; error?: string };
  toggleAttendanceCheck: (studentId: string, action: 'check-in' | 'check-out', method: AttendanceMethod) => void;
  upsertWeeklyReport: (report: Omit<WeeklyReport, 'id' | 'updatedAt'> & { id?: string }) => void;
  toggleReportPublish: (reportId: string) => void;
  bulkPublishReportsForBatch: (batchId: string, weekLabel: string) => void;
  addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => void;
  updateTimetableSlot: (id: string, patch: Partial<TimetableSlot>) => void;
  deleteTimetableSlot: (id: string) => void;
  enableCustomTimetableForStudent: (studentId: string, copyFromBatch: boolean) => void;
  resetStudentToBatchTimetable: (studentId: string) => void;
  getEffectiveTimetableForStudent: (studentId: string) => { isCustom: boolean; slots: TimetableSlot[] };
  addIndividualFee: (data: { studentId: string; title: string; grossAmount: number; dueDate: string }) => void;
  createStudentFeePlan: (data: {
    studentId: string;
    title: string;
    totalFee: number;
    initialPaid: number;
    initialPaymentMode: PaymentMode;
    initialTransactionRef?: string;
    installmentCount: number;
    startDate: string;
  }) => FeeInstallment | null;
  bulkGenerateBatchFees: (data: { batchId: string; title: string; grossAmount: number; dueDate: string }) => number;
  confirmPayment: (data: {
    installmentId: string;
    paymentMode: PaymentMode;
    transactionRef: string;
    paidDate: string;
  }) => AuditLogEntry | null;
  addNotice: (notice: Omit<Notice, 'id' | 'createdAt'>) => void;
  deleteNotice: (id: string) => void;
  resetDemoData: () => void;
  getStudentsByPhone: (phone: string) => Student[];
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AcademyState>(loadInitialState);
  const [session, setSession] = useState<AuthSession | null>(loadInitialSession);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      if (session) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [session]);

  const getStudentsByPhone = (phone: string) => {
    const normalized = phone.replace(/\D/g, '');
    return state.students.filter(
      (s) =>
        s.active &&
        (s.primaryPhone.replace(/\D/g, '') === normalized ||
          (s.secondaryPhone && s.secondaryPhone.replace(/\D/g, '') === normalized))
    );
  };

  const loginAsAdmin = () => {
    setSession({ role: 'admin', adminName: 'Kruthi (Admin)' });
  };

  const loginAsParent = (phone: string, pin?: string, viaBiometric?: boolean) => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length < 10) {
      return { ok: false, error: 'Enter a valid 10-digit registered phone number.' };
    }
    const matched = getStudentsByPhone(clean);
    if (matched.length === 0) {
      return { ok: false, error: 'Phone number not registered. Ask Samskruthi Academy Admin to add the student first.' };
    }
    if (!viaBiometric) {
      const validPin = matched.some((s) => s.portalPin === (pin || '1234'));
      if (!validPin) {
        return { ok: false, error: 'Incorrect PIN. Please check your PIN or contact Samskruthi Academy Admin.' };
      }
    }
    setSession({
      role: 'parent',
      phone: clean,
      selectedStudentId: matched.length === 1 ? matched[0].id : undefined,
    });
    return { ok: true };
  };

  const selectChild = (studentId: string | undefined) => {
    setSession((prev) => (prev ? { ...prev, selectedStudentId: studentId } : null));
  };

  const logout = () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem('samskruthi_admin_ui_v1');
      sessionStorage.removeItem('samskruthi_portal_tab_v1');
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('samskruthi_admin_ui_v1');
      localStorage.removeItem('samskruthi_portal_tab_v1');
    } catch {
      // ignore
    }
    setSession(null);
  };

  const togglePhoneBiometric = (phone: string) => {
    const clean = phone.replace(/\D/g, '');
    setState((prev) => {
      const exists = prev.biometricPhones.includes(clean);
      return {
        ...prev,
        biometricPhones: exists
          ? prev.biometricPhones.filter((p) => p !== clean)
          : [...prev.biometricPhones, clean],
      };
    });
  };

  const addStudent: AcademyContextValue['addStudent'] = (input) => {
    const nextNum = state.students.length + 1;
    const newStudent: Student = {
      ...input,
      id: `stu-${Date.now()}`,
      admissionNo: input.admissionNo?.trim() || `SA-2026-${String(nextNum).padStart(3, '0')}`,
      active: true,
    };
    setState((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
    }));
    return newStudent;
  };

  const updateStudent = (id: string, patch: Partial<Student>) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const deleteStudent = (id: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
      reports: prev.reports.filter((r) => r.studentId !== id),
      fees: prev.fees.filter((f) => f.studentId !== id),
      auditLogs: prev.auditLogs.filter((l) => l.studentId !== id),
      timetable: prev.timetable.filter((t) => t.studentId !== id),
    }));
    setSession((prev) =>
      prev && prev.selectedStudentId === id ? { ...prev, selectedStudentId: undefined } : prev
    );
  };

  const addBatch: AcademyContextValue['addBatch'] = (input) => {
    const newBatch: Batch = {
      ...input,
      id: `batch-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      batches: [...prev.batches, newBatch],
    }));
    return newBatch;
  };

  const updateBatch = (id: string, patch: Partial<Batch>) => {
    setState((prev) => ({
      ...prev,
      batches: prev.batches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const deleteBatch = (id: string) => {
    const hasStudents = state.students.some((s) => s.batchId === id && s.active);
    if (hasStudents) {
      return { ok: false, error: 'Move or remove students in this batch before deleting it.' };
    }
    setState((prev) => ({
      ...prev,
      batches: prev.batches.filter((b) => b.id !== id),
      timetable: prev.timetable.filter((t) => t.batchId !== id),
    }));
    return { ok: true };
  };

  const toggleAttendanceCheck = (studentId: string, action: 'check-in' | 'check-out', method: AttendanceMethod) => {
    const nowTime = formatTimeNow();
    const todayISO = getTodayISO();
    setState((prev) => {
      const existingIdx = prev.attendance.findIndex(
        (a) => a.studentId === studentId && a.date === todayISO
      );
      if (existingIdx >= 0) {
        const updated = [...prev.attendance];
        const current = updated[existingIdx];
        if (action === 'check-in') {
          updated[existingIdx] = { ...current, checkInTime: current.checkInTime || nowTime, method, status: 'Checked In' };
        } else {
          updated[existingIdx] = { ...current, checkOutTime: nowTime, method, status: 'Checked Out' };
        }
        return { ...prev, attendance: updated };
      }
      const newRecord: AttendanceRecord = {
        id: `att-${Date.now()}`,
        studentId,
        date: todayISO,
        checkInTime: action === 'check-in' ? nowTime : undefined,
        checkOutTime: action === 'check-out' ? nowTime : undefined,
        method,
        status: action === 'check-in' ? 'Checked In' : 'Checked Out',
      };
      return { ...prev, attendance: [newRecord, ...prev.attendance] };
    });
  };

  const upsertWeeklyReport: AcademyContextValue['upsertWeeklyReport'] = (input) => {
    const stamp = `${getTodayISO()} ${formatTimeNow()}`;
    setState((prev) => {
      if (input.id) {
        return {
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === input.id ? { ...r, ...input, updatedAt: stamp } : r
          ),
        };
      }
      const existing = prev.reports.find(
        (r) => r.studentId === input.studentId && r.weekLabel === input.weekLabel
      );
      if (existing) {
        return {
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === existing.id ? { ...r, ...input, id: existing.id, updatedAt: stamp } : r
          ),
        };
      }
      const created: WeeklyReport = {
        ...input,
        id: `rep-${Date.now()}`,
        updatedAt: stamp,
      };
      return { ...prev, reports: [created, ...prev.reports] };
    });
  };

  const toggleReportPublish = (reportId: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? { ...r, status: r.status === 'Published' ? 'Draft' : 'Published', updatedAt: `${getTodayISO()} ${formatTimeNow()}` }
          : r
      ),
    }));
  };

  const bulkPublishReportsForBatch = (batchId: string, weekLabel: string) => {
    const batchStudentIds = new Set(state.students.filter((s) => s.batchId === batchId).map((s) => s.id));
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        batchStudentIds.has(r.studentId) && r.weekLabel === weekLabel
          ? { ...r, status: 'Published', updatedAt: `${getTodayISO()} ${formatTimeNow()}` }
          : r
      ),
    }));
  };

  const addTimetableSlot = (slot: Omit<TimetableSlot, 'id'>) => {
    setState((prev) => ({
      ...prev,
      timetable: [...prev.timetable, { ...slot, id: `tt-${Date.now()}` }],
    }));
  };

  const enableCustomTimetableForStudent = (studentId: string, copyFromBatch: boolean) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      if (!stu) return prev;
      const withoutExisting = prev.timetable.filter((t) => t.studentId !== studentId);
      const copiedSlots: TimetableSlot[] = copyFromBatch
        ? prev.timetable
            .filter((t) => !t.studentId && t.batchId === stu.batchId)
            .map((t, idx) => ({
              ...t,
              id: `tt-stu-${Date.now()}-${idx}`,
              studentId,
            }))
        : [];
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, customTimetableEnabled: true } : s
        ),
        timetable: [...withoutExisting, ...copiedSlots],
      };
    });
  };

  const resetStudentToBatchTimetable = (studentId: string) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, customTimetableEnabled: false } : s
      ),
      timetable: prev.timetable.filter((t) => t.studentId !== studentId),
    }));
  };

  const getEffectiveTimetableForStudent = (studentId: string) => {
    const stu = state.students.find((s) => s.id === studentId);
    if (!stu) return { isCustom: false, slots: [] };
    if (stu.customTimetableEnabled) {
      return {
        isCustom: true,
        slots: state.timetable.filter((t) => t.studentId === studentId),
      };
    }
    return {
      isCustom: false,
      slots: state.timetable.filter((t) => !t.studentId && t.batchId === stu.batchId),
    };
  };

  const updateTimetableSlot = (id: string, patch: Partial<TimetableSlot>) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const deleteTimetableSlot = (id: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => t.id !== id),
    }));
  };

  const addIndividualFee = (data: { studentId: string; title: string; grossAmount: number; dueDate: string }) => {
    const student = state.students.find((s) => s.id === data.studentId);
    const concession = Math.min(student?.concessionAmount || 0, data.grossAmount);
    const newFee: FeeInstallment = {
      id: `fee-${Date.now()}`,
      studentId: data.studentId,
      title: data.title,
      grossAmount: data.grossAmount,
      concessionAmount: concession,
      netAmount: Math.max(0, data.grossAmount - concession),
      dueDate: data.dueDate,
      status: 'Pending',
    };
    setState((prev) => ({ ...prev, fees: [newFee, ...prev.fees] }));
  };

  const createStudentFeePlan: AcademyContextValue['createStudentFeePlan'] = ({
    studentId,
    title,
    totalFee,
    initialPaid,
    initialPaymentMode,
    initialTransactionRef,
    installmentCount,
    startDate,
  }) => {
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return null;

    const safeTotal = Math.max(0, totalFee);
    const safeInitial = Math.min(safeTotal, Math.max(0, initialPaid));
    const remaining = Math.max(0, safeTotal - safeInitial);
    const count = Math.min(12, Math.max(1, installmentCount));
    const nowId = Date.now();
    const adminName = session?.adminName || 'Kruthi (Admin)';

    const newFees: FeeInstallment[] = [];
    let initialFeeRecord: FeeInstallment | null = null;
    let initialAudit: AuditLogEntry | null = null;

    if (safeInitial > 0) {
      const receiptNum = `SA-REC-2026-${String(state.auditLogs.length + 1).padStart(4, '0')}`;
      const refText = initialTransactionRef?.trim() || 'INITIAL-PAYMENT';
      initialFeeRecord = {
        id: `fee-${nowId}-init`,
        studentId,
        title: `${title.trim()} — Initial Payment`,
        grossAmount: safeInitial,
        concessionAmount: 0,
        netAmount: safeInitial,
        dueDate: startDate,
        status: 'Paid',
        paidDate: startDate,
        paymentMode: initialPaymentMode,
        transactionRef: refText,
        receiptNo: receiptNum,
        confirmedBy: adminName,
      };
      newFees.push(initialFeeRecord);
      initialAudit = {
        id: `aud-${nowId}`,
        timestamp: `${startDate} ${formatTimeNow()}`,
        adminName,
        studentId: student.id,
        studentName: student.fullName,
        admissionNo: student.admissionNo,
        installmentId: initialFeeRecord.id,
        installmentTitle: initialFeeRecord.title,
        netAmount: safeInitial,
        paymentMode: initialPaymentMode,
        transactionRef: refText,
        receiptNo: receiptNum,
      };
    }

    if (remaining > 0) {
      const monthOffset = safeInitial > 0 ? 1 : 0;
      const baseAmount = Math.floor(remaining / count);
      const remainder = remaining - baseAmount * count;
      for (let i = 0; i < count; i++) {
        const amt = i === count - 1 ? baseAmount + remainder : baseAmount;
        newFees.push({
          id: `fee-${nowId}-${i + 1}`,
          studentId,
          title: count === 1 ? title.trim() : `${title.trim()} — Installment ${i + 1} of ${count}`,
          grossAmount: amt,
          concessionAmount: 0,
          netAmount: amt,
          dueDate: addMonthsISO(startDate, i + monthOffset),
          status: 'Pending',
        });
      }
    }

    setState((prev) => ({
      ...prev,
      fees: [...newFees, ...prev.fees],
      auditLogs: initialAudit ? [initialAudit, ...prev.auditLogs] : prev.auditLogs,
    }));

    return initialFeeRecord;
  };

  const bulkGenerateBatchFees = (data: { batchId: string; title: string; grossAmount: number; dueDate: string }) => {
    const batchStudents = state.students.filter((s) => s.batchId === data.batchId && s.active);
    const created: FeeInstallment[] = batchStudents.map((s, idx) => {
      const concession = Math.min(s.concessionAmount || 0, data.grossAmount);
      return {
        id: `fee-${Date.now()}-${idx}`,
        studentId: s.id,
        title: data.title,
        grossAmount: data.grossAmount,
        concessionAmount: concession,
        netAmount: Math.max(0, data.grossAmount - concession),
        dueDate: data.dueDate,
        status: 'Pending',
      };
    });
    setState((prev) => ({ ...prev, fees: [...created, ...prev.fees] }));
    return created.length;
  };

  const confirmPayment: AcademyContextValue['confirmPayment'] = ({
    installmentId,
    paymentMode,
    transactionRef,
    paidDate,
  }) => {
    const fee = state.fees.find((f) => f.id === installmentId);
    if (!fee || fee.status === 'Paid') return null;
    const student = state.students.find((s) => s.id === fee.studentId);
    if (!student) return null;

    const receiptNum = `SA-REC-2026-${String(state.auditLogs.length + 1).padStart(4, '0')}`;
    const adminName = session?.adminName || 'Kruthi (Admin)';
    const auditEntry: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: `${paidDate} ${formatTimeNow()}`,
      adminName,
      studentId: student.id,
      studentName: student.fullName,
      admissionNo: student.admissionNo,
      installmentId: fee.id,
      installmentTitle: fee.title,
      netAmount: fee.netAmount,
      paymentMode,
      transactionRef: transactionRef.trim() || 'CASH-COUNTER',
      receiptNo: receiptNum,
    };

    setState((prev) => ({
      ...prev,
      fees: prev.fees.map((f) =>
        f.id === installmentId
          ? {
              ...f,
              status: 'Paid',
              paidDate,
              paymentMode,
              transactionRef: transactionRef.trim() || 'CASH-COUNTER',
              receiptNo: receiptNum,
              confirmedBy: adminName,
            }
          : f
      ),
      auditLogs: [auditEntry, ...prev.auditLogs],
    }));

    return auditEntry;
  };

  const addNotice = (notice: Omit<Notice, 'id' | 'createdAt'>) => {
    const newNotice: Notice = {
      ...notice,
      id: `not-${Date.now()}`,
      createdAt: getTodayISO(),
    };
    setState((prev) => ({ ...prev, notices: [newNotice, ...prev.notices] }));
  };

  const deleteNotice = (id: string) => {
    setState((prev) => ({ ...prev, notices: prev.notices.filter((n) => n.id !== id) }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(loadInitialState());
    setSession(null);
  };

  return (
    <AcademyContext.Provider
      value={{
        ...state,
        session,
        loginAsAdmin,
        loginAsParent,
        selectChild,
        logout,
        togglePhoneBiometric,
        addStudent,
        updateStudent,
        deleteStudent,
        addBatch,
        updateBatch,
        deleteBatch,
        toggleAttendanceCheck,
        upsertWeeklyReport,
        toggleReportPublish,
        bulkPublishReportsForBatch,
        addTimetableSlot,
        updateTimetableSlot,
        deleteTimetableSlot,
        enableCustomTimetableForStudent,
        resetStudentToBatchTimetable,
        getEffectiveTimetableForStudent,
        addIndividualFee,
        createStudentFeePlan,
        bulkGenerateBatchFees,
        confirmPayment,
        addNotice,
        deleteNotice,
        resetDemoData,
        getStudentsByPhone,
      }}
    >
      {children}
    </AcademyContext.Provider>
  );
}

export function useAcademy() {
  const ctx = useContext(AcademyContext);
  if (!ctx) throw new Error('useAcademy must be used inside AcademyProvider');
  return ctx;
}
