import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Brain,
  CheckCircle2,
  Compass,
  Crown,
  Database,
  Flame,
  Flag,
  Footprints,
  GraduationCap,
  LineChart,
  Medal,
  Rocket,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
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
    const endVal = Number(target) || 0;
    let rafId = 0;
    const startTime = performance.now();
    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(endVal * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);
  return val;
}

function getReportAvgPct(report) {
  if (!report?.entries?.length) return null;
  const totalMarks = report.entries.reduce((s, e) => s + (Number(e.marks) || 0), 0);
  const totalMax = report.entries.reduce((s, e) => s + (Number(e.maxMarks) || 0), 0);
  return totalMax > 0 ? Math.round((totalMarks / totalMax) * 100) : null;
}

export function AcademicPlannerPanel({
  student,
  planner,
  reports = [],
  attendance = [],
  allStudents = [],
  allReports = [],
  allAttendance = [],
  allPlanners = [],
  batch = null,
}) {
  const resolved = buildDefaultPlanner(student, planner);

  const publishedReports = useMemo(
    () =>
      [...reports]
        .filter((r) => r.status === 'Published')
        .sort((a, b) => (a.weekEnd || '').localeCompare(b.weekEnd || '')),
    [reports]
  );

  // If no published reports exist in DB yet for this student, default Demo Preview ON for team showcase
  const hasRealReports = publishedReports.length > 0;
  const [demoPreview, setDemoPreview] = useState(!hasRealReports);
  const [barsReady, setBarsReady] = useState(false);
  const [activePointIdx, setActivePointIdx] = useState(null);

  useEffect(() => {
    setDemoPreview(!hasRealReports);
  }, [hasRealReports, student?.id]);

  useEffect(() => {
    setBarsReady(false);
    const id = setTimeout(() => setBarsReady(true), 80);
    return () => clearTimeout(id);
  }, [student?.id, planner?.updatedAt, demoPreview]);

  const initialScore = Number(resolved.initialScore) || 55;
  const currentStageIdx = Math.max(
    0,
    PLANNER_STAGES.findIndex((s) => s.id === resolved.currentStage)
  );
  // In demo preview when still on default stage & no reports, show Step 3 Practice & Growth for visual impact
  const displayStageIdx =
    demoPreview && !planner?.updatedAt && !hasRealReports ? 2 : currentStageIdx;
  const currentStageInfo = PLANNER_STAGES[displayStageIdx];

  const avgSubjectProgress = resolved.subjectPlans.length
    ? Math.round(
        resolved.subjectPlans.reduce((s, sp) => s + (Number(sp.progress) || 0), 0) /
          resolved.subjectPlans.length
      )
    : 25;

  // Compute Weekly Trend Points from real DB reports OR demo curve
  const weeklyTrend = useMemo(() => {
    if (!demoPreview && hasRealReports) {
      const pts = [{ label: 'Initial', pct: initialScore, sub: student.joiningDate }];
      publishedReports.forEach((rep, idx) => {
        const avg = getReportAvgPct(rep);
        if (avg !== null) {
          pts.push({
            label: `Wk ${idx + 1}`,
            pct: avg,
            sub: rep.weekLabel,
          });
        }
      });
      return pts;
    }

    if (hasRealReports && !demoPreview) return [];

    // Demo Preview (only when toggled on or no real reports exist yet)
    if (hasRealReports) {
      const pts = [{ label: 'Initial', pct: initialScore, sub: student.joiningDate }];
      publishedReports.forEach((rep, idx) => {
        const avg = getReportAvgPct(rep);
        if (avg !== null) pts.push({ label: `Wk ${idx + 1}`, pct: avg, sub: rep.weekLabel });
      });
      return pts;
    }

    return [
      { label: 'Initial', pct: initialScore, sub: 'Baseline Score' },
      { label: 'Wk 1', pct: Math.min(96, initialScore + 9), sub: 'Week 1 Demo' },
      { label: 'Wk 2', pct: Math.min(96, initialScore + 16), sub: 'Week 2 Demo' },
      { label: 'Wk 3', pct: Math.min(96, initialScore + 23), sub: 'Week 3 Demo' },
      { label: 'Now', pct: Math.min(98, initialScore + 29), sub: 'Current Stage Demo' },
    ];
  }, [demoPreview, hasRealReports, publishedReports, initialScore, student.joiningDate]);

  // Compute Subject Marks from latest published report OR demo preview
  const subjectChartData = useMemo(() => {
    const latest = publishedReports[publishedReports.length - 1];
    if (latest?.entries?.length) {
      return latest.entries.map((e) => ({
        subject: e.subject,
        pct: e.maxMarks > 0 ? Math.round((e.marks / e.maxMarks) * 100) : 0,
        marksLabel: `${e.marks}/${e.maxMarks}`,
      }));
    }
    if (demoPreview) {
      const subs = student?.subjects?.length
        ? student.subjects
        : ['Mathematics', 'Science', 'English', 'Social Studies'];
      const demoOffsets = [88, 82, 86, 79, 91, 84];
      return subs.map((sub, i) => ({
        subject: sub,
        pct: demoOffsets[i % demoOffsets.length],
        marksLabel: `${Math.round(demoOffsets[i % demoOffsets.length] / 2)}/50`,
      }));
    }
    return resolved.subjectPlans.map((sp) => ({
      subject: sp.subject,
      pct: Number(sp.progress) || 0,
      marksLabel: `${Number(sp.progress) || 0}%`,
    }));
  }, [publishedReports, demoPreview, student?.subjects, resolved.subjectPlans]);

  const latestTrendPct = weeklyTrend.length
    ? weeklyTrend[weeklyTrend.length - 1].pct
    : avgSubjectProgress;
  const effectiveScore = demoPreview && !hasRealReports ? latestTrendPct : hasRealReports ? latestTrendPct : avgSubjectProgress;
  const growthDiff = effectiveScore - initialScore;

  const allEntries = publishedReports.flatMap((r) => r.entries || []);
  const hwRate = allEntries.length
    ? Math.round(
        (allEntries.filter((e) => e.homeworkStatus === 'Completed').length / allEntries.length) * 100
      )
    : demoPreview
    ? 92
    : 0;

  const presentDays = attendance.filter((a) => a.status !== 'Absent').length;
  const displayAttendance = presentDays > 0 ? presentDays : demoPreview ? 18 : 0;

  // Dynamic Batch Ranking computed from ALL DB students in same batch
  const batchLeaderboard = useMemo(() => {
    const peers = (allStudents.length ? allStudents : [student]).filter(
      (s) => s && s.active && s.batchId === student.batchId
    );
    const scored = peers.map((peer) => {
      const peerReports = allReports
        .filter((r) => r.studentId === peer.id && r.status === 'Published')
        .sort((a, b) => (b.weekEnd || '').localeCompare(a.weekEnd || ''));
      const peerLatestAvg = getReportAvgPct(peerReports[0]);
      const peerPlanner = allPlanners.find((p) => p.studentId === peer.id);
      const peerAttCount = allAttendance.filter(
        (a) => a.studentId === peer.id && a.status !== 'Absent'
      ).length;
      const stageIdx = peerPlanner
        ? Math.max(0, PLANNER_STAGES.findIndex((st) => st.id === peerPlanner.currentStage))
        : peer.id === student.id
        ? displayStageIdx
        : 0;
      const basePerf =
        peerLatestAvg !== null
          ? peerLatestAvg
          : peer.id === student.id && demoPreview
          ? effectiveScore
          : Number(peerPlanner?.initialScore) || 55;
      const points = Math.round(basePerf * 10 + peerAttCount * 15 + (stageIdx + 1) * 50);
      return {
        id: peer.id,
        name: peer.fullName,
        admissionNo: peer.admissionNo,
        avgPct: basePerf,
        attendanceDays: peer.id === student.id ? displayAttendance : peerAttCount,
        points,
        isSelf: peer.id === student.id,
        isDemo: false,
      };
    });

    // When Demo Preview is active and batch has fewer than 3 students, preview cohort alongside real student
    if (demoPreview && scored.length < 3) {
      const selfEntry = scored.find((x) => x.isSelf);
      const selfPts = selfEntry?.points || 1100;
      const demoPeers = [
        {
          id: 'demo-peer-1',
          name: 'Batch Peer A (Demo)',
          admissionNo: 'DEMO-TOP',
          avgPct: Math.min(97, (selfEntry?.avgPct || 80) + 5),
          attendanceDays: 20,
          points: selfPts + 65,
          isSelf: false,
          isDemo: true,
        },
        {
          id: 'demo-peer-2',
          name: 'Batch Peer B (Demo)',
          admissionNo: 'DEMO-MID',
          avgPct: Math.max(55, (selfEntry?.avgPct || 80) - 6),
          attendanceDays: 15,
          points: Math.max(500, selfPts - 85),
          isSelf: false,
          isDemo: true,
        },
      ];
      const merged = [...scored, ...demoPeers].sort((a, b) => b.points - a.points);
      return merged.map((item, idx) => ({ ...item, rank: idx + 1 }));
    }

    return scored
      .sort((a, b) => b.points - a.points)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [
    allStudents,
    allReports,
    allAttendance,
    allPlanners,
    student,
    displayStageIdx,
    demoPreview,
    effectiveScore,
    displayAttendance,
  ]);

  const selfRankRow = batchLeaderboard.find((r) => r.isSelf) || {
    rank: 1,
    points: 0,
    avgPct: effectiveScore,
  };

  // Academic IQ Index (85 - 145 scale)
  const rawIq = Math.round(
    85 +
      effectiveScore * 0.28 +
      avgSubjectProgress * 0.12 +
      Math.min(12, displayAttendance * 0.8) +
      displayStageIdx * 7
  );
  const iqScore = Math.min(145, Math.max(85, rawIq));
  const masteryPct = Math.min(100, Math.round(effectiveScore * 0.65 + (displayStageIdx + 1) * 8));

  const animatedIq = useAnimatedNumber(iqScore, 800);
  const animatedMastery = useAnimatedNumber(masteryPct, 800);
  const animatedInitial = useAnimatedNumber(initialScore, 650);
  const animatedEffective = useAnimatedNumber(effectiveScore, 800);
  const animatedPoints = useAnimatedNumber(selfRankRow.points, 800);

  // Circular Gauge SVG math
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - ((barsReady ? masteryPct : 0) / 100) * circumference;

  // Weekly Trend Line Chart SVG coords (viewBox 400 x 160)
  const chartW = 400;
  const chartH = 155;
  const padX = 28;
  const padY = 22;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;
  const linePoints = weeklyTrend.map((pt, i) => {
    const x =
      weeklyTrend.length > 1
        ? padX + (i / (weeklyTrend.length - 1)) * usableW
        : padX + usableW / 2;
    const y = padY + (1 - Math.min(100, Math.max(0, pt.pct)) / 100) * usableH;
    return { ...pt, x, y };
  });
  const polylineStr = linePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPathStr =
    linePoints.length > 1
      ? `M ${linePoints[0].x},${chartH - padY} L ${linePoints
          .map((p) => `${p.x},${p.y}`)
          .join(' L ')} L ${linePoints[linePoints.length - 1].x},${chartH - padY} Z`
      : '';

  const badges = [
    {
      label: 'Foundation Active',
      icon: Compass,
      earned: displayStageIdx >= 1,
      color: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      label: 'Fast Improver',
      icon: Rocket,
      earned: growthDiff > 0,
      color: 'bg-orange-50 text-orange-700 border-orange-200',
    },
    {
      label: 'Homework Pro',
      icon: CheckCircle2,
      earned: hwRate >= 75,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      label: 'Top Batch Ranker',
      icon: Crown,
      earned: selfRankRow.rank === 1,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  const stepHeights = ['h-14', 'h-20', 'h-28', 'h-36'];

  return (
    <div className="space-y-5">
      {/* 1. Hero Banner: IQ Index + Live Rank + Data Source Switch */}
      <div className="sa-fade-up relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-700 via-sky-600 to-sky-800 text-white p-5 sm:p-6 shadow-md border border-sky-500/40">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold text-orange-200">
                <Sparkles className="w-3.5 h-3.5 text-orange-300" />
                {currentStageInfo.rank}
              </span>

              <button
                type="button"
                onClick={() => setDemoPreview((d) => !d)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                  demoPreview
                    ? 'bg-orange-500 text-white border-orange-400'
                    : 'bg-emerald-500/25 text-emerald-100 border-emerald-300/40 hover:bg-emerald-500/35'
                }`}
              >
                <Database className="w-3 h-3" />
                {demoPreview ? 'Demo Showcase (Click for Live DB)' : 'Live Database Data'}
              </button>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {student.fullName}&apos;s Learning Hub &amp; Ranking
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl leading-relaxed">
                Real-time academic growth, step-by-step climbing level, weekly chart analytics, and batch leaderboard{batch?.name ? ` for ${batch.name}` : ''}.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 text-xs font-semibold">
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                Batch Rank: <strong>#{selfRankRow.rank} of {batchLeaderboard.length}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 text-xs font-semibold">
                <Brain className="w-3.5 h-3.5 text-orange-300" />
                IQ Index: <strong>{animatedIq}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 text-xs font-semibold">
                <Flame className="w-3.5 h-3.5 text-orange-300" />
                XP Score: <strong>{animatedPoints}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 text-xs font-semibold">
                <Zap className="w-3.5 h-3.5 text-emerald-300" />
                Homework: <strong>{hwRate}%</strong>
              </span>
            </div>
          </div>

          {/* Animated Circular IQ Mastery Ring */}
          <div className="sa-float flex items-center gap-4 bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-4 self-start lg:self-center shrink-0">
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
              <div className="text-[11px] text-sky-100">{currentStageInfo.title}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Animated Student Stepping Staircase */}
      <div className="sa-fade-up bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5" style={{ animationDelay: '70ms' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <Footprints className="w-4 h-4 text-orange-500" />
              Student Stepping Progress (Initial Stage → Current Step → Mastery)
            </h3>
            <p className="text-xs text-slate-500">
              Watch {student.fullName} step up each stage from admission to exam readiness.
            </p>
          </div>
          <span className="text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
            Step {displayStageIdx + 1} of {PLANNER_STAGES.length}
          </span>
        </div>

        {/* Stepping Stairs Visualization */}
        <div className="bg-gradient-to-b from-sky-50/60 to-white border border-sky-100 rounded-2xl p-4 sm:p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 items-end pt-10">
            {PLANNER_STAGES.map((stage, idx) => {
              const isCompleted = idx < displayStageIdx;
              const isCurrent = idx === displayStageIdx;
              return (
                <div key={stage.id} className="flex flex-col items-center">
                  {/* Animated Student Character Standing on Active Step */}
                  {isCurrent && (
                    <div className="sa-step-bounce mb-2 flex flex-col items-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-extrabold shadow-sm mb-1 whitespace-nowrap">
                        {student.fullName.split(' ')[0]} · Step {idx + 1}
                      </span>
                      <div className="w-10 h-10 rounded-full bg-sky-600 border-2 border-white shadow-md flex items-center justify-center text-white">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                    </div>
                  )}

                  {isCompleted && (
                    <div className="mb-2 w-7 h-7 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  )}

                  {/* Rising Step Column */}
                  <div
                    className={`w-full ${stepHeights[idx]} rounded-t-2xl border-2 px-2.5 py-2 flex flex-col justify-between transition-all duration-700 relative overflow-hidden ${
                      isCurrent
                        ? 'bg-gradient-to-t from-sky-700 to-sky-500 border-sky-400 text-white shadow-md'
                        : isCompleted
                        ? 'bg-gradient-to-t from-emerald-600 to-emerald-500 border-emerald-400 text-white'
                        : 'bg-slate-100 border-slate-200 text-slate-500'
                    }`}
                    style={{
                      transform: barsReady ? 'scaleY(1)' : 'scaleY(0.2)',
                      transformOrigin: 'bottom',
                      transition: `transform 0.7s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 100}ms`,
                    }}
                  >
                    {isCurrent && (
                      <div className="sa-shimmer absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                    )}
                    <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-90">
                      Step {idx + 1}
                    </div>
                    <div>
                      <div className="font-bold text-xs sm:text-sm leading-tight">{stage.title}</div>
                      <div className="text-[10px] opacity-85 hidden sm:block truncate">{stage.subtitle}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="h-2 rounded-full bg-slate-200 mt-0.5" />
        </div>

        {/* Earned Milestones Strip */}
        <div className="flex flex-wrap items-center gap-2">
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

      {/* 3. Real Interactive Analytics Charts (Weekly Trend Curve + Subject Marks Bar Chart) */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* Chart 1: Weekly Growth Trend Line Chart */}
        <div className="sa-fade-up bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3" style={{ animationDelay: '130ms' }}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <LineChart className="w-4 h-4 text-sky-600" />
                Weekly Academic Growth Chart
              </h3>
              <p className="text-xs text-slate-500">
                Score progression from Initial Baseline ({initialScore}%) to Now ({effectiveScore}%)
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                growthDiff >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-700'
              }`}
            >
              {growthDiff >= 0 ? `+${growthDiff}%` : `${growthDiff}%`}
            </span>
          </div>

          <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-3">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44 overflow-visible">
              <defs>
                <linearGradient id="saAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[25, 50, 75, 100].map((tick) => {
                const y = padY + (1 - tick / 100) * usableH;
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text x={4} y={y + 3} fontSize="9" fill="#94a3b8" fontWeight="600">
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {areaPathStr && <path d={areaPathStr} fill="url(#saAreaGrad)" />}
              {polylineStr && (
                <polyline
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineStr}
                />
              )}

              {linePoints.map((pt, idx) => {
                const isLast = idx === linePoints.length - 1;
                const isHovered = activePointIdx === idx;
                return (
                  <g
                    key={pt.label}
                    className="cursor-pointer"
                    onMouseEnter={() => setActivePointIdx(idx)}
                    onMouseLeave={() => setActivePointIdx(null)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isLast || isHovered ? 6 : 4.5}
                      fill={isLast ? '#f97316' : '#0284c7'}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={isLast ? '#ea580c' : '#0369a1'}
                    >
                      {pt.pct}%
                    </text>
                    <text
                      x={pt.x}
                      y={chartH - 4}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#64748b"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {activePointIdx !== null && linePoints[activePointIdx] && (
            <div className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-1.5 font-medium">
              {linePoints[activePointIdx].sub}: <strong>{linePoints[activePointIdx].pct}%</strong>
            </div>
          )}
        </div>

        {/* Chart 2: Subject Performance Animated Bar Chart */}
        <div className="sa-fade-up bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3" style={{ animationDelay: '180ms' }}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-orange-500" />
                Subject Performance Chart
              </h3>
              <p className="text-xs text-slate-500">
                Fetched from latest Weekly Test scores ({hasRealReports ? 'Live DB' : demoPreview ? 'Demo Showcase' : 'Syllabus %'})
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[11px] font-bold">
              Target 80%+
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {subjectChartData.map((item, idx) => (
              <div key={item.subject} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-800">{item.subject}</span>
                  <span className="text-sky-700 font-mono">
                    {item.marksLabel} ({item.pct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden relative">
                  <div
                    className={`h-full rounded-full relative overflow-hidden ${
                      item.pct >= 80
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                        : item.pct >= 60
                        ? 'bg-gradient-to-r from-sky-600 to-sky-400'
                        : 'bg-gradient-to-r from-orange-500 to-orange-400'
                    }`}
                    style={{
                      width: `${barsReady ? Math.min(100, item.pct) : 0}%`,
                      transition: `width 0.9s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 90}ms`,
                    }}
                  >
                    <div className="sa-shimmer absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Live Batch Ranking Leaderboard + Then vs Now */}
      <div className="grid lg:grid-cols-5 gap-5">
        {/* Batch Ranking Card */}
        <div className="sa-fade-up lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4" style={{ animationDelay: '220ms' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Batch Ranking Leaderboard
              </h3>
              <p className="text-xs text-slate-500">
                Ranked from database test scores, biometric attendance &amp; stage level.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold">
              Your Rank: #{selfRankRow.rank}
            </span>
          </div>

          <div className="space-y-2.5">
            {batchLeaderboard.slice(0, 5).map((row) => (
              <div
                key={row.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition ${
                  row.isSelf
                    ? 'bg-sky-50 border-sky-300 shadow-xs'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                      row.rank === 1
                        ? 'bg-amber-400 text-amber-950'
                        : row.rank === 2
                        ? 'bg-sky-600 text-white'
                        : row.rank === 3
                        ? 'bg-orange-500 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {row.rank === 1 ? <Medal className="w-4 h-4" /> : `#${row.rank}`}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5 flex-wrap">
                      <span className="truncate">{row.name}</span>
                      {row.isSelf && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold">
                          You
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {row.admissionNo} · Avg {row.avgPct}% · {row.attendanceDays} Attendance Day(s)
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-extrabold text-sky-700">{row.points} XP</div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Score</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compact Then vs Now Summary */}
        <div className="sa-fade-up lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3" style={{ animationDelay: '260ms' }}>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            Initial Stage vs. Current Stage
          </h3>

          <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-orange-700">
              <span className="flex items-center gap-1">
                <Flag className="w-3.5 h-3.5" />
                Initial ({student.joiningDate})
              </span>
              <span>{animatedInitial}%</span>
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
            <p className="text-[11px] text-slate-600">{resolved.initialNote}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span className="flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Current ({currentStageInfo.title})
              </span>
              <span>{animatedEffective}%</span>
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
            <p className="text-[11px] text-slate-600">{resolved.currentNote}</p>
          </div>

          {resolved.targetGoal && (
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-semibold flex items-center gap-2">
              <Target className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Goal: {resolved.targetGoal}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
