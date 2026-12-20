import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  PhoneCall,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';
import { BODY_REGIONS } from '../data/anatomyRegions';
import { SymptomRecord } from '../types/health';

const QUICK_SYMPTOMS = [
  'Headache',
  'Cough or sore throat',
  'Stomach discomfort',
  'Back or joint pain',
  'Feeling tired',
  'Fever',
];

const QUICK_DURATIONS = ['Started today', 'A few days', 'About a week', 'Over 2 weeks'];
const SEVERITY_CHOICES = ['Mild', 'Moderate', 'Strong'];
const FREQUENCY_CHOICES = ['Comes and goes', 'Constant', 'Only when moving', 'Worse at night'];

export function SymptomCheckerView() {
  const {
    symptoms,
    addSymptom,
    deleteSymptom,
    selectedBodyRegionId,
    setSelectedBodyRegionId,
    setActiveSection,
  } = useAuthData();

  const [step, setStep] = useState<number>(1);
  const [symptomText, setSymptomText] = useState('');
  const [duration, setDuration] = useState('');
  const [severity, setSeverity] = useState('Mild');
  const [frequency, setFrequency] = useState('Comes and goes');
  const [additionalSymptoms, setAdditionalSymptoms] = useState('');
  const [modifiers, setModifiers] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<SymptomRecord | null>(null);

  const selectedRegion = useMemo(
    () =>
      BODY_REGIONS.find((r) => r.id === selectedBodyRegionId) ||
      BODY_REGIONS.find((r) => r.id === 'chest') ||
      BODY_REGIONS[0],
    [selectedBodyRegionId],
  );

  const totalSteps = 5;

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!symptomText.trim()) {
      setStep(1);
      setErrorMsg('Please tell us what is bothering you first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/ai/symptom-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptoms: symptomText.trim(),
          bodyRegion: selectedRegion.name,
          duration: duration.trim() || 'Not specified',
          severity,
          frequency,
          additionalSymptoms: additionalSymptoms.trim(),
          modifiers: modifiers.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || 'We could not finish your check right now. Please try again.');
        return;
      }

      const saved = await addSymptom({
        symptoms: symptomText.trim(),
        bodyRegion: selectedRegion.id,
        duration: duration.trim() || 'Not specified',
        severity,
        frequency,
        additionalSymptoms: additionalSymptoms.trim() || undefined,
        modifiers: modifiers.trim() || undefined,
        emergencyFlagged: Boolean(data.emergencyFlagged),
        structuredGuidance: {
          symptomSummary: data.symptomSummary,
          possibleExplanations: data.possibleExplanations || [],
          warningSigns: data.warningSigns || [],
          recommendedNextSteps: data.recommendedNextSteps || [],
          professionalEvaluationAdvisable: data.professionalEvaluationAdvisable || '',
          doctorQuestions: data.doctorQuestions || [],
          emergencyNumber: data.emergencyNumber || '112',
        },
      });
      setLatestResult(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const startNewCheck = () => {
    setLatestResult(null);
    setStep(1);
    setSymptomText('');
    setDuration('');
    setSeverity('Mild');
    setFrequency('Comes and goes');
    setAdditionalSymptoms('');
    setModifiers('');
    setErrorMsg(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Permanent Calm Emergency Notice */}
      <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
        <PhoneCall className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
        <p className="text-sm text-rose-950 leading-relaxed">
          <strong>Need urgent help? Call 112 right away</strong> if you have chest pain, trouble breathing,
          sudden weakness, heavy bleeding, or feel faint.
        </p>
      </div>

      {/* Main Conversational Step-by-Step Card */}
      {!latestResult ? (
        <section className="calm-card p-6 sm:p-10 space-y-7">
          {/* Progress */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-600">
              <span>Step {step} of {totalSteps}</span>
              <span className="text-teal-700">Simple Symptom Guide</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all duration-300"
                style={{ width: `${(step / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800" role="alert">
              {errorMsg}
            </div>
          )}

          {/* Step 1 */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">What is bothering you?</h2>
                <p className="text-base text-slate-600">Pick one below or type in your own words.</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {QUICK_SYMPTOMS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSymptomText(item)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                      symptomText === item
                        ? 'bg-[#E6F7F5] border-teal-500 text-teal-900'
                        : 'bg-[#F7FAFD] border-slate-200 text-slate-700 hover:bg-[#F0F6FC]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={symptomText}
                onChange={(e) => setSymptomText(e.target.value)}
                placeholder="For example: My right knee aches when I climb stairs..."
                className="w-full px-4 py-3.5 text-base rounded-2xl border border-slate-300 bg-white"
              />
            </div>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">Where do you feel it?</h2>
                <p className="text-base text-slate-600">Choose the closest part of your body.</p>
              </div>
              <select
                aria-label="Body part"
                value={selectedBodyRegionId}
                onChange={(e) => setSelectedBodyRegionId(e.target.value)}
                className="w-full min-h-[50px] px-4 py-3 text-base rounded-2xl border border-slate-300 bg-white"
              >
                {BODY_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setActiveSection('body3d')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-teal-200 bg-[#E6F7F5]/60 text-teal-900 text-sm font-semibold hover:bg-[#E6F7F5] inline-flex items-center gap-2"
              >
                <Activity className="w-4 h-4" />
                Or tap it on the 3D Body
              </button>
            </div>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">When did it start?</h2>
                <p className="text-base text-slate-600">Tap an option or write it below.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {QUICK_DURATIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDuration(opt)}
                    className={`min-h-[52px] px-5 py-3 rounded-2xl text-base font-semibold border text-left transition-colors ${
                      duration === opt
                        ? 'bg-[#E6F7F5] border-teal-500 text-teal-900'
                        : 'bg-[#F7FAFD] border-slate-200 text-slate-700 hover:bg-[#F0F6FC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="Or type (e.g., 3 days ago)"
                className="w-full min-h-[48px] px-4 py-3 text-base rounded-2xl border border-slate-300"
              />
            </div>
          )}

          {/* Step 4 */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">How strong does it feel?</h2>
                <p className="text-base text-slate-600">Choose what feels closest right now.</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {SEVERITY_CHOICES.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSeverity(opt)}
                    className={`min-h-[60px] px-4 py-3 rounded-2xl text-base font-bold border transition-colors ${
                      severity === opt
                        ? 'bg-[#E6F7F5] border-teal-500 text-teal-900'
                        : 'bg-[#F7FAFD] border-slate-200 text-slate-700 hover:bg-[#F0F6FC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              <div className="space-y-2.5 pt-2">
                <p className="text-sm font-semibold text-slate-700">How often do you feel it?</p>
                <div className="flex flex-wrap gap-2.5">
                  {FREQUENCY_CHOICES.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFrequency(opt)}
                      className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold border ${
                        frequency === opt
                          ? 'bg-[#E6F7F5] border-teal-500 text-teal-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 5 */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">Anything else we should know?</h2>
                <p className="text-base text-slate-600">Both boxes are optional.</p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-slate-700">Any other symptoms?</span>
                <input
                  type="text"
                  value={additionalSymptoms}
                  onChange={(e) => setAdditionalSymptoms(e.target.value)}
                  placeholder="e.g., mild swelling, fever"
                  className="w-full min-h-[48px] px-4 py-3 text-base rounded-2xl border border-slate-300"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-slate-700">What makes it feel better or worse?</span>
                <input
                  type="text"
                  value={modifiers}
                  onChange={(e) => setModifiers(e.target.value)}
                  placeholder="e.g., better after resting"
                  className="w-full min-h-[48px] px-4 py-3 text-base rounded-2xl border border-slate-300"
                />
              </label>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            {step < totalSteps ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !symptomText.trim()) {
                    setErrorMsg('Please pick or type what is bothering you.');
                    return;
                  }
                  setErrorMsg(null);
                  setStep((s) => s + 1);
                }}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center gap-2"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60"
              >
                {submitting ? 'Checking...' : 'See My Guidance'}
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 text-center">
            This guide gives helpful information only. It cannot diagnose a medical condition.
          </p>
        </section>
      ) : (
        /* Friendly Final Summary */
        <section
          className={`calm-card p-6 sm:p-8 space-y-5 ${
            latestResult.emergencyFlagged ? 'border-rose-400 bg-rose-50/40' : ''
          }`}
        >
          {latestResult.emergencyFlagged && (
            <div className="p-5 rounded-2xl bg-rose-600 text-white space-y-1">
              <div className="flex items-center gap-2 font-bold text-base">
                <AlertTriangle className="w-5 h-5" />
                Please get urgent medical help — Call 112
              </div>
              <p className="text-sm text-rose-50">
                What you described may need a doctor right away.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <p className="text-sm font-semibold text-teal-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Here is what we found
              </p>
              <h2 className="text-2xl font-bold text-[#0F172A] mt-1">{latestResult.symptoms}</h2>
            </div>
            <button
              type="button"
              onClick={startNewCheck}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-[#F0F6FC] inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Check Another Symptom
            </button>
          </div>

          {latestResult.structuredGuidance && (
            <div className="space-y-4 text-[15px] text-slate-700">
              <div className="calm-subcard p-5 space-y-1">
                <p className="font-bold text-[#0F172A]">Summary</p>
                <p className="leading-relaxed">{latestResult.structuredGuidance.symptomSummary}</p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-[#0F172A]">Possible reasons</p>
                <ul className="list-disc list-inside space-y-1">
                  {latestResult.structuredGuidance.possibleExplanations.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                <p className="font-bold text-amber-950">When to see a doctor soon</p>
                <ul className="list-disc list-inside space-y-1 text-amber-900">
                  {latestResult.structuredGuidance.warningSigns.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-[#0F172A]">What to do next</p>
                <ul className="list-disc list-inside space-y-1">
                  {latestResult.structuredGuidance.recommendedNextSteps.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Past Checks */}
      {symptoms.length > 0 && (
        <section className="calm-card p-6 space-y-3">
          <h3 className="text-lg font-bold text-[#0F172A]">Past Symptom Checks</h3>
          <div className="divide-y divide-slate-100">
            {symptoms.map((sym) => (
              <div key={sym.id} className="py-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setLatestResult(sym)}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-[15px] font-semibold text-[#0F172A] truncate">{sym.symptoms}</p>
                  <p className="text-xs text-slate-500">{sym.duration} · {sym.severity}</p>
                </button>
                <button
                  type="button"
                  onClick={() => deleteSymptom(sym.id)}
                  aria-label="Remove symptom check"
                  className="p-2 text-slate-400 hover:text-rose-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
