import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api';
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

const STORAGE_KEY = 'samskruthi_academy_frontend_v3';
const SESSION_KEY = 'samskruthi_academy_session_v1';

function loadInitialSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return null;
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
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
    academicPlanners: [],
    biometricPhones: [],
  };
}

const AcademyContext = createContext(null);

export function AcademyProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [session, setSession] = useState(loadInitialSession);
  const [syncStatus, setSyncStatus] = useState({
    connected: false,
    storage: 'checking',
    persistentDb: false,
  });

  // Sync from shared backend API on startup and window focus
  useEffect(() => {
    let active = true;
    const fetchBootstrap = async () => {
      try {
        const data = await apiRequest('/bootstrap');
        if (!active || !data?.students) return;
        setSyncStatus({
          connected: true,
          storage: data.meta?.storage || 'local-file',
          persistentDb: Boolean(data.meta?.persistentDb),
        });
        setState({
          batches: data.batches,
          students: data.students,
          attendance: data.attendance,
          reports: data.reports,
          timetable: data.timetable,
          fees: data.fees,
          auditLogs: data.auditLogs,
          notices: data.notices,
          academicPlanners: data.academicPlanners || [],
          biometricPhones: data.biometricPhones || [],
        });
      } catch {
        if (active) {
          setSyncStatus({
            connected: false,
            storage: 'offline-cache',
            persistentDb: false,
          });
        }
      }
    };

    fetchBootstrap();
    const onFocus = () => fetchBootstrap();
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const syncWithServer = (endpoint, options) => {
    apiRequest(endpoint, options)
      .then((res) => {
        if (res?.state?.students) {
          setState((prev) => ({
            ...prev,
            ...res.state,
          }));
        }
      })
      .catch(() => {
        // Keep optimistic localStorage update when backend is unavailable
      });
  };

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

  const getStudentsByPhone = (phone) => {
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

  const loginAsParent = (phone, pin, viaBiometric) => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length < 10) {
      return { ok: false, error: 'Enter a valid 10-digit registered phone number.' };
    }
    const matched = getStudentsByPhone(clean);
    if (matched.length === 0) {
      return {
        ok: false,
        error: 'Phone number not registered. Ask Samskruthi Academy Admin to add the student first.',
      };
    }
    if (!viaBiometric) {
      const validPin = matched.some((s) => s.portalPin === (pin || '1234'));
      if (!validPin) {
        return {
          ok: false,
          error: 'Incorrect PIN. Please check your PIN or contact Samskruthi Academy Admin.',
        };
      }
    }
    setSession({
      role: 'parent',
      phone: clean,
      selectedStudentId: matched.length === 1 ? matched[0].id : undefined,
    });
    return { ok: true };
  };

  const selectChild = (studentId) => {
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

  const togglePhoneBiometric = (phone) => {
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
    syncWithServer('/biometric-phones/toggle', {
      method: 'POST',
      body: JSON.stringify({ phone: clean }),
    });
  };

  const addStudent = (input) => {
    const nextNum = state.students.length + 1;
    const newStudent = {
      ...input,
      id: `stu-${Date.now()}`,
      admissionNo: input.admissionNo?.trim() || `SA-2026-${String(nextNum).padStart(3, '0')}`,
      active: true,
    };
    setState((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
    }));
    syncWithServer('/students', {
      method: 'POST',
      body: JSON.stringify(newStudent),
    });
    return newStudent;
  };

  const updateStudent = (id, patch) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    syncWithServer(`/students/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  };

  const deleteStudent = (id) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
      reports: prev.reports.filter((r) => r.studentId !== id),
      fees: prev.fees.filter((f) => f.studentId !== id),
      auditLogs: prev.auditLogs.filter((l) => l.studentId !== id),
      timetable: prev.timetable.filter((t) => t.studentId !== id),
      academicPlanners: (prev.academicPlanners || []).filter((p) => p.studentId !== id),
    }));
    setSession((prev) =>
      prev && prev.selectedStudentId === id ? { ...prev, selectedStudentId: undefined } : prev
    );
    syncWithServer(`/students/${encodeURIComponent(id)}`, { method: 'DELETE' });
  };

  const addBatch = (input) => {
    const newBatch = {
      ...input,
      id: `batch-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      batches: [...prev.batches, newBatch],
    }));
    syncWithServer('/batches', {
      method: 'POST',
      body: JSON.stringify(newBatch),
    });
    return newBatch;
  };

  const updateBatch = (id, patch) => {
    setState((prev) => ({
      ...prev,
      batches: prev.batches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    syncWithServer(`/batches/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  };

  const deleteBatch = (id) => {
    const hasStudents = state.students.some((s) => s.batchId === id && s.active);
    if (hasStudents) {
      return { ok: false, error: 'Move or remove students in this batch before deleting it.' };
    }
    setState((prev) => ({
      ...prev,
      batches: prev.batches.filter((b) => b.id !== id),
      timetable: prev.timetable.filter((t) => t.batchId !== id),
    }));
    syncWithServer(`/batches/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return { ok: true };
  };

  const toggleAttendanceCheck = (studentId, action, method) => {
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
          updated[existingIdx] = {
            ...current,
            checkInTime: current.checkInTime || nowTime,
            method,
            status: 'Checked In',
          };
        } else {
          updated[existingIdx] = {
            ...current,
            checkOutTime: nowTime,
            method,
            status: 'Checked Out',
          };
        }
        return { ...prev, attendance: updated };
      }
      const newRecord = {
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
    syncWithServer('/attendance/toggle', {
      method: 'POST',
      body: JSON.stringify({ studentId, action, method, date: todayISO, time: nowTime }),
    });
  };

  const upsertWeeklyReport = (input) => {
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
      const created = {
        ...input,
        id: `rep-${Date.now()}`,
        updatedAt: stamp,
      };
      return { ...prev, reports: [created, ...prev.reports] };
    });
    syncWithServer('/reports/upsert', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  };

  const toggleReportPublish = (reportId) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: r.status === 'Published' ? 'Draft' : 'Published',
              updatedAt: `${getTodayISO()} ${formatTimeNow()}`,
            }
          : r
      ),
    }));
    syncWithServer(`/reports/${encodeURIComponent(reportId)}/toggle-publish`, {
      method: 'POST',
    });
  };

  const bulkPublishReportsForBatch = (batchId, weekLabel) => {
    const batchStudentIds = new Set(
      state.students.filter((s) => s.batchId === batchId).map((s) => s.id)
    );
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        batchStudentIds.has(r.studentId) && r.weekLabel === weekLabel
          ? { ...r, status: 'Published', updatedAt: `${getTodayISO()} ${formatTimeNow()}` }
          : r
      ),
    }));
    syncWithServer('/reports/bulk-publish', {
      method: 'POST',
      body: JSON.stringify({ batchId, weekLabel }),
    });
  };

  const addTimetableSlot = (slot) => {
    setState((prev) => ({
      ...prev,
      students: slot.studentId
        ? prev.students.map((s) =>
            s.id === slot.studentId ? { ...s, customTimetableEnabled: true } : s
          )
        : prev.students,
      timetable: [...prev.timetable, { ...slot, id: `tt-${Date.now()}` }],
    }));
    syncWithServer('/timetable', {
      method: 'POST',
      body: JSON.stringify(slot),
    });
  };

  const enableCustomTimetableForStudent = (studentId, copyFromBatch) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      if (!stu) return prev;
      const withoutExisting = prev.timetable.filter((t) => t.studentId !== studentId);
      const copiedSlots = copyFromBatch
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
    syncWithServer(`/timetable/student/${encodeURIComponent(studentId)}/enable-custom`, {
      method: 'POST',
      body: JSON.stringify({ copyFromBatch }),
    });
  };

  const resetStudentToBatchTimetable = (studentId) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, customTimetableEnabled: false } : s
      ),
      timetable: prev.timetable.filter((t) => t.studentId !== studentId),
    }));
    syncWithServer(`/timetable/student/${encodeURIComponent(studentId)}/reset`, {
      method: 'POST',
    });
  };

  const getEffectiveTimetableForStudent = (studentId) => {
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

  const updateTimetableSlot = (id, patch) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
    syncWithServer(`/timetable/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  };

  const deleteTimetableSlot = (id) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => t.id !== id),
    }));
    syncWithServer(`/timetable/${encodeURIComponent(id)}`, { method: 'DELETE' });
  };

  const addIndividualFee = (data) => {
    const student = state.students.find((s) => s.id === data.studentId);
    const concession = Math.min(student?.concessionAmount || 0, data.grossAmount);
    const newFee = {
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
    syncWithServer('/fees/individual', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  };

  const createStudentFeePlan = (payload) => {
    const {
      studentId,
      title,
      totalFee,
      initialPaid,
      initialPaymentMode,
      initialTransactionRef,
      installmentCount,
      startDate,
    } = payload;
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return null;
    const safeTotal = Math.max(0, totalFee);
    const safeInitial = Math.min(safeTotal, Math.max(0, initialPaid));
    const remaining = Math.max(0, safeTotal - safeInitial);
    const count = Math.min(12, Math.max(1, installmentCount));
    const nowId = Date.now();
    const adminName = session?.adminName || 'Kruthi (Admin)';
    const newFees = [];
    let initialFeeRecord = null;
    let initialAudit = null;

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
          title:
            count === 1 ? title.trim() : `${title.trim()} — Installment ${i + 1} of ${count}`,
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

    syncWithServer('/fees/plan', {
      method: 'POST',
      body: JSON.stringify({ ...payload, adminName }),
    });
    return initialFeeRecord;
  };

  const bulkGenerateBatchFees = (data) => {
    const batchStudents = state.students.filter((s) => s.batchId === data.batchId && s.active);
    const created = batchStudents.map((s, idx) => {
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
    syncWithServer('/fees/bulk-batch', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return created.length;
  };

  const confirmPayment = ({ installmentId, paymentMode, transactionRef, paidDate }) => {
    const fee = state.fees.find((f) => f.id === installmentId);
    if (!fee || fee.status === 'Paid') return null;
    const student = state.students.find((s) => s.id === fee.studentId);
    if (!student) return null;
    const receiptNum = `SA-REC-2026-${String(state.auditLogs.length + 1).padStart(4, '0')}`;
    const adminName = session?.adminName || 'Kruthi (Admin)';
    const auditEntry = {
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
    syncWithServer('/fees/confirm', {
      method: 'POST',
      body: JSON.stringify({ installmentId, paymentMode, transactionRef, paidDate, adminName }),
    });
    return auditEntry;
  };

  const addNotice = (notice) => {
    const newNotice = {
      ...notice,
      id: `not-${Date.now()}`,
      createdAt: getTodayISO(),
    };
    setState((prev) => ({ ...prev, notices: [newNotice, ...prev.notices] }));
    syncWithServer('/notices', {
      method: 'POST',
      body: JSON.stringify(notice),
    });
  };

  const deleteNotice = (id) => {
    setState((prev) => ({ ...prev, notices: prev.notices.filter((n) => n.id !== id) }));
    syncWithServer(`/notices/${encodeURIComponent(id)}`, { method: 'DELETE' });
  };

  const updateFeeInstallment = (installmentId, newAmount) => {
    const safeAmt = Math.max(0, Math.round(Number(newAmount) || 0));
    setState((prev) => ({
      ...prev,
      fees: prev.fees.map((f) =>
        f.id === installmentId
          ? { ...f, grossAmount: safeAmt, concessionAmount: 0, netAmount: safeAmt }
          : f
      ),
      auditLogs: prev.auditLogs.map((l) =>
        l.installmentId === installmentId ? { ...l, netAmount: safeAmt } : l
      ),
    }));
    syncWithServer(`/fees/${encodeURIComponent(installmentId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ amount: safeAmt }),
    });
  };

  const deleteFeeInstallment = (installmentId) => {
    setState((prev) => ({
      ...prev,
      fees: prev.fees.filter((f) => f.id !== installmentId),
      auditLogs: prev.auditLogs.filter((l) => l.installmentId !== installmentId),
    }));
    syncWithServer(`/fees/${encodeURIComponent(installmentId)}`, { method: 'DELETE' });
  };

  const upsertAcademicPlanner = (input) => {
    const stamp = `${getTodayISO()} ${formatTimeNow()}`;
    const nextEntry = { ...input, updatedAt: stamp };
    setState((prev) => {
      const planners = prev.academicPlanners || [];
      const exists = planners.some((p) => p.studentId === input.studentId);
      return {
        ...prev,
        academicPlanners: exists
          ? planners.map((p) => (p.studentId === input.studentId ? nextEntry : p))
          : [nextEntry, ...planners],
      };
    });
    syncWithServer('/planner/upsert', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(loadInitialState());
    setSession(null);
    syncWithServer('/reset-demo', { method: 'POST' });
  };

  return (
    <AcademyContext.Provider
      value={{
        ...state,
        session,
        syncStatus,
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
        updateFeeInstallment,
        deleteFeeInstallment,
        addNotice,
        deleteNotice,
        upsertAcademicPlanner,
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
