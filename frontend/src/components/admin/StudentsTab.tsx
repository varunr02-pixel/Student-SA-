import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Edit3, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { BOARD_SUBJECT_PRESETS } from '../../data/seedData';
import { BoardType, Student } from '../../types';
import { BoardBadge } from '../BoardBadge';
import {
  ALL_GRADES,
  SCHOOL_LEVEL_CLASSES,
  SchoolLevel,
  formatCurrency,
  getFeeDueStatus,
  getSchoolLevelForGrade,
  getTodayISO,
} from '../../utils';

const GRADES = ['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

interface StudentsTabProps {
  onOpenStudent: (studentId: string) => void;
}

export function StudentsTab({ onOpenStudent }: StudentsTabProps) {
  const { students, batches, fees, addStudent, updateStudent, deleteStudent } = useAcademy();
  const [search, setSearch] = useState('');
  const [boardFilter, setBoardFilter] = useState<'ALL' | BoardType>('ALL');
  const [levelFilter, setLevelFilter] = useState<'ALL' | SchoolLevel>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [admissionNo, setAdmissionNo] = useState('');
  const [board, setBoard] = useState<BoardType>('CBSE');
  const [grade, setGrade] = useState('Class 10');
  const [batchId, setBatchId] = useState('batch-cbse-10');
  const [schoolName, setSchoolName] = useState('');
  const [joiningDate, setJoiningDate] = useState(getTodayISO);
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [concessionAmount, setConcessionAmount] = useState('0');
  const [subjects, setSubjects] = useState<string[]>(BOARD_SUBJECT_PRESETS.CBSE);
  const [customSubject, setCustomSubject] = useState('');
  const [biometricPin, setBiometricPin] = useState('1004');
  const [portalPin, setPortalPin] = useState('1234');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchBoard = boardFilter === 'ALL' || s.board === boardFilter;
      const studentLevel = getSchoolLevelForGrade(s.grade);
      const matchLevel = levelFilter === 'ALL' || studentLevel === levelFilter;
      const matchClass = classFilter === 'ALL' || s.grade === classFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.primaryPhone.includes(q) ||
        s.admissionNo.toLowerCase().includes(q);
      return matchBoard && matchLevel && matchClass && matchSearch;
    });
  }, [students, boardFilter, levelFilter, classFilter, search]);

  const cleanPhone = primaryPhone.replace(/\D/g, '');
  const duplicateSiblings = useMemo(() => {
    if (cleanPhone.length < 10) return [];
    return students.filter(
      (s) =>
        s.id !== editing?.id &&
        (s.primaryPhone.replace(/\D/g, '') === cleanPhone ||
          (s.secondaryPhone && s.secondaryPhone.replace(/\D/g, '') === cleanPhone))
    );
  }, [students, cleanPhone, editing]);

  const openAddModal = () => {
    setEditing(null);
    setFullName('');
    setFatherName('');
    setAdmissionNo(`SA-2026-${String(students.length + 1).padStart(3, '0')}`);
    setBoard('CBSE');
    setGrade('Class 10');
    const defaultBatch = batches.find((b) => b.board === 'CBSE') || batches[0];
    setBatchId(defaultBatch?.id || '');
    setSchoolName('');
    setJoiningDate(getTodayISO());
    setPrimaryPhone('');
    setSecondaryPhone('');
    setConcessionAmount('0');
    setSubjects(defaultBatch?.subjects || BOARD_SUBJECT_PRESETS.CBSE);
    setBiometricPin(String(1000 + students.length + 1));
    setPortalPin('1234');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (s: Student) => {
    setEditing(s);
    setFullName(s.fullName);
    setFatherName(s.fatherName);
    setAdmissionNo(s.admissionNo);
    setBoard(s.board);
    setGrade(s.grade);
    setBatchId(s.batchId);
    setSchoolName(s.schoolName);
    setJoiningDate(s.joiningDate);
    setPrimaryPhone(s.primaryPhone);
    setSecondaryPhone(s.secondaryPhone || '');
    setConcessionAmount(String(s.concessionAmount));
    setSubjects(s.subjects);
    setBiometricPin(s.biometricPin);
    setPortalPin(s.portalPin);
    setNotes(s.notes || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleBoardChange = (newBoard: BoardType) => {
    setBoard(newBoard);
    const matchingBatch = batches.find((b) => b.board === newBoard);
    if (matchingBatch) {
      setBatchId(matchingBatch.id);
      setGrade(matchingBatch.grade);
      setSubjects(matchingBatch.subjects);
    } else {
      setSubjects(BOARD_SUBJECT_PRESETS[newBoard]);
    }
  };

  const toggleSubject = (sub: string) => {
    setSubjects((prev) => (prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]));
  };

  const handleAddCustomSubject = () => {
    const trimmed = customSubject.trim();
    if (trimmed && !subjects.includes(trimmed)) {
      setSubjects((prev) => [...prev, trimmed]);
      setCustomSubject('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!fullName.trim() || !fatherName.trim()) {
      setFormError('Student Name and Father / Guardian Name are required.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setFormError('Primary Parent Phone Number must be exactly 10 digits (used for portal login).');
      return;
    }
    if (subjects.length === 0) {
      setFormError('Select at least one subject.');
      return;
    }

    const payload = {
      admissionNo: admissionNo.trim(),
      fullName: fullName.trim(),
      fatherName: fatherName.trim(),
      board,
      grade,
      batchId,
      schoolName: schoolName.trim() || 'Not specified',
      joiningDate,
      primaryPhone: cleanPhone,
      secondaryPhone: secondaryPhone.replace(/\D/g, '') || undefined,
      concessionAmount: Math.max(0, Number(concessionAmount) || 0),
      subjects,
      biometricPin: biometricPin.trim() || '1000',
      biometricEnrolled: editing ? editing.biometricEnrolled : true,
      portalPin: portalPin.trim() || '1234',
      notes: notes.trim(),
    };

    if (editing) {
      updateStudent(editing.id, payload);
      setModalOpen(false);
    } else {
      const created = addStudent(payload);
      setModalOpen(false);
      onOpenStudent(created.id);
    }
  };

  const sortedBatches = useMemo(() => {
    const matching = batches.filter((b) => b.board === board);
    const others = batches.filter((b) => b.board !== board);
    return [...matching, ...others];
  }, [batches, board]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">Students &amp; Admissions</h2>
        <button
          onClick={openAddModal}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Student
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, father name, admission no, or phone..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:border-sky-500 outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
          {/* Board Dropdown */}
          <select
            value={boardFilter}
            onChange={(e) => {
              setBoardFilter(e.target.value as 'ALL' | BoardType);
              setLevelFilter('ALL');
              setClassFilter('ALL');
            }}
            aria-label="Filter by Board"
            className="h-10 px-3 rounded-xl border border-sky-300 bg-sky-50/50 text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="ALL">Board: All Boards</option>
            <option value="State">State Board</option>
            <option value="CBSE">CBSE Board</option>
            <option value="ICSE">ICSE Board</option>
          </select>

          {/* School Level Dropdown */}
          <select
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value as 'ALL' | SchoolLevel);
              setClassFilter('ALL');
            }}
            aria-label="Filter by School Level"
            className="h-10 px-3 rounded-xl border border-orange-300 bg-orange-50/50 text-xs font-semibold text-slate-800 outline-none focus:border-orange-500 cursor-pointer"
          >
            <option value="ALL">Level: All (1 to 10)</option>
            <option value="Lower Primary">Lower Primary (1 to 4)</option>
            <option value="Upper Primary">Upper Primary (5 to 7)</option>
            <option value="High School">High School (8 to 10)</option>
          </select>

          {/* Class Dropdown */}
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter by Class"
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="ALL">Class: All</option>
            {(levelFilter === 'ALL' ? ALL_GRADES : SCHOOL_LEVEL_CLASSES[levelFilter]).map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Students List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredStudents.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No students match the selected filters.
            </div>
          ) : (
            filteredStudents.map((s) => {
              const batch = batches.find((b) => b.id === s.batchId);
              const siblingCount = students.filter(
                (other) => other.primaryPhone === s.primaryPhone && other.active
              ).length;
              const studentPendingFees = fees.filter((f) => f.studentId === s.id && f.status === 'Pending');
              const hasOverdue = studentPendingFees.some((f) => getFeeDueStatus(f) === 'Overdue');
              return (
                <div
                  key={s.id}
                  onClick={() => onOpenStudent(s.id)}
                  className="p-4 space-y-3 hover:bg-sky-50/50 cursor-pointer transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{s.fullName}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {s.admissionNo} · {s.schoolName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        Guardian: {s.fatherName}
                      </div>
                    </div>
                    {studentPendingFees.length > 0 ? (
                      <span
                        className={`shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          hasOverdue
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-orange-50 text-orange-700 border-orange-200'
                        }`}
                      >
                        {studentPendingFees.length} Due ({formatCurrency(studentPendingFees.reduce((a, b) => a + b.netAmount, 0))})
                      </span>
                    ) : (
                      <span className="shrink-0 inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        All Paid
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <BoardBadge board={s.board} />
                    <span className="text-xs font-semibold text-slate-700">{s.grade}</span>
                    {getSchoolLevelForGrade(s.grade) && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                        {getSchoolLevelForGrade(s.grade)}
                      </span>
                    )}
                    {batch?.name && (
                      <span className="text-xs text-slate-500 truncate">{batch.name}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                    <span className="font-mono font-semibold text-slate-700">{s.primaryPhone}</span>
                    {siblingCount > 1 && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full font-medium">
                        <Users className="w-3 h-3" />
                        {siblingCount} Siblings Linked
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(s);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenStudent(s.id);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Open
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(s);
                      }}
                      title={`Delete ${s.fullName}`}
                      className="inline-flex items-center justify-center p-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      aria-label={`Delete ${s.fullName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Father / Guardian</th>
                <th className="px-4 py-3 font-semibold">Board &amp; Batch</th>
                <th className="px-4 py-3 font-semibold">Parent Login Phone</th>
                <th className="px-4 py-3 font-semibold">Fee Status</th>
                <th className="px-4 py-3 font-semibold text-center">Edit</th>
                <th className="px-4 py-3 font-semibold text-center">Open</th>
                <th className="px-4 py-3 font-semibold text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((s) => {
                const batch = batches.find((b) => b.id === s.batchId);
                const siblingCount = students.filter(
                  (other) => other.primaryPhone === s.primaryPhone && other.active
                ).length;
                const studentPendingFees = fees.filter((f) => f.studentId === s.id && f.status === 'Pending');
                const hasOverdue = studentPendingFees.some((f) => getFeeDueStatus(f) === 'Overdue');
                return (
                  <tr
                    key={s.id}
                    onClick={() => onOpenStudent(s.id)}
                    className="hover:bg-sky-50/60 cursor-pointer transition"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{s.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {s.admissionNo} · {s.schoolName}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{s.fatherName}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <BoardBadge board={s.board} />
                        <span className="text-xs font-semibold text-slate-700">{s.grade}</span>
                        {getSchoolLevelForGrade(s.grade) && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                            {getSchoolLevelForGrade(s.grade)}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{batch?.name}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-slate-800">{s.primaryPhone}</div>
                      {siblingCount > 1 && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full mt-1 font-medium">
                          <Users className="w-3 h-3" />
                          {siblingCount} Sibling Cards Linked
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {studentPendingFees.length > 0 ? (
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            hasOverdue
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-orange-50 text-orange-700 border-orange-200'
                          }`}
                        >
                          {studentPendingFees.length} Due ({formatCurrency(studentPendingFees.reduce((a, b) => a + b.netAmount, 0))})
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          All Paid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(s);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenStudent(s.id);
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Open
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(s);
                        }}
                        title={`Delete ${s.fullName}`}
                        className="inline-flex items-center justify-center p-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        aria-label={`Delete ${s.fullName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Student Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 bg-rose-50 flex items-center justify-between">
              <h3 className="font-bold text-rose-900 text-sm flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-600" />
                Delete Student &amp; All Records
              </h3>
              <button onClick={() => setDeleteTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-sm text-slate-700 space-y-2">
              <p>
                Are you sure you want to permanently delete <strong>{deleteTarget.fullName}</strong> ({deleteTarget.admissionNo})?
              </p>
              <p className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-200">
                This will remove the student profile along with all their fees, receipts, weekly reports, biometric logs, and audit entries.
              </p>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteStudent(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Delete Student &amp; Records
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90dvh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {editing ? `Edit Student — ${editing.fullName}` : 'Add New Student'}
                </h3>
                <p className="text-xs text-slate-500">
                  Student &amp; Parent login is automatically enabled using the Primary Phone Number.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Rao"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Father / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="e.g. Srinivas Rao"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none"
                  />
                </div>

                {/* BOARD DROPDOWN */}
                <div>
                  <label className="block text-xs font-semibold text-sky-700 mb-1">
                    Board (State / CBSE / ICSE) *
                  </label>
                  <select
                    value={board}
                    onChange={(e) => handleBoardChange(e.target.value as BoardType)}
                    className="w-full px-3 py-2 rounded-xl border-2 border-sky-300 bg-sky-50/40 font-semibold text-slate-900 focus:border-sky-600 outline-none cursor-pointer"
                  >
                    <option value="State">State Board</option>
                    <option value="CBSE">CBSE Board</option>
                    <option value="ICSE">ICSE Board</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class / Grade</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none"
                  >
                    <optgroup label="Lower Primary (1 to 4)">
                      {SCHOOL_LEVEL_CLASSES['Lower Primary'].map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Upper Primary (5 to 7)">
                      {SCHOOL_LEVEL_CLASSES['Upper Primary'].map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </optgroup>
                    <optgroup label="High School (8 to 10)">
                      {SCHOOL_LEVEL_CLASSES['High School'].map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Batch</label>
                  <select
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none"
                  >
                    {sortedBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.board})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admission No</label>
                  <input
                    type="text"
                    value={admissionNo}
                    onChange={(e) => setAdmissionNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">School Name</label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="e.g. Delhi Public School"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={joiningDate}
                    onChange={(e) => setJoiningDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none"
                  />
                </div>

                {/* PHONE LOGIN FIELDS */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primary Parent Phone (Login ID) *
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={primaryPhone}
                    onChange={(e) => setPrimaryPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Secondary Parent Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={secondaryPhone}
                    onChange={(e) => setSecondaryPhone(e.target.value)}
                    placeholder="Second parent number"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Monthly Discount / Concession (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={concessionAmount}
                    onChange={(e) => setConcessionAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-sky-500 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Portal PIN</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={portalPin}
                      onChange={(e) => setPortalPin(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Biometric PIN</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={biometricPin}
                      onChange={(e) => setBiometricPin(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Duplicate Phone Sibling Warning */}
              {duplicateSiblings.length > 0 && (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Sibling Detection:</strong> Phone <span className="font-mono">{cleanPhone}</span> is already
                    linked to <strong>{duplicateSiblings.map((d) => d.fullName).join(', ')}</strong>. Saving will
                    automatically show multiple <strong>Child Cards</strong> when this parent logs in!
                  </div>
                </div>
              )}

              {/* Subjects */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Enrolled Subjects ({board} presets loaded — click to toggle)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {Array.from(new Set([...BOARD_SUBJECT_PRESETS[board], ...subjects])).map((sub) => {
                    const active = subjects.includes(sub);
                    return (
                      <button
                        type="button"
                        key={sub}
                        onClick={() => toggleSubject(sub)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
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
                    onClick={handleAddCustomSubject}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional remarks..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm cursor-pointer"
                >
                  {editing ? 'Save Changes' : 'Save Student & Enable Login'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
