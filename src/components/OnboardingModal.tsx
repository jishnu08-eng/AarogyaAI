import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';

export function OnboardingModal() {
  const { authMode, profile, saveProfile } = useAuthData();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [dateOfBirth, setDateOfBirth] = useState(profile?.dateOfBirth || '');
  const [biologicalSex, setBiologicalSex] = useState(profile?.biologicalSex || '');
  const [heightCm, setHeightCm] = useState(profile?.heightCm ? String(profile.heightCm) : '');
  const [weightKg, setWeightKg] = useState(profile?.weightKg ? String(profile.weightKg) : '');
  const [allergies, setAllergies] = useState(profile?.allergies || '');
  const [existingConditions, setExistingConditions] = useState(profile?.existingConditions || '');
  const [currentMedications, setCurrentMedications] = useState(profile?.currentMedications || '');
  const [emergencyContact, setEmergencyContact] = useState(profile?.emergencyContact || '');
  const [dataProcessingConsent, setDataProcessingConsent] = useState(false);
  const [aiContextConsent, setAiContextConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (authMode !== 'google' || !profile || profile.onboardingCompleted) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent, skipOptional = false) => {
    e.preventDefault();
    setError(null);
    if (!dataProcessingConsent) {
      setError('Please check the consent box below so we can safely save your profile.');
      return;
    }
    setSaving(true);
    try {
      await saveProfile({
        fullName: fullName.trim() || profile.fullName || 'AarogyaAI User',
        dateOfBirth: skipOptional ? undefined : dateOfBirth.trim() || undefined,
        biologicalSex: skipOptional ? undefined : biologicalSex.trim() || undefined,
        heightCm: !skipOptional && heightCm ? Number(heightCm) : undefined,
        weightKg: !skipOptional && weightKg ? Number(weightKg) : undefined,
        allergies: skipOptional ? undefined : allergies.trim() || undefined,
        existingConditions: skipOptional ? undefined : existingConditions.trim() || undefined,
        currentMedications: skipOptional ? undefined : currentMedications.trim() || undefined,
        emergencyContact: skipOptional ? undefined : emergencyContact.trim() || undefined,
        dataProcessingConsent,
        aiContextConsent,
        onboardingCompleted: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your details right now.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 sm:p-8 my-8 space-y-6 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#E6F7F5] text-teal-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">Welcome! Let&apos;s set up your profile</h2>
            <p className="text-[15px] text-slate-600 mt-1">
              Every health question below is optional. You can skip them now and update anytime.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Your Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Date of Birth (Optional)</span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Biological Sex (Optional)</span>
              <select
                value={biologicalSex}
                onChange={(e) => setBiologicalSex(e.target.value)}
                className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300 bg-white"
              >
                <option value="">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Intersex / Other">Intersex / Other</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Height (cm)</span>
                <input
                  type="number"
                  min={40}
                  max={260}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="170"
                  className="w-full min-h-[44px] px-3 py-2 text-[15px] rounded-xl border border-slate-300 tabular-nums"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Weight (kg)</span>
                <input
                  type="number"
                  min={10}
                  max={350}
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="68"
                  className="w-full min-h-[44px] px-3 py-2 text-[15px] rounded-xl border border-slate-300 tabular-nums"
                />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Allergies (Optional)</span>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="e.g., Penicillin, peanuts"
                className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Emergency Contact (Optional)</span>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Name and phone number"
                className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Health Conditions (Optional)</span>
              <input
                type="text"
                value={existingConditions}
                onChange={(e) => setExistingConditions(e.target.value)}
                placeholder="e.g., Asthma, thyroid"
                className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">Current Medicines (Optional)</span>
              <input
                type="text"
                value={currentMedications}
                onChange={(e) => setCurrentMedications(e.target.value)}
                placeholder="e.g., Vitamin D3"
                className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300"
              />
            </label>
          </div>

          <div className="calm-subcard p-4 space-y-3">
            <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={dataProcessingConsent}
                onChange={(e) => setDataProcessingConsent(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 accent-teal-600"
              />
              <span>
                <strong>Required:</strong> I understand AarogyaAI gives general health information (not medical diagnoses)
                and agree to store my records privately in my account.
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={aiContextConsent}
                onChange={(e) => setAiContextConsent(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 accent-teal-600"
              />
              <span>
                <strong>Optional:</strong> Allow AarogyaAI to use my summaries when building my Functional Medicine Journey and explanations.
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSubmit(e, true)}
              className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-xl border border-slate-200"
            >
              Skip for Now
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Continue to Home'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
