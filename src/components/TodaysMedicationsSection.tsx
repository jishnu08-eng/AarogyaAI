import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Info,
  Pill,
  Plus,
  Sun,
  Sunrise,
  Sunset,
  Undo2,
  X,
} from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';
import {
  DayPeriod,
  DoseStatus,
  ScheduledDoseEntry,
  buildTodaysMedicationSchedule,
} from '../utils/medicationSchedule';

const PERIOD_META: Record<
  DayPeriod,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Morning: { label: 'Morning', icon: Sunrise },
  Afternoon: { label: 'Afternoon', icon: Sun },
  Evening: { label: 'Evening', icon: Sunset },
};

const STATUS_STYLE: Record<
  DoseStatus,
  { label: string; textClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  upcoming: {
    label: 'Coming up',
    textClass: 'text-sky-700',
    icon: Clock,
  },
  due_now: {
    label: 'Due now',
    textClass: 'text-amber-700',
    icon: AlertCircle,
  },
  taken: {
    label: 'Taken',
    textClass: 'text-emerald-700',
    icon: CheckCircle2,
  },
  missed: {
    label: 'Missed',
    textClass: 'text-rose-700',
    icon: AlertCircle,
  },
};

export function TodaysMedicationsSection() {
  const { medications, markMedicationTaken, openMedicationTracker } = useAuthData();

  const [now, setNow] = useState<Date>(() => new Date());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detailEntry, setDetailEntry] = useState<ScheduledDoseEntry | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const schedule = useMemo(() => buildTodaysMedicationSchedule(medications, now), [medications, now]);

  const handleConfirmDose = async (entry: ScheduledDoseEntry, taken: boolean) => {
    setBusyId(entry.id);
    try {
      await markMedicationTaken(entry.medication.id, entry.slotKey, taken);
    } finally {
      setBusyId(null);
    }
  };

  const primaryDue = schedule.dueNowList[0] || null;
  const allTakenToday = schedule.totalCount > 0 && schedule.takenCount === schedule.totalCount;

  return (
    <section
      aria-labelledby="todays-medications-heading"
      className="calm-card p-6 sm:p-7 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E6F7F5] text-teal-700 flex items-center justify-center shrink-0">
              <Pill className="w-5 h-5" />
            </span>
            <h3 id="todays-medications-heading" className="text-xl font-bold text-[#0F172A]">
              Today&apos;s Medications
            </h3>
          </div>
          <p className="text-[15px] text-slate-600 pl-[46px]">
            {schedule.totalCount === 0
              ? 'Add your medicines to get simple daily reminders.'
              : allTakenToday
                ? `All ${schedule.totalCount} medicines taken for today. Great job.`
                : `${schedule.takenCount} of ${schedule.totalCount} taken today`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={openMedicationTracker}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-[#F0F6FC] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-teal-700" />
            Add Medicine
          </button>
          <button
            type="button"
            onClick={openMedicationTracker}
            className="min-h-[42px] px-4 py-2 rounded-xl text-teal-700 hover:bg-[#E6F7F5] text-sm font-semibold"
          >
            See Full Schedule
          </button>
        </div>
      </div>

      {/* Empty State */}
      {schedule.totalCount === 0 ? (
        <div className="calm-subcard p-8 text-center space-y-3">
          <Pill className="w-9 h-9 text-teal-600 mx-auto" />
          <p className="text-base font-semibold text-[#0F172A]">No medicines scheduled today</p>
          <p className="text-[15px] text-slate-600 max-w-md mx-auto">
            Add your daily medicines here so you can easily check them off each morning, afternoon, and evening.
          </p>
          <button
            type="button"
            onClick={openMedicationTracker}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Your First Medicine
          </button>
        </div>
      ) : (
        <>
          {/* Gentle Due-Now Callout */}
          {primaryDue && (
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-amber-900">Time to take your medicine</p>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {primaryDue.medication.name}
                    {primaryDue.medication.dosage ? ` (${primaryDue.medication.dosage})` : ''}
                  </p>
                  <p className="text-sm text-slate-700">
                    {primaryDue.scheduledTimeLabel} · {primaryDue.instructions}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={busyId === primaryDue.id}
                onClick={() => handleConfirmDose(primaryDue, true)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Check className="w-4 h-4" />
                Mark as Taken
              </button>
            </div>
          )}

          {/* Simple Morning / Afternoon / Evening List */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {(['Morning', 'Afternoon', 'Evening'] as DayPeriod[]).map((period) => {
              const items = schedule.grouped[period];
              const meta = PERIOD_META[period];
              const PeriodIcon = meta.icon;

              return (
                <div key={period} className="space-y-3">
                  <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100">
                    <PeriodIcon className="w-4 h-4 text-teal-700" />
                    <h4 className="text-sm font-bold text-[#0F172A]">{meta.label}</h4>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-sm text-slate-500 py-3">Nothing scheduled</p>
                  ) : (
                    <div className="space-y-3">
                      {items.map((entry) => {
                        const statusMeta = STATUS_STYLE[entry.status];
                        const StatusIcon = statusMeta.icon;
                        const isTaken = entry.status === 'taken';
                        const isBusy = busyId === entry.id;

                        return (
                          <article
                            key={entry.id}
                            className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                              entry.status === 'taken'
                                ? 'bg-emerald-50/40 border-emerald-200/80'
                                : entry.status === 'due_now'
                                  ? 'bg-amber-50/40 border-amber-200'
                                  : 'bg-[#F7FAFD] border-slate-200/80'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-base font-bold text-[#0F172A] leading-snug">
                                  {entry.medication.name}
                                </p>
                                <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
                                  {entry.scheduledTimeLabel}
                                  {entry.instructions ? ` · ${entry.instructions}` : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span
                                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${statusMeta.textClass}`}
                              >
                                <StatusIcon className="w-4 h-4 shrink-0" />
                                {statusMeta.label}
                              </span>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setDetailEntry(entry)}
                                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white inline-flex items-center gap-1"
                                >
                                  <Info className="w-3.5 h-3.5" />
                                  Details
                                </button>
                                {isTaken ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleConfirmDose(entry, false)}
                                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
                                  >
                                    <Undo2 className="w-3.5 h-3.5" />
                                    Undo
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleConfirmDose(entry, true)}
                                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 inline-flex items-center gap-1.5"
                                  >
                                    <Check className="w-4 h-4" />
                                    {isBusy ? 'Saving...' : 'Mark as Taken'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Simple Medication Details Modal */}
      {detailEntry && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="med-detail-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-teal-700">Medicine Details</p>
                <h4 id="med-detail-title" className="text-xl font-bold text-[#0F172A] mt-0.5">
                  {detailEntry.medication.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDetailEntry(null)}
                aria-label="Close medicine details"
                className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="calm-subcard p-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Status</span>
                <span className={`font-semibold inline-flex items-center gap-1.5 ${STATUS_STYLE[detailEntry.status].textClass}`}>
                  {React.createElement(STATUS_STYLE[detailEntry.status].icon, { className: 'w-4 h-4' })}
                  {STATUS_STYLE[detailEntry.status].label}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Dose</span>
                <span className="font-semibold text-slate-900">
                  {detailEntry.medication.dosage || 'As directed by doctor'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Time</span>
                <span className="font-semibold text-slate-900">
                  {detailEntry.period} · {detailEntry.scheduledTimeLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">How often</span>
                <span className="font-semibold text-slate-900">{detailEntry.frequency}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">Next time</span>
                <span className="font-semibold text-slate-900">{detailEntry.nextDoseLabel}</span>
              </div>
              <div className="pt-2.5 border-t border-blue-100">
                <p className="text-slate-600 mb-0.5">How to take it</p>
                <p className="text-[#0F172A] font-medium">{detailEntry.instructions}</p>
              </div>
              {detailEntry.medication.notes && detailEntry.medication.notes !== detailEntry.instructions && (
                <div className="pt-2.5 border-t border-blue-100">
                  <p className="text-slate-600 mb-0.5">Notes</p>
                  <p className="text-slate-800">{detailEntry.medication.notes}</p>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Always follow your doctor&apos;s instructions. Do not change or stop your medicine without talking to them first.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = detailEntry;
                  setDetailEntry(null);
                  handleConfirmDose(target, target.status !== 'taken');
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                {detailEntry.status === 'taken' ? 'Mark Not Taken' : 'Mark as Taken'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDetailEntry(null);
                  openMedicationTracker();
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
              >
                Edit Medicines
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
