import { useMemo, useState } from 'react';
import { Fingerprint, LogIn, LogOut, Search, ShieldAlert, X } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { AttendanceMethod } from '../../types';
import { getTodayISO } from '../../utils';
import { BoardBadge } from '../BoardBadge';

export function AttendanceTab() {
  const { students, batches, attendance, toggleAttendanceCheck } = useAcademy();
  const [regInput, setRegInput] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [method, setMethod] = useState<AttendanceMethod>('Biometric Scan');
  const [feedback, setFeedback] = useState('');

  const todayISO = getTodayISO();
  const todayLogs = attendance.filter((a) => a.date === todayISO);

  const query = regInput.trim().toLowerCase();
  const matchingSuggestions = useMemo(() => {
    if (!query) return [];
    return students
      .filter(
        (s) =>
          s.admissionNo.toLowerCase().includes(query) ||
          s.fullName.toLowerCase().includes(query) ||
          s.primaryPhone.includes(query)
      )
      .slice(0, 6);
  }, [students, query]);

  const selectedStudent = useMemo(() => {
    if (selectedStudentId) {
      const byId = students.find((s) => s.id === selectedStudentId);
      if (byId) return byId;
    }
    if (!query) return null;
    const exactMatch = students.find(
      (s) =>
        s.admissionNo.toLowerCase() === query ||
        (/^\d+$/.test(query) && s.admissionNo.toLowerCase().endsWith(`-${query.padStart(3, '0')}`))
    );
    if (exactMatch) return exactMatch;
    if (matchingSuggestions.length === 1) return matchingSuggestions[0];
    return null;
  }, [students, selectedStudentId, query, matchingSuggestions]);

  const handleKioskAction = (action: 'check-in' | 'check-out') => {
    if (!selectedStudent) return;
    toggleAttendanceCheck(selectedStudent.id, action, method);
    setFeedback(
      `${selectedStudent.fullName} (${selectedStudent.admissionNo}) ${
        action === 'check-in' ? 'Checked In (Login)' : 'Checked Out (Logout)'
      } via ${method}!`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Biometric Login &amp; Logout (Attendance Kiosk)</h2>
        <p className="text-sm text-slate-500">
          Record student arrival (Check-In) and departure (Check-Out) via Biometric Scan or Admin Manual.
        </p>
      </div>

      {/* Kiosk Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs grid md:grid-cols-2 gap-6 items-center">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sky-700 font-semibold text-sm">
            <Fingerprint className="w-5 h-5" />
            Academy Gate Kiosk Terminal ({todayISO})
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Enter Student Register No. (or Name / Phone)
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={regInput}
                onChange={(e) => {
                  setRegInput(e.target.value);
                  setSelectedStudentId('');
                  setFeedback('');
                }}
                placeholder="e.g. SA-2026-002 or 002"
                className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-300 text-sm font-medium outline-none focus:border-sky-500 font-mono"
              />
              {regInput && (
                <button
                  type="button"
                  onClick={() => {
                    setRegInput('');
                    setSelectedStudentId('');
                    setFeedback('');
                  }}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear register number"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {selectedStudent ? (
              <div className="mt-2 px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-center justify-between">
                <span>
                  Matched: <strong>{selectedStudent.fullName}</strong> ({selectedStudent.admissionNo})
                </span>
                <BoardBadge board={selectedStudent.board} />
              </div>
            ) : query ? (
              matchingSuggestions.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {matchingSuggestions.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => {
                        setSelectedStudentId(s.id);
                        setRegInput(s.admissionNo);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-100 text-xs font-medium text-slate-800 cursor-pointer border border-slate-200"
                    >
                      <span className="font-mono font-semibold text-sky-700">{s.admissionNo}</span> · {s.fullName}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">
                  No student found matching &ldquo;{regInput}&rdquo;
                </p>
              )
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Verification Method</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Biometric Scan', 'Admin Manual'] as AttendanceMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                    method === m
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m === 'Biometric Scan' && <Fingerprint className="w-3.5 h-3.5" />}
                  {m === 'Admin Manual' && <ShieldAlert className="w-3.5 h-3.5" />}
                  {m}
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              {feedback}
            </div>
          )}
        </div>

        <div className="bg-sky-700 text-white rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
            <Fingerprint className="w-9 h-9 text-orange-300" />
          </div>
          {selectedStudent ? (
            <div>
              <div className="text-lg font-bold">{selectedStudent.fullName}</div>
              <div className="text-xs text-sky-100 mt-0.5">
                {selectedStudent.admissionNo} · {batches.find((b) => b.id === selectedStudent.batchId)?.name}
              </div>
            </div>
          ) : (
            <div>
              <div className="text-base font-bold text-sky-100">Enter Register Number</div>
              <div className="text-xs text-sky-200 mt-0.5">Type e.g. SA-2026-002 or 002 on the left</div>
            </div>
          )}
          <div className="flex gap-3 w-full pt-2">
            <button
              type="button"
              disabled={!selectedStudent}
              onClick={() => handleKioskAction('check-in')}
              className={`flex-1 py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-1.5 transition ${
                selectedStudent
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer'
                  : 'bg-sky-800/60 text-sky-300 cursor-not-allowed'
              }`}
            >
              <LogIn className="w-4 h-4" />
              Check In
            </button>
            <button
              type="button"
              disabled={!selectedStudent}
              onClick={() => handleKioskAction('check-out')}
              className={`flex-1 py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-1.5 transition ${
                selectedStudent
                  ? 'bg-orange-500 hover:bg-orange-600 text-white cursor-pointer'
                  : 'bg-sky-800/60 text-sky-300 cursor-not-allowed'
              }`}
            >
              <LogOut className="w-4 h-4" />
              Check Out
            </button>
          </div>
        </div>
      </div>

      {/* Daily Attendance Log */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
          <h3 className="font-bold text-slate-900 text-sm">Today&apos;s Student Check-In / Check-Out Status ({todayISO})</h3>
          <span className="text-xs text-slate-500">{todayLogs.length} / {students.length} recorded today</span>
        </div>

        {/* Mobile Daily Attendance Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {students.map((s) => {
            const rec = todayLogs.find((r) => r.studentId === s.id);
            return (
              <div key={s.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 truncate">{s.fullName}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>{s.admissionNo}</span>
                      <BoardBadge board={s.board} />
                    </div>
                  </div>
                  {rec ? (
                    <span
                      className={`shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        rec.status === 'Checked In'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                      }`}
                    >
                      {rec.status}
                    </span>
                  ) : (
                    <span className="shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">
                      Not Checked In
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>In: <strong className="font-mono text-slate-800">{rec?.checkInTime || '—'}</strong></span>
                  <span>Out: <strong className="font-mono text-slate-800">{rec?.checkOutTime || '—'}</strong></span>
                  <span className="text-[11px] text-slate-500">{rec?.method || '—'}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => toggleAttendanceCheck(s.id, 'check-in', 'Admin Manual')}
                    className="py-1.5 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                  >
                    Mark In
                  </button>
                  <button
                    onClick={() => toggleAttendanceCheck(s.id, 'check-out', 'Admin Manual')}
                    className="py-1.5 px-3 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold cursor-pointer"
                  >
                    Mark Out
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Daily Attendance Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Board</th>
                <th className="px-4 py-3">Check-In (Login)</th>
                <th className="px-4 py-3">Check-Out (Logout)</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Quick Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => {
                const rec = todayLogs.find((r) => r.studentId === s.id);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {s.fullName}
                      <div className="text-xs font-normal text-slate-500">{s.admissionNo}</div>
                    </td>
                    <td className="px-4 py-3"><BoardBadge board={s.board} /></td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{rec?.checkInTime || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{rec?.checkOutTime || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{rec?.method || '—'}</td>
                    <td className="px-4 py-3">
                      {rec ? (
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            rec.status === 'Checked In'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-sky-50 text-sky-700 border border-sky-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
                          Not Checked In
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        onClick={() => toggleAttendanceCheck(s.id, 'check-in', 'Admin Manual')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                      >
                        In
                      </button>
                      <button
                        onClick={() => toggleAttendanceCheck(s.id, 'check-out', 'Admin Manual')}
                        className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold cursor-pointer"
                      >
                        Out
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
