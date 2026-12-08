import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, FileText, Save, Send } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { SubjectReportEntry } from '../../types';
import { BoardBadge } from '../BoardBadge';

const WEEKS = [
  { label: 'Week 49 (Dec 01 – Dec 07, 2026)', start: '2026-12-01', end: '2026-12-07' },
  { label: 'Week 48 (Nov 24 – Nov 30, 2026)', start: '2026-11-24', end: '2026-11-30' },
];

export function ReportsTab() {
  const { students, batches, reports, upsertWeeklyReport, toggleReportPublish, bulkPublishReportsForBatch } =
    useAcademy();
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id || '');
  const [weekIdx, setWeekIdx] = useState(0);
  const batchStudents = students.filter((s) => s.batchId === selectedBatchId);
  const [selectedStudentId, setSelectedStudentId] = useState(batchStudents[0]?.id || students[0]?.id || '');
  const [entries, setEntries] = useState<SubjectReportEntry[]>([]);
  const [savedMsg, setSavedMsg] = useState('');

  const activeWeek = WEEKS[weekIdx];
  const student = students.find((s) => s.id === selectedStudentId) || batchStudents[0];
  const existingReport = student
    ? reports.find((r) => r.studentId === student.id && r.weekLabel === activeWeek.label)
    : undefined;

  useEffect(() => {
    if (batchStudents.length > 0 && !batchStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(batchStudents[0].id);
    }
  }, [selectedBatchId, batchStudents, selectedStudentId]);

  useEffect(() => {
    if (!student) return;
    if (existingReport) {
      setEntries(existingReport.entries);
    } else {
      setEntries(
        student.subjects.map((sub) => ({
          subject: sub,
          marks: 40,
          maxMarks: 50,
          classesAttended: 5,
          totalClasses: 5,
          homeworkStatus: 'Completed',
          remarks: 'Consistent progress.',
        }))
      );
    }
    setSavedMsg('');
  }, [student?.id, activeWeek.label, existingReport?.id]);

  const updateEntry = (index: number, patch: Partial<SubjectReportEntry>) => {
    setEntries((prev) => prev.map((e, i) => (i === index ? { ...e, ...patch } : e)));
  };

  const handleSave = (publishStatus: 'Draft' | 'Published') => {
    if (!student) return;
    upsertWeeklyReport({
      id: existingReport?.id,
      studentId: student.id,
      weekLabel: activeWeek.label,
      weekStart: activeWeek.start,
      weekEnd: activeWeek.end,
      status: publishStatus,
      entries,
    });
    setSavedMsg(
      publishStatus === 'Published'
        ? `Published weekly report for ${student.fullName} — now visible in their portal!`
        : `Saved draft for ${student.fullName}.`
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Subject-Wise Weekly Reports</h2>
          <p className="text-sm text-slate-500">
            Enter marks, attendance, homework, and remarks for every subject. Only Published reports show in the Student Portal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            bulkPublishReportsForBatch(selectedBatchId, activeWeek.label);
            setSavedMsg(`Published all saved reports in this batch for ${activeWeek.label}.`);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          Bulk Publish Batch Reports
        </button>
      </div>

      {/* Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 grid sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">1. Select Batch</label>
          <select
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium outline-none"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">2. Select Week</label>
          <select
            value={weekIdx}
            onChange={(e) => setWeekIdx(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium outline-none"
          >
            {WEEKS.map((w, idx) => (
              <option key={w.label} value={idx}>
                {w.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">3. Select Student</label>
          <select
            value={student?.id || ''}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium outline-none"
          >
            {batchStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.admissionNo})
              </option>
            ))}
          </select>
        </div>
      </div>

      {student ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-sky-600" />
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  {student.fullName}
                  <BoardBadge board={student.board} />
                </div>
                <div className="text-xs text-slate-500">{activeWeek.label}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {existingReport ? (
                <button
                  type="button"
                  onClick={() => toggleReportPublish(existingReport.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    existingReport.status === 'Published'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-orange-50 text-orange-700 border-orange-200'
                  }`}
                >
                  Status: {existingReport.status} (click to toggle)
                </button>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                  Not Saved Yet
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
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
                {entries.map((entry, idx) => (
                  <tr key={entry.subject}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{entry.subject}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        max={entry.maxMarks}
                        value={entry.marks}
                        onChange={(e) => updateEntry(idx, { marks: Number(e.target.value) })}
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        value={entry.maxMarks}
                        onChange={(e) => updateEntry(idx, { maxMarks: Number(e.target.value) })}
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={entry.totalClasses}
                          value={entry.classesAttended}
                          onChange={(e) => updateEntry(idx, { classesAttended: Number(e.target.value) })}
                          className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"
                        />
                        <span className="text-slate-400">/</span>
                        <input
                          type="number"
                          min={1}
                          value={entry.totalClasses}
                          onChange={(e) => updateEntry(idx, { totalClasses: Number(e.target.value) })}
                          className="w-14 px-2 py-1.5 rounded-lg border border-slate-300 text-sm outline-none"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={entry.homeworkStatus}
                        onChange={(e) =>
                          updateEntry(idx, {
                            homeworkStatus: e.target.value as SubjectReportEntry['homeworkStatus'],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold outline-none"
                      >
                        <option value="Completed">Completed</option>
                        <option value="Partial">Partial</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={entry.remarks}
                        onChange={(e) => updateEntry(idx, { remarks: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs outline-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {savedMsg && (
            <div className="mx-5 mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {savedMsg}
            </div>
          )}

          <div className="p-5 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => handleSave('Draft')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSave('Published')}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              Publish to Student Portal
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
          No students assigned to this batch yet.
        </div>
      )}
    </div>
  );
}
