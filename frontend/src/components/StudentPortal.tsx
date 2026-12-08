import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Fingerprint,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Receipt,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { DayOfWeek, FeeInstallment } from '../types';
import { formatCurrency, getDaysDiffLabel, getFeeDueStatus, getSchoolLevelForGrade, getTodayDayName, getTodayISO } from '../utils';
import { BoardBadge } from './BoardBadge';
import { ReceiptModal } from './ReceiptModal';

type StudentTab = 'overview' | 'attendance' | 'reports' | 'timetable' | 'fees' | 'notices';
const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const PORTAL_TAB_KEY = 'samskruthi_portal_tab_v1';

function loadPortalTab(): StudentTab {
  try {
    localStorage.removeItem(PORTAL_TAB_KEY);
    const saved = sessionStorage.getItem(PORTAL_TAB_KEY) as StudentTab | null;
    if (saved) return saved;
  } catch {
    // ignore
  }
  return 'overview';
}

export function StudentPortal() {
  const {
    session,
    getStudentsByPhone,
    batches,
    attendance,
    reports,
    fees,
    notices,
    biometricPhones,
    selectChild,
    togglePhoneBiometric,
    getEffectiveTimetableForStudent,
    logout,
  } = useAcademy();

  const [tab, setTab] = useState<StudentTab>(loadPortalTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [receiptFee, setReceiptFee] = useState<FeeInstallment | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(PORTAL_TAB_KEY, tab);
    } catch {
      // ignore
    }
  }, [tab]);

  const phone = session?.phone || '';
  const linkedChildren = getStudentsByPhone(phone);
  const activeChild = linkedChildren.find((c) => c.id === session?.selectedStudentId);

  // If 2+ children share this phone number and none selected yet -> Sibling Selector Cards Screen
  if (!activeChild) {
    return (
      <div className="min-h-screen bg-sky-50/40">
        <header className="bg-sky-50 border-b-2 border-sky-500 text-slate-900 px-6 py-3 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3.5">
            <img src="/logo.png" alt="Samskruthi Academy" className="h-11 w-auto object-contain shrink-0" />
            <div className="text-xs text-sky-700 font-semibold border-l border-sky-200 pl-3">
              Parent Login: <span className="font-mono">{phone}</span>
            </div>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </header>

        <main className="max-w-4xl mx-auto p-6 md:p-10 space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold border border-sky-200">
              <UserCheck className="w-3.5 h-3.5" />
              {linkedChildren.length} Children Linked to {phone}
            </span>
            <h1 className="text-2xl font-bold text-slate-900">Select a Student Card</h1>
            <p className="text-sm text-slate-500">
              Click a child&apos;s card to open their attendance, weekly subject reports, timetable, and fee receipts.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            {linkedChildren.map((child) => {
              const batch = batches.find((b) => b.id === child.batchId);
              const todayAtt = attendance.find((a) => a.studentId === child.id && a.date === getTodayISO());
              const pendingChildFees = fees.filter((f) => f.studentId === child.id && f.status === 'Pending');
              const hasUrgentFee = pendingChildFees.some((f) => {
                const st = getFeeDueStatus(f);
                return st === 'Overdue' || st === 'Due Soon';
              });

              return (
                <button
                  key={child.id}
                  onClick={() => {
                    selectChild(child.id);
                    setTab('overview');
                  }}
                  className="text-left bg-white p-6 rounded-2xl border-2 border-sky-100 hover:border-sky-500 hover:shadow-lg transition group cursor-pointer space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-sky-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                        {child.fullName
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 group-hover:text-sky-700 transition">
                          {child.fullName}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {child.admissionNo} · Father: {child.fatherName}
                        </p>
                      </div>
                    </div>
                    <BoardBadge board={child.board} />
                  </div>

                  <div className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 space-y-1">
                    <div>
                      <strong>Batch:</strong> {batch?.name || child.grade}
                    </div>
                    <div>
                      <strong>School:</strong> {child.schoolName}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        todayAtt
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Fingerprint className="w-3.5 h-3.5" />
                      {todayAtt ? `${todayAtt.status} (${todayAtt.checkInTime})` : 'Not Checked In Today'}
                    </span>

                    {hasUrgentFee ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Fee Due Alert
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-orange-600 group-hover:translate-x-0.5 transition">
                        Open Details →
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  // Child-specific isolated data
  const batch = batches.find((b) => b.id === activeChild.batchId);
  const childAttendance = attendance.filter((a) => a.studentId === activeChild.id);
  const todayAtt = childAttendance.find((a) => a.date === getTodayISO());
  const childReports = reports.filter((r) => r.studentId === activeChild.id && r.status === 'Published');
  const { isCustom: isCustomTimetable, slots: childTimetable } = getEffectiveTimetableForStudent(activeChild.id);
  const todayDay = getTodayDayName();
  const todayClasses = childTimetable
    .filter((t) => t.day === todayDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const childFees = fees.filter((f) => f.studentId === activeChild.id);
  const childPaidFees = childFees
    .filter((f) => f.status === 'Paid')
    .sort((a, b) => (b.paidDate || '').localeCompare(a.paidDate || ''));
  const childPendingFees = childFees
    .filter((f) => f.status === 'Pending')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const lastPaidChildFee = childPaidFees[0] || null;
  const nextChildInstallment = childPendingFees[0] || null;
  const childTotalPaid = childPaidFees.reduce((s, f) => s + f.netAmount, 0);
  const childBalanceFee = childPendingFees.reduce((s, f) => s + f.netAmount, 0);
  const urgentFees = childFees.filter((f) => {
    const st = getFeeDueStatus(f);
    return st === 'Overdue' || st === 'Due Soon';
  });
  const childNotices = notices.filter(
    (n) => n.targetBatchId === 'ALL' || n.targetBatchId === activeChild.batchId
  );
  const isBioEnabled = biometricPhones.includes(phone.replace(/\D/g, ''));

  const tabs: { id: StudentTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'attendance', label: 'Biometric Attendance', icon: Fingerprint },
    { id: 'reports', label: 'Weekly Reports', icon: FileText },
    { id: 'timetable', label: 'Timetable', icon: Calendar },
    { id: 'fees', label: 'Fees & Receipts', icon: Receipt },
    { id: 'notices', label: 'Notices & Holidays', icon: Megaphone },
  ];

  const renderPortalSidebar = (onNavigate?: () => void) => (
    <>
      <div>
        <div className="px-4 py-4 bg-sky-50 border-b border-sky-200 space-y-1.5 flex items-center justify-between md:block">
          <div className="flex-1">
            <img
              src="/logo.png"
              alt="Samskruthi Academy"
              className="h-11 md:h-12 w-auto md:mx-auto object-contain"
            />
            <div className="md:text-center text-[11px] text-orange-600 font-bold uppercase tracking-wider mt-1">
              Student &amp; Parent Portal
            </div>
          </div>
          {onNavigate && (
            <button
              onClick={onNavigate}
              className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-sky-100 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="p-3 flex flex-col gap-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  onNavigate?.();
                }}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  active ? 'bg-white text-sky-800 shadow-sm' : 'text-sky-100 hover:bg-sky-600/80'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-orange-500' : ''}`} />
                  {item.label}
                </span>
                {item.id === 'fees' && urgentFees.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                    {urgentFees.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-sky-600 space-y-2">
        {linkedChildren.length > 1 && (
          <button
            onClick={() => {
              selectChild(undefined);
              onNavigate?.();
            }}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white cursor-pointer shadow-xs"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Switch Child ({linkedChildren.length})
          </button>
        )}
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-sky-800/70 hover:bg-sky-800 text-sky-100 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-sky-700 text-white flex flex-col justify-between h-full z-10 shadow-2xl">
            {renderPortalSidebar(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Desktop Left Sidebar Panel */}
      <aside className="hidden md:flex w-64 bg-sky-700 text-white flex-col justify-between shrink-0 sticky top-0 h-screen">
        {renderPortalSidebar()}
      </aside>

      {/* Right Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Student Info Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-5 md:px-8 py-3 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="font-bold text-sm leading-tight flex items-center gap-1.5 flex-wrap text-slate-900">
                <span className="truncate">{activeChild.fullName}</span>
                <span className="text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full bg-sky-600 text-white font-semibold shrink-0">
                  {activeChild.board}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                {activeChild.admissionNo} · {batch?.name || activeChild.grade}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 relative shrink-0">
            {/* Notification Bell */}
            <button
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {urgentFees.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {urgentFees.length}
                </span>
              )}
            </button>

            {/* Student Profile Icon Button */}
            <button
              onClick={() => {
                setNotifOpen(false);
                setProfileOpen(true);
              }}
              title="Student Profile Details"
              aria-label="Student Profile Details"
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 hover:bg-orange-100 text-orange-700 text-xs font-semibold cursor-pointer transition"
            >
              <span className="w-6 h-6 rounded-lg bg-orange-500 text-white flex items-center justify-center">
                <User className="w-3.5 h-3.5" />
              </span>
              <span className="hidden sm:inline">Profile</span>
            </button>

            {/* Notifications Dropdown */}
            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 p-4 space-y-2.5 z-40">
                <div className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  Alerts for {activeChild.fullName}
                </div>
                {urgentFees.length === 0 ? (
                  <p className="text-xs text-slate-500">No urgent due date alerts right now.</p>
                ) : (
                  urgentFees.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        setTab('fees');
                        setNotifOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-0.5 cursor-pointer"
                    >
                      <div className="font-bold text-rose-800">{f.title} — {formatCurrency(f.netAmount)}</div>
                      <div className="text-rose-600">
                        Due Date: {f.dueDate} ({getDaysDiffLabel(f.dueDate)})
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl w-full mx-auto p-5 md:p-8 space-y-6 flex-1">
        {/* Global Due Date Alert Banner */}
        {urgentFees.length > 0 && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-sm text-rose-900">
                <strong>Fee Due Reminder:</strong>{' '}
                {urgentFees.map((f) => `${f.title} (${formatCurrency(f.netAmount)} — ${getDaysDiffLabel(f.dueDate)})`).join(' · ')}
              </div>
            </div>
            <button
              onClick={() => setTab('fees')}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              View Payment Schedule
            </button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-5">
              {/* Today's Timetable */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Today&apos;s Classes ({todayDay})</h3>
                  <button onClick={() => setTab('timetable')} className="text-xs text-sky-600 font-semibold cursor-pointer">
                    Full Week →
                  </button>
                </div>
                {todayClasses.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">No classes scheduled today.</p>
                ) : (
                  <div className="space-y-2.5">
                    {todayClasses.map((slot) => (
                      <div key={slot.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{slot.subject}</div>
                          <div className="text-xs text-slate-500">{slot.faculty}</div>
                          {slot.note && <div className="text-[11px] text-orange-700 font-medium mt-0.5">{slot.note}</div>}
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-xs font-bold text-sky-700">
                            {slot.startTime} – {slot.endTime}
                          </div>
                          <span className="text-[11px] font-semibold text-slate-500">{slot.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Notices */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Academy Notices &amp; Holidays</h3>
                  <button onClick={() => setTab('notices')} className="text-xs text-sky-600 font-semibold cursor-pointer">
                    View All →
                  </button>
                </div>
                <div className="space-y-2.5">
                  {childNotices.slice(0, 3).map((n) => (
                    <div key={n.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-orange-600">{n.type}</span>
                        <span className="text-slate-400">{n.date}</span>
                      </div>
                      <div className="font-semibold text-slate-900 text-sm">{n.title}</div>
                      <div className="text-xs text-slate-600">{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'attendance' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 font-bold text-sm text-slate-900">
                Academy Biometric Check-In / Check-Out History
              </div>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {childAttendance.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">No biometric attendance logs yet.</p>
                ) : (
                  childAttendance.map((a) => (
                    <div key={a.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">{a.date}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                          {a.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-slate-600">
                        <div>In: <strong className="font-mono text-slate-900">{a.checkInTime || '—'}</strong></div>
                        <div>Out: <strong className="font-mono text-slate-900">{a.checkOutTime || '—'}</strong></div>
                      </div>
                      <div className="text-slate-500">Method: {a.method}</div>
                    </div>
                  ))
                )}
              </div>
              {/* Desktop Table */}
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
                    {childAttendance.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3 font-semibold text-slate-800">{a.date}</td>
                        <td className="px-4 py-3 font-mono text-xs">{a.checkInTime || '—'}</td>
                        <td className="px-4 py-3 font-mono text-xs">{a.checkOutTime || '—'}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{a.method}</td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'reports' && (
          <div className="space-y-5">
            {childReports.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
                No published weekly reports yet for {activeChild.fullName}.
              </div>
            ) : (
              childReports.map((rep) => {
                const totalMarks = rep.entries.reduce((s, e) => s + e.marks, 0);
                const totalMax = rep.entries.reduce((s, e) => s + e.maxMarks, 0);
                const pct = totalMax > 0 ? Math.round((totalMarks / totalMax) * 100) : 0;
                return (
                  <div key={rep.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900">{rep.weekLabel}</h3>
                        <p className="text-xs text-slate-500">Last updated: {rep.updatedAt}</p>
                      </div>
                      <div className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold">
                        Overall: {totalMarks} / {totalMax} ({pct}%)
                      </div>
                    </div>
                    <div className="p-5 grid sm:grid-cols-2 gap-4">
                      {rep.entries.map((e) => {
                        const subPct = Math.round((e.marks / e.maxMarks) * 100);
                        return (
                          <div key={e.subject} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">{e.subject}</span>
                              <span className="text-sm font-bold text-sky-700">
                                {e.marks}/{e.maxMarks} ({subPct}%)
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                              <div className="h-full bg-orange-500 rounded-full" style={{ width: `${subPct}%` }} />
                            </div>
                            <div className="flex items-center justify-between text-xs text-slate-600">
                              <span>Attendance: {e.classesAttended}/{e.totalClasses}</span>
                              <span>Homework: <strong>{e.homeworkStatus}</strong></span>
                            </div>
                            <p className="text-xs text-slate-600 italic">&ldquo;{e.remarks}&rdquo;</p>
                          </div>
                        );
                      })}
                    </div>
                    {rep.overallFeedback && (
                      <div className="mx-5 mb-5 p-4 rounded-xl bg-sky-50 border border-sky-200 space-y-1">
                        <div className="text-xs font-bold text-sky-800 uppercase tracking-wider">
                          Overall Academy Feedback
                        </div>
                        <p className="text-sm text-slate-800">{rep.overallFeedback}</p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'timetable' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-slate-200">
              <div className="text-xs text-slate-600">
                Showing <strong>{activeChild.fullName}&apos;s</strong> weekly class schedule
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isCustomTimetable
                    ? 'bg-orange-50 text-orange-700 border-orange-200'
                    : 'bg-sky-50 text-sky-700 border-sky-200'
                }`}
              >
                {isCustomTimetable ? 'Custom Personal Timetable' : batch?.name || activeChild.grade}
              </span>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {DAYS.map((d) => {
                const slots = childTimetable
                  .filter((t) => t.day === d)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const isToday = d === todayDay;
                return (
                  <div
                    key={d}
                    className={`bg-white rounded-2xl border overflow-hidden shadow-xs ${
                      isToday ? 'border-sky-500 ring-2 ring-sky-500/15' : 'border-slate-200'
                    }`}
                  >
                    <div className={`px-4 py-2.5 border-b flex items-center justify-between ${isToday ? 'bg-sky-50' : 'bg-slate-50'}`}>
                      <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-sky-600" />
                        {d} {isToday && '(Today)'}
                      </span>
                      <span className="text-xs text-slate-500">{slots.length} class(es)</span>
                    </div>
                    <div className="p-3 space-y-2">
                      {slots.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-3">No classes</p>
                      ) : (
                        slots.map((s) => (
                          <div key={s.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                            <div className="font-bold text-slate-900 text-sm">{s.subject}</div>
                            <div className="font-mono text-sky-700 font-semibold">
                              {s.startTime} – {s.endTime}
                            </div>
                            <div className="text-slate-600">{s.faculty}</div>
                            {s.status !== 'Scheduled' && (
                              <div className="text-orange-700 font-semibold">
                                {s.status}{s.note ? `: ${s.note}` : ''}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'fees' && (
          <div className="space-y-4">
            {/* 4-Card Fee Summary */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-xs text-slate-500 font-semibold">Total Paid</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">{formatCurrency(childTotalPaid)}</div>
                <div className="text-[11px] text-slate-500 mt-1">{childPaidFees.length} installment(s) paid</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-xs text-slate-500 font-semibold">Balance Fee</div>
                <div className="text-2xl font-bold text-orange-600 mt-1">{formatCurrency(childBalanceFee)}</div>
                <div className="text-[11px] text-slate-500 mt-1">{childPendingFees.length} installment(s) remaining</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500 font-semibold">Last Payment Done</div>
                  {lastPaidChildFee ? (
                    <>
                      <div className="text-base font-bold text-slate-900 mt-1">
                        {formatCurrency(lastPaidChildFee.netAmount)}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">{lastPaidChildFee.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {lastPaidChildFee.paidDate} · {lastPaidChildFee.paymentMode}
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-400 mt-2">No payment yet</div>
                  )}
                </div>
                {lastPaidChildFee && (
                  <button
                    onClick={() => setReceiptFee(lastPaidChildFee)}
                    className="mt-2 text-left text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    View Receipt {lastPaidChildFee.receiptNo} →
                  </button>
                )}
              </div>

              <div className="bg-white p-4 rounded-2xl border border-sky-200 bg-sky-50/30 shadow-xs">
                <div className="text-xs text-sky-700 font-semibold">Next Installment</div>
                {nextChildInstallment ? (
                  <>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {formatCurrency(nextChildInstallment.netAmount)}
                    </div>
                    <div className="text-[11px] text-slate-700 mt-0.5 line-clamp-1">{nextChildInstallment.title}</div>
                    <div
                      className={`text-[11px] font-semibold mt-0.5 ${
                        getFeeDueStatus(nextChildInstallment) === 'Overdue' ? 'text-rose-600' : 'text-orange-600'
                      }`}
                    >
                      Due: {nextChildInstallment.dueDate} ({getDaysDiffLabel(nextChildInstallment.dueDate)})
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-emerald-700 font-semibold mt-2">All installments paid!</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Payment Schedule &amp; Receipts</h3>
                  <p className="text-xs text-slate-500">
                    Once Admin marks a manual payment as done, your official Receipt appears here immediately.
                  </p>
                </div>
              </div>
              {/* Mobile Cards for Fees */}
              <div className="md:hidden divide-y divide-slate-100">
                {childFees.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">No fee installments yet.</p>
                ) : (
                  childFees.map((f) => {
                    const dueState = getFeeDueStatus(f);
                    return (
                      <div key={f.id} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-sm text-slate-900">{f.title}</div>
                            {f.concessionAmount > 0 && (
                              <div className="text-[11px] text-emerald-700">
                                Concession: -{formatCurrency(f.concessionAmount)}
                              </div>
                            )}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                              dueState === 'Paid'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : dueState === 'Overdue'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : dueState === 'Due Soon'
                                ? 'bg-orange-50 text-orange-700 border-orange-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {dueState === 'Paid' && <CheckCircle2 className="w-3 h-3" />}
                            {dueState}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <span className="text-slate-500">Due: </span>
                            <strong className="text-slate-800">{f.dueDate}</strong>
                            {f.status === 'Pending' && (
                              <span className={`ml-1.5 font-semibold ${dueState === 'Overdue' ? 'text-rose-600' : 'text-orange-600'}`}>
                                ({getDaysDiffLabel(f.dueDate)})
                              </span>
                            )}
                          </div>
                          <div className="text-base font-bold text-slate-900">{formatCurrency(f.netAmount)}</div>
                        </div>

                        {f.status === 'Paid' ? (
                          <button
                            onClick={() => setReceiptFee(f)}
                            className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            View / Print Receipt
                          </button>
                        ) : (
                          <div className="text-[11px] text-slate-400">Pending Manual Payment</div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Table for Fees */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Installment</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {childFees.map((f) => {
                      const dueState = getFeeDueStatus(f);
                      return (
                        <tr key={f.id}>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900">{f.title}</div>
                            {f.concessionAmount > 0 && (
                              <div className="text-xs text-emerald-700">
                                Concession Applied: -{formatCurrency(f.concessionAmount)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="font-semibold text-slate-800">{f.dueDate}</div>
                            {f.status === 'Pending' && (
                              <div className={dueState === 'Overdue' ? 'text-rose-600 font-semibold' : 'text-orange-600'}>
                                {getDaysDiffLabel(f.dueDate)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-bold text-slate-900">{formatCurrency(f.netAmount)}</td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                dueState === 'Paid'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : dueState === 'Overdue'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : dueState === 'Due Soon'
                                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {dueState === 'Paid' && <CheckCircle2 className="w-3 h-3" />}
                              {dueState}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {f.status === 'Paid' ? (
                              <button
                                onClick={() => setReceiptFee(f)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                                View / Print Receipt
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">Pending Manual Payment</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'notices' && (
          <div className="space-y-3">
            {childNotices.map((n) => (
              <div key={n.id} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1.5 shadow-xs">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 font-semibold">{n.type}</span>
                  <span className="text-slate-400">{n.date}</span>
                </div>
                <h3 className="font-bold text-slate-900">{n.title}</h3>
                <p className="text-sm text-slate-600">{n.message}</p>
              </div>
            ))}
          </div>
        )}
        </main>
      </div>

      {receiptFee && (
        <ReceiptModal fee={receiptFee} student={activeChild} batch={batch} onClose={() => setReceiptFee(null)} />
      )}

      {/* Student Profile Details Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-sky-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-orange-500 text-white font-bold text-base flex items-center justify-center shrink-0">
                  {activeChild.fullName
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div>
                  <h3 className="font-bold text-base leading-tight">{activeChild.fullName}</h3>
                  <div className="text-xs text-sky-100 mt-0.5 font-mono">{activeChild.admissionNo}</div>
                </div>
              </div>
              <button
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-lg text-sky-100 hover:text-white hover:bg-sky-700 cursor-pointer"
                aria-label="Close profile"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Father / Guardian</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{activeChild.fatherName}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Board</div>
                  <div className="mt-1"><BoardBadge board={activeChild.board} /></div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Class &amp; School Level</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {activeChild.grade}
                    {getSchoolLevelForGrade(activeChild.grade) ? ` (${getSchoolLevelForGrade(activeChild.grade)})` : ''}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Assigned Batch</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{batch?.name || activeChild.grade}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">School Name</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{activeChild.schoolName}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Joining Date</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{activeChild.joiningDate}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Primary Phone</div>
                  <div className="font-mono font-semibold text-sky-700 mt-0.5">{activeChild.primaryPhone}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-400 font-semibold uppercase">Secondary Phone</div>
                  <div className="font-mono font-semibold text-slate-800 mt-0.5">
                    {activeChild.secondaryPhone || '—'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
                <div className="text-[11px] text-sky-800 font-semibold uppercase mb-2">Enrolled Subjects</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeChild.subjects.map((sub) => (
                    <span
                      key={sub}
                      className="px-2.5 py-1 rounded-full bg-white border border-sky-200 text-sky-800 text-xs font-semibold"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>

              {activeChild.concessionAmount > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                  Monthly Discount / Concession: <strong>{formatCurrency(activeChild.concessionAmount)}</strong>
                </div>
              )}

              {activeChild.notes && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  <strong className="text-slate-800">Academy Note:</strong> {activeChild.notes}
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setProfileOpen(false)}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
