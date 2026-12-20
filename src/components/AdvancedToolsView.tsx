import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  FileSearch,
  Pill,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { AdvancedToolTab, useAuthData } from '../context/AuthDataContext';
import { GoogleMapsProviderFinder } from './GoogleMapsProviderFinder';

type ToolTab = AdvancedToolTab;

export function AdvancedToolsView() {
  const {
    advancedToolsTab: tab,
    setAdvancedToolsTab: setTab,
    medications,
    addMedication,
    toggleMedicationActive,
    deleteMedication,
    appointments,
    addAppointment,
    updateAppointmentStatus,
    deleteAppointment,
  } = useAuthData();

  const [medQuery, setMedQuery] = useState('');
  const [medResult, setMedResult] = useState<{
    medicineName: string;
    commonUses: string;
    formulationInfo: string;
    commonWarnings: string[];
    generalPrecautions: string[];
  } | null>(null);
  const [medLoading, setMedLoading] = useState(false);
  const [medError, setMedError] = useState<string | null>(null);

  const [rxResult, setRxResult] = useState<{
    readableItems: Array<{ itemText: string; confidence: 'clear' | 'uncertain'; note: string }>;
    generalNotes: string;
    uncertainFlagPresent: boolean;
  } | null>(null);
  const [rxLoading, setRxLoading] = useState(false);
  const [rxError, setRxError] = useState<string | null>(null);

  const [trackName, setTrackName] = useState('');
  const [trackDosage, setTrackDosage] = useState('');
  const [trackSchedule, setTrackSchedule] = useState('');
  const [trackTime, setTrackTime] = useState('');
  const [trackInstructions, setTrackInstructions] = useState('');

  const [apptDoctor, setApptDoctor] = useState('');
  const [apptSpecialty, setApptSpecialty] = useState('');
  const [apptFacility, setApptFacility] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptNotes, setApptNotes] = useState('');

  const runMedicineLookup = async (payload: { medicineName?: string; mimeType?: string; base64Data?: string }) => {
    setMedError(null);
    setMedLoading(true);
    try {
      const res = await fetch('/api/ai/medicine-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'medicine', ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMedError(data.message || 'Could not look up that medicine right now.');
        return;
      }
      setMedResult(data);
    } catch {
      setMedError('Connection error while looking up that medicine.');
    } finally {
      setMedLoading(false);
    }
  };

  const handleRxUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRxError(null);
    setRxLoading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result || '');
        const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        const res = await fetch('/api/ai/medicine-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'prescription', mimeType: file.type, base64Data }),
        });
        const data = await res.json();
        if (!res.ok) {
          setRxError(data.message || 'Could not read that prescription right now.');
          return;
        }
        setRxResult(data);
      } catch {
        setRxError('Connection error while reading the prescription.');
      } finally {
        setRxLoading(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="calm-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">Health Toolkit</h2>
          <p className="text-[15px] text-slate-600">
            Simple tools for your medicines, prescriptions, visits, and nearby care.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F0F6FC] rounded-2xl">
          {(
            [
              { id: 'medicine', label: 'Look Up Medicine' },
              { id: 'prescription', label: 'Prescriptions' },
              { id: 'tracker', label: 'My Medicines' },
              { id: 'providers', label: 'Find Care' },
              { id: 'appointments', label: 'My Visits' },
            ] as Array<{ id: ToolTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] px-4 py-1.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                tab === t.id ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Look Up Medicine */}
      {tab === 'medicine' && (
        <section className="calm-card p-6 sm:p-7 space-y-5">
          <div>
            <h3 className="text-xl font-bold text-[#0F172A]">Look Up a Medicine</h3>
            <p className="text-[15px] text-slate-600">
              Type a medicine name or snap a photo of the box to read what it is generally used for.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={medQuery}
              onChange={(e) => setMedQuery(e.target.value)}
              placeholder="e.g., Paracetamol, Vitamin D3..."
              className="flex-1 min-w-[220px] min-h-[46px] px-4 py-2.5 text-base rounded-xl border border-slate-300"
            />
            <button
              type="button"
              disabled={medLoading || !medQuery.trim()}
              onClick={() => runMedicineLookup({ medicineName: medQuery.trim() })}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Pill className="w-4 h-4" />
              {medLoading ? 'Searching...' : 'Look Up'}
            </button>
            <label className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 hover:bg-[#F0F6FC] cursor-pointer inline-flex items-center gap-2">
              <Upload className="w-4 h-4 text-teal-700" />
              Upload Box Photo
              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const dataUrl = String(reader.result || '');
                    runMedicineLookup({ mimeType: file.type, base64Data: dataUrl.split(',')[1] });
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </div>

          {medError && <p className="text-sm text-rose-700">{medError}</p>}

          {medResult && (
            <div className="calm-subcard p-5 space-y-3 text-sm">
              <h4 className="text-lg font-bold text-[#0F172A]">{medResult.medicineName}</h4>
              <p><strong>What it&apos;s used for:</strong> {medResult.commonUses}</p>
              <p><strong>Form:</strong> {medResult.formulationInfo}</p>
              <div>
                <strong>Things to keep in mind:</strong>
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                  {medResult.commonWarnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
              <div>
                <strong>Safety notes:</strong>
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                  {medResult.generalPrecautions.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2. Read a Prescription */}
      {tab === 'prescription' && (
        <section className="calm-card p-6 sm:p-7 space-y-5">
          <div>
            <h3 className="text-xl font-bold text-[#0F172A]">Read a Prescription</h3>
            <p className="text-[15px] text-slate-600">
              Upload a photo or PDF of your prescription. We clearly mark anything hard to read so we never guess.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer">
            <FileSearch className="w-4 h-4" />
            {rxLoading ? 'Reading Prescription...' : 'Upload Prescription'}
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleRxUpload} className="hidden" />
          </label>

          {rxError && <p className="text-sm text-rose-700">{rxError}</p>}

          {rxResult && (
            <div className="space-y-3">
              {rxResult.uncertainFlagPresent && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-950 flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-amber-700" />
                  <span>Some handwriting was hard to read. Please double-check every name and dose with your pharmacist.</span>
                </div>
              )}
              <div className="space-y-2.5">
                {rxResult.readableItems.map((item, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border text-sm ${
                      item.confidence === 'uncertain' ? 'bg-amber-50/50 border-amber-300' : 'bg-[#F7FAFD] border-slate-200'
                    }`}
                  >
                    <p className="font-bold text-[#0F172A]">
                      {item.itemText}{' '}
                      <span className={item.confidence === 'uncertain' ? 'text-amber-700' : 'text-emerald-700'}>
                        · {item.confidence === 'uncertain' ? 'Please double-check' : 'Clear'}
                      </span>
                    </p>
                    <p className="text-slate-600 mt-0.5">{item.note}</p>
                  </div>
                ))}
              </div>
              <p className="text-sm text-slate-600">{rxResult.generalNotes}</p>
            </div>
          )}
        </section>
      )}

      {/* 3. My Medicines */}
      {tab === 'tracker' && (
        <section className="calm-card p-6 sm:p-7 space-y-5">
          <div>
            <h3 className="text-xl font-bold text-[#0F172A]">My Daily Medicines</h3>
            <p className="text-[15px] text-slate-600">
              Any active medicine you add here shows up automatically on your Home screen.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!trackName.trim() || !trackSchedule.trim()) return;
              await addMedication({
                name: trackName.trim(),
                dosage: trackDosage.trim() || undefined,
                schedule: trackSchedule.trim(),
                timeOfDay: trackTime.trim() || undefined,
                instructions: trackInstructions.trim() || undefined,
                active: true,
              });
              setTrackName('');
              setTrackDosage('');
              setTrackSchedule('');
              setTrackTime('');
              setTrackInstructions('');
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <input type="text" required value={trackName} onChange={(e) => setTrackName(e.target.value)} placeholder="Medicine name" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <input type="text" value={trackDosage} onChange={(e) => setTrackDosage(e.target.value)} placeholder="Dose (e.g. 500 mg)" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <input type="text" required value={trackSchedule} onChange={(e) => setTrackSchedule(e.target.value)} placeholder="How often (e.g. Daily)" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <input type="text" value={trackTime} onChange={(e) => setTrackTime(e.target.value)} placeholder="Time (e.g. 08:00 AM)" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <input type="text" value={trackInstructions} onChange={(e) => setTrackInstructions(e.target.value)} placeholder="After food, etc." className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <button type="submit" className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {medications.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No medicines added yet.</p>
            ) : (
              medications.map((m) => (
                <div key={m.id} className="py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-[#0F172A]">
                      {m.name} {m.dosage ? `· ${m.dosage}` : ''}
                    </p>
                    <p className="text-sm text-slate-600">
                      {m.schedule} {m.timeOfDay ? `· ${m.timeOfDay}` : ''}
                      {m.instructions || m.notes ? ` · ${m.instructions || m.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleMedicationActive(m.id, !m.active)}
                      className={`min-h-[38px] px-3.5 py-1 rounded-xl border text-xs font-semibold ${
                        m.active ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 border-slate-200 text-slate-600'
                      }`}
                    >
                      {m.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMedication(m.id)}
                      aria-label={`Remove ${m.name}`}
                      className="p-2 text-slate-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* 4. Find Care (Google Maps Platform preserved intact) */}
      {tab === 'providers' && <GoogleMapsProviderFinder />}

      {/* 5. My Visits */}
      {tab === 'appointments' && (
        <section className="calm-card p-6 sm:p-7 space-y-5">
          <div>
            <h3 className="text-xl font-bold text-[#0F172A]">My Doctor Visits</h3>
            <p className="text-[15px] text-slate-600">
              Keep track of your upcoming appointments in one place. (This does not book directly with a clinic.)
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!apptDoctor.trim() || !apptDate.trim()) return;
              await addAppointment({
                doctorName: apptDoctor.trim(),
                specialty: apptSpecialty.trim() || undefined,
                facility: apptFacility.trim() || undefined,
                appointmentDate: apptDate,
                status: 'scheduled',
                notes: apptNotes.trim() || undefined,
              });
              setApptDoctor('');
              setApptSpecialty('');
              setApptFacility('');
              setApptDate('');
              setApptNotes('');
            }}
            className="grid grid-cols-1 sm:grid-cols-5 gap-3"
          >
            <input type="text" required value={apptDoctor} onChange={(e) => setApptDoctor(e.target.value)} placeholder="Doctor's name" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <input type="text" value={apptSpecialty} onChange={(e) => setApptSpecialty(e.target.value)} placeholder="Type of visit" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <input type="text" value={apptFacility} onChange={(e) => setApptFacility(e.target.value)} placeholder="Clinic or hospital" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300" />
            <input type="datetime-local" required value={apptDate} onChange={(e) => setApptDate(e.target.value)} className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 tabular-nums" />
            <button type="submit" className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center justify-center gap-1.5">
              <Calendar className="w-4 h-4" /> Save Visit
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {appointments.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No visits saved yet.</p>
            ) : (
              appointments.map((a) => (
                <div key={a.id} className="py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-[#0F172A]">
                      {a.doctorName} {a.specialty ? `· ${a.specialty}` : ''}
                    </p>
                    <p className="text-sm text-slate-600 tabular-nums">
                      {a.appointmentDate} {a.facility ? `· ${a.facility}` : ''}
                    </p>
                    {a.notes && <p className="text-sm text-slate-500 mt-0.5">{a.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <select
                      value={a.status}
                      onChange={(e) =>
                        updateAppointmentStatus(a.id, e.target.value as 'scheduled' | 'completed' | 'cancelled')
                      }
                      className="min-h-[38px] px-3 py-1 rounded-xl border border-slate-200 bg-white text-sm"
                    >
                      <option value="scheduled">Upcoming</option>
                      <option value="completed">Done</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteAppointment(a.id)}
                      aria-label={`Remove visit with ${a.doctorName}`}
                      className="p-2 text-slate-400 hover:text-rose-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
