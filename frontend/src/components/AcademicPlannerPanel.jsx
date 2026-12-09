import { BookOpen, CheckCircle2, Compass, Flag, Target, TrendingUp } from 'lucide-react';

export const PLANNER_STAGES = [
  { id: 'Initial Assessment', title: 'Initial Stage', subtitle: 'Joined & Baseline Check' },
  { id: 'Foundation Building', title: 'Foundation', subtitle: 'Core Concepts & Basics' },
  { id: 'Practice & Growth', title: 'Practice & Growth', subtitle: 'Regular Tests & Homework' },
  { id: 'Exam Ready', title: 'Exam Ready', subtitle: 'Revision & Mock Tests' },
];

export const SUBJECT_STAGE_OPTIONS = ['Not Started', 'Learning', 'Practicing', 'Mastered'];

export function buildDefaultPlanner(student, existingPlanner) {
  const subjects = student?.subjects || [];
  if (existingPlanner) {
    // Ensure any newly added student subjects appear in subjectPlans
    const bySub = new Map((existingPlanner.subjectPlans || []).map((sp) => [sp.subject, sp]));
    const mergedSubjects = subjects.map(
      (sub) =>
        bySub.get(sub) || {
          subject: sub,
          currentChapter: 'Unit 1 — Core Concepts',
          stage: 'Learning',
          progress: 25,
          nextTargetDate: '',
          note: '',
        }
    );
    return {
      ...existingPlanner,
      subjectPlans: mergedSubjects,
    };
  }

  return {
    studentId: student?.id || '',
    initialStageLabel: 'Needs Foundation',
    initialScore: 55,
    initialNote: 'Baseline assessment recorded upon joining Samskruthi Academy.',
    currentStage: 'Foundation Building',
    currentNote: 'Actively covering core topics and building weekly test confidence.',
    targetGoal: 'Build strong fundamentals & achieve 85%+ in upcoming exams',
    subjectPlans: subjects.map((sub) => ({
      subject: sub,
      currentChapter: 'Unit 1 — Core Concepts',
      stage: 'Learning',
      progress: 25,
      nextTargetDate: '',
      note: 'Foundation sessions in progress',
    })),
    updatedAt: '',
  };
}

