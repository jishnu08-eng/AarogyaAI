import React, { useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Eye,
  FileImage,
  History,
  Info,
  MapPin,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Save,
  Scan,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';
import {
  BODY_REGIONS,
  XRAY_SUPPORTED_REGIONS,
  mapXrayRegionToBodyId,
} from '../data/anatomyRegions';
import { XrayRecord } from '../types/health';
import {
  ProceduralStudioEnvironment,
  RealisticHumanAnatomy,
  useAnatomyGlbModel,
} from './RealisticHumanAnatomy';

type AnalysisModeTab = 'all' | 'experimental_ai' | 'demo' | 'validated_radiology';

function formatFriendlyDate(dateStr?: string): string {
  if (!dateStr) return 'Saved recently';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 'Saved recently';
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getSideLabel(side: XrayRecord['bodySide']): string {
  if (side === 'left') return 'Left';
  if (side === 'right') return 'Right';
  if (side === 'bilateral') return 'Both sides';
  return 'Center';
}

function getStatusBadge(x: XrayRecord): { label: string; className: string } {
  if (x.isDicomFile) return { label: 'DICOM Record', className: 'bg-slate-100 text-slate-700' };
  if (x.analysisMode === 'demo' || x.isDemoData) return { label: 'Sample (Demo)', className: 'bg-sky-50 text-sky-800' };
  if (x.analysisStatus === 'completed') return { label: 'AI Preview', className: 'bg-teal-50 text-teal-800' };
  return { label: 'Saved Image', className: 'bg-slate-100 text-slate-700' };
}

function Mini3DHighlight({ targetRegionId }: { targetRegionId: string }) {
  const { gltf, progress, error } = useAnatomyGlbModel();
  const isPosterior =
    targetRegionId === 'upper_back' || targetRegionId === 'lower_back' || targetRegionId === 'skull';

  if (error) {
    return (
      <div className="h-full flex items-center justify-center p-4 text-center text-sm text-slate-500">
        3D body preview is unavailable right now.
      </div>
    );
  }
  if (!gltf) {
    return (
      <div className="h-full flex items-center justify-center p-4 text-center text-sm text-slate-500">
        Loading 3D body ({progress}%)...
      </div>
    );
  }

  return (
    <Canvas camera={{ position: [0, 0.92, isPosterior ? -2.25 : 2.25], fov: 40 }} dpr={1}>
      <color attach="background" args={['#F1F6FA']} />
      <hemisphereLight args={['#EFF6FF', '#94A3B8', 0.55]} />
      <directionalLight position={[2.2, 3.6, 3.0]} intensity={1.35} color="#FFF8F0" />
      <directionalLight position={[-2.0, 2.2, 1.5]} intensity={0.48} color="#E0F2FE" />
      <directionalLight position={[-1.9, 2.6, -2.6]} intensity={0.75} color="#BAE6FD" />
      <ProceduralStudioEnvironment />
      <RealisticHumanAnatomy
        gltf={gltf}
        selectedRegionId={targetRegionId}
        layerMode="clinical"
        interactive={false}
      />
      <OrbitControls enableZoom enableRotate enablePan={false} target={[0, 0.88, 0]} />
    </Canvas>
  );
}

/**
 * Safely checks whether a file looks like DICOM (.dcm / .dicom or DICM preamble).
 * Note: Raw DICOM pixel rendering requires a dedicated medical imaging decoder / PACS viewer.
 */
async function checkIsDicomFile(file: File): Promise<boolean> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.dcm') || lower.endsWith('.dicom') || file.type === 'application/dicom') {
    return true;
  }
  try {
    const slice = await file.slice(128, 132).text();
    return slice === 'DICM';
  } catch {
    return false;
  }
}

