import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  FolderHeart,
  HeartPulse,
  MapPin,
  Pill,
  Scan,
  Stethoscope,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuthData } from '../context/AuthDataContext';
import { buildTodaysMedicationSchedule } from '../utils/medicationSchedule';
import { TodaysMedicationsSection } from './TodaysMedicationsSection';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardView() {
  const {
    profile,
    reports,
    xrays,
    observations,
    symptoms,
    history,
    medications,
    appointments,
    functionalRoadmaps,
    functionalTasks,
    dataLoading,
    setActiveSection,
    setAdvancedToolsTab,
    openFindCare,
  } = useAuthData();

  const [showTrends, setShowTrends] = useState(false);

  const firstName = useMemo(() => {
    const raw = (profile?.fullName || 'friend').trim();
    return raw.split(/\s+/)[0] || 'friend';
  }, [profile?.fullName]);

  const schedule = useMemo(() => buildTodaysMedicationSchedule(medications, new Date()), [medications]);

  const activeRoadmap = useMemo(
    () => functionalRoadmaps.find((r) => r.status === 'active') || functionalRoadmaps[0] || null,
    [functionalRoadmaps],
  );

  const activeTasks = useMemo(
    () => functionalTasks.filter((t) => !activeRoadmap || t.roadmapId === activeRoadmap.id),
    [activeRoadmap, functionalTasks],
  );
  const completedTasksCount = activeTasks.filter((t) => t.completionStatus === 'completed').length;

  const roadmapProgress = useMemo(() => {
    if (!activeRoadmap || activeRoadmap.stages.length === 0) return 0;
    return Math.round(
      activeRoadmap.stages.reduce((acc, s) => acc + (s.progressPercent || 0), 0) / activeRoadmap.stages.length,
    );
  }, [activeRoadmap]);

  const upcomingAppointments = useMemo(
    () => appointments.filter((a) => a.status === 'scheduled'),
    [appointments],
  );

  const weightTrendData = useMemo(() => {
    return history
      .filter((h) => h.recordType === 'measurement' && h.title.toLowerCase().includes('weight') && typeof h.numericValue === 'number')
      .slice()
      .sort((a, b) => a.recordDate.localeCompare(b.recordDate))
      .map((item) => ({ date: item.recordDate, weight: item.numericValue }));
  }, [history]);

  const ldlTrendData = useMemo(() => {
    const points: Array<{ date: string; ldl?: number; hemoglobin?: number }> = [];
    for (const r of reports.slice().sort((a, b) => a.reportDate.localeCompare(b.reportDate))) {
      const ldl = r.biomarkers?.find((b) => b.testName.toLowerCase().includes('ldl'))?.numericValue;
      const hb = r.biomarkers?.find((b) => b.testName.toLowerCase().includes('hemoglobin'))?.numericValue;
      if (typeof ldl === 'number' || typeof hb === 'number') {
        points.push({ date: r.reportDate, ldl, hemoglobin: hb });
      }
    }
    return points;
  }, [reports]);

  if (dataLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-white rounded-2xl border border-slate-200/80" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200/80" />
          ))}
        </div>
        <div className="h-56 bg-white rounded-2xl border border-slate-200/80" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Warm Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-3xl font-bold text-[#0F172A]">
            {getGreeting()}, {firstName}!
          </h2>
          <p className="text-base text-slate-600">
            How are you feeling today? Here is everything you need at a glance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('symptoms')}
          className="self-start sm:self-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-[#0F172A] text-sm font-semibold hover:bg-[#F0F6FC] inline-flex items-center gap-2 shadow-sm"
        >
          <Stethoscope className="w-4 h-4 text-teal-700" />
          Tell Us How You Feel
        </button>
      </section>

      {/* 2. Today's Overview — 4 Simple Friendly Cards */}
      <section aria-label="Today's overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setAdvancedToolsTab('tracker');
            setActiveSection('advanced');
          }}
          className="calm-card p-5 text-left hover:border-teal-300 transition-colors space-y-2.5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <Pill className="w-4 h-4 text-teal-700 shrink-0" />
            <span>Today&apos;s Medications</span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {schedule.totalCount > 0 ? `${schedule.takenCount} of ${schedule.totalCount}` : 'None yet'}
          </p>
          <p className="text-sm text-slate-600">
            {schedule.dueNowList.length > 0
              ? `${schedule.dueNowList.length} due right now`
              : schedule.totalCount > 0 && schedule.takenCount === schedule.totalCount
                ? 'All taken today'
                : schedule.totalCount > 0
                  ? 'Tap to see your schedule'
                  : 'Add your daily medicines'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('functional_medicine')}
          className="calm-card p-5 text-left hover:border-teal-300 transition-colors space-y-2.5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Your Health Progress</span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {activeRoadmap ? `${roadmapProgress}%` : 'Start journey'}
          </p>
          <p className="text-sm text-slate-600">
            {activeRoadmap ? 'Moving steadily on your journey' : 'Begin your Functional Medicine Journey'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setAdvancedToolsTab('appointments');
            setActiveSection('advanced');
          }}
          className="calm-card p-5 text-left hover:border-teal-300 transition-colors space-y-2.5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <Calendar className="w-4 h-4 text-sky-700 shrink-0" />
            <span>Upcoming Visits</span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {upcomingAppointments.length}
          </p>
          <p className="text-sm text-slate-600 truncate">
            {upcomingAppointments[0]
              ? `Next: ${upcomingAppointments[0].doctorName}`
              : 'No visits planned yet'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('functional_medicine')}
          className="calm-card p-5 text-left hover:border-teal-300 transition-colors space-y-2.5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <Target className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Your Daily Goals</span>
          </div>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {activeTasks.length > 0 ? `${completedTasksCount} of ${activeTasks.length}` : '0 goals'}
          </p>
          <p className="text-sm text-slate-600">
            {activeTasks.length > 0 ? 'Small steps add up every day' : 'Set simple wellness habits'}
          </p>
        </button>
      </section>

      {/* 3. Prominent Today's Medications Section */}
      <TodaysMedicationsSection />

      {/* 4. Quick Actions — Large Friendly Visual Buttons */}
      <section aria-labelledby="quick-actions-heading" className="space-y-4">
        <h3 id="quick-actions-heading" className="text-xl font-bold text-[#0F172A]">
          What would you like to do?
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(
            [
              {
                label: 'Upload a Report',
                hint: 'Understand blood tests easily',
                icon: FileText,
                tone: 'bg-sky-50 text-sky-700',
                onClick: () => setActiveSection('reports'),
              },
              {
                label: 'X-ray Analysis',
                hint: 'Upload & explore X-rays',
                icon: Scan,
                tone: 'bg-cyan-50 text-cyan-700',
                onClick: () => setActiveSection('xray'),
              },
              {
                label: 'Check a Symptom',
                hint: 'Simple step-by-step guide',
                icon: Stethoscope,
                tone: 'bg-teal-50 text-teal-700',
                onClick: () => setActiveSection('symptoms'),
              },
              {
                label: 'Explore Your Body',
                hint: 'Tap to learn about any part',
                icon: Activity,
                tone: 'bg-indigo-50 text-indigo-700',
                onClick: () => setActiveSection('body3d'),
              },
              {
                label: 'Functional Medicine Journey',
                hint: 'Your personalized wellness path',
                icon: HeartPulse,
                tone: 'bg-emerald-50 text-emerald-700',
                onClick: () => setActiveSection('functional_medicine'),
              },
              {
                label: 'Find a Doctor',
                hint: 'Clinics & pharmacies nearby',
                icon: MapPin,
                tone: 'bg-amber-50 text-amber-700',
                onClick: openFindCare,
              },
            ] as const
          ).map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="calm-card p-5 text-left hover:border-teal-300 hover:shadow-md transition-all flex flex-col gap-3 min-h-[132px]"
              >
                <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${action.tone}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <div className="space-y-0.5 mt-auto">
                  <p className="text-[15px] font-bold text-[#0F172A] leading-snug">{action.label}</p>
                  <p className="text-xs text-slate-600">{action.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Simple Health Summary & Recent Updates (Charts tucked behind toggle) */}
      <section className="calm-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[#0F172A]">Your Health Snapshot</h3>
            <p className="text-sm text-slate-600">
              A quick look at your saved reports, X-rays, body notes, and check-ins.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowTrends((v) => !v)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-[#F0F6FC] inline-flex items-center gap-1.5"
            >
              {showTrends ? 'Hide Charts' : 'View Details & Charts'}
              {showTrends ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('history')}
              className="min-h-[40px] px-3 py-2 text-sm font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              <FolderHeart className="w-4 h-4" />
              All History
            </button>
          </div>
        </div>

        {/* Simple Metric Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setActiveSection('reports')}
            className="calm-subcard p-4 text-left hover:bg-blue-50/80 transition-colors"
          >
            <p className="text-sm text-slate-600">Saved Reports</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">{reports.length}</p>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('xray')}
            className="calm-subcard p-4 text-left hover:bg-blue-50/80 transition-colors"
          >
            <p className="text-sm text-slate-600">X-ray Analysis</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">{xrays.length}</p>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('body3d')}
            className="calm-subcard p-4 text-left hover:bg-blue-50/80 transition-colors"
          >
            <p className="text-sm text-slate-600">Body Notes</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">{observations.length}</p>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('symptoms')}
            className="calm-subcard p-4 text-left hover:bg-blue-50/80 transition-colors"
          >
            <p className="text-sm text-slate-600">Symptom Checks</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">{symptoms.length}</p>
          </button>
        </div>

        {/* Expandable Charts (Hidden by default so Home stays calm!) */}
        {showTrends && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-800">Weight over time (kg)</p>
              {weightTrendData.length > 0 ? (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                      <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12, fill: '#64748B' }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="weight" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-52 calm-subcard flex items-center justify-center p-4 text-center text-sm text-slate-600">
                  Add a weight check-in in My History to see your progress here.
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-800">Lab numbers over time</p>
              {ldlTrendData.length > 0 ? (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={ldlTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="ldl" name="LDL (Cholesterol)" stroke="#D97706" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                      <Line type="monotone" dataKey="hemoglobin" name="Hemoglobin" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 4 }} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-52 calm-subcard flex items-center justify-center p-4 text-center text-sm text-slate-600">
                  Upload a blood report in My Reports to compare numbers over time.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recent Updates List */}
        {(reports.length > 0 || xrays.length > 0 || symptoms.length > 0) && (
          <div className="pt-4 border-t border-slate-100 divide-y divide-slate-100">
            {reports.slice(0, 2).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveSection('reports')}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F7FAFD] rounded-xl px-2 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-sky-700 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#0F172A] truncate">{r.reportName}</p>
                    <p className="text-xs text-slate-500">Medical report · {r.reportDate}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
            {xrays.slice(0, 1).map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setActiveSection('xray')}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F7FAFD] rounded-xl px-2 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Scan className="w-5 h-5 text-teal-700 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#0F172A] truncate">{x.title}</p>
                    <p className="text-xs text-slate-500">X-ray photo · {x.bodyRegion}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
