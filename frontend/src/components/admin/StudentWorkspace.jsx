import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Edit3,
  Eye,
  FileCheck2,
  FileText,
  Fingerprint,
  LogIn,
  LogOut,
  Plus,
  Receipt,
  Save,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { BOARD_SUBJECT_PRESETS } from '../../data/seedData';
import { ALL_GRADES, addMonthsISO, formatCurrency, getDaysDiffLabel, getFeeDueStatus, getTodayDayName, getTodayISO } from '../../utils';
import { PLANNER_STAGES, SUBJECT_STAGE_OPTIONS, buildDefaultPlanner } from '../AcademicPlannerPanel';
import { BoardBadge } from '../BoardBadge';
import { ReceiptModal } from '../ReceiptModal';
const WEEKS = [
    { label: 'Week 49 (Dec 01 – Dec 07, 2026)', start: '2026-12-01', end: '2026-12-07' },
    { label: 'Week 48 (Nov 24 – Nov 30, 2026)', start: '2026-11-24', end: '2026-11-30' },
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const GRADES = ALL_GRADES;
export function StudentWorkspace({ studentId, initialTab = 'payments', onBack }) {
    const { students, batches, attendance, reports, fees, academicPlanners, updateStudent, deleteStudent, toggleAttendanceCheck, upsertWeeklyReport, toggleReportPublish, upsertAcademicPlanner, createStudentFeePlan, confirmPayment, updateFeeInstallment, deleteFeeInstallment, addTimetableSlot, updateTimetableSlot, deleteTimetableSlot, enableCustomTimetableForStudent, resetStudentToBatchTimetable, getEffectiveTimetableForStudent, } = useAcademy();
    const student = students.find((s) => s.id === studentId);
    const [tab, setTab] = useState(initialTab);
    // Payment modals state
    const [addFeeOpen, setAddFeeOpen] = useState(false);
    const [feeTitle, setFeeTitle] = useState('Academic Tuition Fee');
    const [totalFee, setTotalFee] = useState('30000');
    const [initialPaid, setInitialPaid] = useState('0');
    const [initialMode, setInitialMode] = useState('Cash');
    const [initialRef, setInitialRef] = useState('');
    const [installmentCount, setInstallmentCount] = useState(10);
    const [feeStartDate, setFeeStartDate] = useState(getTodayISO);
    const [feeFormError, setFeeFormError] = useState('');
    const [confirmTarget, setConfirmTarget] = useState(null);
    const [paymentMode, setPaymentMode] = useState('UPI / GPay / PhonePe');
    const [transactionRef, setTransactionRef] = useState('');
    const [paidDate, setPaidDate] = useState(getTodayISO);
    const [receiptFee, setReceiptFee] = useState(null);
    const [editFeeTarget, setEditFeeTarget] = useState(null);
    const [editFeeAmount, setEditFeeAmount] = useState('');
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    // Weekly report state
    const [weekIdx, setWeekIdx] = useState(0);
    const [entries, setEntries] = useState([]);
    const [overallFeedback, setOverallFeedback] = useState('');
    const [reportMsg, setReportMsg] = useState('');
    // Biometric state
    const [bioMethod, setBioMethod] = useState('Admin Manual');
    // Custom timetable state
    const [ttDay, setTtDay] = useState('Mon');
    const [ttStart, setTtStart] = useState('16:30');
    const [ttEnd, setTtEnd] = useState('17:30');
    const [ttSubject, setTtSubject] = useState(student?.subjects[0] || 'Mathematics');
    const [ttFaculty, setTtFaculty] = useState('Mr. Raghavendra');
    // Profile edit state
    const [profileForm, setProfileForm] = useState(student ? { ...student } : null);
    const [customSubject, setCustomSubject] = useState('');
    const [profileMsg, setProfileMsg] = useState('');
    // Academic planner state
    const existingPlanner = student
        ? (academicPlanners || []).find((p) => p.studentId === student.id)
        : undefined;
    const [plannerForm, setPlannerForm] = useState(() => student ? buildDefaultPlanner(student, existingPlanner) : null);
    const [plannerMsg, setPlannerMsg] = useState('');
    const activeWeek = WEEKS[weekIdx];
    const existingReport = student
        ? reports.find((r) => r.studentId === student.id && r.weekLabel === activeWeek.label)
        : undefined;
    useEffect(() => {
        if (!student)
            return;
        setProfileForm({ ...student });
        const match = (academicPlanners || []).find((p) => p.studentId === student.id);
        setPlannerForm(buildDefaultPlanner(student, match));
        setPlannerMsg('');
    }, [student, academicPlanners]);
    useEffect(() => {
        if (!student)
            return;
        if (existingReport) {
            setEntries(existingReport.entries);
            setOverallFeedback(existingReport.overallFeedback || '');
        }
        else {
            setEntries(student.subjects.map((sub) => ({
                subject: sub,
                marks: 40,
                maxMarks: 50,
                classesAttended: 5,
                totalClasses: 5,
                homeworkStatus: 'Completed',
                remarks: 'Consistent progress.',
            })));
            setOverallFeedback('');
        }
        setReportMsg('');
    }, [student?.id, activeWeek.label, existingReport?.id]);
    if (!student) {
        return (<div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3">
        <p className="text-sm text-slate-500">Student record not found.</p>
        <button onClick={onBack} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer">
          Back to Students
        </button>
      </div>);
    }
    const batch = batches.find((b) => b.id === student.batchId);
    const studentFees = fees.filter((f) => f.studentId === student.id);
    const studentAttendance = attendance.filter((a) => a.studentId === student.id);
    const todayAtt = studentAttendance.find((a) => a.date === getTodayISO());
    const { isCustom: isCustomTimetable, slots: studentTimetable } = getEffectiveTimetableForStudent(student.id);
    const siblingCount = students.filter((s) => s.primaryPhone === student.primaryPhone && s.active).length;
    const paidFeesList = studentFees
        .filter((f) => f.status === 'Paid')
        .sort((a, b) => (b.paidDate || '').localeCompare(a.paidDate || ''));
    const pendingFeesList = studentFees
        .filter((f) => f.status === 'Pending')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const lastPayment = paidFeesList[0] || null;
    const nextInstallment = pendingFeesList[0] || null;
    const totalPaid = paidFeesList.reduce((sum, f) => sum + f.netAmount, 0);
    const totalPending = pendingFeesList.reduce((sum, f) => sum + f.netAmount, 0);
    const totalBilled = totalPaid + totalPending;
    const handleAddFee = (e) => {
        e.preventDefault();
        setFeeFormError('');
        const totalNum = Number(totalFee) || 0;
        const initNum = Number(initialPaid) || 0;
        if (totalNum <= 0) {
            setFeeFormError('Total Fee must be greater than ₹0.');
            return;
        }
        if (initNum < 0 || initNum > totalNum) {
            setFeeFormError('Initial Paid cannot be negative or greater than Total Fee.');
            return;
        }
        const createdInitial = createStudentFeePlan({
            studentId: student.id,
            title: feeTitle.trim() || 'Academic Tuition Fee',
            totalFee: totalNum,
            initialPaid: initNum,
            initialPaymentMode: initialMode,
            initialTransactionRef: initialRef,
            installmentCount,
            startDate: feeStartDate,
        });
        setAddFeeOpen(false);
        if (createdInitial) {
            setReceiptFee(createdInitial);
        }
    };
    const handleConfirmPayment = (e) => {
        e.preventDefault();
        if (!confirmTarget)
            return;
        const audit = confirmPayment({
            installmentId: confirmTarget.id,
            paymentMode,
            transactionRef,
            paidDate,
        });
        const paidSnapshot = {
            ...confirmTarget,
            status: 'Paid',
            paidDate,
            paymentMode,
            transactionRef: audit?.transactionRef || transactionRef.trim() || 'CASH-COUNTER',
            receiptNo: audit?.receiptNo,
            confirmedBy: audit?.adminName,
        };
        setConfirmTarget(null);
        setTransactionRef('');
        if (audit) {
            setReceiptFee(paidSnapshot);
        }
    };
    const handleSaveReport = (status) => {
        upsertWeeklyReport({
            id: existingReport?.id,
            studentId: student.id,
            weekLabel: activeWeek.label,
            weekStart: activeWeek.start,
            weekEnd: activeWeek.end,
            status,
            entries,
            overallFeedback: overallFeedback.trim() || undefined,
        });
        setReportMsg(status === 'Published'
            ? `Published ${activeWeek.label} report — immediately visible in ${student.fullName}'s portal.`
            : `Saved draft for ${activeWeek.label}.`);
    };
    const handleSaveProfile = (e) => {
        e.preventDefault();
        if (!profileForm)
            return;
        updateStudent(student.id, {
            ...profileForm,
            primaryPhone: profileForm.primaryPhone.replace(/\D/g, ''),
            secondaryPhone: profileForm.secondaryPhone?.replace(/\D/g, '') || undefined,
            concessionAmount: Math.max(0, Number(profileForm.concessionAmount) || 0),
        });
        setProfileMsg('Student details saved & synced to portal.');
    };
    const todayDay = getTodayDayName();
    const workspaceTabs = [
        {
            id: 'payments',
            label: 'Payments & Receipts',
            icon: Receipt,
            badge: studentFees.filter((f) => f.status === 'Pending').length
                ? `${studentFees.filter((f) => f.status === 'Pending').length} Due`
                : undefined,
        },
        { id: 'reports', label: 'Weekly Reports', icon: FileText },
        { id: 'planner', label: 'Academic Planner', icon: Compass },
        { id: 'biometric', label: 'Biometric Logs', icon: Fingerprint },
        { id: 'timetable', label: 'Timetable', icon: Calendar },
        { id: 'profile', label: 'Student Details', icon: User },
    ];
    return (<div className="space-y-5">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5"/>
            Back to All Students
          </button>
          <div className="flex items-center gap-2">
            <BoardBadge board={student.board}/>
            {siblingCount > 1 && (<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold">
                <Users className="w-3 h-3"/>
                {siblingCount} Siblings on {student.primaryPhone}
              </span>)}
            <button onClick={() => setDeleteConfirmOpen(true)} title="Delete student and all records" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer">
              <Trash2 className="w-3.5 h-3.5"/>
              Delete
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white font-bold text-xl flex items-center justify-center shrink-0">
              {student.fullName
            .split(' ')
            .map((p) => p[0])
            .slice(0, 2)
            .join('')}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{student.fullName}</h2>
              <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                <span>Admission: <strong className="font-mono">{student.admissionNo}</strong></span>
                <span>Father: <strong>{student.fatherName}</strong></span>
                <span>Batch: <strong>{batch?.name || student.grade}</strong></span>
                <span>Login Phone: <strong className="font-mono text-sky-700">{student.primaryPhone}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => toggleAttendanceCheck(student.id, 'check-in', 'Admin Manual')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold cursor-pointer">
              <LogIn className="w-3.5 h-3.5"/>
              {todayAtt?.checkInTime ? `In: ${todayAtt.checkInTime}` : 'Mark Check-In'}
            </button>
            <button onClick={() => toggleAttendanceCheck(student.id, 'check-out', 'Admin Manual')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-semibold cursor-pointer">
              <LogOut className="w-3.5 h-3.5"/>
              {todayAtt?.checkOutTime ? `Out: ${todayAtt.checkOutTime}` : 'Mark Check-Out'}
            </button>
          </div>
        </div>

        {/* Sub-Tabs inside Student Workspace */}
        <div className="flex gap-1.5 overflow-x-auto pt-2 border-t border-slate-100">
          {workspaceTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (<button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${active
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700'}`}>
                <Icon className="w-3.5 h-3.5"/>
                {t.label}
                {t.badge && (<span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? 'bg-orange-500 text-white' : 'bg-orange-100 text-orange-700'}`}>
                    {t.badge}
                  </span>)}
              </button>);
        })}
        </div>
      </div>

      {/* TAB 1: PAYMENTS & RECEIPTS */}
      {tab === 'payments' && (<div className="space-y-4">
          {/* 4-Card Full Payment Summary */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs text-slate-500 font-semibold">Total Paid</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{formatCurrency(totalPaid)}</div>
              <div className="text-[11px] text-slate-500 mt-1">
                {paidFeesList.length} installment(s) paid · Total Fee {formatCurrency(totalBilled)}
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs text-slate-500 font-semibold">Balance Fee</div>
              <div className="text-2xl font-bold text-orange-600 mt-1">{formatCurrency(totalPending)}</div>
              <div className="text-[11px] text-slate-500 mt-1">
                {pendingFeesList.length} pending · Concession {formatCurrency(student.concessionAmount)}/mo
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold">Last Payment Done</div>
                {lastPayment ? (<>
                    <div className="text-base font-bold text-slate-900 mt-1">{formatCurrency(lastPayment.netAmount)}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">{lastPayment.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {lastPayment.paidDate} · {lastPayment.paymentMode}
                    </div>
                  </>) : (<div className="text-xs text-slate-400 mt-2">No payment recorded yet</div>)}
              </div>
              {lastPayment && (<button onClick={() => setReceiptFee(lastPayment)} className="mt-2 text-left text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer">
                  Receipt {lastPayment.receiptNo} →
                </button>)}
            </div>

            <div className="bg-white p-4 rounded-2xl border border-sky-200 bg-sky-50/30 shadow-xs flex flex-col justify-between">
              <div>
                <div className="text-xs text-sky-700 font-semibold">Next Installment</div>
                {nextInstallment ? (<>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatCurrency(nextInstallment.netAmount)}
                    </div>
                    <div className="text-[11px] text-slate-700 mt-0.5 line-clamp-1">{nextInstallment.title}</div>
                    <div className={`text-[11px] font-semibold mt-0.5 ${getFeeDueStatus(nextInstallment) === 'Overdue' ? 'text-rose-600' : 'text-orange-600'}`}>
                      Due: {nextInstallment.dueDate} ({getDaysDiffLabel(nextInstallment.dueDate)})
                    </div>
                  </>) : (<div className="text-xs text-emerald-700 font-semibold mt-2">All installments paid!</div>)}
              </div>
              {nextInstallment && (<button onClick={() => {
                    setConfirmTarget(nextInstallment);
                    setPaidDate(getTodayISO());
                    setTransactionRef('');
                }} className="mt-2 w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
                  <CheckCircle2 className="w-3.5 h-3.5"/>
                  Done Payment
                </button>)}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Monthly Installments &amp; Manual Payment Receipts — {student.fullName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Click <strong>Done Payment</strong> when paid manually to generate receipt &amp; sync to Student Portal.
                </p>
              </div>
              <button onClick={() => {
                const defaultMonthly = batch?.defaultFee || 3000;
                setFeeTitle('Academic Tuition Fee');
                setTotalFee(String(defaultMonthly * 10));
                setInitialPaid('0');
                setInitialMode('Cash');
                setInitialRef('');
                setInstallmentCount(10);
                setFeeStartDate(getTodayISO());
                setFeeFormError('');
                setAddFeeOpen(true);
            }} className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer">
                <Plus className="w-4 h-4"/>
                Add Fee Plan
              </button>
            </div>

            {/* Mobile Installment Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {studentFees.length === 0 ? (<div className="px-4 py-8 text-center text-xs text-slate-500">
                  No fees added for {student.fullName} yet. Click <strong>+ Add Fee Plan</strong> above.
                </div>) : (studentFees.map((f) => {
                const dueState = getFeeDueStatus(f);
                return (<div key={f.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900">{f.title}</div>
                          {f.concessionAmount > 0 && (<div className="text-[11px] text-emerald-700">
                              Concession: -{formatCurrency(f.concessionAmount)}
                            </div>)}
                        </div>
                        <span className={`shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${dueState === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : dueState === 'Overdue'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : dueState === 'Due Soon'
                                ? 'bg-orange-50 text-orange-700 border-orange-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                          {dueState}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <div>
                          Due: <strong className="text-slate-800">{f.dueDate}</strong>
                          {f.status === 'Pending' && (<span className={`ml-1.5 font-semibold ${dueState === 'Overdue' ? 'text-rose-600' : 'text-orange-600'}`}>
                              ({getDaysDiffLabel(f.dueDate)})
                            </span>)}
                        </div>
                        <div className="text-sm font-bold text-slate-900">{formatCurrency(f.netAmount)}</div>
                      </div>

                      <div className="pt-1 flex items-center gap-2">
                        {f.status === 'Pending' ? (<button onClick={() => {
                            setConfirmTarget(f);
                            setPaidDate(getTodayISO());
                            setTransactionRef('');
                        }} className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                            <CheckCircle2 className="w-3.5 h-3.5"/>
                            Done Payment
                          </button>) : (<button onClick={() => setReceiptFee(f)} className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold cursor-pointer">
                            <FileCheck2 className="w-3.5 h-3.5"/>
                            Receipt ({f.receiptNo})
                          </button>)}
                        <button type="button" onClick={() => { setEditFeeTarget(f); setEditFeeAmount(String(f.netAmount)); }} title="Edit Amount" className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer">
                          <Edit3 className="w-4 h-4"/>
                        </button>
                        <button type="button" onClick={() => deleteFeeInstallment(f.id)} title="Delete Installment" className="p-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer">
                          <Trash2 className="w-4 h-4"/>
                        </button>
                      </div>
                    </div>);
            }))}
            </div>

            {/* Desktop Installment Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Installment</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Net Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentFees.length === 0 ? (<tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                        No fees added for {student.fullName} yet. Click <strong>+ Add Fee</strong> above.
                      </td>
                    </tr>) : (studentFees.map((f) => {
                const dueState = getFeeDueStatus(f);
                return (<tr key={f.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{f.title}</div>
                            {f.concessionAmount > 0 && (<div className="text-[11px] text-emerald-700">
                                Concession: -{formatCurrency(f.concessionAmount)}
                              </div>)}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-semibold text-slate-800">{f.dueDate}</div>
                            {f.status === 'Pending' && (<div className={dueState === 'Overdue' ? 'text-rose-600 font-semibold' : 'text-orange-600'}>
                                {getDaysDiffLabel(f.dueDate)}
                              </div>)}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">{formatCurrency(f.netAmount)}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${dueState === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : dueState === 'Overdue'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : dueState === 'Due Soon'
                                ? 'bg-orange-50 text-orange-700 border-orange-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                              {dueState}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {f.status === 'Pending' ? (<button onClick={() => {
                                setConfirmTarget(f);
                                setPaidDate(getTodayISO());
                                setTransactionRef('');
                            }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                                  <CheckCircle2 className="w-3.5 h-3.5"/>
                                  Done Payment
                                </button>) : (<button onClick={() => setReceiptFee(f)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold cursor-pointer">
                                  <FileCheck2 className="w-3.5 h-3.5"/>
                                  Receipt ({f.receiptNo})
                                </button>)}
                              <button type="button" onClick={() => { setEditFeeTarget(f); setEditFeeAmount(String(f.netAmount)); }} title="Edit Amount" className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer">
                                <Edit3 className="w-3.5 h-3.5"/>
                              </button>
                              <button type="button" onClick={() => deleteFeeInstallment(f.id)} title="Delete Installment" className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5"/>
                              </button>
                            </div>
                          </td>
                        </tr>);
            }))}
                </tbody>
              </table>
            </div>
          </div>
        </div>)}

      {/* TAB 2: WEEKLY SUBJECT REPORTS */}
      {tab === 'reports' && (<div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-600">Select Week:</label>
              <select value={weekIdx} onChange={(e) => setWeekIdx(Number(e.target.value))} className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold outline-none">
                {WEEKS.map((w, idx) => (<option key={w.label} value={idx}>
                    {w.label}
                  </option>))}
              </select>
            </div>
            {existingReport ? (<button type="button" onClick={() => toggleReportPublish(existingReport.id)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${existingReport.status === 'Published'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
                Status: {existingReport.status} (click to toggle)
              </button>) : (<span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                Not Saved Yet
              </span>)}
          </div>

          {/* Mobile Subject Report Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {entries.map((entry, idx) => (<div key={entry.subject} className="p-4 space-y-3">
                <div className="font-bold text-slate-900 text-sm">{entry.subject}</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Marks</label>
                    <input type="number" min={0} max={entry.maxMarks} value={entry.marks} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, marks: Number(e.target.value) } : x)))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Max Marks</label>
                    <input type="number" min={1} value={entry.maxMarks} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, maxMarks: Number(e.target.value) } : x)))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Attended / Total</label>
                    <div className="flex items-center gap-1">
                      <input type="number" min={0} max={entry.totalClasses} value={entry.classesAttended} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, classesAttended: Number(e.target.value) } : x)))} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                      <span className="text-slate-400">/</span>
                      <input type="number" min={1} value={entry.totalClasses} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, totalClasses: Number(e.target.value) } : x)))} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Homework</label>
                    <select value={entry.homeworkStatus} onChange={(e) => setEntries((prev) => prev.map((x, i) => i === idx
                    ? { ...x, homeworkStatus: e.target.value }
                    : x))} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold outline-none bg-white">
                      <option value="Completed">Completed</option>
                      <option value="Partial">Partial</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Teacher Remarks</label>
                  <input type="text" value={entry.remarks} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, remarks: e.target.value } : x)))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none"/>
                </div>
              </div>))}
          </div>

          {/* Desktop Subject Report Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3 w-24">Marks</th>
                  <th className="px-4 py-3 w-24">Max</th>
                  <th className="px-4 py-3 w-36">Classes Attended</th>
                  <th className="px-4 py-3 w-36">Homework</th>
                  <th className="px-4 py-3">Teacher Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry, idx) => (<tr key={entry.subject}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{entry.subject}</td>
                    <td className="px-4 py-3">
                      <input type="number" min={0} max={entry.maxMarks} value={entry.marks} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, marks: Number(e.target.value) } : x)))} className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                    </td>
                    <td className="px-4 py-3">
                      <input type="number" min={1} value={entry.maxMarks} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, maxMarks: Number(e.target.value) } : x)))} className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <input type="number" min={0} max={entry.totalClasses} value={entry.classesAttended} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, classesAttended: Number(e.target.value) } : x)))} className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                        <span className="text-slate-400">/</span>
                        <input type="number" min={1} value={entry.totalClasses} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, totalClasses: Number(e.target.value) } : x)))} className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"/>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select value={entry.homeworkStatus} onChange={(e) => setEntries((prev) => prev.map((x, i) => i === idx
                    ? { ...x, homeworkStatus: e.target.value }
                    : x))} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold outline-none">
                        <option value="Completed">Completed</option>
                        <option value="Partial">Partial</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input type="text" value={entry.remarks} onChange={(e) => setEntries((prev) => prev.map((x, i) => (i === idx ? { ...x, remarks: e.target.value } : x)))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none"/>
                    </td>
                  </tr>))}
              </tbody>
            </table>
          </div>

          {/* Extra Overall Weekly Feedback Box */}
          <div className="px-5 pt-4 border-t border-slate-200 bg-sky-50/30">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Overall Weekly Feedback (Sent along with report to Student / Parent Portal)
            </label>
            <textarea rows={2} value={overallFeedback} onChange={(e) => setOverallFeedback(e.target.value)} placeholder="Write overall weekly feedback, strengths, areas to focus on, or message to parents..." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-sky-500 resize-y"/>
          </div>

          {reportMsg && (<div className="mx-5 mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4"/>
              {reportMsg}
            </div>)}

          <div className="p-4 sm:p-5 flex flex-wrap justify-end gap-2.5">
            <button type="button" onClick={() => handleSaveReport('Draft')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer">
              <Save className="w-4 h-4"/>
              Save Draft
            </button>
            <button type="button" onClick={() => handleSaveReport('Published')} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm cursor-pointer">
              <Eye className="w-4 h-4"/>
              Publish to Student Portal
            </button>
          </div>
        </div>)}

      {/* TAB 3: BIOMETRIC LOGS */}
      {tab === 'biometric' && (<div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-600">Verification Method:</label>
              <select value={bioMethod} onChange={(e) => setBioMethod(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold outline-none">
                <option value="Biometric Scan">Biometric Scan</option>
                <option value="Admin Manual">Admin Manual</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button onClick={() => toggleAttendanceCheck(student.id, 'check-in', bioMethod)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <LogIn className="w-3.5 h-3.5"/>
                Record Check-In Today
              </button>
              <button onClick={() => toggleAttendanceCheck(student.id, 'check-out', bioMethod)} className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <LogOut className="w-3.5 h-3.5"/>
                Record Check-Out Today
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50 font-bold text-sm text-slate-900">
              Biometric Check-In / Check-Out Logs — {student.fullName}
            </div>

            {/* Mobile Biometric Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {studentAttendance.length === 0 ? (<div className="px-4 py-6 text-center text-xs text-slate-500">
                  No biometric logs recorded for {student.fullName} yet.
                </div>) : (studentAttendance.map((a) => (<div key={a.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900">{a.date}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                        {a.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>In: <strong className="font-mono text-slate-800">{a.checkInTime || '—'}</strong></span>
                      <span>Out: <strong className="font-mono text-slate-800">{a.checkOutTime || '—'}</strong></span>
                    </div>
                    <div className="text-[11px] text-slate-500">Method: {a.method}</div>
                  </div>)))}
            </div>

            {/* Desktop Biometric Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Check-In (Login)</th>
                    <th className="px-4 py-3">Check-Out (Logout)</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentAttendance.length === 0 ? (<tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-xs text-slate-500">
                        No biometric logs recorded for {student.fullName} yet.
                      </td>
                    </tr>) : (studentAttendance.map((a) => (<tr key={a.id}>
                        <td className="px-4 py-3 font-semibold text-slate-800">{a.date}</td>
                        <td className="px-4 py-3 font-mono text-xs">{a.checkInTime || '—'}</td>
                        <td className="px-4 py-3 font-mono text-xs">{a.checkOutTime || '—'}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{a.method}</td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                            {a.status}
                          </span>
                        </td>
                      </tr>)))}
                </tbody>
              </table>
            </div>
          </div>
        </div>)}

      {/* TAB 4: TIMETABLE (Batch Default or Custom Per-Student) */}
      {tab === 'timetable' && (<div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900">
                  {isCustomTimetable
                ? `Custom Personal Timetable — ${student.fullName}`
                : `Using Batch Timetable (${batch?.name || student.grade})`}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${isCustomTimetable
                ? 'bg-orange-50 text-orange-700 border-orange-200'
                : 'bg-sky-50 text-sky-700 border-sky-200'}`}>
                  {isCustomTimetable ? 'Custom Schedule' : 'Batch Default'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {isCustomTimetable
                ? `Only ${student.fullName} sees this schedule in their Student Portal.`
                : 'Need different timings because of school hours? Copy the batch schedule and customize it just for this student.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {!isCustomTimetable ? (<>
                  <button type="button" onClick={() => enableCustomTimetableForStudent(student.id, true)} className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer">
                    Copy Batch &amp; Customize
                  </button>
                  <button type="button" onClick={() => enableCustomTimetableForStudent(student.id, false)} className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">
                    Start Blank Custom
                  </button>
                </>) : (<button type="button" onClick={() => resetStudentToBatchTimetable(student.id)} className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">
                  Reset to Batch Timetable
                </button>)}
            </div>
          </div>

          {isCustomTimetable && (<form onSubmit={(e) => {
                    e.preventDefault();
                    addTimetableSlot({
                        batchId: student.batchId,
                        studentId: student.id,
                        day: ttDay,
                        startTime: ttStart,
                        endTime: ttEnd,
                        subject: ttSubject,
                        faculty: ttFaculty.trim() || 'Faculty',
                        status: 'Scheduled',
                    });
                }} className="bg-white p-5 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end shadow-xs">
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Day</label>
                <select value={ttDay} onChange={(e) => setTtDay(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none bg-white focus:border-sky-500">
                  {DAYS.map((d) => (<option key={d} value={d}>
                      {d}
                    </option>))}
                </select>
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Start Time</label>
                <input type="time" value={ttStart} onChange={(e) => setTtStart(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"/>
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">End Time</label>
                <input type="time" value={ttEnd} onChange={(e) => setTtEnd(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"/>
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Subject</label>
                <select value={ttSubject} onChange={(e) => setTtSubject(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none bg-white focus:border-sky-500">
                  {student.subjects.map((sub) => (<option key={sub} value={sub}>
                      {sub}
                    </option>))}
                  <option value="Weekly Mock Test">Weekly Mock Test</option>
                </select>
              </div>
              <div className="min-w-0 sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Faculty</label>
                <input type="text" value={ttFaculty} onChange={(e) => setTtFaculty(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"/>
              </div>
              <button type="submit" className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs">
                <Plus className="w-4 h-4"/>
                Add Class
              </button>
            </form>)}

          <div className="grid md:grid-cols-3 gap-4">
            {DAYS.map((d) => {
                const slots = studentTimetable
                    .filter((t) => t.day === d)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const isToday = d === todayDay;
                return (<div key={d} className={`bg-white rounded-2xl border overflow-hidden shadow-xs ${isToday ? 'border-sky-500 ring-2 ring-sky-500/15' : 'border-slate-200'}`}>
                  <div className={`px-4 py-2.5 border-b flex items-center justify-between ${isToday ? 'bg-sky-50' : 'bg-slate-50'}`}>
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-sky-600"/>
                      {d} {isToday && '(Today)'}
                    </span>
                    <span className="text-xs text-slate-500">{slots.length} class(es)</span>
                  </div>
                  <div className="p-3 space-y-2">
                    {slots.length === 0 ? (<p className="text-xs text-slate-400 text-center py-3">No classes</p>) : (slots.map((s) => (<div key={s.id} className={`p-3 rounded-xl border text-xs space-y-1.5 ${s.status === 'Cancelled'
                            ? 'bg-rose-50/70 border-rose-200'
                            : s.status === 'Rescheduled'
                                ? 'bg-orange-50/70 border-orange-200'
                                : 'bg-slate-50 border-slate-200'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 text-sm">{s.subject}</span>
                            {isCustomTimetable && (<button type="button" onClick={() => deleteTimetableSlot(s.id)} className="text-slate-400 hover:text-rose-600 cursor-pointer" title="Delete class">
                                <Trash2 className="w-3.5 h-3.5"/>
                              </button>)}
                          </div>
                          <div className="font-mono text-sky-700 font-semibold">
                            {s.startTime} – {s.endTime}
                          </div>
                          <div className="text-slate-600">{s.faculty}</div>
                          {isCustomTimetable ? (<div className="pt-1">
                              <select value={s.status} onChange={(e) => updateTimetableSlot(s.id, {
                                status: e.target.value,
                                note: e.target.value === 'Rescheduled'
                                    ? 'Custom timing updated by Admin'
                                    : e.target.value === 'Cancelled'
                                        ? 'Cancelled for this week'
                                        : undefined,
                            })} className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold outline-none">
                                <option value="Scheduled">Scheduled</option>
                                <option value="Rescheduled">Rescheduled</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </div>) : (s.status !== 'Scheduled' && (<div className="text-orange-700 font-semibold">
                                {s.status}{s.note ? `: ${s.note}` : ''}
                              </div>))}
                        </div>)))}
                  </div>
                </div>);
            })}
          </div>
        </div>)}

      {/* TAB 6: ACADEMIC PLANNER */}
      {tab === 'planner' && plannerForm && (<form onSubmit={(e) => {
                e.preventDefault();
                upsertAcademicPlanner({ ...plannerForm, studentId: student.id });
                setPlannerMsg(`Academic Planner saved & synced to ${student.fullName}'s Home Page.`);
            }} className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-xs">
            <div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-600"/>
                Student Stage &amp; Growth Planner — {student.fullName}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Record initial stage at admission and current stage. Parents see this live on their <strong>Home Page</strong>.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {/* Initial Stage Card */}
              <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-orange-700">
                  Initial Stage (At Admission)
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Starting Level</label>
                    <select value={plannerForm.initialStageLabel} onChange={(e) => setPlannerForm({ ...plannerForm, initialStageLabel: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold outline-none">
                      <option value="Needs Foundation">Needs Foundation</option>
                      <option value="Developing">Developing</option>
                      <option value="Average">Average</option>
                      <option value="Good">Good</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Baseline Score (%)</label>
                    <input type="text" inputMode="numeric" value={String(plannerForm.initialScore ?? 0)} onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                const num = Math.min(100, Number(digits) || 0);
                setPlannerForm({ ...plannerForm, initialScore: num });
            }} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold outline-none focus:border-sky-500"/>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Observation Note</label>
                  <textarea rows={2} value={plannerForm.initialNote} onChange={(e) => setPlannerForm({ ...plannerForm, initialNote: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs outline-none focus:border-sky-500"/>
                </div>
              </div>

              {/* Current Stage Card */}
              <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-sky-800">
                  Current Stage &amp; Target Goal
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {PLANNER_STAGES.map((st, idx) => {
                const active = plannerForm.currentStage === st.id;
                return (<button key={st.id} type="button" onClick={() => setPlannerForm({ ...plannerForm, currentStage: st.id })} className={`p-2 rounded-xl border text-left transition cursor-pointer ${active ? 'bg-sky-600 text-white border-sky-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
                        <div className={`text-[10px] font-bold uppercase ${active ? 'text-sky-100' : 'text-slate-400'}`}>
                          Step {idx + 1}
                        </div>
                        <div className="text-xs font-bold">{st.title}</div>
                      </button>);
            })}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Current Progress Note</label>
                  <textarea rows={2} value={plannerForm.currentNote} onChange={(e) => setPlannerForm({ ...plannerForm, currentNote: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs outline-none focus:border-sky-500"/>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Goal</label>
                  <input type="text" value={plannerForm.targetGoal} onChange={(e) => setPlannerForm({ ...plannerForm, targetGoal: e.target.value })} placeholder="e.g. Score 90%+ in Final Exam" className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs outline-none focus:border-sky-500"/>
                </div>
              </div>
            </div>
          </div>

          {/* Subject-Wise Planner Editor */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <h4 className="font-bold text-slate-900 text-sm">Subject-Wise Chapter &amp; Syllabus Plan</h4>
            <div className="grid md:grid-cols-2 gap-3.5">
              {plannerForm.subjectPlans.map((sp, idx) => (<div key={sp.subject} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">{sp.subject}</span>
                    <select value={sp.stage} onChange={(e) => setPlannerForm({
                    ...plannerForm,
                    subjectPlans: plannerForm.subjectPlans.map((x, i) => i === idx ? { ...x, stage: e.target.value } : x),
                })} className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold outline-none">
                      {SUBJECT_STAGE_OPTIONS.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Current Chapter / Topic</label>
                    <input type="text" value={sp.currentChapter} onChange={(e) => setPlannerForm({
                    ...plannerForm,
                    subjectPlans: plannerForm.subjectPlans.map((x, i) => i === idx ? { ...x, currentChapter: e.target.value } : x),
                })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs outline-none focus:border-sky-500"/>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Progress ({sp.progress}%)
                      </label>
                      <input type="range" min={0} max={100} step={5} value={sp.progress} onChange={(e) => setPlannerForm({
                    ...plannerForm,
                    subjectPlans: plannerForm.subjectPlans.map((x, i) => i === idx ? { ...x, progress: Number(e.target.value) } : x),
                })} className="w-full accent-sky-600 cursor-pointer"/>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Next Target / Test Date</label>
                      <input type="date" value={sp.nextTargetDate || ''} onChange={(e) => setPlannerForm({
                    ...plannerForm,
                    subjectPlans: plannerForm.subjectPlans.map((x, i) => i === idx ? { ...x, nextTargetDate: e.target.value } : x),
                })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs outline-none"/>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teacher Note</label>
                    <input type="text" value={sp.note || ''} onChange={(e) => setPlannerForm({
                    ...plannerForm,
                    subjectPlans: plannerForm.subjectPlans.map((x, i) => i === idx ? { ...x, note: e.target.value } : x),
                })} placeholder="Optional focus note..." className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs outline-none"/>
                  </div>
                </div>))}
            </div>

            {plannerMsg && (<div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4"/>
                {plannerMsg}
              </div>)}

            <div className="flex justify-end">
              <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer">
                <Save className="w-4 h-4"/>
                Save Academic Planner
              </button>
            </div>
          </div>
        </form>)}

      {/* TAB 5: PROFILE & DETAILS */}
      {tab === 'profile' && profileForm && (<form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-sm shadow-xs">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Full Name</label>
              <input type="text" required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-sky-500"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Father / Guardian Name</label>
              <input type="text" required value={profileForm.fatherName} onChange={(e) => setProfileForm({ ...profileForm, fatherName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-sky-500"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-sky-700 mb-1">Board (State / CBSE / ICSE)</label>
              <select value={profileForm.board} onChange={(e) => {
                const newBoard = e.target.value;
                const matchingBatch = batches.find((b) => b.board === newBoard);
                setProfileForm({
                    ...profileForm,
                    board: newBoard,
                    batchId: matchingBatch?.id || profileForm.batchId,
                    subjects: matchingBatch?.subjects || BOARD_SUBJECT_PRESETS[newBoard],
                });
            }} className="w-full px-3 py-2 rounded-xl border-2 border-sky-300 bg-sky-50/40 font-semibold outline-none">
                <option value="State">State Board</option>
                <option value="CBSE">CBSE Board</option>
                <option value="ICSE">ICSE Board</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Class / Grade</label>
              <select value={profileForm.grade} onChange={(e) => setProfileForm({ ...profileForm, grade: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none">
                {GRADES.map((g) => (<option key={g} value={g}>
                    {g}
                  </option>))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Batch</label>
              <select value={profileForm.batchId} onChange={(e) => setProfileForm({ ...profileForm, batchId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none">
                {batches.map((b) => (<option key={b.id} value={b.id}>
                    {b.name}
                  </option>))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Parent Phone (Login ID)</label>
              <input type="tel" maxLength={10} required value={profileForm.primaryPhone} onChange={(e) => setProfileForm({ ...profileForm, primaryPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono outline-none"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Secondary Parent Phone</label>
              <input type="tel" maxLength={10} value={profileForm.secondaryPhone || ''} onChange={(e) => setProfileForm({ ...profileForm, secondaryPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono outline-none"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">School Name</label>
              <input type="text" value={profileForm.schoolName} onChange={(e) => setProfileForm({ ...profileForm, schoolName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Concession (₹)</label>
              <input type="number" min={0} value={profileForm.concessionAmount} onChange={(e) => setProfileForm({ ...profileForm, concessionAmount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"/>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Enrolled Subjects</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {Array.from(new Set([...BOARD_SUBJECT_PRESETS[profileForm.board], ...profileForm.subjects])).map((sub) => {
                const active = profileForm.subjects.includes(sub);
                return (<button type="button" key={sub} onClick={() => setProfileForm({
                        ...profileForm,
                        subjects: active
                            ? profileForm.subjects.filter((x) => x !== sub)
                            : [...profileForm.subjects, sub],
                    })} className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${active ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                    {active && <Check className="w-3 h-3"/>}
                    {sub}
                  </button>);
            })}
            </div>
            <div className="flex gap-2 max-w-sm">
              <input type="text" value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} placeholder="Add custom subject..." className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"/>
              <button type="button" onClick={() => {
                const t = customSubject.trim();
                if (t && !profileForm.subjects.includes(t)) {
                    setProfileForm({ ...profileForm, subjects: [...profileForm.subjects, t] });
                    setCustomSubject('');
                }
            }} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer">
                + Add
              </button>
            </div>
          </div>

          {profileMsg && (<div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              {profileMsg}
            </div>)}

          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer">
              Save Student Details
            </button>
          </div>
        </form>)}

      {/* Add Fee Plan Modal (Total Fee + Initial Paid + 1..12 Installments + Date) */}
      {addFeeOpen && (() => {
            const totalNum = Math.max(0, Number(totalFee) || 0);
            const initNum = Math.max(0, Number(initialPaid) || 0);
            const remaining = Math.max(0, totalNum - initNum);
            const perInstallment = installmentCount > 0 ? Math.floor(remaining / installmentCount) : 0;
            const monthOffset = initNum > 0 ? 1 : 0;
            const firstInstallmentDate = addMonthsISO(feeStartDate, monthOffset);
            const lastEndDate = addMonthsISO(feeStartDate, monthOffset + installmentCount - 1);
            return (<div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs">
            <form onSubmit={handleAddFee} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90dvh] flex flex-col overflow-hidden border border-slate-200">
              <div className="px-4 sm:px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">Add Fee Plan for {student.fullName}</h3>
                  <p className="text-xs text-slate-500">Set Total Fee, Initial Paid, and 1–12 Monthly Installments.</p>
                </div>
                <button type="button" onClick={() => setAddFeeOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0">
                  <X className="w-4 h-4"/>
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-4 text-sm overflow-y-auto">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fee Plan Title</label>
                  <input type="text" required value={feeTitle} onChange={(e) => setFeeTitle(e.target.value)} placeholder="e.g. Academic Tuition Fee 2026–27" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"/>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Total Fee (₹) *</label>
                    <input type="text" inputMode="numeric" required value={totalFee} onChange={(e) => setTotalFee(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold outline-none focus:border-sky-500"/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Paid (₹)</label>
                    <input type="text" inputMode="numeric" value={initialPaid} onChange={(e) => setInitialPaid(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold outline-none focus:border-sky-500"/>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-sky-700 mb-1">Installment Number (1 to 12)</label>
                    <select value={installmentCount} onChange={(e) => setInstallmentCount(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border-2 border-sky-300 bg-sky-50/40 text-sm font-semibold outline-none">
                      {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (<option key={num} value={num}>
                          {num} {num === 1 ? 'Installment' : 'Installments'}
                        </option>))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {initNum > 0 ? 'Initial Payment Date' : 'First Due Date'}
                    </label>
                    <input type="date" required value={feeStartDate} onChange={(e) => setFeeStartDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"/>
                  </div>
                </div>

                {initNum > 0 && (<div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div>
                      <label className="block text-xs font-semibold text-emerald-800 mb-1">Initial Payment Mode</label>
                      <select value={initialMode} onChange={(e) => setInitialMode(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-semibold outline-none">
                        <option value="Cash">Cash</option>
                        <option value="UPI / GPay / PhonePe">UPI / GPay / PhonePe</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Card">Card</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-emerald-800 mb-1">Reference / Note</label>
                      <input type="text" value={initialRef} onChange={(e) => setInitialRef(e.target.value)} placeholder="Optional ref / cash" className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs outline-none"/>
                    </div>
                  </div>)}

                {/* Live Calculation Summary */}
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Fee:</span>
                    <strong className="text-slate-900">{formatCurrency(totalNum)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Initial Paid (Receipt generated immediately):</span>
                    <strong className="text-emerald-700">- {formatCurrency(Math.min(totalNum, initNum))}</strong>
                  </div>
                  <div className="flex justify-between border-t border-sky-200 pt-1">
                    <span className="font-semibold text-slate-800">Remaining Balance:</span>
                    <strong className="text-orange-600">{formatCurrency(remaining)}</strong>
                  </div>
                  {remaining > 0 && (<div className="text-sky-800 font-medium pt-1">
                      Schedule: <strong>{installmentCount}</strong> monthly installment(s) of ~
                      <strong>{formatCurrency(perInstallment)}</strong> ({firstInstallmentDate} to {lastEndDate}
                      {initNum > 0 ? ' — starts next month' : ''})
                    </div>)}
                </div>

                {feeFormError && (<div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {feeFormError}
                  </div>)}
              </div>

              <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
                <button type="button" onClick={() => setAddFeeOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer">
                  Save Fee Plan
                </button>
              </div>
            </form>
          </div>);
        })()}

      {/* Confirm Payment Modal */}
      {confirmTarget && (<div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <form onSubmit={handleConfirmPayment} className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Manual Payment Done &amp; Receipt Generation</h3>
              <button type="button" onClick={() => setConfirmTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                <div className="text-xs text-sky-700 font-semibold">{student.fullName}</div>
                <div className="font-bold text-slate-900 mt-0.5">{confirmTarget.title}</div>
                <div className="text-lg font-bold text-emerald-700 mt-1">{formatCurrency(confirmTarget.netAmount)}</div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none">
                  <option value="UPI / GPay / PhonePe">UPI / GPay / PhonePe</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Transaction Ref / Note</label>
                <input type="text" value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} placeholder="e.g. UPI Ref 43219876 or Cash" className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"/>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Date</label>
                <input type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"/>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                Done Payment &amp; Generate Receipt
              </button>
            </div>
          </form>
        </div>)}

      {receiptFee && (<ReceiptModal fee={receiptFee} student={student} batch={batch} onClose={() => setReceiptFee(null)}/>)}

      {/* Edit Fee Amount Modal */}
      {editFeeTarget && (<div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <form onSubmit={(e) => {
                e.preventDefault();
                updateFeeInstallment(editFeeTarget.id, Number(editFeeAmount) || 0);
                setEditFeeTarget(null);
            }} className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Edit Installment Amount</h3>
              <button type="button" onClick={() => setEditFeeTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="text-xs text-slate-600">{editFeeTarget.title}</div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
                <input type="text" inputMode="numeric" required value={editFeeAmount} onChange={(e) => setEditFeeAmount(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold outline-none focus:border-sky-500"/>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setEditFeeTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer">
                Save Amount
              </button>
            </div>
          </form>
        </div>)}

      {/* Delete Student Confirmation Modal */}
      {deleteConfirmOpen && (<div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 bg-rose-50 flex items-center justify-between">
              <h3 className="font-bold text-rose-900 text-sm flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-600"/>
                Delete Student &amp; All Records
              </h3>
              <button onClick={() => setDeleteConfirmOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <div className="p-5 text-sm text-slate-700 space-y-2">
              <p>
                Are you sure you want to permanently delete <strong>{student.fullName}</strong> ({student.admissionNo})?
              </p>
              <p className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-200">
                This will remove the student profile along with all their fees, receipts, weekly reports, biometric logs, and audit entries.
              </p>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteConfirmOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={() => {
                deleteStudent(student.id);
                setDeleteConfirmOpen(false);
                onBack();
            }} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer">
                Delete Student &amp; Records
              </button>
            </div>
          </div>
        </div>)}
    </div>);
}
