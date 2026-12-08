import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';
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

const STORAGE_KEY = 'samskruthi_academy_mobile_v1';
const SESSION_KEY = 'samskruthi_academy_mobile_session_v1';

function createInitialState() {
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

const AcademyContext = createContext(null);

export function AcademyProvider({ children }) {
  const [state, setState] = useState(createInitialState);
  const [session, setSession] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [rawState, rawSession] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(SESSION_KEY),
        ]);
        if (!mounted) return;
        if (rawState) setState(JSON.parse(rawState));
        if (rawSession) setSession(JSON.parse(rawSession));
      } catch {
        // ignore storage errors on startup
      } finally {
        if (mounted) setHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (session) {
      AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session)).catch(() => {});
    } else {
      AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    }
  }, [session, hydrated]);

  const getStudentsByPhone = (phone) => {
    const normalized = String(phone || '').replace(/\D/g, '');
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

  const loginAsParent = (phone, pin, viaBiometric = false) => {
    const clean = String(phone || '').replace(/\D/g, '');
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
    setSession(null);
  };

  const togglePhoneBiometric = (phone) => {
    const clean = String(phone || '').replace(/\D/g, '');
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
    return newStudent;
  };

  const updateStudent = (id, patch) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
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
    }));
    setSession((prev) =>
      prev && prev.selectedStudentId === id ? { ...prev, selectedStudentId: undefined } : prev
    );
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

  const createStudentFeePlan = ({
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
    return initialFeeRecord;
  };

  const confirmPayment = ({ installmentId, paymentMode, transactionRef, paidDate }) => {
    const fee = state.fees.find((f) => f.id === installmentId);
    if (!fee || fee.status === 'Paid') return null;
    const student = state.students.find((s) => s.id === fee.studentId);
    if (!student) return null;
    const receiptNum = `SA-REC-2026-${String(state.auditLogs.length + 1).padStart(4, '0')}`;
    const adminName = session?.adminName || 'Kruthi (Admin)';
    const refText = transactionRef?.trim() || 'CASH-COUNTER';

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
      transactionRef: refText,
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
              transactionRef: refText,
              receiptNo: receiptNum,
              confirmedBy: adminName,
            }
          : f
      ),
      auditLogs: [auditEntry, ...prev.auditLogs],
    }));

    return auditEntry;
  };

  const addNotice = (notice) => {
    const newNotice = {
      ...notice,
      id: `not-${Date.now()}`,
      createdAt: getTodayISO(),
    };
    setState((prev) => ({ ...prev, notices: [newNotice, ...prev.notices] }));
  };

  const deleteNotice = (id) => {
    setState((prev) => ({ ...prev, notices: prev.notices.filter((n) => n.id !== id) }));
  };

  const resetDemoData = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    await AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    setState(createInitialState());
    setSession(null);
  };

  return (
    <AcademyContext.Provider
      value={{
        ...state,
        session,
        hydrated,
        loginAsAdmin,
        loginAsParent,
        selectChild,
        logout,
        togglePhoneBiometric,
        addStudent,
        updateStudent,
        deleteStudent,
        toggleAttendanceCheck,
        upsertWeeklyReport,
        getEffectiveTimetableForStudent,
        createStudentFeePlan,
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
