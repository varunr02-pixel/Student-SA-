import React, { useState } from 'react';
import { Calendar, Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { BOARD_SUBJECT_PRESETS } from '../../data/seedData';
import { Batch, BoardType, DayOfWeek, TimetableSlot } from '../../types';
import { BoardBadge } from '../BoardBadge';
import { ALL_GRADES } from '../../utils';

const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const GRADES = ALL_GRADES;

export function TimetableTab() {
  const {
    batches,
    students,
    timetable,
    addTimetableSlot,
    updateTimetableSlot,
    deleteTimetableSlot,
    addBatch,
    updateBatch,
    deleteBatch,
  } = useAcademy();
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id || '');
  const [day, setDay] = useState<DayOfWeek>('Fri');
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('18:00');
  const [subject, setSubject] = useState('Mathematics');
  const [faculty, setFaculty] = useState('Mr. Raghavendra');

  // Add / Edit Batch modal state
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [batchName, setBatchName] = useState('');
  const [batchBoard, setBatchBoard] = useState<BoardType>('CBSE');
  const [batchGrade, setBatchGrade] = useState('Class 10');
  const [batchSubjects, setBatchSubjects] = useState<string[]>(BOARD_SUBJECT_PRESETS.CBSE);
  const [customSubject, setCustomSubject] = useState('');
  const [batchError, setBatchError] = useState('');

  const selectedBatch = batches.find((b) => b.id === selectedBatchId) || batches[0];
  const activeBatchId = selectedBatch?.id || '';
  const batchSlots = timetable.filter((t) => !t.studentId && t.batchId === activeBatchId);
  const batchStudentCount = students.filter((s) => s.batchId === activeBatchId && s.active).length;

  const openAddBatchModal = () => {
    setEditingBatch(null);
    setBatchName('');
    setBatchBoard('CBSE');
    setBatchGrade('Class 8');
    setBatchSubjects(BOARD_SUBJECT_PRESETS.CBSE);
    setCustomSubject('');
    setBatchError('');
    setBatchModalOpen(true);
  };

  const openEditBatchModal = (b: Batch) => {
    setEditingBatch(b);
    setBatchName(b.name);
    setBatchBoard(b.board);
    setBatchGrade(b.grade);
    setBatchSubjects(b.subjects);
    setCustomSubject('');
    setBatchError('');
    setBatchModalOpen(true);
  };

  const handleSaveBatch = (e: React.FormEvent) => {
    e.preventDefault();
    setBatchError('');
    if (!batchName.trim()) {
      setBatchError('Batch name is required.');
      return;
    }
    if (batchSubjects.length === 0) {
      setBatchError('Select or add at least one subject.');
      return;
    }
    const payload = {
      name: batchName.trim(),
      board: batchBoard,
      grade: batchGrade.trim() || 'Class 10',
      defaultFee: editingBatch?.defaultFee ?? 0,
      subjects: batchSubjects,
    };
    if (editingBatch) {
      updateBatch(editingBatch.id, payload);
    } else {
      const created = addBatch(payload);
      setSelectedBatchId(created.id);
      setSubject(created.subjects[0] || 'Mathematics');
    }
    setBatchModalOpen(false);
  };

  const handleDeleteSelectedBatch = () => {
    if (!selectedBatch) return;
    setBatchError('');
    const res = deleteBatch(selectedBatch.id);
    if (!res.ok) {
      setBatchError(res.error || 'Cannot delete batch.');
      return;
    }
    const remaining = batches.filter((b) => b.id !== selectedBatch.id);
    if (remaining[0]) {
      setSelectedBatchId(remaining[0].id);
      setSubject(remaining[0].subjects[0] || 'Mathematics');
    }
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatchId) return;
    addTimetableSlot({
      batchId: activeBatchId,
      day,
      startTime,
      endTime,
      subject,
      faculty: faculty.trim() || 'Faculty',
      status: 'Scheduled',
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Timetable Manager (Batch Bulk Apply)</h2>
        <p className="text-sm text-slate-500">
          Changes made to a batch timetable immediately apply to all {batchStudentCount} student(s) in that batch.
        </p>
      </div>

      {/* Batch Picker & Customize Actions */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {batches.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  setSelectedBatchId(b.id);
                  setSubject(b.subjects[0] || 'Mathematics');
                  setBatchError('');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-2 ${
                  activeBatchId === b.id
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{b.name}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={openAddBatchModal}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-dashed border-orange-400 bg-orange-50 hover:bg-orange-100 text-orange-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Custom Batch
            </button>
          </div>

          {selectedBatch && (
            <div className="flex items-center gap-2">
              <BoardBadge board={selectedBatch.board} />
              <button
                type="button"
                onClick={() => openEditBatchModal(selectedBatch)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                title="Customize selected batch"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Batch
              </button>
              {batches.length > 1 && (
                <button
                  type="button"
                  onClick={handleDeleteSelectedBatch}
                  className="inline-flex items-center justify-center p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                  title="Delete selected batch"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
        {batchError && !batchModalOpen && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {batchError}
          </div>
        )}
      </div>

      {/* Add Slot Form */}
      <form
        onSubmit={handleAddSlot}
        className="bg-white p-5 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end shadow-xs"
      >
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Day</label>
          <select
            value={day}
            onChange={(e) => setDay(e.target.value as DayOfWeek)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none bg-white focus:border-sky-500"
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Start Time</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"
          />
        </div>
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">End Time</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"
          />
        </div>
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Subject</label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none bg-white focus:border-sky-500"
          >
            {(selectedBatch?.subjects || ['Mathematics', 'Science']).map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
            <option value="Weekly Mock Test">Weekly Mock Test</option>
          </select>
        </div>
        <div className="min-w-0 sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Faculty</label>
          <input
            type="text"
            value={faculty}
            onChange={(e) => setFaculty(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-sky-500"
          />
        </div>
        <button
          type="submit"
          className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Add Class
        </button>
      </form>

      {/* Weekly Grid */}
      <div className="grid md:grid-cols-3 gap-4">
        {DAYS.map((d) => {
          const daySlots = batchSlots
            .filter((s) => s.day === d)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div key={d} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  {d}
                </span>
                <span className="text-xs text-slate-500">{daySlots.length} class(es)</span>
              </div>
              <div className="p-3 space-y-2.5">
                {daySlots.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">No classes scheduled</p>
                ) : (
                  daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                        slot.status === 'Cancelled'
                          ? 'bg-rose-50/70 border-rose-200'
                          : slot.status === 'Rescheduled'
                          ? 'bg-orange-50/70 border-orange-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 text-sm">{slot.subject}</span>
                        <button
                          onClick={() => deleteTimetableSlot(slot.id)}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Delete slot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="font-mono text-sky-700 font-semibold">
                        {slot.startTime} – {slot.endTime}
                      </div>
                      <div className="text-slate-600">{slot.faculty}</div>
                      <div className="pt-1 flex items-center gap-1.5">
                        <select
                          value={slot.status}
                          onChange={(e) =>
                            updateTimetableSlot(slot.id, {
                              status: e.target.value as TimetableSlot['status'],
                              note:
                                e.target.value === 'Rescheduled'
                                  ? 'Class timing updated by Admin'
                                  : e.target.value === 'Cancelled'
                                  ? 'Cancelled for this week'
                                  : undefined,
                            })
                          }
                          className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold outline-none"
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="Rescheduled">Rescheduled</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Custom Batch Modal */}
      {batchModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveBatch}
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200"
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">
                {editingBatch ? `Customize Batch — ${editingBatch.name}` : 'Add Custom Batch'}
              </h3>
              <button type="button" onClick={() => setBatchModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Name *</label>
                <input
                  type="text"
                  required
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g. CBSE Class 8 — Evening / Custom Batch"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sky-700 mb-1">Board *</label>
                  <select
                    value={batchBoard}
                    onChange={(e) => {
                      const nb = e.target.value as BoardType;
                      setBatchBoard(nb);
                      if (!editingBatch) setBatchSubjects(BOARD_SUBJECT_PRESETS[nb]);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold outline-none"
                  >
                    <option value="State">State</option>
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class / Grade</label>
                  <select
                    value={batchGrade}
                    onChange={(e) => setBatchGrade(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs outline-none"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subjects in this Batch</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {Array.from(new Set([...BOARD_SUBJECT_PRESETS[batchBoard], ...batchSubjects])).map((sub) => {
                    const active = batchSubjects.includes(sub);
                    return (
                      <button
                        type="button"
                        key={sub}
                        onClick={() =>
                          setBatchSubjects((prev) =>
                            prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]
                          )
                        }
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                          active ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {sub}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="Add custom subject..."
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const t = customSubject.trim();
                      if (t && !batchSubjects.includes(t)) {
                        setBatchSubjects((prev) => [...prev, t]);
                        setCustomSubject('');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {batchError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {batchError}
                </div>
              )}
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                {editingBatch ? 'Save Batch Changes' : 'Create Batch'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
