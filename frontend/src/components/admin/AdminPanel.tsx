import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Fingerprint,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { formatCurrency, getFeeDueStatus, getTodayISO } from '../../utils';
import { AttendanceTab } from './AttendanceTab';
import { BatchToolsTab } from './BatchToolsTab';
import { NoticesTab } from './NoticesTab';
import { StudentsTab } from './StudentsTab';
import { StudentWorkspace } from './StudentWorkspace';

type AdminTab = 'overview' | 'students' | 'attendance' | 'batch-tools' | 'notices';
type WorkspaceSubTab = 'payments' | 'reports' | 'biometric' | 'timetable' | 'profile';

const ADMIN_UI_KEY = 'samskruthi_admin_ui_v1';

function loadAdminUI(): { tab: AdminTab; selectedStudentId: string | null; workspaceInitialTab: WorkspaceSubTab } {
  try {
    localStorage.removeItem(ADMIN_UI_KEY);
    const raw = sessionStorage.getItem(ADMIN_UI_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { tab: 'overview', selectedStudentId: null, workspaceInitialTab: 'payments' };
}

export function AdminPanel() {
  const { students, attendance, reports, fees, notices, logout } = useAcademy();
  const initialUI = loadAdminUI();
  const [tab, setTab] = useState<AdminTab>(initialUI.tab);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(initialUI.selectedStudentId);
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<WorkspaceSubTab>(initialUI.workspaceInitialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        ADMIN_UI_KEY,
        JSON.stringify({ tab, selectedStudentId, workspaceInitialTab })
      );
    } catch {
      // ignore
    }
  }, [tab, selectedStudentId, workspaceInitialTab]);

  const todayCheckedIn = attendance.filter((a) => a.date === getTodayISO()).length;
  const collectedTotal = fees.filter((f) => f.status === 'Paid').reduce((acc, f) => acc + f.netAmount, 0);
  const pendingFees = fees.filter((f) => f.status === 'Pending');
  const overdueFees = pendingFees.filter((f) => getFeeDueStatus(f) === 'Overdue');

  const openStudentWorkspace = (
    studentId: string,
    initialTab: 'payments' | 'reports' | 'biometric' | 'timetable' | 'profile' = 'payments'
  ) => {
    setWorkspaceInitialTab(initialTab);
    setSelectedStudentId(studentId);
    setTab('students');
  };

  const navItems: { id: AdminTab; label: string; icon: typeof Users }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'attendance', label: 'Biometric Gate Kiosk', icon: Fingerprint },
    { id: 'batch-tools', label: 'Batch & Fee Tools', icon: Layers },
    { id: 'notices', label: 'Notices & Holidays', icon: Megaphone },
  ];

  const renderSidebarContent = (onNavigate?: () => void) => (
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
              Admin Panel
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
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'students') setSelectedStudentId(null);
                  onNavigate?.();
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  active ? 'bg-white text-sky-800 shadow-sm' : 'text-sky-100 hover:bg-sky-600/80'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-orange-500' : ''}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-sky-600">
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-white cursor-pointer shadow-xs"
        >
          <LogOut className="w-4 h-4" />
          Switch to Parent Login
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <header className="md:hidden bg-sky-50 border-b-2 border-sky-500 px-4 py-2.5 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Samskruthi Academy" className="h-9 w-auto object-contain" />
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500 text-white font-bold uppercase">
            Admin
          </span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="p-2 rounded-xl bg-white border border-sky-200 text-sky-700 cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-sky-700 text-white flex flex-col justify-between h-full z-10 shadow-2xl">
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex w-64 bg-sky-700 text-white flex-col justify-between shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-5 md:p-8 max-w-6xl w-full mx-auto min-w-0">
        {tab === 'overview' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-slate-900">Admin Overview — Samskruthi Academy</h1>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-xs font-semibold text-slate-500">Total Active Students</div>
                <div className="text-3xl font-bold text-slate-900 mt-1">{students.length}</div>
                <button
                  onClick={() => {
                    setSelectedStudentId(null);
                    setTab('students');
                  }}
                  className="text-xs text-sky-600 font-semibold mt-2 cursor-pointer"
                >
                  Open Students List →
                </button>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-xs font-semibold text-slate-500">Today&apos;s Biometric Activity</div>
                <div className="text-3xl font-bold text-emerald-700 mt-1">
                  {todayCheckedIn} / {students.length}
                </div>
                <button onClick={() => setTab('attendance')} className="text-xs text-sky-600 font-semibold mt-2 cursor-pointer">
                  Open Gate Kiosk →
                </button>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-xs font-semibold text-slate-500">Fees Collected</div>
                <div className="text-3xl font-bold text-slate-900 mt-1">{formatCurrency(collectedTotal)}</div>
                <div className="text-xs text-slate-500 mt-2">{pendingFees.length} installment(s) pending</div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="text-xs font-semibold text-slate-500">Published Weekly Reports</div>
                <div className="text-3xl font-bold text-orange-600 mt-1">
                  {reports.filter((r) => r.status === 'Published').length}
                </div>
                <div className="text-xs text-slate-500 mt-2">Managed inside each student</div>
              </div>
            </div>

            {overdueFees.length > 0 && (
              <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0" />
                  <div className="text-sm text-orange-950">
                    <strong>{overdueFees.length} overdue fee installment(s)</strong> pending manual confirmation.
                  </div>
                </div>
                <button
                  onClick={() => openStudentWorkspace(overdueFees[0].studentId, 'payments')}
                  className="px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Open Student Payment
                </button>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Quick Open Student Workspace</h3>
                  <button
                    onClick={() => {
                      setSelectedStudentId(null);
                      setTab('students');
                    }}
                    className="text-xs text-sky-600 font-semibold cursor-pointer"
                  >
                    View All →
                  </button>
                </div>
                <div className="space-y-2">
                  {students.slice(0, 4).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => openStudentWorkspace(s.id, 'payments')}
                      className="w-full p-3 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 flex items-center justify-between text-left cursor-pointer transition"
                    >
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{s.fullName}</div>
                        <div className="text-xs text-slate-500">
                          {s.board} · {s.admissionNo}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-sky-700">Payments &amp; Logs →</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Active Notices ({notices.length})</h3>
                  <button onClick={() => setTab('notices')} className="text-xs text-sky-600 font-semibold cursor-pointer">
                    Manage →
                  </button>
                </div>
                {notices.slice(0, 3).map((n) => (
                  <div key={n.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="font-bold text-slate-800">{n.title}</div>
                    <div className="text-slate-500 mt-0.5 line-clamp-1">{n.message}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'students' &&
          (selectedStudentId ? (
            <StudentWorkspace
              studentId={selectedStudentId}
              initialTab={workspaceInitialTab}
              onBack={() => setSelectedStudentId(null)}
            />
          ) : (
            <StudentsTab onOpenStudent={(id) => openStudentWorkspace(id, 'payments')} />
          ))}
        {tab === 'attendance' && <AttendanceTab />}
        {tab === 'batch-tools' && <BatchToolsTab />}
        {tab === 'notices' && <NoticesTab />}
      </main>
    </div>
  );
}