export function AcademicPlannerPanel({ student, planner, reports = [], attendance = [] }) {
  const resolved = buildDefaultPlanner(student, planner);
  const currentStageIdx = Math.max(
    0,
    PLANNER_STAGES.findIndex((s) => s.id === resolved.currentStage)
  );

  const publishedReports = [...reports]
    .filter((r) => r.status === 'Published')
    .sort((a, b) => (b.weekEnd || '').localeCompare(a.weekEnd || ''));

  const latestReport = publishedReports[0] || null;
  let currentAvgPct = null;
  if (latestReport?.entries?.length) {
    const totalMarks = latestReport.entries.reduce((s, e) => s + (Number(e.marks) || 0), 0);
    const totalMax = latestReport.entries.reduce((s, e) => s + (Number(e.maxMarks) || 0), 0);
    if (totalMax > 0) {
      currentAvgPct = Math.round((totalMarks / totalMax) * 100);
    }
  }

  const initialScore = Number(resolved.initialScore) || 0;
  const growthDiff = currentAvgPct !== null ? currentAvgPct - initialScore : null;
  const presentDays = attendance.filter((a) => a.status !== 'Absent').length;

  const avgSubjectProgress = resolved.subjectPlans.length
    ? Math.round(
        resolved.subjectPlans.reduce((s, sp) => s + (Number(sp.progress) || 0), 0) /
          resolved.subjectPlans.length
      )
    : 0;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700">
              <Compass className="w-4 h-4 text-orange-500" />
              Student Academic Planner
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              Growth Journey: Initial Stage → Current Stage
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track {student.fullName}&apos;s progress from admission ({student.joiningDate}) to today.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold">
              <Target className="w-3.5 h-3.5 text-orange-500" />
              {resolved.currentStage}
            </span>
          </div>
        </div>

        {/* 1. 4-Stage Milestone Journey Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PLANNER_STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIdx;
            const isCurrent = idx === currentStageIdx;
            return (
              <div
                key={stage.id}
                className={`p-3.5 rounded-xl border transition ${
                  isCurrent
                    ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                    : isCompleted
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isCurrent ? 'text-sky-100' : isCompleted ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    Step {idx + 1}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : isCurrent ? (
                    <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                      Now
                    </span>
                  ) : null}
                </div>
                <div className={`font-bold text-sm mt-1 ${isCurrent ? 'text-white' : 'text-slate-900'}`}>
                  {stage.title}
                </div>
                <div className={`text-xs mt-0.5 ${isCurrent ? 'text-sky-100' : 'text-slate-500'}`}>
                  {stage.subtitle}
                </div>
              </div>
            );
          })}
        </div>

        {/* 2. Then vs Now Comparison Card */}
        <div className="grid md:grid-cols-2 gap-4">
          {/* Initial Stage */}
          <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-orange-700 flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5" />
                Initial Stage (Joined {student.joiningDate})
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-orange-200 text-[11px] font-bold text-orange-700">
                {resolved.initialStageLabel}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{initialScore}%</span>
              <span className="text-xs text-slate-600">Baseline Assessment Score</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{resolved.initialNote}</p>
          </div>

          {/* Current Stage */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                Current Stage (Present Status)
              </span>
              {growthDiff !== null ? (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    growthDiff >= 0
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-orange-500 text-white border-orange-600'
                  }`}
                >
                  {growthDiff >= 0 ? `+${growthDiff}% Improvement` : `${growthDiff}% Change`}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-bold text-emerald-700">
                  {avgSubjectProgress}% Syllabus Progress
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-extrabold text-slate-900">
                {currentAvgPct !== null ? `${currentAvgPct}%` : `${avgSubjectProgress}%`}
              </span>
              <span className="text-xs text-slate-600">
                {currentAvgPct !== null
                  ? `Latest Weekly Test Avg (${latestReport.weekLabel})`
                  : `Average Subject Progress · ${presentDays} Biometric Day(s)`}
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{resolved.currentNote}</p>
            {resolved.targetGoal && (
              <div className="pt-1 text-[11px] font-semibold text-sky-800">
                Target Goal: {resolved.targetGoal}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Subject-Wise Academic Planner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-600" />
              Subject-Wise Academic Plan
            </h3>
            <p className="text-xs text-slate-500">
              Current topic, learning stage, syllabus progress, and next target dates.
            </p>
          </div>
          {resolved.updatedAt && (
            <span className="text-[11px] text-slate-400">Updated: {resolved.updatedAt}</span>
          )}
        </div>

        {resolved.subjectPlans.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No subjects assigned yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {resolved.subjectPlans.map((sp) => {
              const pct = Math.min(100, Math.max(0, Number(sp.progress) || 0));
              const stageBadgeClass =
                sp.stage === 'Mastered'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : sp.stage === 'Practicing'
                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                  : sp.stage === 'Learning'
                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200';
              return (
                <div
                  key={sp.subject}
                  className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-sm text-slate-900">{sp.subject}</div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${stageBadgeClass}`}>
                      {sp.stage}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700">
                    <span className="text-slate-500">Current Topic:</span>{' '}
                    <strong>{sp.currentChapter || '—'}</strong>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                      <span>Progress</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct >= 80 ? 'bg-emerald-500' : 'bg-sky-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {(sp.nextTargetDate || sp.note) && (
                    <div className="pt-1 border-t border-slate-200/80 space-y-0.5 text-[11px] text-slate-600">
                      {sp.nextTargetDate && (
                        <div>
                          Next Target / Test:{' '}
                          <strong className="text-orange-700">{sp.nextTargetDate}</strong>
                        </div>
                      )}
                      {sp.note && <div className="italic text-slate-500">{sp.note}</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
