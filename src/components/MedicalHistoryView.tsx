import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';
import { MedicalHistoryItem } from '../types/health';

type UnifiedCategory =
  | 'all'
  | 'report'
  | 'xray'
  | 'symptom'
  | 'allergy'
  | 'condition'
  | 'medication'
  | 'observation'
  | 'measurement';

const CATEGORY_LABEL: Record<Exclude<UnifiedCategory, 'all'>, string> = {
  report: 'Report',
  xray: 'X-Ray',
  symptom: 'Symptom Check',
  allergy: 'Allergy',
  condition: 'Condition',
  medication: 'Medicine',
  observation: 'Body Note',
  measurement: 'Measurement',
};

interface UnifiedRecord {
  id: string;
  sourceCollection: 'report' | 'xray' | 'symptom' | 'observation' | 'history';
  category: Exclude<UnifiedCategory, 'all'>;
  title: string;
  details: string;
  date: string;
  isDemoData?: boolean;
}

export function MedicalHistoryView() {
  const {
    reports,
    xrays,
    symptoms,
    observations,
    history,
    addHistoryItem,
    deleteReport,
    deleteXray,
    deleteSymptom,
    deleteObservation,
    deleteHistoryItem,
  } = useAuthData();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<UnifiedCategory>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedRecord, setSelectedRecord] = useState<UnifiedRecord | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newType, setNewType] = useState<MedicalHistoryItem['recordType']>('measurement');
  const [newTitle, setNewTitle] = useState('');
  const [newDetails, setNewDetails] = useState('');
  const [newNumeric, setNewNumeric] = useState('');
  const [newUnit, setNewUnit] = useState('kg');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));

  const unifiedRecords = useMemo<UnifiedRecord[]>(() => {
    const list: UnifiedRecord[] = [
      ...reports.map((r) => ({
        id: r.id,
        sourceCollection: 'report' as const,
        category: 'report' as const,
        title: r.reportName,
        details: r.importantFindings || r.aiSummary || r.reportType,
        date: r.reportDate,
        isDemoData: r.isDemoData,
      })),
      ...xrays.map((x) => ({
        id: x.id,
        sourceCollection: 'xray' as const,
        category: 'xray' as const,
        title: x.title,
        details: x.observationSummary || `${x.bodyRegion} (${x.bodySide})`,
        date: (x.createdAt || '').slice(0, 10) || '2026-12-01',
        isDemoData: x.isDemoData,
      })),
      ...symptoms.map((s) => ({
        id: s.id,
        sourceCollection: 'symptom' as const,
        category: 'symptom' as const,
        title: s.symptoms,
        details: `${s.bodyRegion} · ${s.duration} · ${s.severity}`,
        date: (s.createdAt || '').slice(0, 10) || '2026-12-01',
        isDemoData: s.isDemoData,
      })),
      ...observations.map((o) => ({
        id: o.id,
        sourceCollection: 'observation' as const,
        category: 'observation' as const,
        title: `Note on ${o.bodyRegionId}`,
        details: o.observation,
        date: o.observationDate,
        isDemoData: o.isDemoData,
      })),
      ...history.map((h) => ({
        id: h.id,
        sourceCollection: 'history' as const,
        category: h.recordType,
        title: typeof h.numericValue === 'number' ? `${h.title}: ${h.numericValue} ${h.unit || ''}` : h.title,
        details: h.recordDetails,
        date: h.recordDate,
        isDemoData: h.isDemoData,
      })),
    ];

    return list
      .filter((item) => {
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (searchQuery.trim() && !`${item.title} ${item.details}`.toLowerCase().includes(searchQuery.toLowerCase())) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (sortOrder === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  }, [reports, xrays, symptoms, observations, history, categoryFilter, searchQuery, sortOrder]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await addHistoryItem({
      recordType: newType,
      title: newTitle.trim(),
      recordDetails: newDetails.trim() || 'Saved to your history',
      numericValue: newType === 'measurement' && newNumeric ? Number(newNumeric) : undefined,
      unit: newType === 'measurement' && newUnit ? newUnit.trim() : undefined,
      recordDate: newDate,
    });
    setNewTitle('');
    setNewDetails('');
    setNewNumeric('');
    setShowAddForm(false);
  };

  const handleDelete = async (rec: UnifiedRecord) => {
    if (rec.sourceCollection === 'report') await deleteReport(rec.id);
    else if (rec.sourceCollection === 'xray') await deleteXray(rec.id);
    else if (rec.sourceCollection === 'symptom') await deleteSymptom(rec.id);
    else if (rec.sourceCollection === 'observation') await deleteObservation(rec.id);
    else await deleteHistoryItem(rec.id);
    if (selectedRecord?.id === rec.id) setSelectedRecord(null);
  };

  const handleDownloadExport = () => {
    const text = unifiedRecords.map((r) => `[${r.date}] (${CATEGORY_LABEL[r.category]}) ${r.title}\n${r.details}\n`).join('\n---\n');
    const blob = new Blob([`AAROGYAAI HEALTH HISTORY\n\n${text}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AarogyaAI_Health_History.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="calm-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">My Health History</h2>
            <p className="text-[15px] text-slate-600">Everything you have saved, neatly organized by date.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Entry
            </button>
            <button
              type="button"
              onClick={handleDownloadExport}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 hover:bg-[#F0F6FC] inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-teal-700" />
              Save Copy
            </button>
          </div>
        </div>

        {showAddForm && (
          <form onSubmit={handleAddSubmit} className="calm-subcard p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as MedicalHistoryItem['recordType'])}
                className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
              >
                <option value="measurement">Weight or Reading</option>
                <option value="allergy">Allergy</option>
                <option value="condition">Condition</option>
                <option value="medication">Medicine</option>
                <option value="observation">Note</option>
              </select>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={newType === 'measurement' ? 'e.g., Weight' : 'Title'}
                className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white sm:col-span-2"
              />
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white tabular-nums"
              />
            </div>
            {newType === 'measurement' && (
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                <input type="number" step="0.1" value={newNumeric} onChange={(e) => setNewNumeric(e.target.value)} placeholder="Number (e.g., 70.5)" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white tabular-nums" />
                <input type="text" value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="Unit (kg, mmHg)" className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white" />
              </div>
            )}
            <div className="flex flex-wrap gap-2.5">
              <input type="text" value={newDetails} onChange={(e) => setNewDetails(e.target.value)} placeholder="Short note..." className="flex-1 min-w-[200px] min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white" />
              <button type="submit" className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700">
                Save
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your history..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-300"
            />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as UnifiedCategory)}
              className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white"
            >
              <option value="all">Everything</option>
              <option value="report">Reports</option>
              <option value="xray">X-Rays</option>
              <option value="symptom">Symptom Checks</option>
              <option value="allergy">Allergies</option>
              <option value="condition">Conditions</option>
              <option value="medication">Medicines</option>
              <option value="observation">Body Notes</option>
              <option value="measurement">Measurements</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="min-h-[44px] px-3.5 py-2 text-sm rounded-xl border border-slate-300 bg-white"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 calm-card divide-y divide-slate-100">
          {unifiedRecords.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">Nothing matches your search.</p>
          ) : (
            unifiedRecords.map((rec) => (
              <div key={`${rec.sourceCollection}-${rec.id}`} className="p-4 flex items-start justify-between gap-3 hover:bg-[#F7FAFD]">
                <button type="button" onClick={() => setSelectedRecord(rec)} className="text-left flex-1 min-w-0">
                  <p className="text-xs text-teal-700 font-semibold tabular-nums">
                    {rec.date} · {CATEGORY_LABEL[rec.category]}
                  </p>
                  <p className="text-base font-bold text-[#0F172A] mt-0.5 truncate">{rec.title}</p>
                  <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">{rec.details}</p>
                </button>
                <button type="button" onClick={() => handleDelete(rec)} aria-label={`Remove ${rec.title}`} className="p-2 text-slate-400 hover:text-rose-700 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-5 calm-card p-6">
          {selectedRecord ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-teal-700 tabular-nums">
                {selectedRecord.date} · {CATEGORY_LABEL[selectedRecord.category]}
              </p>
              <h3 className="text-xl font-bold text-[#0F172A]">{selectedRecord.title}</h3>
              <p className="text-[15px] text-slate-700 leading-relaxed whitespace-pre-wrap">{selectedRecord.details}</p>
              {selectedRecord.isDemoData && <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">Sample demo record</p>}
            </div>
          ) : (
            <p className="text-center py-10 text-sm text-slate-500">Tap any item on the left to read the details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
