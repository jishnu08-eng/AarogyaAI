import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  GitCompare,
  MessageCircleQuestion,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuthData } from '../context/AuthDataContext';
import { DEMO_BANNER_LABEL } from '../data/judgeDemoData';
import { BiomarkerItem, MedicalReport } from '../types/health';

const REPORT_CATEGORIES = [
  'Auto-detect',
  'Blood Report',
  'CBC',
  'Lipid Profile',
  'Thyroid Report',
  'Diabetes Report',
  'Liver Function Test',
  'Kidney Function Test',
  'Urine Report',
  'Other Medical Document',
];

function friendlyResultStatus(status: BiomarkerItem['status']) {
  switch (status) {
    case 'below':
      return { text: 'Lower than usual', cls: 'text-amber-700', icon: AlertCircle };
    case 'above':
      return { text: 'Higher than usual', cls: 'text-amber-700', icon: AlertCircle };
    case 'within':
      return { text: 'Looks normal', cls: 'text-emerald-700', icon: CheckCircle2 };
    default:
      return { text: 'See report', cls: 'text-slate-600', icon: FileText };
  }
}

export function MedicalReportsView() {
  const { reports, addReport, deleteReport } = useAuthData();

  const [selectedReportId, setSelectedReportId] = useState<string>(reports[0]?.id || '');
  const [compareReportId, setCompareReportId] = useState<string>(reports[1]?.id || '');
  const [categoryHint, setCategoryHint] = useState<string>('Auto-detect');
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedBioKeys, setExpandedBioKeys] = useState<Record<string, boolean>>({});
  const [showCompare, setShowCompare] = useState(false);

  const selectedReport = useMemo(
    () => reports.find((r) => r.id === selectedReportId) || reports[0] || null,
    [reports, selectedReportId],
  );

  const compareReport = useMemo(
    () => reports.find((r) => r.id === compareReportId) || null,
    [reports, compareReportId],
  );

  const summaryBreakdown = useMemo(() => {
    const biomarkers = selectedReport?.biomarkers || [];
    const normal = biomarkers.filter((b) => b.status === 'within');
    const attention = biomarkers.filter((b) => b.status === 'above' || b.status === 'below');
    const questions = Array.from(
      new Set(biomarkers.flatMap((b) => b.doctorQuestions || []).filter(Boolean)),
    ).slice(0, 3);
    return { normal, attention, questions };
  }, [selectedReport]);

  const comparisonRows = useMemo(() => {
    if (!selectedReport || !compareReport || selectedReport.id === compareReport.id) return [];
    const currentList = selectedReport.biomarkers || [];
    const prevList = compareReport.biomarkers || [];
    return currentList
      .map((cur) => {
        const prev = prevList.find((p) => p.testName.toLowerCase() === cur.testName.toLowerCase());
        if (!prev) return null;
        return {
          testName: cur.testName,
          unit: cur.unit,
          previousValue: prev.measuredValue,
          previousNumeric: prev.numericValue,
          currentValue: cur.measuredValue,
          currentNumeric: cur.numericValue,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [selectedReport, compareReport]);

  const toggleBio = (key: string) => {
    setExpandedBioKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFile = (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.type.toLowerCase())) {
      setErrorMsg('Please upload a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('That file is larger than 10 MB. Please choose a smaller file.');
      return;
    }

    setAnalyzing(true);
    setUploadProgress(20);

    const reader = new FileReader();
    reader.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.min(55, Math.round((ev.loaded / ev.total) * 55)));
      }
    };
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result || '');
        const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        setUploadProgress(70);

        const res = await fetch('/api/ai/analyze-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type,
            base64Data,
            reportCategoryHint: categoryHint,
          }),
        });
        const data = await res.json();
        setUploadProgress(95);

        if (!res.ok) {
          setErrorMsg(data.message || 'We could not read this report right now. Please try another file.');
          return;
        }

        const saved = await addReport({
          reportName: data.reportName || file.name,
          reportType: data.reportType || (categoryHint === 'Auto-detect' ? 'Medical Report' : categoryHint),
          reportDate: data.reportDate || new Date().toISOString().slice(0, 10),
          fileName: file.name,
          analysisStatus: 'completed',
          aiSummary: data.aiSummary || '',
          importantFindings: data.importantFindings || '',
          biomarkers: Array.isArray(data.biomarkers) ? data.biomarkers : [],
        });

        setSelectedReportId(saved.id);
        setSuccessMsg(`All done! We saved and summarized "${saved.reportName}".`);
        setUploadProgress(100);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Something went wrong while uploading.');
      } finally {
        setAnalyzing(false);
        setTimeout(() => setUploadProgress(0), 1200);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadSummary = (report: MedicalReport) => {
    const lines = [
      `AAROGYAAI SIMPLE REPORT SUMMARY`,
      report.isDemoData ? `NOTE: ${DEMO_BANNER_LABEL}` : `NOTE: Personal health record`,
      `Report: ${report.reportName}`,
      `Date: ${report.reportDate}`,
      '',
      `This summary is for easy reading only. Please talk to your doctor for medical advice.`,
      '',
      `SUMMARY:\n${report.aiSummary || 'N/A'}`,
      '',
      `RESULTS:`,
      ...(report.biomarkers || []).map(
        (b) =>
          `- ${b.testName}: ${b.measuredValue} ${b.unit} (Normal range: ${b.referenceRange})\n  Meaning: ${b.simpleExplanation}`,
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.reportName.replace(/[^a-z0-9]+/gi, '_')}_Summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Friendly Upload Section */}
      <section className="calm-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A]">My Medical Reports</h2>
            <p className="text-[15px] text-slate-600 mt-0.5">
              Upload a lab report or photo and we&apos;ll explain it in plain, simple words.
            </p>
          </div>
          <select
            aria-label="Report type"
            value={categoryHint}
            onChange={(e) => setCategoryHint(e.target.value)}
            className="min-h-[42px] px-4 py-2 text-sm rounded-xl border border-slate-200 bg-white"
          >
            {REPORT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors ${
            dragActive ? 'border-teal-500 bg-[#E6F7F5]/60' : 'border-slate-200 bg-[#F7FAFD]'
          }`}
        >
          <Upload className="w-9 h-9 text-teal-600 mx-auto mb-3" />
          <p className="text-base font-bold text-[#0F172A]">Drop your report here or pick a file</p>
          <p className="text-sm text-slate-600 mt-1 mb-5">PDF, JPG, or PNG · Up to 10 MB</p>
          <label className="inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer">
            <Upload className="w-4 h-4" />
            Choose Report File
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              disabled={analyzing}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        </div>

        {uploadProgress > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm text-slate-700">
              <span>{analyzing ? 'Reading your report...' : 'Done!'}</span>
              <span className="tabular-nums font-semibold">{uploadProgress}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-teal-600 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2.5" role="alert">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Saved Reports List */}
        <section className="lg:col-span-4 calm-card p-5 space-y-3">
          <h3 className="text-base font-bold text-[#0F172A]">Your Reports ({reports.length})</h3>
          {reports.length === 0 ? (
            <div className="calm-subcard p-6 text-center space-y-2">
              <FileText className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600">No reports uploaded yet.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {reports.map((rep) => {
                const active = selectedReport?.id === rep.id;
                return (
                  <div
                    key={rep.id}
                    className={`p-4 rounded-2xl border transition-colors ${
                      active ? 'bg-[#E6F7F5]/60 border-teal-400' : 'bg-white border-slate-200 hover:bg-[#F7FAFD]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedReportId(rep.id);
                          setExpandedBioKeys({});
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="text-[15px] font-bold text-[#0F172A] truncate">{rep.reportName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{rep.reportDate} · {rep.reportType}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rep.id)}
                        aria-label={`Delete ${rep.reportName}`}
                        className="p-2 text-slate-400 hover:text-rose-700 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Simple Report Summary & Expandable Details */}
        <section className="lg:col-span-8 space-y-6">
          {selectedReport ? (
            <div className="calm-card p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-sm text-teal-700 font-medium">
                    {selectedReport.reportDate} · {selectedReport.reportType}
                    {selectedReport.isDemoData ? ' · Sample Data' : ''}
                  </p>
                  <h3 className="text-2xl font-bold text-[#0F172A] mt-0.5">{selectedReport.reportName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadSummary(selectedReport)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 hover:bg-[#F0F6FC] inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4 text-teal-700" />
                  Save Summary
                </button>
              </div>

              {/* Friendly "Your Report Summary" */}
              <div className="space-y-4">
                <h4 className="text-lg font-bold text-[#0F172A]">Your Report Summary</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
                    <p className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> What looks normal
                    </p>
                    <p className="text-sm text-emerald-950">
                      {summaryBreakdown.normal.length > 0
                        ? `${summaryBreakdown.normal.length} test${summaryBreakdown.normal.length > 1 ? 's are' : ' is'} inside the normal range.`
                        : 'Check the individual test results below.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                    <p className="text-sm font-bold text-amber-900 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> What needs attention
                    </p>
                    <p className="text-sm text-amber-950">
                      {summaryBreakdown.attention.length > 0
                        ? `${summaryBreakdown.attention.map((b) => b.testName).slice(0, 3).join(', ')} may be outside the usual range.`
                        : 'Nothing stood out as outside the normal range.'}
                    </p>
                  </div>
                </div>

                <div className="calm-subcard p-5 space-y-2">
                  <p className="text-sm font-bold text-[#0F172A]">What this means in simple language</p>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    {selectedReport.aiSummary || 'Upload or open a report to read an easy-to-understand overview.'}
                  </p>
                </div>

                {summaryBreakdown.questions.length > 0 && (
                  <div className="p-5 rounded-2xl bg-[#F7FAFD] border border-slate-200/80 space-y-2">
                    <p className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                      <MessageCircleQuestion className="w-4 h-4 text-teal-700" /> What to discuss with a doctor
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-slate-700">
                      {summaryBreakdown.questions.map((q, i) => <li key={i}>{q}</li>)}
                    </ul>
                  </div>
                )}
              </div>

              {/* Clean Test Rows with Expandable "Understand This Result" */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-lg font-bold text-[#0F172A]">
                  Your Results ({selectedReport.biomarkers?.length || 0})
                </h4>

                {(selectedReport.biomarkers || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No individual test numbers were listed on this report.</p>
                ) : (
                  <div className="space-y-3">
                    {(selectedReport.biomarkers || []).map((bio, i) => {
                      const key = `${selectedReport.id}-${bio.testName}-${i}`;
                      const isOpen = Boolean(expandedBioKeys[key]);
                      const st = friendlyResultStatus(bio.status);
                      const StatusIcon = st.icon;
                      return (
                        <div key={key} className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h5 className="text-base font-bold text-[#0F172A]">{bio.testName}</h5>
                              <p className={`text-sm font-semibold inline-flex items-center gap-1.5 mt-0.5 ${st.cls}`}>
                                <StatusIcon className="w-4 h-4" />
                                {st.text}
                              </p>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <span className="text-xl font-bold font-mono tabular-nums text-[#0F172A]">
                                  {bio.measuredValue}
                                </span>
                                <span className="text-sm text-slate-500 ml-1">{bio.unit}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleBio(key)}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#F0F6FC] text-teal-800 text-xs font-semibold hover:bg-[#E6F7F5] inline-flex items-center gap-1"
                              >
                                {isOpen ? 'Hide' : 'Understand This Result'}
                                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>

                          {isOpen && (
                            <div className="pt-3 border-t border-slate-100 space-y-2.5 text-sm text-slate-700">
                              <p>
                                <strong>Usual range on your report:</strong>{' '}
                                <span className="font-mono tabular-nums">{bio.referenceRange}</span>
                              </p>
                              <p>
                                <strong>In plain words:</strong> {bio.simpleExplanation}
                              </p>
                              <p>
                                <strong>Why it matters:</strong> {bio.possibleSignificance}
                              </p>
                              {bio.doctorQuestions && bio.doctorQuestions.length > 0 && (
                                <p>
                                  <strong>Ask your doctor:</strong> {bio.doctorQuestions.join(' · ')}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="calm-card p-10 text-center text-base text-slate-500">
              Upload a report above or choose one on the left to read its simple summary.
            </div>
          )}

          {/* Expandable Report Comparison */}
          {reports.length >= 2 && selectedReport && (
            <section className="calm-card p-6 space-y-4">
              <button
                type="button"
                onClick={() => setShowCompare((v) => !v)}
                className="w-full flex items-center justify-between text-left"
              >
                <span className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                  <GitCompare className="w-5 h-5 text-teal-700" />
                  Compare With an Earlier Report
                </span>
                {showCompare ? <ChevronUp className="w-5 h-5 text-slate-500" /> : <ChevronDown className="w-5 h-5 text-slate-500" />}
              </button>

              {showCompare && (
                <div className="space-y-4 pt-2">
                  <select
                    value={compareReportId}
                    onChange={(e) => setCompareReportId(e.target.value)}
                    className="min-h-[42px] px-4 py-2 text-sm rounded-xl border border-slate-300 bg-white max-w-md w-full"
                  >
                    {reports
                      .filter((r) => r.id !== selectedReport.id)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          Compare with: {r.reportName} ({r.reportDate})
                        </option>
                      ))}
                  </select>

                  {comparisonRows.length > 0 ? (
                    <div className="space-y-4">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-2 pr-4 font-semibold">Test</th>
                              <th className="py-2 pr-4 font-semibold">{compareReport?.reportDate}</th>
                              <th className="py-2 font-semibold">{selectedReport.reportDate}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {comparisonRows.map((row) => (
                              <tr key={row.testName}>
                                <td className="py-2.5 pr-4 font-semibold text-slate-900">{row.testName}</td>
                                <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-600">{row.previousValue} {row.unit}</td>
                                <td className="py-2.5 font-mono tabular-nums font-bold text-[#0F172A]">{row.currentValue} {row.unit}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {comparisonRows.some((r) => typeof r.currentNumeric === 'number' && typeof r.previousNumeric === 'number') && (
                        <div className="h-52 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={comparisonRows.filter((r) => typeof r.currentNumeric === 'number' && typeof r.previousNumeric === 'number')}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                              <XAxis dataKey="testName" tick={{ fontSize: 11, fill: '#64748B' }} />
                              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                              <Tooltip />
                              <Legend />
                              <Bar dataKey="previousNumeric" name={compareReport?.reportDate || 'Earlier'} fill="#94A3B8" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="currentNumeric" name={selectedReport.reportDate} fill="#0D9488" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">These two reports do not share the same test names.</p>
                  )}
                </div>
              )}
            </section>
          )}
        </section>
      </div>

      {/* Delete Confirmation */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h4 className="text-lg font-bold text-[#0F172A]">Remove this report?</h4>
            <p className="text-sm text-slate-600">This will delete the report from your list.</p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Keep It
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteId;
                  setConfirmDeleteId(null);
                  await deleteReport(id);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
