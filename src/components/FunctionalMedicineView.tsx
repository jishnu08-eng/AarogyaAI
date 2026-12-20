import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  FileText,
  HeartPulse,
  History,
  Info,
  ListChecks,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';
import {
  DomainFocusStatus,
  FunctionalAssessmentData,
  FunctionalHealthDomainName,
  FunctionalHealthDomainRecord,
  FunctionalRoadmap,
  RoadmapStageStatus,
} from '../types/health';
import {
  FUNCTIONAL_DOMAINS,
  computeAssessmentCompletion,
  computeContextFingerprint,
  formatRoadmapDownloadText,
  prefillAssessmentFromRecords,
} from '../utils/functionalMedicine';
import calmHealthPlanImg from '../assets/images/calm_health_plan_1797673670736.jpg';

type FMTab = 'overview' | 'assessment' | 'actions' | 'domains' | 'versions';

const FRIENDLY_STAGE_TITLES: Record<number, string> = {
  1: '1. Understand Your Health',
  2: '2. Find What Needs Attention',
  3: '3. Build Better Habits',
  4: '4. Review Your Progress',
  5: '5. Keep Improving',
};

const FRIENDLY_DOMAIN_LABELS: Record<string, string> = {
  'Digestive and Gut Health': 'Digestion',
  'Metabolic Health': 'Energy and Metabolism',
  'Hormonal and Endocrine Health': 'Hormonal Health',
  'Cardiovascular Health': 'Heart Health',
  'Nutrition and Hydration': 'Nutrition',
  'Sleep and Recovery': 'Sleep',
  'Stress and Mental Well-being': 'Stress',
  'Physical Activity and Fitness': 'Fitness',
  'Immune and Inflammatory Health': 'Immunity',
  'Environmental and Lifestyle Factors': 'Daily Lifestyle',
};

function friendlyDomainName(raw: string): string {
  return FRIENDLY_DOMAIN_LABELS[raw] || raw;
}

const STAGE_STATUS_META: Record<
  RoadmapStageStatus,
  { label: string; textClass: string; nodeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  completed: {
    label: 'Done',
    textClass: 'text-emerald-700',
    nodeClass: 'bg-emerald-600 text-white border-emerald-600',
    icon: CheckCircle2,
  },
  in_progress: {
    label: 'In progress',
    textClass: 'text-teal-700',
    nodeClass: 'bg-teal-600 text-white border-teal-600',
    icon: Activity,
  },
  needs_review: {
    label: 'Check in',
    textClass: 'text-amber-700',
    nodeClass: 'bg-amber-500 text-white border-amber-500',
    icon: AlertTriangle,
  },
  not_started: {
    label: 'Up next',
    textClass: 'text-slate-600',
    nodeClass: 'bg-white text-slate-500 border-slate-300',
    icon: Clock,
  },
};

const DOMAIN_STATUS_META: Record<
  DomainFocusStatus,
  { label: string; textClass: string }
> = {
  focus: { label: 'Focus now', textClass: 'text-teal-700' },
  needs_review: { label: 'Worth checking', textClass: 'text-amber-700' },
  on_track: { label: 'Going well', textClass: 'text-emerald-700' },
  insufficient_data: { label: 'Add info', textClass: 'text-slate-500' },
};