export function XRayAnalysisView() {
  const {
    xrays,
    addXray,
    deleteXray,
    setSelectedBodyRegionId,
    setActiveSection,
    openFindCare,
    geminiConfigured,
  } = useAuthData();

  const [modeTab, setModeTab] = useState<AnalysisModeTab>('all');
  const [selectedXrayId, setSelectedXrayId] = useState<string>(xrays[0]?.id || '');

  // Upload setup controls
  const [uploadRegion, setUploadRegion] = useState<string>('Chest');
  const [uploadSide, setUploadSide] = useState<'left' | 'right' | 'center' | 'bilateral'>('center');
  const [uploadNotes, setUploadNotes] = useState<string>('');
  const [runAiOnUpload, setRunAiOnUpload] = useState<boolean>(true);
  const [stagedFile, setStagedFile] = useState<{
    file: File;
    previewUrl: string | null;
    isDicom: boolean;
  } | null>(null);

  // Selected X-ray body mapping (syncs with 3D model)
  const [confirmedRegion, setConfirmedRegion] = useState<string>(xrays[0]?.bodyRegion || 'Chest');
  const [confirmedSide, setConfirmedSide] = useState<'left' | 'right' | 'center' | 'bilateral'>(
    xrays[0]?.bodySide || 'center',
  );

  // Viewer controls
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);
  const [showViewerTools, setShowViewerTools] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  // Optional user-drawn or AI-returned highlight box
  const [roiBox, setRoiBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [drawingRoi, setDrawingRoi] = useState(false);
  const [roiStart, setRoiStart] = useState<{ x: number; y: number } | null>(null);
  const [roiDrawEnabled, setRoiDrawEnabled] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const filteredXrays = useMemo(() => {
    if (modeTab === 'demo') return xrays.filter((x) => x.analysisMode === 'demo' || x.isDemoData);
    if (modeTab === 'experimental_ai') return xrays.filter((x) => x.analysisMode === 'experimental_ai');
    return xrays;
  }, [xrays, modeTab]);

  const selectedXray = useMemo(() => {
    const found = xrays.find((x) => x.id === selectedXrayId);
    if (found) return found;
    return filteredXrays[0] || xrays[0] || null;
  }, [xrays, filteredXrays, selectedXrayId]);

  const mappedBodyRegionId = useMemo(
    () => mapXrayRegionToBodyId(confirmedRegion, confirmedSide),
    [confirmedRegion, confirmedSide],
  );

  const mappedRegionDef = useMemo(
    () =>
      BODY_REGIONS.find((r) => r.id === mappedBodyRegionId) ||
      BODY_REGIONS.find((r) => r.id === 'chest') ||
      BODY_REGIONS[0],
    [mappedBodyRegionId],
  );

  const resetViewer = () => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
    setBrightness(100);
    setContrast(100);
  };

  const selectXray = (x: XrayRecord) => {
    setSelectedXrayId(x.id);
    setConfirmedRegion(x.bodyRegion);
    setConfirmedSide(x.bodySide);
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowMoreDetails(false);
    resetViewer();
    if (x.highlightBox && x.highlightBox.width >= 4 && x.highlightBox.height >= 4) {
      setRoiBox({
        x: x.highlightBox.x,
        y: x.highlightBox.y,
        w: x.highlightBox.width,
        h: x.highlightBox.height,
      });
    } else {
      setRoiBox(null);
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('That file is larger than 15 MB. Please choose a smaller X-ray file.');
      return;
    }

    const isDicom = await checkIsDicomFile(file);
    const isStandardImage = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type.toLowerCase()) ||
      /\.(jpe?g|png)$/i.test(file.name);

    if (!isDicom && !isStandardImage) {
      setErrorMsg('Please choose a JPG, JPEG, PNG, or DICOM (.dcm) X-ray file.');
      return;
    }

    if (isDicom) {
      setStagedFile({ file, previewUrl: null, isDicom: true });
      setRunAiOnUpload(false);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setStagedFile({
        file,
        previewUrl: String(reader.result || ''),
        isDicom: false,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAndAnalyze = async (shouldRunAi: boolean) => {
    if (!stagedFile) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setAnalyzing(true);

    const { file, previewUrl, isDicom } = stagedFile;
    const trimmedNotes = uploadNotes.trim();

    try {
      // Handle DICOM honestly without faking pixel preview or AI interpretation
      if (isDicom) {
        const saved = await addXray({
          title: file.name,
          bodyRegion: uploadRegion,
          bodySide: uploadSide,
          analysisMode: 'experimental_ai',
          analysisStatus: 'pending',
          isDicomFile: true,
          userNotes: trimmedNotes || undefined,
          observationSummary:
            'This DICOM file has been logged in your X-ray history. Standard web browsers cannot display or run AI previews directly on raw DICOM pixel data.',
          plainExplanation:
            'To preview the image here or try an AI observation, please export the X-ray as a JPG or PNG from your clinic portal or viewer.',
          severityStatement:
            'Please ask a qualified radiologist or doctor to review the original DICOM file using certified medical imaging software.',
          uncertaintyNote:
            'Raw DICOM image preview and automated analysis are not supported in this browser viewer.',
        });
        selectXray(saved);
        setStagedFile(null);
        setUploadNotes('');
        setSuccessMsg('DICOM file saved to your X-ray history.');
        return;
      }

      if (!previewUrl) {
        setErrorMsg('Could not read the selected image file. Please try again.');
        return;
      }

      // Save without AI if requested or Gemini unavailable
      if (!shouldRunAi) {
        const saved = await addXray({
          title: file.name,
          bodyRegion: uploadRegion,
          bodySide: uploadSide,
          analysisMode: 'experimental_ai',
          analysisStatus: 'pending',
          imageUrl: previewUrl,
          userNotes: trimmedNotes || undefined,
          observationSummary:
            'Your X-ray image is saved safely so you can inspect it, zoom in, map it to your 3D body, and share it with your doctor.',
          plainExplanation:
            'No AI observation was requested for this upload. You can review the image here anytime.',
          severityStatement:
            'Please discuss this X-ray with a qualified radiologist or doctor for an official reading.',
        });
        selectXray(saved);
        setStagedFile(null);
        setUploadNotes('');
        setSuccessMsg('X-ray saved to your history.');
        return;
      }

      // Send image to existing Gemini backend
      const base64Data = previewUrl.includes(',') ? previewUrl.split(',')[1] : previewUrl;
      const normalizedMime = file.type.toLowerCase() === 'image/png' ? 'image/png' : 'image/jpeg';

      const res = await fetch('/api/ai/analyze-xray', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: normalizedMime,
          base64Data,
          selectedRegionHint: uploadRegion,
          selectedSideHint: uploadSide,
          roiNote: roiBox
            ? `User highlighted area around ${Math.round(roiBox.x)}%, ${Math.round(roiBox.y)}% (${Math.round(roiBox.w)}% × ${Math.round(roiBox.h)}%)`
            : 'Full image',
          userNotes: trimmedNotes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const savedPending = await addXray({
          title: file.name,
          bodyRegion: uploadRegion,
          bodySide: uploadSide,
          analysisMode: 'experimental_ai',
          analysisStatus: 'pending',
          imageUrl: previewUrl,
          userNotes: trimmedNotes || undefined,
          observationSummary:
            'Your X-ray was saved, but AI observation is unavailable right now.',
          plainExplanation:
            data.message || 'You can still preview, zoom, and map your X-ray to the 3D body.',
          severityStatement:
            'Please ask a qualified radiologist or doctor to review this X-ray.',
        });
        selectXray(savedPending);
        setStagedFile(null);
        setUploadNotes('');
        setErrorMsg(data.message || 'AI preview is unavailable right now. Your X-ray image was still saved.');
        return;
      }

      const detectedRegion =
        XRAY_SUPPORTED_REGIONS.find(
          (r) => r.toLowerCase() === String(data.likelyBodyRegion || '').toLowerCase(),
        ) || uploadRegion;

      const saved = await addXray({
        title: file.name,
        bodyRegion: detectedRegion,
        bodySide: data.suggestedSide || uploadSide,
        analysisMode: 'experimental_ai',
        analysisStatus: 'completed',
        imageUrl: previewUrl,
        userNotes: trimmedNotes || undefined,
        observationSummary: data.potentialObservations,
        plainExplanation: data.plainExplanation || data.potentialObservations,
        suspectedLocation: data.approximateLocation,
        highlightBox: data.highlightBox || null,
        uncertaintyNote: [data.uncertaintyExplanation, data.radiologistRecommendation]
          .filter(Boolean)
          .join(' '),
        visibleStructures: Array.isArray(data.visibleStructures) ? data.visibleStructures : [],
        qualityLimitations: data.imageQualityAndLimitations,
        severityStatement: data.severityStatement,
      });

      selectXray(saved);
      setStagedFile(null);
      setUploadNotes('');
      setModeTab('all');
      setSuccessMsg('X-ray saved with experimental AI observations.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong while saving your X-ray.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!viewerRef.current) return;
    const rect = viewerRef.current.getBoundingClientRect();
    if (roiDrawEnabled) {
      const px = ((e.clientX - rect.left) / rect.width) * 100;
      const py = ((e.clientY - rect.top) / rect.height) * 100;
      setDrawingRoi(true);
      setRoiStart({ x: px, y: py });
      setRoiBox({ x: px, y: py, w: 0, h: 0 });
    } else {
      setIsDraggingImage(true);
      dragOriginRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drawingRoi && roiStart && viewerRef.current) {
      const rect = viewerRef.current.getBoundingClientRect();
      const px = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
      const py = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
      setRoiBox({
        x: Math.min(roiStart.x, px),
        y: Math.min(roiStart.y, py),
        w: Math.abs(px - roiStart.x),
        h: Math.abs(py - roiStart.y),
      });
    } else if (isDraggingImage && dragOriginRef.current) {
      setPan({
        x: dragOriginRef.current.panX + (e.clientX - dragOriginRef.current.x),
        y: dragOriginRef.current.panY + (e.clientY - dragOriginRef.current.y),
      });
    }
  };

  const handlePointerUp = () => {
    setDrawingRoi(false);
    setIsDraggingImage(false);
  };

  const activePreviewUrl = stagedFile?.previewUrl || selectedXray?.imageUrl || null;
  const activeTitle = stagedFile ? stagedFile.file.name : selectedXray?.title || 'No X-ray selected';

  return (
    <div className="space-y-6">
      {/* 1. Calm Header */}
      <section className="calm-card p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
              <Scan className="w-5 h-5" />
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">X-ray Analysis</h2>
          </div>
          <p className="text-[15px] text-slate-600 max-w-2xl">
            Upload an X-ray to preview it, see simple AI observations, and view where it sits on your 3D body.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-[#F0F6FC] rounded-xl self-start">
          {(
            [
              { id: 'all', label: 'All X-rays' },
              { id: 'demo', label: 'Samples' },
              { id: 'experimental_ai', label: 'My Uploads' },
              { id: 'validated_radiology', label: 'Doctor System' },
            ] as Array<{ id: AnalysisModeTab; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeTab(m.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                modeTab === m.id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      {/* Honest Experimental Notice */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
        <p>
          <strong>Important notice:</strong> AI X-ray analysis is experimental and for learning only. It does not provide a medical diagnosis and does not replace a qualified radiologist or doctor.
          {!geminiConfigured && ' (AI preview is not enabled on this server right now, so uploads will be saved for viewing only.)'}
        </p>
      </div>

      {modeTab === 'validated_radiology' ? (
        <section className="calm-card p-8 space-y-3">
          <div className="flex items-center gap-2.5 text-[#0F172A] font-bold text-lg">
            <ShieldAlert className="w-5 h-5 text-slate-600" />
            Certified Hospital Radiology System Not Connected
          </div>
          <p className="text-[15px] text-slate-600 max-w-2xl">
            This tab only activates when AarogyaAI is linked directly to a certified hospital imaging (PACS) system. Please switch to <strong>All X-rays</strong>, <strong>Samples</strong>, or <strong>My Uploads</strong> to preview and analyze X-rays.
          </p>
        </section>
      ) : (
        <>
          {/* 2. Upload Card */}
          <section className="calm-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Upload an X-ray</h3>
                <p className="text-sm text-slate-600">
                  Choose a JPG, JPEG, PNG, or DICOM (.dcm) file up to 15 MB.
                </p>
              </div>
              <label className="min-h-[46px] px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer inline-flex items-center justify-center gap-2 self-start">
                <Upload className="w-4 h-4" />
                {stagedFile ? 'Choose Another File' : 'Choose X-ray File'}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.dcm,.dicom,image/jpeg,image/png,application/dicom"
                  disabled={analyzing}
                  onChange={handleFileChosen}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
              <label className="md:col-span-3 space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Body part shown</span>
                <select
                  value={uploadRegion}
                  onChange={(e) => {
                    setUploadRegion(e.target.value);
                    if (stagedFile) setConfirmedRegion(e.target.value);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  {XRAY_SUPPORTED_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>{reg}</option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-2 space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Side</span>
                <select
                  value={uploadSide}
                  onChange={(e) => {
                    const next = e.target.value as 'left' | 'right' | 'center' | 'bilateral';
                    setUploadSide(next);
                    if (stagedFile) setConfirmedSide(next);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="center">Center</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                  <option value="bilateral">Both sides</option>
                </select>
              </label>

              <label className="md:col-span-7 space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Optional description or notes</span>
                <input
                  type="text"
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  maxLength={350}
                  placeholder="Example: Right wrist X-ray after a fall last week"
                  className="w-full min-h-[44px] px-4 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                />
              </label>
            </div>

            {stagedFile && (
              <div className="p-4 rounded-2xl bg-[#F0F6FC] border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {stagedFile.previewUrl ? (
                    <img
                      src={stagedFile.previewUrl}
                      alt="Selected X-ray preview"
                      className="w-14 h-14 rounded-xl object-cover bg-slate-900 border border-slate-200 shrink-0"
                    />
                  ) : (
                    <span className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      <FileImage className="w-6 h-6 text-slate-500" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] truncate">{stagedFile.file.name}</p>
                    <p className="text-xs text-slate-600">
                      {stagedFile.isDicom
                        ? 'DICOM file selected — will be logged in your history. (Browser cannot preview raw DICOM pixels; export JPG/PNG for AI preview.)'
                        : `Ready · ${uploadRegion} · ${getSideLabel(uploadSide)}`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => setStagedFile(null)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => handleSaveAndAnalyze(false)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-teal-600 bg-white text-sm font-semibold text-teal-800 hover:bg-[#E6F7F5] inline-flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" />
                    {analyzing && !runAiOnUpload ? 'Saving...' : 'Save Only'}
                  </button>
                  {!stagedFile.isDicom && (
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => {
                        setRunAiOnUpload(true);
                        handleSaveAndAnalyze(true);
                      }}
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      {analyzing ? 'Analyzing X-ray...' : 'Save & Run AI Observations'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800" role="alert">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                {successMsg}
              </div>
            )}
          </section>

          {/* 3. Side-by-Side Viewer + 3D Body Mapping */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Image Viewer */}
            <div className={fullscreen ? 'fixed inset-0 z-50 bg-slate-950 p-4 flex flex-col' : 'lg:col-span-7 flex flex-col'}>
              <div className="calm-card overflow-hidden flex flex-col flex-1">
                <div className="px-4 py-3 border-b border-slate-100 bg-[#F7FAFD] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                      aria-label="Zoom in"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                      aria-label="Zoom out"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                      aria-label="Rotate image"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={resetViewer}
                      aria-label="Reset view"
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-medium text-slate-500 ml-1 tabular-nums">
                      {Math.round(zoom * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowViewerTools((v) => !v)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-teal-700" />
                      Viewer Tools
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullscreen((f) => !f)}
                      aria-label={fullscreen ? 'Close full screen' : 'View full screen'}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
                    >
                      {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div
                  ref={viewerRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className={`relative bg-slate-950 flex items-center justify-center overflow-hidden select-none ${
                    fullscreen ? 'flex-1' : 'h-[400px]'
                  } ${roiDrawEnabled ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
                >
                  {activePreviewUrl ? (
                    <img
                      src={activePreviewUrl}
                      alt={activeTitle}
                      draggable={false}
                      style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                        filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                      }}
                      className="max-h-full max-w-full object-contain transition-transform duration-75"
                    />
                  ) : (
                    <div className="text-slate-300 text-sm text-center p-6 max-w-sm space-y-2">
                      <FileImage className="w-10 h-10 mx-auto opacity-60" />
                      <p>
                        {selectedXray?.isDicomFile
                          ? 'Raw DICOM files cannot be displayed directly in a browser. Upload a JPG or PNG export to preview it here.'
                          : 'Choose an X-ray from your history below or upload a new JPG, PNG, or DICOM file.'}
                      </p>
                    </div>
                  )}

                  {activePreviewUrl && roiBox && roiBox.w > 2 && roiBox.h > 2 && (
                    <div
                      className="pointer-events-none absolute border-2 border-teal-400 bg-teal-400/15"
                      style={{
                        left: `${roiBox.x}%`,
                        top: `${roiBox.y}%`,
                        width: `${roiBox.w}%`,
                        height: `${roiBox.h}%`,
                      }}
                    >
                      <span className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-teal-600 text-white text-[11px] font-semibold whitespace-nowrap">
                        Area to review
                      </span>
                    </div>
                  )}
                </div>

                {showViewerTools && (
                  <div className="p-4 border-t border-slate-100 bg-white space-y-3 text-sm">
                    <div className="grid grid-cols-2 gap-4">
                      <label className="space-y-1">
                        <span className="flex justify-between text-xs text-slate-600">
                          <span>Brightness</span>
                          <span className="tabular-nums">{brightness}%</span>
                        </span>
                        <input
                          type="range"
                          min={50}
                          max={180}
                          value={brightness}
                          onChange={(e) => setBrightness(Number(e.target.value))}
                          className="w-full accent-teal-600"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="flex justify-between text-xs text-slate-600">
                          <span>Contrast</span>
                          <span className="tabular-nums">{contrast}%</span>
                        </span>
                        <input
                          type="range"
                          min={60}
                          max={200}
                          value={contrast}
                          onChange={(e) => setContrast(Number(e.target.value))}
                          className="w-full accent-teal-600"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setRoiDrawEnabled((v) => !v)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
                          roiDrawEnabled
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-[#F7FAFD] text-slate-700 border-slate-200'
                        }`}
                      >
                        {roiDrawEnabled ? 'Drawing area — drag on X-ray' : 'Mark an area on the X-ray'}
                      </button>
                      {roiBox && (
                        <button
                          type="button"
                          onClick={() => setRoiBox(null)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          Clear highlight
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="px-4 py-2.5 bg-[#F7FAFD] border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-slate-700">{activeTitle}</span>
                  <span>Drag to move · Scroll or tap +/- to zoom</span>
                </div>
              </div>
            </div>

            {/* 4. Body Mapping Integration */}
            <div className="lg:col-span-5 calm-card p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#0F172A]">3D Body Mapping</h3>
                  <p className="text-sm text-slate-600">
                    Highlighted area: <strong>{mappedRegionDef.name}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBodyRegionId(mappedRegionDef.id);
                    setActiveSection('body3d');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#E6F7F5] text-teal-900 text-xs font-semibold hover:bg-teal-100 shrink-0"
                >
                  Open 3D Body
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-medium text-slate-600">Body part</span>
                  <select
                    aria-label="Body part"
                    value={confirmedRegion}
                    onChange={(e) => setConfirmedRegion(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white"
                  >
                    {XRAY_SUPPORTED_REGIONS.map((reg) => (
                      <option key={reg} value={reg}>{reg}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-medium text-slate-600">Side</span>
                  <select
                    aria-label="Side"
                    value={confirmedSide}
                    onChange={(e) => setConfirmedSide(e.target.value as 'left' | 'right' | 'center' | 'bilateral')}
                    className="w-full min-h-[42px] px-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="center">Center</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                    <option value="bilateral">Both sides</option>
                  </select>
                </label>
              </div>

              <div className="flex-1 min-h-[290px] rounded-2xl border border-slate-200 overflow-hidden bg-[#F1F6FA]">
                <Mini3DHighlight targetRegionId={mappedRegionDef.id} />
              </div>

              <p className="text-xs text-slate-500">
                Drag to rotate and scroll to zoom the 3D body model alongside your X-ray.
              </p>
            </div>
          </div>

          {/* 5. Simple Results Summary Cards */}
          {selectedXray && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xl font-bold text-[#0F172A]">Your X-ray Summary</h3>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(selectedXray).className}`}>
                  {getStatusBadge(selectedXray).label}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Card 1: Your X-ray */}
                <div className="calm-card p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                    <FileImage className="w-4 h-4 text-cyan-700" />
                    Your X-ray
                  </div>
                  <p className="text-sm font-semibold text-slate-900 break-words">{selectedXray.title}</p>
                  <p className="text-sm text-slate-600">
                    {selectedXray.bodyRegion} · {getSideLabel(selectedXray.bodySide)}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatFriendlyDate(selectedXray.createdAt)}
                  </p>
                  {selectedXray.userNotes && (
                    <p className="text-sm text-slate-700 pt-2 border-t border-slate-100">
                      <strong>Your notes:</strong> {selectedXray.userNotes}
                    </p>
                  )}
                </div>

                {/* Card 2: What AI Observed */}
                <div className="calm-card p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                    <Eye className="w-4 h-4 text-teal-700" />
                    What AI Observed
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    {selectedXray.observationSummary || 'No observations recorded yet for this image.'}
                  </p>
                </div>

                {/* Card 3: Area to Review */}
                <div className="calm-card p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                    <MapPin className="w-4 h-4 text-indigo-700" />
                    Area to Review
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    {selectedXray.suspectedLocation ||
                      (roiBox
                        ? 'A highlighted box is marked on the X-ray viewer above for closer discussion.'
                        : 'A specific spot could not be reliably marked automatically on this image. Please ask a radiologist to review the full image.')}
                  </p>
                  <p className="text-xs text-slate-500">
                    Mapped on 3D body: <strong>{mappedRegionDef.name}</strong>
                  </p>
                </div>

                {/* Card 4: What This Means */}
                <div className="calm-card p-5 space-y-2.5 md:col-span-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                    <Info className="w-4 h-4 text-sky-700" />
                    What This Means
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    {selectedXray.plainExplanation ||
                      selectedXray.observationSummary ||
                      'AI observations are meant to help you prepare questions for your doctor, not confirm whether an X-ray is normal or abnormal.'}
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowMoreDetails((v) => !v)}
                    className="text-sm font-semibold text-teal-700 hover:underline inline-flex items-center gap-1 pt-1"
                  >
                    {showMoreDetails ? 'Hide Limitations & Technical Details' : 'See Limitations & Details'}
                    {showMoreDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {showMoreDetails && (
                    <div className="text-sm text-slate-600 space-y-2 bg-[#F7FAFD] p-4 rounded-xl border border-slate-200/80">
                      {selectedXray.visibleStructures && selectedXray.visibleStructures.length > 0 && (
                        <p><strong>Visible parts:</strong> {selectedXray.visibleStructures.join(', ')}</p>
                      )}
                      {selectedXray.qualityLimitations && (
                        <p><strong>Image limits:</strong> {selectedXray.qualityLimitations}</p>
                      )}
                      {selectedXray.uncertaintyNote && (
                        <p><strong>Uncertainty note:</strong> {selectedXray.uncertaintyNote}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Card 5: Next Step */}
                <div className="calm-card p-5 space-y-3 bg-[#F0F6FC]/60 border-blue-200/80">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                    <Stethoscope className="w-4 h-4 text-emerald-700" />
                    Next Step
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    {selectedXray.severityStatement ||
                      'Please discuss this X-ray with a qualified radiologist or doctor for a proper reading.'}
                  </p>
                  <button
                    type="button"
                    onClick={openFindCare}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-teal-800 hover:bg-[#E6F7F5]"
                  >
                    Find a Nearby Doctor or Lab
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 6. X-ray History */}
          <section className="calm-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-teal-700" />
                <h3 className="text-lg font-bold text-[#0F172A]">X-ray History ({filteredXrays.length})</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('history')}
                className="text-sm font-semibold text-teal-700 hover:underline"
              >
                Open Full History
              </button>
            </div>

            {filteredXrays.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#F7FAFD] border border-dashed border-slate-300 text-center space-y-2">
                <Scan className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-600">
                  No X-rays saved in this view yet. Upload an X-ray above to get started.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredXrays.map((x) => {
                  const badge = getStatusBadge(x);
                  const isActive = selectedXray?.id === x.id;
                  return (
                    <div
                      key={x.id}
                      className={`p-4 rounded-2xl border transition-all flex gap-3 ${
                        isActive
                          ? 'bg-[#E6F7F5]/60 border-teal-400 ring-1 ring-teal-200'
                          : 'bg-white border-slate-200 hover:border-teal-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectXray(x)}
                        className="flex items-start gap-3 flex-1 min-w-0 text-left"
                      >
                        {x.imageUrl ? (
                          <img
                            src={x.imageUrl}
                            alt={x.title}
                            className="w-16 h-16 rounded-xl object-cover bg-slate-900 border border-slate-200 shrink-0"
                          />
                        ) : (
                          <span className="w-16 h-16 rounded-xl bg-[#F0F6FC] border border-slate-200 flex items-center justify-center shrink-0">
                            <FileImage className="w-6 h-6 text-slate-500" />
                          </span>
                        )}
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-bold text-[#0F172A] truncate">{x.title}</p>
                          <p className="text-xs text-slate-600">
                            {x.bodyRegion} · {getSideLabel(x.bodySide)}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.className}`}>
                              {badge.label}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {formatFriendlyDate(x.createdAt)}
                            </span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteXray(x.id)}
                        aria-label={`Delete ${x.title}`}
                        className="self-start p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
