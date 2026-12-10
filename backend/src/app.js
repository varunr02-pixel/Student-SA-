import cors from 'cors';
import express from 'express';
import {
  getStorageMode,
  mutateState,
  readState,
  resetStateToSeed,
  testDatabaseConnection,
} from './db.js';
import { addMonthsISO, formatTimeNow, getTodayISO } from './utils.js';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  const asyncRoute = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

  app.get(
    '/api/health',
    asyncRoute(async (_req, res) => {
      const dbStatus = await testDatabaseConnection();
      res.json({
        ok: true,
        service: 'samskruthi-academy-backend',
        storage: dbStatus.mode,
        persistentDb: dbStatus.persistentDb,
        message: dbStatus.message,
      });
    })
  );

  app.get(
    '/api/bootstrap',
    asyncRoute(async (_req, res) => {
      const state = await readState();
      const storage = getStorageMode();
      res.json({
        ...state,
        meta: {
          storage,
          persistentDb: storage === 'mysql',
        },
      });
    })
  );

  // Auth: Parent / Student
  app.post(
    '/api/auth/parent',
    asyncRoute(async (req, res) => {
      const { phone = '', pin = '', viaBiometric = false } = req.body || {};
      const clean = String(phone).replace(/\D/g, '');
      if (clean.length < 10) {
        return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit registered phone number.' });
      }
      const state = await readState();
      const matched = state.students.filter(
        (s) =>
          s.active &&
          (s.primaryPhone.replace(/\D/g, '') === clean ||
            (s.secondaryPhone && s.secondaryPhone.replace(/\D/g, '') === clean))
      );
      if (matched.length === 0) {
        return res.status(404).json({
          ok: false,
          error: 'Phone number not registered. Ask Samskruthi Academy Admin to add the student first.',
        });
      }
      if (!viaBiometric) {
        const validPin = matched.some((s) => s.portalPin === (pin || '1234'));
        if (!validPin) {
          return res.status(401).json({
            ok: false,
            error: 'Incorrect PIN. Please check your PIN or contact Samskruthi Academy Admin.',
          });
        }
      }
      return res.json({
        ok: true,
        phone: clean,
        selectedStudentId: matched.length === 1 ? matched[0].id : undefined,
      });
    })
  );

  // Auth: Admin
  app.post('/api/auth/admin', (req, res) => {
    const { passcode = '' } = req.body || {};
    const expected = process.env.ADMIN_PASSCODE;
    if (expected) {
      if (String(passcode) !== expected) {
        return res.status(401).json({ ok: false, error: 'Invalid admin passcode.' });
      }
    } else if (String(passcode).trim().length < 4) {
      return res.status(400).json({ ok: false, error: 'Enter your admin passcode.' });
    }
    return res.json({ ok: true, adminName: 'Kruthi (Admin)' });
  });

  // Biometric phones toggle
  app.post(
    '/api/biometric-phones/toggle',
    asyncRoute(async (req, res) => {
      const clean = String(req.body?.phone || '').replace(/\D/g, '');
      const { state } = await mutateState((prev) => {
        const exists = prev.biometricPhones.includes(clean);
        return {
          state: {
            ...prev,
            biometricPhones: exists
              ? prev.biometricPhones.filter((p) => p !== clean)
              : [...prev.biometricPhones, clean],
          },
        };
      });
      res.json({ ok: true, state });
    })
  );

  // Students CRUD
  app.post(
    '/api/students',
    asyncRoute(async (req, res) => {
      const input = req.body || {};
      const { state, result } = await mutateState((prev) => {
        const nextNum = prev.students.length + 1;
        const newStudent = {
          ...input,
          id: input.id || `stu-${Date.now()}`,
          admissionNo:
            input.admissionNo?.trim() || `SA-2026-${String(nextNum).padStart(3, '0')}`,
          active: true,
        };
        return {
          state: { ...prev, students: [newStudent, ...prev.students] },
          result: newStudent,
        };
      });
      res.status(201).json({ ok: true, student: result, state });
    })
  );

  app.patch(
    '/api/students/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const patch = req.body || {};
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          students: prev.students.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  app.delete(
    '/api/students/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          students: prev.students.filter((s) => s.id !== id),
          attendance: prev.attendance.filter((a) => a.studentId !== id),
          reports: prev.reports.filter((r) => r.studentId !== id),
          fees: prev.fees.filter((f) => f.studentId !== id),
          auditLogs: prev.auditLogs.filter((l) => l.studentId !== id),
          timetable: prev.timetable.filter((t) => t.studentId !== id),
          academicPlanners: (prev.academicPlanners || []).filter((p) => p.studentId !== id),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  // Batches CRUD
  app.post(
    '/api/batches',
    asyncRoute(async (req, res) => {
      const input = req.body || {};
      const { state, result } = await mutateState((prev) => {
        const newBatch = { ...input, id: input.id || `batch-${Date.now()}` };
        return {
          state: { ...prev, batches: [...prev.batches, newBatch] },
          result: newBatch,
        };
      });
      res.status(201).json({ ok: true, batch: result, state });
    })
  );

  app.patch(
    '/api/batches/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const patch = req.body || {};
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          batches: prev.batches.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  app.delete(
    '/api/batches/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const { state, result } = await mutateState((prev) => {
        const hasStudents = prev.students.some((s) => s.batchId === id && s.active);
        if (hasStudents) {
          return {
            state: prev,
            result: { ok: false, error: 'Move or remove students in this batch before deleting it.' },
          };
        }
        return {
          state: {
            ...prev,
            batches: prev.batches.filter((b) => b.id !== id),
            timetable: prev.timetable.filter((t) => t.batchId !== id),
          },
          result: { ok: true },
        };
      });
      if (!result.ok) return res.status(400).json(result);
      res.json({ ok: true, state });
    })
  );

  // Attendance
  app.post(
    '/api/attendance/toggle',
    asyncRoute(async (req, res) => {
      const { studentId, action, method, date, time } = req.body || {};
      const nowTime = time || formatTimeNow();
      const todayISO = date || getTodayISO();
      const { state } = await mutateState((prev) => {
        const idx = prev.attendance.findIndex(
          (a) => a.studentId === studentId && a.date === todayISO
        );
        if (idx >= 0) {
          const updated = [...prev.attendance];
          const current = updated[idx];
          updated[idx] =
            action === 'check-in'
              ? { ...current, checkInTime: current.checkInTime || nowTime, method, status: 'Checked In' }
              : { ...current, checkOutTime: nowTime, method, status: 'Checked Out' };
          return { state: { ...prev, attendance: updated } };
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
        return { state: { ...prev, attendance: [newRecord, ...prev.attendance] } };
      });
      res.json({ ok: true, state });
    })
  );

  // Weekly Reports
  app.post(
    '/api/reports/upsert',
    asyncRoute(async (req, res) => {
      const input = req.body || {};
      const stamp = `${getTodayISO()} ${formatTimeNow()}`;
      const { state } = await mutateState((prev) => {
        if (input.id) {
          return {
            state: {
              ...prev,
              reports: prev.reports.map((r) =>
                r.id === input.id ? { ...r, ...input, updatedAt: stamp } : r
              ),
            },
          };
        }
        const existing = prev.reports.find(
          (r) =>
            r.studentId === input.studentId &&
            ((input.weekStart && r.weekStart === input.weekStart) || r.weekLabel === input.weekLabel)
        );
        if (existing) {
          return {
            state: {
              ...prev,
              reports: prev.reports.map((r) =>
                r.id === existing.id ? { ...r, ...input, id: existing.id, updatedAt: stamp } : r
              ),
            },
          };
        }
        const created = { ...input, id: `rep-${Date.now()}`, updatedAt: stamp };
        return { state: { ...prev, reports: [created, ...prev.reports] } };
      });
      res.json({ ok: true, state });
    })
  );

  app.post(
    '/api/reports/:id/toggle-publish',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const stamp = `${getTodayISO()} ${formatTimeNow()}`;
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === id
              ? { ...r, status: r.status === 'Published' ? 'Draft' : 'Published', updatedAt: stamp }
              : r
          ),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  app.post(
    '/api/reports/bulk-publish',
    asyncRoute(async (req, res) => {
      const { batchId, weekLabel } = req.body || {};
      const stamp = `${getTodayISO()} ${formatTimeNow()}`;
      const { state } = await mutateState((prev) => {
        const batchStudentIds = new Set(
          prev.students.filter((s) => s.batchId === batchId).map((s) => s.id)
        );
        return {
          state: {
            ...prev,
            reports: prev.reports.map((r) =>
              batchStudentIds.has(r.studentId) && r.weekLabel === weekLabel
                ? { ...r, status: 'Published', updatedAt: stamp }
                : r
            ),
          },
        };
      });
      res.json({ ok: true, state });
    })
  );

  // Timetable
  app.post(
    '/api/timetable',
    asyncRoute(async (req, res) => {
      const slot = req.body || {};
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          students: slot.studentId
            ? prev.students.map((s) =>
                s.id === slot.studentId ? { ...s, customTimetableEnabled: true } : s
              )
            : prev.students,
          timetable: [...prev.timetable, { ...slot, id: `tt-${Date.now()}` }],
        },
      }));
      res.status(201).json({ ok: true, state });
    })
  );

  app.patch(
    '/api/timetable/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const patch = req.body || {};
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          timetable: prev.timetable.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  app.delete(
    '/api/timetable/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const { state } = await mutateState((prev) => ({
        state: { ...prev, timetable: prev.timetable.filter((t) => t.id !== id) },
      }));
      res.json({ ok: true, state });
    })
  );

  app.post(
    '/api/timetable/student/:studentId/enable-custom',
    asyncRoute(async (req, res) => {
      const { studentId } = req.params;
      const { copyFromBatch = true } = req.body || {};
      const { state } = await mutateState((prev) => {
        const stu = prev.students.find((s) => s.id === studentId);
        if (!stu) return { state: prev };
        const withoutExisting = prev.timetable.filter((t) => t.studentId !== studentId);
        const copiedSlots = copyFromBatch
          ? prev.timetable
              .filter((t) => !t.studentId && t.batchId === stu.batchId)
              .map((t, idx) => ({ ...t, id: `tt-stu-${Date.now()}-${idx}`, studentId }))
          : [];
        return {
          state: {
            ...prev,
            students: prev.students.map((s) =>
              s.id === studentId ? { ...s, customTimetableEnabled: true } : s
            ),
            timetable: [...withoutExisting, ...copiedSlots],
          },
        };
      });
      res.json({ ok: true, state });
    })
  );

  app.post(
    '/api/timetable/student/:studentId/reset',
    asyncRoute(async (req, res) => {
      const { studentId } = req.params;
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          students: prev.students.map((s) =>
            s.id === studentId ? { ...s, customTimetableEnabled: false } : s
          ),
          timetable: prev.timetable.filter((t) => t.studentId !== studentId),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  // Fees & Receipts
  app.post(
    '/api/fees/individual',
    asyncRoute(async (req, res) => {
      const data = req.body || {};
      const { state } = await mutateState((prev) => {
        const student = prev.students.find((s) => s.id === data.studentId);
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
        return { state: { ...prev, fees: [newFee, ...prev.fees] } };
      });
      res.status(201).json({ ok: true, state });
    })
  );

  app.post(
    '/api/fees/plan',
    asyncRoute(async (req, res) => {
      const {
        studentId,
        title,
        totalFee,
        initialPaid,
        initialPaymentMode,
        initialTransactionRef,
        installmentCount,
        startDate,
        adminName = 'Kruthi (Admin)',
      } = req.body || {};

      const { state, result } = await mutateState((prev) => {
        const student = prev.students.find((s) => s.id === studentId);
        if (!student) return { state: prev, result: null };
        const safeTotal = Math.max(0, Number(totalFee) || 0);
        const safeInitial = Math.min(safeTotal, Math.max(0, Number(initialPaid) || 0));
        const remaining = Math.max(0, safeTotal - safeInitial);
        const count = Math.min(12, Math.max(1, Number(installmentCount) || 1));
        const nowId = Date.now();
        const newFees = [];
        let initialFeeRecord = null;
        let initialAudit = null;

        if (safeInitial > 0) {
          const receiptNum = `SA-REC-2026-${String(prev.auditLogs.length + 1).padStart(4, '0')}`;
          const refText = initialTransactionRef?.trim() || 'INITIAL-PAYMENT';
          initialFeeRecord = {
            id: `fee-${nowId}-init`,
            studentId,
            title: `${String(title || 'Academic Tuition Fee').trim()} — Initial Payment`,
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
                count === 1
                  ? String(title).trim()
                  : `${String(title).trim()} — Installment ${i + 1} of ${count}`,
              grossAmount: amt,
              concessionAmount: 0,
              netAmount: amt,
              dueDate: addMonthsISO(startDate, i + monthOffset),
              status: 'Pending',
            });
          }
        }

        return {
          state: {
            ...prev,
            fees: [...newFees, ...prev.fees],
            auditLogs: initialAudit ? [initialAudit, ...prev.auditLogs] : prev.auditLogs,
          },
          result: initialFeeRecord,
        };
      });
      res.status(201).json({ ok: true, initialFeeRecord: result, state });
    })
  );

  app.post(
    '/api/fees/bulk-batch',
    asyncRoute(async (req, res) => {
      const data = req.body || {};
      const { state, result } = await mutateState((prev) => {
        const batchStudents = prev.students.filter((s) => s.batchId === data.batchId && s.active);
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
        return {
          state: { ...prev, fees: [...created, ...prev.fees] },
          result: created.length,
        };
      });
      res.status(201).json({ ok: true, count: result, state });
    })
  );

  app.post(
    '/api/fees/confirm',
    asyncRoute(async (req, res) => {
      const {
        installmentId,
        paymentMode,
        transactionRef = '',
        paidDate,
        adminName = 'Kruthi (Admin)',
      } = req.body || {};
      const { state, result } = await mutateState((prev) => {
        const fee = prev.fees.find((f) => f.id === installmentId);
        if (!fee || fee.status === 'Paid') return { state: prev, result: null };
        const student = prev.students.find((s) => s.id === fee.studentId);
        if (!student) return { state: prev, result: null };
        const receiptNum = `SA-REC-2026-${String(prev.auditLogs.length + 1).padStart(4, '0')}`;
        const refText = String(transactionRef).trim() || 'CASH-COUNTER';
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
        return {
          state: {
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
          },
          result: auditEntry,
        };
      });
      res.json({ ok: true, auditEntry: result, state });
    })
  );

  app.patch(
    '/api/fees/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const safeAmt = Math.max(0, Math.round(Number(req.body?.amount) || 0));
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          fees: prev.fees.map((f) =>
            f.id === id ? { ...f, grossAmount: safeAmt, concessionAmount: 0, netAmount: safeAmt } : f
          ),
          auditLogs: prev.auditLogs.map((l) =>
            l.installmentId === id ? { ...l, netAmount: safeAmt } : l
          ),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  app.delete(
    '/api/fees/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const { state } = await mutateState((prev) => ({
        state: {
          ...prev,
          fees: prev.fees.filter((f) => f.id !== id),
          auditLogs: prev.auditLogs.filter((l) => l.installmentId !== id),
        },
      }));
      res.json({ ok: true, state });
    })
  );

  // Academic Planner per student
  app.post(
    '/api/planner/upsert',
    asyncRoute(async (req, res) => {
      const input = req.body || {};
      const stamp = `${getTodayISO()} ${formatTimeNow()}`;
      const { state } = await mutateState((prev) => {
        const planners = prev.academicPlanners || [];
        const existing = planners.find((p) => p.studentId === input.studentId);
        const nextEntry = { ...input, updatedAt: stamp };
        return {
          state: {
            ...prev,
            academicPlanners: existing
              ? planners.map((p) => (p.studentId === input.studentId ? nextEntry : p))
              : [nextEntry, ...planners],
          },
        };
      });
      res.json({ ok: true, state });
    })
  );

  // Notices
  app.post(
    '/api/notices',
    asyncRoute(async (req, res) => {
      const notice = req.body || {};
      const { state } = await mutateState((prev) => {
        const newNotice = {
          ...notice,
          id: `not-${Date.now()}`,
          createdAt: getTodayISO(),
        };
        return { state: { ...prev, notices: [newNotice, ...prev.notices] } };
      });
      res.status(201).json({ ok: true, state });
    })
  );

  app.delete(
    '/api/notices/:id',
    asyncRoute(async (req, res) => {
      const { id } = req.params;
      const { state } = await mutateState((prev) => ({
        state: { ...prev, notices: prev.notices.filter((n) => n.id !== id) },
      }));
      res.json({ ok: true, state });
    })
  );

  // Reset demo data
  app.post(
    '/api/reset-demo',
    asyncRoute(async (_req, res) => {
      const state = await resetStateToSeed();
      res.json({ ok: true, state });
    })
  );

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(500).json({ ok: false, error: err?.message || 'Internal server error' });
  });

  return app;
}
