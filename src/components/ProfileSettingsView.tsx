import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';

export function ProfileSettingsView({ mode }: { mode: 'profile' | 'settings' }) {
  const { authMode, firebaseUser, profile, saveProfile, resetDemoData, geminiConfigured, logout } = useAuthData();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [dateOfBirth, setDateOfBirth] = useState(profile?.dateOfBirth || '');
  const [biologicalSex, setBiologicalSex] = useState(profile?.biologicalSex || '');
  const [heightCm, setHeightCm] = useState(profile?.heightCm ? String(profile.heightCm) : '');
  const [weightKg, setWeightKg] = useState(profile?.weightKg ? String(profile.weightKg) : '');
  const [allergies, setAllergies] = useState(profile?.allergies || '');
  const [existingConditions, setExistingConditions] = useState(profile?.existingConditions || '');
  const [currentMedications, setCurrentMedications] = useState(profile?.currentMedications || '');
  const [emergencyContact, setEmergencyContact] = useState(profile?.emergencyContact || '');
  const [dataProcessingConsent, setDataProcessingConsent] = useState(Boolean(profile?.dataProcessingConsent));
  const [aiContextConsent, setAiContextConsent] = useState(Boolean(profile?.aiContextConsent));
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setDateOfBirth(profile.dateOfBirth || '');
      setBiologicalSex(profile.biologicalSex || '');
      setHeightCm(profile.heightCm ? String(profile.heightCm) : '');
      setWeightKg(profile.weightKg ? String(profile.weightKg) : '');
      setAllergies(profile.allergies || '');
      setExistingConditions(profile.existingConditions || '');
      setCurrentMedications(profile.currentMedications || '');
      setEmergencyContact(profile.emergencyContact || '');
      setDataProcessingConsent(Boolean(profile.dataProcessingConsent));
      setAiContextConsent(Boolean(profile.aiContextConsent));
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await saveProfile({
        fullName: fullName.trim() || 'AarogyaAI User',
        dateOfBirth: dateOfBirth.trim() || undefined,
        biologicalSex: biologicalSex.trim() || undefined,
        heightCm: heightCm ? Number(heightCm) : undefined,
        weightKg: weightKg ? Number(weightKg) : undefined,
        allergies: allergies.trim() || undefined,
        existingConditions: existingConditions.trim() || undefined,
        currentMedications: currentMedications.trim() || undefined,
        emergencyContact: emergencyContact.trim() || undefined,
        dataProcessingConsent,
        aiContextConsent,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {mode === 'profile' ? (
        <section className="calm-card p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">Your Profile</h2>
            <p className="text-[15px] text-slate-600 mt-0.5">
              {authMode === 'judge_demo'
                ? 'You can edit this sample profile freely while exploring.'
                : `Signed in as ${firebaseUser?.email || 'your account'}`}
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Your Name</span>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Date of Birth</span>
                <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Biological Sex (Optional)</span>
                <select value={biologicalSex} onChange={(e) => setBiologicalSex(e.target.value)} className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300 bg-white">
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Intersex / Other">Intersex / Other</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">Height (cm)</span>
                  <input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="w-full min-h-[44px] px-3 py-2 text-[15px] rounded-xl border border-slate-300 tabular-nums" />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">Weight (kg)</span>
                  <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full min-h-[44px] px-3 py-2 text-[15px] rounded-xl border border-slate-300 tabular-nums" />
                </label>
              </div>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Allergies</span>
                <input type="text" value={allergies} onChange={(e) => setAllergies(e.target.value)} className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Emergency Contact</span>
                <input type="text" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Health Conditions</span>
                <input type="text" value={existingConditions} onChange={(e) => setExistingConditions(e.target.value)} className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Current Medicines</span>
                <input type="text" value={currentMedications} onChange={(e) => setCurrentMedications(e.target.value)} className="w-full min-h-[44px] px-4 py-2 text-[15px] rounded-xl border border-slate-300" />
              </label>
            </div>

            {savedNotice && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                Your profile has been saved.
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>
      ) : (
        <section className="calm-card p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#E6F7F5] text-teal-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">Privacy &amp; Settings</h2>
              <p className="text-[15px] text-slate-600">Manage how your health information is saved and used.</p>
            </div>
          </div>

          <div className="calm-subcard p-5 space-y-4 text-sm">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={dataProcessingConsent}
                onChange={async (e) => {
                  const val = e.target.checked;
                  setDataProcessingConsent(val);
                  await saveProfile({ dataProcessingConsent: val });
                }}
                className="mt-1 w-5 h-5 rounded accent-teal-600 shrink-0"
              />
              <span>
                <strong>Save my records privately:</strong> Keep my health information safe inside my own account.
              </span>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={aiContextConsent}
                onChange={async (e) => {
                  const val = e.target.checked;
                  setAiContextConsent(val);
                  await saveProfile({ aiContextConsent: val });
                }}
                className="mt-1 w-5 h-5 rounded accent-teal-600 shrink-0"
              />
              <span>
                <strong>Personalize my health tips:</strong> Allow my Functional Medicine Journey and summaries to use the information I have saved.
              </span>
            </label>
          </div>

          <p className="text-sm text-slate-600">
            Account mode: <strong>{authMode === 'judge_demo' ? 'Sample Demo Mode' : 'Private Signed-In Account'}</strong>
            {' · '}
            Smart summaries: <strong>{geminiConfigured ? 'Ready' : 'Limited'}</strong>
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            {authMode === 'judge_demo' && (
              <button
                type="button"
                onClick={resetDemoData}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-teal-300 bg-white text-teal-800 text-sm font-semibold hover:bg-[#E6F7F5] inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Sample Data
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800"
            >
              Sign Out
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
