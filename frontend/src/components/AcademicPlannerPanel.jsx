import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Flame,
  Flag,
  Rocket,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';

export const PLANNER_STAGES = [
  { id: 'Initial Assessment', title: 'Initial Stage', subtitle: 'Joined & Baseline Check', rank: 'Level 1 · Explorer' },
  { id: 'Foundation Building', title: 'Foundation', subtitle: 'Core Concepts & Basics', rank: 'Level 2 · Builder' },
  { id: 'Practice & Growth', title: 'Practice & Growth', subtitle: 'Regular Tests & Homework', rank: 'Level 3 · Rising Scholar' },
  { id: 'Exam Ready', title: 'Exam Ready', subtitle: 'Revision & Mock Tests', rank: 'Level 4 · Master' },
];

export const SUBJECT_STAGE_OPTIONS = ['Not Started', 'Learning', 'Practicing', 'Mastered'];

export function buildDefaultPlanner(student, existingPlanner) {
  const subjects = student?.subjects || [];
  if (existingPlanner) {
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

function useAnimatedNumber(target, duration = 700) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const startVal = 0;
    const endVal = Number(target) || 0;
    let rafId = 0;
    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(startVal + (endVal - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);
  return val;
}

export function AcademicPlannerPanel({ student, planner, reports = [], attendance = [] }) {
  const resolved = buildDefaultPlanner(student, planner);
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    setBarsReady(false);
    const id = setTimeout(() => setBarsReady(true), 80);
    return () => clearTimeout(id);
  }, [student?.id, planner?.updatedAt]);

  const currentStageIdx = Math.max(
    0,
    PLANNER_STAGES.findIndex((s) => s.id === resolved.currentStage)
  );
  const currentStageInfo = PLANNER_STAGES[currentStageIdx];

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

  // Homework completion rate across published reports
  const allEntries = publishedReports.flatMap((r) => r.entries || []);
  const hwRate = allEntries.length
    ? Math.round(
        (allEntries.filter((e) => e.homeworkStatus === 'Completed').length / allEntries.length) * 100
      )
    : 80;

  const initialScore = Number(resolved.initialScore) || 0;
  const presentDays = attendance.filter((a) => a.status !== 'Absent').length;
  const avgSubjectProgress = resolved.subjectPlans.length
    ? Math.round(
        resolved.subjectPlans.reduce((s, sp) => s + (Number(sp.progress) || 0), 0) /
          resolved.subjectPlans.length
      )
    : 0;

  const effectiveScore = currentAvgPct !== null ? currentAvgPct : avgSubjectProgress;
  const growthDiff = currentAvgPct !== null ? currentAvgPct - initialScore : null;

  // Academic IQ Index (85 - 145 scale driven by stage, score, syllabus progress & consistency)
  const stageBonus = currentStageIdx * 7;
  const rawIq = Math.round(
    85 + effectiveScore * 0.28 + avgSubjectProgress * 0.14 + Math.min(12, presentDays * 1.5) + stageBonus
  );
  const iqScore = Math.min(145, Math.max(85, rawIq));
  const masteryPct = Math.min(
    100,
    Math.round(effectiveScore * 0.45 + avgSubjectProgress * 0.35 + (currentStageIdx + 1) * 5)
  );

  const animatedIq = useAnimatedNumber(iqScore, 850);
  const animatedMastery = useAnimatedNumber(masteryPct, 850);
  const animatedInitial = useAnimatedNumber(initialScore, 650);
  const animatedEffective = useAnimatedNumber(effectiveScore, 800);

  // SVG Circular Gauge math
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - ((barsReady ? masteryPct : 0) / 100) * circumference;

  // Stage track progress %
  const stageTrackPct = ((currentStageIdx + 1) / PLANNER_STAGES.length) * 100;

  // Achievement Badges
  const badges = [
    {
      label: 'Foundation Active',
      icon: Compass,
      earned: currentStageIdx >= 1,
      color: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      label: 'Fast Improver',
      icon: Rocket,
      earned: (growthDiff !== null && growthDiff > 0) || avgSubjectProgress >= 40,
      color: 'bg-orange-50 text-orange-700 border-orange-200',
    },
    {
      label: 'Homework Pro',
      icon: CheckCircle2,
      earned: hwRate >= 75 && publishedReports.length > 0,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      label: 'Exam Challenger',
      icon: Award,
      earned: currentStageIdx >= 3 || effectiveScore >= 80,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Animated IQ & Level Hero Banner */}
      <div className="sa-fade-up relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-700 via-sky-600 to-sky-800 text-white p-5 sm:p-6 shadow-md border border-sky-500/40">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5 flex-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold text-orange-200">
              <Sparkles className="w-3.5 h-3.5 text-orange-300" />
              {currentStageInfo.rank}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Academic IQ &amp; Growth Journey
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 max-w-xl leading-relaxed">
              Live progress tracker for <strong>{student.fullName}</strong> from admission ({student.joiningDate}) to current mastery.
            </p>

            {/* Quick Stat Pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 text-xs font-semibold">
                <Brain className="w-3.5 h-3.5 text-orange-300" />
                Learning IQ: <strong className="text-white">{animatedIq}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 text-xs font-semibold">
                <Flame className="w-3.5 h-3.5 text-orange-300" />
                Attendance: <strong>{presentDays} Day(s)</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 text-xs font-semibold">
                <Zap className="w-3.5 h-3.5 text-emerald-300" />
                Homework Rate: <strong>{hwRate}%</strong>
              </span>
            </div>
          </div>

          {/* Animated Circular IQ Mastery Ring */}
          <div className="sa-float flex items-center gap-4 bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-4 self-start md:self-center shrink-0">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#fb923c"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold leading-none">{animatedIq}</span>
                <span className="text-[10px] uppercase tracking-wider text-sky-100 font-bold mt-0.5">
                  IQ Index
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold text-sky-100">Overall Mastery</div>
              <div className="text-2xl font-extrabold text-orange-300">{animatedMastery}%</div>
              <div className="text-[11px] text-sky-100">{resolved.currentStage}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Animated 4-Stage Milestone Journey + Then vs Now */}
      <div className="sa-fade-up bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5" style={{ animationDelay: '80ms' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <Target className="w-4 h-4 text-orange-500" />
              Learning Stage Roadmap
            </h3>
            <p className="text-xs text-slate-500">
              Step-by-step progression from Initial Stage to Exam Ready
            </p>
          </div>
          <span className="text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
            Step {currentStageIdx + 1} of {PLANNER_STAGES.length}
          </span>
        </div>

        {/* Animated Progress Track */}
        <div className="space-y-2">
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden relative">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-400 via-sky-500 to-emerald-500 relative overflow-hidden"
              style={{
                width: `${barsReady ? stageTrackPct : 0}%`,
                transition: 'width 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <div className="sa-shimmer absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            </div>
          </div>
        </div>

        {/* 4 Stage Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PLANNER_STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIdx;
            const isCurrent = idx === currentStageIdx;
            return (
              <div
                key={stage.id}
                className={`p-3.5 rounded-xl border transition-all duration-300 hover:-translate-y-0.5 ${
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
                    {stage.rank}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : isCurrent ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      Active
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

        {/* Animated Then vs Now Growth Meter */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-2.5">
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
              <span className="text-2xl font-extrabold text-slate-900">{animatedInitial}%</span>
              <span className="text-xs text-slate-600">Baseline Assessment Score</span>
            </div>
            <div className="h-2 rounded-full bg-orange-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-orange-500"
                style={{
                  width: `${barsReady ? initialScore : 0}%`,
                  transition: 'width 0.85s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{resolved.initialNote}</p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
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
              <span className="text-2xl font-extrabold text-slate-900">{animatedEffective}%</span>
              <span className="text-xs text-slate-600">
                {currentAvgPct !== null
                  ? `Latest Weekly Test Avg (${latestReport.weekLabel})`
                  : `Average Subject Progress · ${presentDays} Biometric Day(s)`}
              </span>
            </div>
            <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{
                  width: `${barsReady ? effectiveScore : 0}%`,
                  transition: 'width 1s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{resolved.currentNote}</p>
            {resolved.targetGoal && (
              <div className="pt-0.5 text-[11px] font-semibold text-sky-800">
                Target Goal: {resolved.targetGoal}
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Achievement Badges */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            Earned Milestones:
          </span>
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <span
                key={b.label}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                  b.earned ? b.color : 'bg-slate-50 text-slate-400 border-slate-200 opacity-60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {b.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* 3. Animated Subject-Wise Academic Plan */}
      <div className="sa-fade-up bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4" style={{ animationDelay: '160ms' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-600" />
              Subject-Wise Academic Plan &amp; Mastery Bars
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
            {resolved.subjectPlans.map((sp, idx) => {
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
                  className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-2.5 hover:border-sky-300 hover:shadow-xs transition-all duration-300 hover:-translate-y-0.5"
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
                      <span>Syllabus Mastery</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full relative overflow-hidden ${
                          pct >= 80 ? 'bg-emerald-500' : 'bg-sky-600'
                        }`}
                        style={{
                          width: `${barsReady ? pct : 0}%`,
                          transition: `width 0.9s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 90}ms`,
                        }}
                      >
                        <div className="sa-shimmer absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                      </div>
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