export function FunctionalMedicineView() {
  const {
    profile,
    history,
    medications,
    reports,
    symptoms,
    observations,
    geminiConfigured,
    functionalAssessment,
    functionalRoadmaps,
    functionalTasks,
    functionalDomains,
    saveFunctionalAssessment,
    saveGeneratedFunctionalRoadmap,
    updateFunctionalStageStatus,
    toggleFunctionalTask,
    addFunctionalTask,
    deleteFunctionalTask,
    updateFunctionalDomainNotes,
    setActiveSection,
  } = useAuthData();

  const [tab, setTab] = useState<FMTab>('overview');
  const [selectedStageNumber, setSelectedStageNumber] = useState<number>(1);
  const [stageDetailsOpen, setStageDetailsOpen] = useState<boolean>(false);
  const [domainDetailsOpen, setDomainDetailsOpen] = useState<boolean>(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  const [selectedDomainName, setSelectedDomainName] = useState<FunctionalHealthDomainName>(
    FUNCTIONAL_DOMAINS[3].name,
  );

  const [formData, setFormData] = useState<FunctionalAssessmentData>(() =>
    prefillAssessmentFromRecords(profile, history, medications, reports, functionalAssessment?.assessmentData),
  );
  const [assessmentSavedMsg, setAssessmentSavedMsg] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<{ message: string; missingFields?: string[] } | null>(null);
  const [updateConsentChecked, setUpdateConsentChecked] = useState(false);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskDomain, setNewTaskDomain] = useState<string>(FUNCTIONAL_DOMAINS[0].name);
  const [newTaskSchedule, setNewTaskSchedule] = useState<'daily' | 'weekly'>('daily');

  const [domainNotesDraft, setDomainNotesDraft] = useState('');
  const [domainStatusDraft, setDomainStatusDraft] = useState<DomainFocusStatus>('insufficient_data');
  const [domainSavedMsg, setDomainSavedMsg] = useState(false);

  const [compareRoadmapId, setCompareRoadmapId] = useState<string>('');

  useEffect(() => {
    setFormData(
      prefillAssessmentFromRecords(profile, history, medications, reports, functionalAssessment?.assessmentData),
    );
  }, [functionalAssessment, history, medications, profile, reports]);

  const activeRoadmap = useMemo(
    () => functionalRoadmaps.find((r) => r.status === 'active') || functionalRoadmaps[0] || null,
    [functionalRoadmaps],
  );

  const archivedRoadmaps = useMemo(
    () => functionalRoadmaps.filter((r) => r.id !== activeRoadmap?.id),
    [activeRoadmap?.id, functionalRoadmaps],
  );

  useEffect(() => {
    if (!compareRoadmapId && archivedRoadmaps[0]) {
      setCompareRoadmapId(archivedRoadmaps[0].id);
    }
  }, [archivedRoadmaps, compareRoadmapId]);

  const assessmentCompletion = useMemo(
    () => computeAssessmentCompletion(functionalAssessment?.assessmentData || formData),
    [formData, functionalAssessment?.assessmentData],
  );

  const currentFingerprint = useMemo(
    () =>
      computeContextFingerprint({
        reports,
        symptoms,
        observations,
        assessmentUpdatedAt: functionalAssessment?.updatedAt,
      }),
    [functionalAssessment?.updatedAt, observations, reports, symptoms],
  );

  const updateDetected = Boolean(
    activeRoadmap && activeRoadmap.sourceFingerprint && activeRoadmap.sourceFingerprint !== currentFingerprint,
  );

  const activeTasks = useMemo(
    () => functionalTasks.filter((t) => !activeRoadmap || t.roadmapId === activeRoadmap.id),
    [activeRoadmap, functionalTasks],
  );
  const dailyTasks = useMemo(() => activeTasks.filter((t) => t.schedule === 'daily'), [activeTasks]);
  const weeklyTasks = useMemo(() => activeTasks.filter((t) => t.schedule === 'weekly'), [activeTasks]);

  const dailyDone = dailyTasks.filter((t) => t.completionStatus === 'completed').length;
  const weeklyDone = weeklyTasks.filter((t) => t.completionStatus === 'completed').length;

  const overallStageProgress = useMemo(() => {
    if (!activeRoadmap || activeRoadmap.stages.length === 0) return 0;
    return Math.round(
      activeRoadmap.stages.reduce((acc, s) => acc + (s.progressPercent || 0), 0) / activeRoadmap.stages.length,
    );
  }, [activeRoadmap]);

  const selectedStage = useMemo(
    () => activeRoadmap?.stages.find((s) => s.stageNumber === selectedStageNumber) || activeRoadmap?.stages[0] || null,
    [activeRoadmap, selectedStageNumber],
  );

  const domainLookup = useMemo(() => {
    const map = new Map<FunctionalHealthDomainName, FunctionalHealthDomainRecord>();
    for (const d of functionalDomains) map.set(d.domainName, d);
    return map;
  }, [functionalDomains]);

  const selectedDomainMeta = useMemo(
    () => FUNCTIONAL_DOMAINS.find((d) => d.name === selectedDomainName) || FUNCTIONAL_DOMAINS[0],
    [selectedDomainName],
  );
  const selectedDomainRecord = domainLookup.get(selectedDomainName);

  useEffect(() => {
    setDomainNotesDraft(selectedDomainRecord?.observations || '');
    setDomainStatusDraft(selectedDomainRecord?.focusStatus || 'insufficient_data');
    setDomainSavedMsg(false);
    setDomainDetailsOpen(false);
  }, [selectedDomainName, selectedDomainRecord?.focusStatus, selectedDomainRecord?.observations]);

  const handleDownloadRoadmap = (roadmap: FunctionalRoadmap) => {
    const text = formatRoadmapDownloadText(roadmap, functionalTasks, functionalDomains);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AarogyaAI_Functional_Medicine_Journey_v${roadmap.versionNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveAssessmentOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssessmentSavedMsg(null);
    await saveFunctionalAssessment(formData);
    setAssessmentSavedMsg('Your answers are saved safely.');
  };

  const handleGenerateRoadmap = async (reason?: string) => {
    setGenError(null);
    setAssessmentSavedMsg(null);
    if (!formData.consentGiven) {
      setGenError({ message: 'Please check the consent box before we build your journey.' });
      setTab('assessment');
      return;
    }

    setGenerating(true);
    try {
      const savedAssessment = await saveFunctionalAssessment(formData);
      const nextFingerprint = computeContextFingerprint({
        reports,
        symptoms,
        observations,
        assessmentUpdatedAt: savedAssessment.updatedAt,
      });

      const res = await fetch('/api/ai/functional-roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessment: formData,
          profileSummary: {
            biologicalSex: profile?.biologicalSex,
            heightCm: profile?.heightCm,
            weightKg: profile?.weightKg,
            allergies: profile?.allergies,
            existingConditions: profile?.existingConditions,
            currentMedications: profile?.currentMedications,
          },
          reportsSummary: reports.slice(0, 8).map((r) => ({
            reportName: r.reportName,
            reportType: r.reportType,
            reportDate: r.reportDate,
            importantFindings: r.importantFindings,
            biomarkers: (r.biomarkers || []).slice(0, 12).map((b) => ({
              testName: b.testName,
              measuredValue: b.measuredValue,
              unit: b.unit,
              referenceRange: b.referenceRange,
              status: b.status,
            })),
          })),
          symptomsSummary: symptoms.slice(0, 10).map((s) => ({
            symptoms: s.symptoms,
            bodyRegion: s.bodyRegion,
            duration: s.duration,
            severity: s.severity,
            frequency: s.frequency,
          })),
          observationsSummary: observations.slice(0, 10).map((o) => ({
            bodyRegionId: o.bodyRegionId,
            observation: o.observation,
            severityLabel: o.severityLabel,
            observationDate: o.observationDate,
          })),
          previousRoadmapSummary: activeRoadmap
            ? `v${activeRoadmap.versionNumber}: ${activeRoadmap.roadmapSummary}`
            : undefined,
          changeReason: reason,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setGenError({
          message: data.message || 'We could not update your Functional Medicine Journey right now. Please try again.',
          missingFields: Array.isArray(data.missingFields) ? data.missingFields : undefined,
        });
        return;
      }

      const created = await saveGeneratedFunctionalRoadmap({
        roadmapTitle: data.roadmapTitle,
        roadmapSummary: data.roadmapSummary,
        changeSummary: data.changeSummary || reason,
        sourceFingerprint: nextFingerprint,
        disclaimer: data.disclaimer,
        focusDomains: data.focusDomains || [],
        stages: data.stages || [],
        lifestylePlan: data.lifestylePlan || {
          nutrition: [],
          physicalActivity: [],
          sleep: [],
          stressManagement: [],
          dailyHabits: [],
          hydration: [],
          preventiveCare: [],
        },
        professionalEvalNotes: data.professionalEvalNotes || [],
        progressPlan: data.progressPlan || [],
        tasks: data.tasks || [],
        domains: data.domains || [],
      });

      setUpdateConsentChecked(false);
      setSelectedStageNumber(1);
      setTab('overview');
      setAssessmentSavedMsg(`Your updated Functional Medicine Journey (v${created.versionNumber}) is ready.`);
    } catch {
      setGenError({ message: 'Connection issue while creating your Functional Medicine Journey. Please try again.' });
    } finally {
      setGenerating(false);
    }
  };

  const comparedRoadmap = archivedRoadmaps.find((r) => r.id === compareRoadmapId) || archivedRoadmaps[0] || null;

  return (
    <div className="space-y-6">
      {/* Calm Welcoming Banner */}
      <section className="calm-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">Functional Medicine Journey</h2>
              <p className="text-base text-slate-600 max-w-2xl">
                Your health, your journey — a personalized path towards better well-being.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setTab('assessment')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {activeRoadmap ? 'Update My Answers' : 'Start My Journey'}
              </button>
              {activeRoadmap && (
                <button
                  type="button"
                  onClick={() => handleDownloadRoadmap(activeRoadmap)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold hover:bg-[#F0F6FC] inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-teal-700" />
                  Save a Copy
                </button>
              )}
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-4 relative bg-[#F0F6FC]">
            {!bannerFailed ? (
              <img
                src={calmHealthPlanImg}
                alt="Fresh fruit bowl and carafe of water in calm morning light"
                onError={() => setBannerFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#E6F7F5] to-[#F0F6FC] flex items-center justify-center">
                <HeartPulse className="w-12 h-12 text-teal-600" />
              </div>
            )}
          </div>
        </div>

        {/* Friendly Tabs */}
        <div className="px-6 py-3 bg-[#F7FAFD] border-t border-slate-100 flex flex-wrap gap-2">
          {(
            [
              { id: 'overview', label: 'My Journey', icon: HeartPulse },
              { id: 'actions', label: `Daily Habits (${dailyDone + weeklyDone}/${activeTasks.length})`, icon: ListChecks },
              { id: 'domains', label: '10 Health Areas', icon: Activity },
              { id: 'assessment', label: `My Check-In (${assessmentCompletion.percent}%)`, icon: FileText },
              { id: 'versions', label: 'Past Journeys', icon: History },
            ] as Array<{ id: FMTab; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-white text-teal-800 shadow-sm border border-teal-200'
                    : 'text-slate-600 hover:bg-white hover:text-[#0F172A] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Honest Friendly Notice */}
      <div className="calm-subcard p-4 flex items-start gap-3 text-sm text-slate-700">
        <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <p>
          This plan offers gentle wellness ideas based on what you share. Always check with your doctor before making big health or medicine changes.
        </p>
      </div>

      {/* New Records Update Prompt */}
      {updateDetected && activeRoadmap && (
        <section className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
          <div className="flex items-start gap-3">
            <RefreshCw className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950">
              <p className="font-bold">You added new health info since your last update</p>
              <p className="text-amber-900 mt-0.5">
                Would you like us to refresh your Functional Medicine Journey using your latest reports and notes? Your previous version will stay saved.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={updateConsentChecked}
                onChange={(e) => setUpdateConsentChecked(e.target.checked)}
                className="w-4 h-4 rounded accent-amber-700"
              />
              <span>Yes, update my journey using my latest records</span>
            </label>
            <button
              type="button"
              disabled={!updateConsentChecked || generating}
              onClick={() => handleGenerateRoadmap('Updated with latest reports and health notes.')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-700 text-white text-sm font-semibold hover:bg-amber-800 disabled:opacity-50"
            >
              {generating ? 'Updating...' : 'Refresh My Journey'}
            </button>
          </div>
        </section>
      )}

      {genError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-900 space-y-1.5" role="alert">
          <p className="font-semibold">{genError.message}</p>
          {genError.missingFields && genError.missingFields.length > 0 && (
            <ul className="list-disc list-inside text-rose-800">
              {genError.missingFields.map((f) => <li key={f}>{f}</li>)}
            </ul>
          )}
        </div>
      )}

      {assessmentSavedMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {assessmentSavedMsg}
        </div>
      )}

      {/* TAB 1: MY PLAN */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {!activeRoadmap ? (
            <section className="calm-card p-10 text-center space-y-4">
              <HeartPulse className="w-12 h-12 text-teal-600 mx-auto" />
              <div className="max-w-lg mx-auto space-y-1.5">
                <h3 className="text-xl font-bold text-[#0F172A]">Let&apos;s build your Functional Medicine Journey</h3>
                <p className="text-[15px] text-slate-600">
                  We use what you already shared in your profile, medicines, and reports to suggest realistic daily habits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('assessment')}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center gap-2"
              >
                Start My Check-In <ChevronRight className="w-4 h-4" />
              </button>
            </section>
          ) : (
            <>
              {/* Simple Overall Progress Summary */}
              <section className="calm-card p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <h3 className="text-xl font-bold text-[#0F172A]">{activeRoadmap.roadmapTitle}</h3>
                    <p className="text-[15px] text-slate-600 leading-relaxed">{activeRoadmap.roadmapSummary}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-sm text-slate-500">Overall progress</p>
                    <p className="text-3xl font-bold text-teal-700 tabular-nums">{overallStageProgress}%</p>
                  </div>
                </div>

                <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all"
                    style={{ width: `${overallStageProgress}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">Areas we are focusing on</p>
                    <div className="flex flex-wrap gap-2">
                      {activeRoadmap.focusDomains.map((domain) => (
                        <button
                          key={domain}
                          type="button"
                          onClick={() => {
                            const matched = FUNCTIONAL_DOMAINS.find((d) => d.name === domain);
                            if (matched) {
                              setSelectedDomainName(matched.name);
                              setTab('domains');
                            }
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 text-sm font-medium rounded-xl bg-[#E6F7F5] text-teal-900 hover:bg-teal-100"
                        >
                          {friendlyDomainName(domain)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">Your personal goal</p>
                    <p className="text-sm text-slate-600">
                      {functionalAssessment?.assessmentData.healthGoals || 'Add your personal goal in My Check-In.'}
                    </p>
                  </div>
                </div>
              </section>

              {/* 5 Simple Stages */}
              <section className="calm-card p-6 sm:p-7 space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-[#0F172A]">Functional Medicine Journey Roadmap</h3>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Tap any step to see what to focus on next.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  {activeRoadmap.stages.map((stage) => {
                    const meta = STAGE_STATUS_META[stage.status] || STAGE_STATUS_META.not_started;
                    const Icon = meta.icon;
                    const isSelected = selectedStage?.stageNumber === stage.stageNumber;
                    return (
                      <button
                        key={stage.stageNumber}
                        type="button"
                        onClick={() => {
                          setSelectedStageNumber(stage.stageNumber);
                          setStageDetailsOpen(false);
                        }}
                        className={`text-left p-4 rounded-2xl border transition-all flex flex-col gap-3 min-h-[144px] ${
                          isSelected
                            ? 'bg-[#E6F7F5]/60 border-teal-500 ring-2 ring-teal-100'
                            : 'bg-[#F7FAFD] border-slate-200 hover:border-teal-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${meta.nodeClass}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="text-sm font-bold text-slate-700 tabular-nums">{stage.progressPercent}%</span>
                        </div>
                        <p className="text-[15px] font-bold text-[#0F172A] leading-snug">
                          {FRIENDLY_STAGE_TITLES[stage.stageNumber] || stage.title}
                        </p>
                        <div className="mt-auto space-y-1.5">
                          <p className={`text-xs font-semibold ${meta.textClass}`}>{meta.label}</p>
                          <div className="h-2 w-full rounded-full bg-white overflow-hidden">
                            <div className="h-full bg-teal-600 rounded-full" style={{ width: `${stage.progressPercent}%` }} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Clean Selected Step Summary + Expandable Details */}
                {selectedStage && (
                  <div className="calm-subcard p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5 max-w-2xl">
                        <h4 className="text-lg font-bold text-[#0F172A]">
                          {FRIENDLY_STAGE_TITLES[selectedStage.stageNumber] || selectedStage.title}
                        </h4>
                        <p className="text-[15px] text-slate-700 leading-relaxed">{selectedStage.explanation}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setStageDetailsOpen((v) => !v)}
                        className="self-start min-h-[40px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-teal-800 hover:bg-[#E6F7F5] inline-flex items-center gap-1.5 shrink-0"
                      >
                        {stageDetailsOpen ? 'Hide Details' : 'View Details'}
                        {stageDetailsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* A few clear action items */}
                    {selectedStage.keyActions.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-[#0F172A]">Simple things to try</p>
                        <ul className="space-y-1.5 text-[15px] text-slate-700">
                          {selectedStage.keyActions.slice(0, stageDetailsOpen ? undefined : 3).map((act, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-1" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Expandable deeper info + status controls */}
                    {stageDetailsOpen && (
                      <div className="pt-4 border-t border-blue-100 space-y-4">
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <span className="font-semibold text-slate-800">Update this step:</span>
                          <select
                            aria-label="Update step status"
                            value={selectedStage.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as RoadmapStageStatus;
                              const nextPct =
                                nextStatus === 'completed'
                                  ? 100
                                  : nextStatus === 'not_started'
                                    ? 0
                                    : Math.max(selectedStage.progressPercent || 40, 25);
                              updateFunctionalStageStatus(activeRoadmap.id, selectedStage.stageNumber, nextStatus, nextPct);
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-medium"
                          >
                            <option value="not_started">Up next</option>
                            <option value="in_progress">In progress</option>
                            <option value="needs_review">Check in</option>
                            <option value="completed">Done</option>
                          </select>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              aria-label="Step progress percent"
                              value={selectedStage.progressPercent}
                              onChange={(e) => {
                                const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                                updateFunctionalStageStatus(activeRoadmap.id, selectedStage.stageNumber, selectedStage.status, val);
                              }}
                              className="w-20 min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white tabular-nums"
                            />
                            <span className="text-slate-600">%</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          {selectedStage.documentedFindings.length > 0 && (
                            <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-1.5">
                              <p className="font-bold text-[#0F172A]">From your health records</p>
                              <ul className="list-disc list-inside space-y-1 text-slate-700">
                                {selectedStage.documentedFindings.map((item, i) => <li key={i}>{item}</li>)}
                              </ul>
                            </div>
                          )}
                          {selectedStage.possibleFactors.length > 0 && (
                            <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-1.5">
                              <p className="font-bold text-[#0F172A]">Things that may play a part</p>
                              <ul className="list-disc list-inside space-y-1 text-slate-700">
                                {selectedStage.possibleFactors.map((item, i) => <li key={i}>{item}</li>)}
                              </ul>
                            </div>
                          )}
                          {selectedStage.professionalQuestions.length > 0 && (
                            <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-1.5 md:col-span-2">
                              <p className="font-bold text-[#0F172A]">Good questions to ask your doctor</p>
                              <ul className="list-disc list-inside space-y-1 text-slate-700">
                                {selectedStage.professionalQuestions.map((item, i) => <li key={i}>{item}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Quick Everyday Wellness Tips */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(
                  [
                    ['Nutrition', activeRoadmap.lifestylePlan.nutrition],
                    ['Fitness', activeRoadmap.lifestylePlan.physicalActivity],
                    ['Sleep', activeRoadmap.lifestylePlan.sleep],
                    ['Stress', activeRoadmap.lifestylePlan.stressManagement],
                    ['Daily Lifestyle', [...activeRoadmap.lifestylePlan.dailyHabits, ...activeRoadmap.lifestylePlan.hydration]],
                    ['Routine Care', activeRoadmap.lifestylePlan.preventiveCare],
                  ] as Array<[string, string[]]>
                ).map(([label, items]) => (
                  <div key={label} className="calm-card p-5 space-y-2">
                    <h4 className="text-base font-bold text-[#0F172A]">{label}</h4>
                    {items.length === 0 ? (
                      <p className="text-sm text-slate-500">No tips added yet.</p>
                    ) : (
                      <ul className="space-y-1.5 text-sm text-slate-700">
                        {items.slice(0, 2).map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </section>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setTab('actions')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
                >
                  Open My Daily Habits
                </button>
                <button
                  type="button"
                  onClick={() => setTab('domains')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold hover:bg-[#F0F6FC]"
                >
                  Explore All 10 Health Areas
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('reports')}
                  className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-teal-700 hover:underline"
                >
                  See My Reports
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: DAILY HABITS */}
      {tab === 'actions' && (
        <div className="space-y-6">
          {activeRoadmap && (
            <section className="calm-card p-6 space-y-4">
              <h3 className="text-lg font-bold text-[#0F172A]">Add a small habit</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newTaskTitle.trim()) return;
                  await addFunctionalTask({
                    roadmapId: activeRoadmap.id,
                    taskTitle: newTaskTitle,
                    taskDescription: newTaskDesc,
                    healthDomain: newTaskDomain,
                    schedule: newTaskSchedule,
                  });
                  setNewTaskTitle('');
                  setNewTaskDesc('');
                }}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3"
              >
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g., 15-minute evening walk"
                  className="sm:col-span-4 min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  placeholder="Short note (optional)"
                  className="sm:col-span-3 min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
                <select
                  value={newTaskDomain}
                  onChange={(e) => setNewTaskDomain(e.target.value)}
                  className="sm:col-span-2 min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  {FUNCTIONAL_DOMAINS.map((d) => (
                    <option key={d.name} value={d.name}>{friendlyDomainName(d.name)}</option>
                  ))}
                </select>
                <select
                  value={newTaskSchedule}
                  onChange={(e) => setNewTaskSchedule(e.target.value as 'daily' | 'weekly')}
                  className="sm:col-span-1 min-h-[44px] px-2.5 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </form>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(
              [
                ['Every Day', dailyTasks, dailyDone],
                ['Every Week', weeklyTasks, weeklyDone],
              ] as const
            ).map(([heading, list, done]) => {
              const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
              return (
                <section key={heading} className="calm-card p-6 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-lg font-bold text-[#0F172A]">{heading}</h4>
                      <span className="text-sm font-semibold text-teal-700 tabular-nums">
                        {done} of {list.length} done
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-teal-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  {list.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">No habits added yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {list.map((t) => {
                        const completed = t.completionStatus === 'completed';
                        return (
                          <div
                            key={t.id}
                            className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                              completed ? 'bg-emerald-50/60 border-emerald-200' : 'bg-[#F7FAFD] border-slate-200/80'
                            }`}
                          >
                            <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                              <input
                                type="checkbox"
                                checked={completed}
                                onChange={() => toggleFunctionalTask(t.id)}
                                className="mt-1 w-5 h-5 rounded accent-teal-600 shrink-0"
                              />
                              <div className="space-y-0.5 min-w-0">
                                <p className={`text-[15px] font-semibold ${completed ? 'line-through text-slate-500' : 'text-[#0F172A]'}`}>
                                  {t.taskTitle}
                                </p>
                                {t.taskDescription && <p className="text-sm text-slate-600">{t.taskDescription}</p>}
                                <p className="text-xs text-teal-700">{friendlyDomainName(t.healthDomain)}</p>
                              </div>
                            </label>
                            <button
                              type="button"
                              onClick={() => deleteFunctionalTask(t.id)}
                              aria-label={`Remove ${t.taskTitle}`}
                              className="p-2 text-slate-400 hover:text-rose-700 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: 10 FRIENDLY HEALTH AREAS */}
      {tab === 'domains' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-3">
            {FUNCTIONAL_DOMAINS.map((meta) => {
              const rec = domainLookup.get(meta.name);
              const status: DomainFocusStatus = rec?.focusStatus || 'insufficient_data';
              const sMeta = DOMAIN_STATUS_META[status];
              const active = selectedDomainName === meta.name;
              return (
                <button
                  key={meta.name}
                  type="button"
                  onClick={() => setSelectedDomainName(meta.name)}
                  className={`text-left p-4 rounded-2xl border transition-colors ${
                    active
                      ? 'bg-[#E6F7F5]/70 border-teal-500 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[15px] font-bold text-[#0F172A]">{friendlyDomainName(meta.name)}</p>
                    <span className={`text-xs font-semibold ${sMeta.textClass}`}>{sMeta.label}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <section className="lg:col-span-7 calm-card p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-2xl font-bold text-[#0F172A]">{friendlyDomainName(selectedDomainMeta.name)}</h3>
                <p className="text-[15px] text-slate-600 mt-1">{selectedDomainMeta.description}</p>
              </div>
              <span className={`text-sm font-semibold ${DOMAIN_STATUS_META[selectedDomainRecord?.focusStatus || 'insufficient_data'].textClass}`}>
                {DOMAIN_STATUS_META[selectedDomainRecord?.focusStatus || 'insufficient_data'].label}
              </span>
            </div>

            <div className="calm-subcard p-5 space-y-1.5">
              <p className="text-sm font-bold text-[#0F172A]">In simple words</p>
              <p className="text-[15px] text-slate-700 leading-relaxed">
                {selectedDomainRecord?.educationalOverview || selectedDomainMeta.educationalOverview}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="bg-[#F7FAFD] rounded-xl p-4 border border-slate-200/80 space-y-1.5">
                <p className="font-bold text-[#0F172A]">Your saved results</p>
                {selectedDomainRecord?.reportFindings?.length ? (
                  <ul className="list-disc list-inside space-y-1 text-slate-700">
                    {selectedDomainRecord.reportFindings.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                ) : (
                  <p className="text-slate-500">Nothing linked here yet.</p>
                )}
              </div>

              <div className="bg-[#F7FAFD] rounded-xl p-4 border border-slate-200/80 space-y-1.5">
                <p className="font-bold text-[#0F172A]">Questions for your doctor</p>
                <ul className="list-disc list-inside space-y-1 text-slate-700">
                  {(selectedDomainRecord?.doctorQuestions?.length
                    ? selectedDomainRecord.doctorQuestions
                    : selectedDomainMeta.generalQuestions
                  )
                    .slice(0, 3)
                    .map((q, i) => <li key={i}>{q}</li>)}
                </ul>
              </div>
            </div>

            {/* Expandable Details */}
            <button
              type="button"
              onClick={() => setDomainDetailsOpen((v) => !v)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-teal-800 hover:bg-[#E6F7F5] inline-flex items-center gap-1.5"
            >
              {domainDetailsOpen ? 'Hide More Details' : 'View More Details'}
              {domainDetailsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {domainDetailsOpen && (
              <div className="space-y-4 pt-3 border-t border-slate-100 text-sm">
                {(selectedDomainRecord?.reportedConcerns?.length || 0) > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-[#0F172A]">Concerns you mentioned</p>
                    <ul className="list-disc list-inside text-slate-700">
                      {selectedDomainRecord!.reportedConcerns.map((x, i) => <li key={i}>{x}</li>)}
                    </ul>
                  </div>
                )}
                {(selectedDomainRecord?.lifestyleFactors?.length || selectedDomainRecord?.evidenceInformedConsiderations?.length) ? (
                  <div className="space-y-1">
                    <p className="font-bold text-[#0F172A]">Helpful lifestyle ideas</p>
                    <ul className="list-disc list-inside text-slate-700">
                      {[...(selectedDomainRecord?.lifestyleFactors || []), ...(selectedDomainRecord?.evidenceInformedConsiderations || [])].map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {(selectedDomainRecord?.areasForAssessment?.length || 0) > 0 && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                    <p className="font-bold">Worth discussing with your doctor</p>
                    <ul className="list-disc list-inside">
                      {selectedDomainRecord!.areasForAssessment.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Simple Personal Notes */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#0F172A]">Your personal notes</p>
                <select
                  value={domainStatusDraft}
                  onChange={(e) => setDomainStatusDraft(e.target.value as DomainFocusStatus)}
                  className="min-h-[40px] px-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="insufficient_data">Add info</option>
                  <option value="on_track">Going well</option>
                  <option value="focus">Focus now</option>
                  <option value="needs_review">Worth checking</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={domainNotesDraft}
                onChange={(e) => {
                  setDomainNotesDraft(e.target.value);
                  setDomainSavedMsg(false);
                }}
                placeholder="Write a note or reminder for yourself..."
                className="w-full px-4 py-3 text-[15px] rounded-xl border border-slate-300"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-emerald-700 font-medium">
                  {domainSavedMsg ? 'Saved!' : ''}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await updateFunctionalDomainNotes(selectedDomainName, domainNotesDraft, domainStatusDraft);
                    setDomainSavedMsg(true);
                  }}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
                >
                  Save Note
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: MY CHECK-IN (ASSESSMENT) */}
      {tab === 'assessment' && (
        <form onSubmit={handleSaveAssessmentOnly} className="calm-card p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h3 className="text-2xl font-bold text-[#0F172A]">Tell Us About Your Everyday Health</h3>
            <p className="text-[15px] text-slate-600">
              We already filled in what you shared before. Every question is optional—answer only what you want.
            </p>
          </div>

          <div className="calm-subcard p-4 flex items-start gap-2.5 text-sm text-slate-700">
            <Info className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <span>
              Linked automatically: Profile ({profile ? 'Ready' : 'Empty'}), {history.length} history notes,{' '}
              {medications.filter((m) => m.active).length} medicines, and {reports.length} reports.
            </span>
          </div>

          <div className="space-y-4">
            <h4 className="text-base font-bold text-[#0F172A]">Your Goal &amp; Basics</h4>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">What would you most like to improve?</span>
              <textarea
                rows={2}
                value={formData.healthGoals}
                onChange={(e) => setFormData((p) => ({ ...p, healthGoals: e.target.value }))}
                placeholder="e.g., Feel more rested, walk more comfortably, keep my heart healthy..."
                className="w-full px-4 py-3 text-[15px] rounded-xl border border-slate-300"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Age</span>
                <input
                  type="text"
                  value={formData.age || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, age: e.target.value }))}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Biological Sex</span>
                <input
                  type="text"
                  value={formData.biologicalSex || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, biologicalSex: e.target.value }))}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Height (cm)</span>
                <input
                  type="text"
                  value={formData.heightCm || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, heightCm: e.target.value }))}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300 tabular-nums"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Weight (kg)</span>
                <input
                  type="text"
                  value={formData.weightKg || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, weightKg: e.target.value }))}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300 tabular-nums"
                />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-base font-bold text-[#0F172A]">Sleep, Food &amp; Daily Routine</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">How do you eat?</span>
                <input
                  type="text"
                  value={formData.dietPreference || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, dietPreference: e.target.value }))}
                  placeholder="e.g., Vegetarian, balanced"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Exercise or walks</span>
                <input
                  type="text"
                  value={formData.exerciseRoutine || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, exerciseRoutine: e.target.value }))}
                  placeholder="e.g., 30-minute walk"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Hours of sleep</span>
                <input
                  type="text"
                  value={formData.sleepDuration || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, sleepDuration: e.target.value }))}
                  placeholder="e.g., 7 hours"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Stress level</span>
                <select
                  value={formData.stressLevel || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, stressLevel: e.target.value }))}
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300 bg-white"
                >
                  <option value="">Skip</option>
                  <option value="Low">Low</option>
                  <option value="Moderate">Medium</option>
                  <option value="High">High</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Energy during the day</span>
                <input
                  type="text"
                  value={formData.energyLevel || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, energyLevel: e.target.value }))}
                  placeholder="e.g., Tired in the afternoon"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Digestion</span>
                <input
                  type="text"
                  value={formData.digestiveHealth || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, digestiveHealth: e.target.value }))}
                  placeholder="Skip if fine"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-base font-bold text-[#0F172A]">Health Background (Optional)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Health conditions</span>
                <input
                  type="text"
                  value={formData.existingConditions || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, existingConditions: e.target.value }))}
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Allergies</span>
                <input
                  type="text"
                  value={formData.allergies || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, allergies: e.target.value }))}
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Current medicines</span>
                <input
                  type="text"
                  value={formData.currentMedications || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, currentMedications: e.target.value }))}
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Family health history</span>
                <input
                  type="text"
                  value={formData.familyHistory || ''}
                  onChange={(e) => setFormData((p) => ({ ...p, familyHistory: e.target.value }))}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
                />
              </label>
            </div>
          </div>

          <div className="calm-subcard p-5">
            <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.consentGiven}
                onChange={(e) => setFormData((p) => ({ ...p, consentGiven: e.target.checked }))}
                className="mt-1 w-5 h-5 rounded accent-teal-600 shrink-0"
              />
              <span>
                I understand this Functional Medicine Journey shares general wellness tips (not a diagnosis) and agree to use my saved information to build it.
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              {geminiConfigured ? 'Ready to build your personalized journey.' : 'Saving answers works anytime; AI journey creation requires server configuration.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50"
              >
                Save My Answers
              </button>
              <button
                type="button"
                disabled={generating || !formData.consentGiven}
                onClick={() => handleGenerateRoadmap('Updated from your latest check-in.')}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {generating ? 'Building Your Journey...' : 'Build My Journey'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 5: PAST JOURNEYS */}
      {tab === 'versions' && (
        <div className="space-y-6">
          <section className="calm-card p-6 space-y-4">
            <h3 className="text-xl font-bold text-[#0F172A]">Your Saved Journeys</h3>
            {functionalRoadmaps.length === 0 ? (
              <p className="text-sm text-slate-500">No saved journeys yet.</p>
            ) : (
              <div className="space-y-3">
                {functionalRoadmaps.map((rm) => (
                  <div
                    key={rm.id}
                    className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      rm.status === 'active' ? 'bg-[#E6F7F5]/50 border-teal-200' : 'bg-[#F7FAFD] border-slate-200'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-[15px] font-bold text-[#0F172A]">
                        Plan {rm.versionNumber}: {rm.roadmapTitle}{' '}
                        <span className="text-sm font-semibold text-teal-700">
                          {rm.status === 'active' ? '· Current' : '· Older'}
                        </span>
                      </p>
                      <p className="text-sm text-slate-600">{rm.changeSummary || rm.roadmapSummary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadRoadmap(rm)}
                      className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-4 h-4 text-teal-700" /> Save
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {activeRoadmap && comparedRoadmap && (
            <section className="calm-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-base font-bold text-[#0F172A]">Compare With an Earlier Plan</h4>
                <select
                  value={comparedRoadmap.id}
                  onChange={(e) => setCompareRoadmapId(e.target.value)}
                  className="min-h-[40px] px-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  {archivedRoadmaps.map((rm) => (
                    <option key={rm.id} value={rm.id}>Plan {rm.versionNumber}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {[comparedRoadmap, activeRoadmap].map((rm) => (
                  <div key={rm.id} className="calm-subcard p-4 space-y-2">
                    <p className="font-bold text-[#0F172A]">
                      Plan {rm.versionNumber} ({rm.status === 'active' ? 'Current' : 'Older'})
                    </p>
                    <p className="text-slate-700">{rm.roadmapSummary}</p>
                    <div className="space-y-1.5 pt-1">
                      {rm.stages.map((s) => (
                        <div key={s.stageNumber} className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200">
                          <span className="truncate">{FRIENDLY_STAGE_TITLES[s.stageNumber] || s.title}</span>
                          <span className="font-semibold text-teal-700 ml-2 tabular-nums">{s.progressPercent}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
