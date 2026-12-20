import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Activity,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Focus,
  Plus,
  RotateCcw,
  Scan,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';
import {
  AnatomyCategory,
  BODY_REGIONS,
  mapXrayRegionToBodyId,
} from '../data/anatomyRegions';
import { SeverityLabel } from '../types/health';
import {
  AnatomyLayerMode,
  ProceduralStudioEnvironment,
  RealisticHumanAnatomy,
  useAnatomyGlbModel,
} from './RealisticHumanAnatomy';

type CameraPreset = 'front' | 'back' | 'left' | 'right' | 'reset';

const PRESET_VECTORS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  front: { pos: [0, 0.92, 2.25], target: [0, 0.88, 0] },
  back: { pos: [0, 0.92, -2.25], target: [0, 0.88, 0] },
  left: { pos: [2.25, 0.92, 0], target: [0, 0.88, 0] },
  right: { pos: [-2.25, 0.92, 0], target: [0, 0.88, 0] },
  reset: { pos: [0, 0.92, 2.3], target: [0, 0.88, 0] },
};

const SEVERITY_COLORS: Record<SeverityLabel, { hex: string; label: string; textClass: string }> = {
  green: { hex: '#16A34A', label: 'Feels fine', textClass: 'text-emerald-700' },
  yellow: { hex: '#D97706', label: 'Mild note', textClass: 'text-amber-700' },
  orange: { hex: '#EA580C', label: 'Check soon', textClass: 'text-orange-700' },
  red: { hex: '#DC2626', label: 'Needs prompt care', textClass: 'text-rose-700' },
};

const SEVERITY_RANK: Record<SeverityLabel, number> = {
  green: 1,
  yellow: 2,
  orange: 3,
  red: 4,
};

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

function CameraRig({
  targetPos,
  targetLookAt,
  transitionKey,
  cancelKey,
  controlsRef,
}: {
  targetPos: [number, number, number];
  targetLookAt: [number, number, number];
  transitionKey: number;
  cancelKey: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const activeRef = useRef(false);
  const lastKeyRef = useRef(0);
  const lastCancelRef = useRef(0);

  if (lastCancelRef.current !== cancelKey) {
    lastCancelRef.current = cancelKey;
    activeRef.current = false;
  }
  if (lastKeyRef.current !== transitionKey) {
    lastKeyRef.current = transitionKey;
    activeRef.current = true;
  }

  useFrame((_, delta) => {
    if (!activeRef.current || !controlsRef.current) return;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos[0], 6, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos[1], 6, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos[2], 6, delta);
    controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, targetLookAt[0], 6, delta);
    controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, targetLookAt[1], 6, delta);
    controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, targetLookAt[2], 6, delta);
    controlsRef.current.update();

    const distPos =
      Math.abs(camera.position.x - targetPos[0]) +
      Math.abs(camera.position.y - targetPos[1]) +
      Math.abs(camera.position.z - targetPos[2]);
    const distTarget =
      Math.abs(controlsRef.current.target.x - targetLookAt[0]) +
      Math.abs(controlsRef.current.target.y - targetLookAt[1]) +
      Math.abs(controlsRef.current.target.z - targetLookAt[2]);
    if (distPos < 0.01 && distTarget < 0.01) activeRef.current = false;
  });

  return null;
}

let rectAreaLibReady = false;

function StudioSoftboxLights({ disableRectArea }: { disableRectArea: boolean }) {
  const leftSoftboxRef = useRef<THREE.RectAreaLight | null>(null);
  const rightSoftboxRef = useRef<THREE.RectAreaLight | null>(null);

  useEffect(() => {
    if (disableRectArea) return;
    if (!rectAreaLibReady) {
      RectAreaLightUniformsLib.init();
      rectAreaLibReady = true;
    }
    leftSoftboxRef.current?.lookAt(0, 1.0, 0);
    rightSoftboxRef.current?.lookAt(0, 0.95, 0);
  }, [disableRectArea]);

  return (
    <>
      <hemisphereLight args={['#EFF6FF', '#94A3B8', 0.52]} />
      <directionalLight
        position={[2.2, 3.6, 3.0]}
        intensity={1.35}
        color="#FFF8F0"
        castShadow={!disableRectArea}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-0.95}
        shadow-camera-right={0.95}
        shadow-camera-top={2.05}
        shadow-camera-bottom={-0.15}
        shadow-camera-near={0.5}
        shadow-camera-far={9.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.018}
      />
      <directionalLight position={[-2.2, 2.4, 1.6]} intensity={0.45} color="#E0F2FE" />
      <directionalLight position={[-1.9, 2.7, -2.6]} intensity={0.78} color="#BAE6FD" />
      <directionalLight position={[1.9, 2.2, -2.4]} intensity={0.55} color="#E0F2FE" />
      {!disableRectArea && (
        <>
          <rectAreaLight ref={leftSoftboxRef} position={[1.85, 1.65, 2.1]} width={1.35} height={2.1} intensity={1.75} color="#FFFBF5" />
          <rectAreaLight ref={rightSoftboxRef} position={[-1.95, 1.5, 1.9]} width={1.35} height={2.1} intensity={1.15} color="#EFF6FF" />
        </>
      )}
    </>
  );
}

export function BodyExplorer3D() {
  const {
    selectedBodyRegionId,
    setSelectedBodyRegionId,
    observations,
    reports,
    xrays,
    addObservation,
    deleteObservation,
    addXray,
    setActiveSection,
  } = useAuthData();

  const { gltf, progress, error: glbError, retry: retryGlb } = useAnatomyGlbModel();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('front');
  const [cameraGoal, setCameraGoal] = useState<{ pos: [number, number, number]; target: [number, number, number] }>(
    PRESET_VECTORS.front,
  );
  const [transitionKey, setTransitionKey] = useState(0);
  const [cancelKey, setCancelKey] = useState(0);

  const [layerMode, setLayerMode] = useState<AnatomyLayerMode>('clinical');
  const [categoryFilter, setCategoryFilter] = useState<AnatomyCategory | 'All'>('All');
  const [regionSearch, setRegionSearch] = useState('');
  const [webglFailed, setWebglFailed] = useState(false);

  const [learnMoreOpen, setLearnMoreOpen] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [showBodyList, setShowBodyList] = useState(false);

  const [obsText, setObsText] = useState('');
  const [obsSeverity, setObsSeverity] = useState<SeverityLabel>('yellow');
  const [obsDate, setObsDate] = useState(new Date().toISOString().slice(0, 10));
  const [savingObs, setSavingObs] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const triggerPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraGoal(PRESET_VECTORS[preset]);
    setTransitionKey((k) => k + 1);
  };

  const regionSeverityMap = useMemo(() => {
    const map = new Map<string, SeverityLabel>();
    for (const obs of observations) {
      const current = map.get(obs.bodyRegionId);
      if (!current || SEVERITY_RANK[obs.severityLabel] > SEVERITY_RANK[current]) {
        map.set(obs.bodyRegionId, obs.severityLabel);
      }
    }
    return map;
  }, [observations]);

  const selectedRegion = useMemo(
    () => BODY_REGIONS.find((r) => r.id === selectedBodyRegionId) || BODY_REGIONS.find((r) => r.id === 'chest') || BODY_REGIONS[0],
    [selectedBodyRegionId],
  );

  const focusSelectedRegion = () => {
    const [tx, ty, tz] = selectedRegion.focusTarget;
    const isPosterior = selectedRegion.id === 'upper_back' || selectedRegion.id === 'lower_back' || selectedRegion.id === 'skull';
    setCameraGoal({ pos: [tx * 0.4, ty + 0.05, tz + (isPosterior ? -0.95 : 0.95)], target: [tx, ty, tz] });
    setTransitionKey((k) => k + 1);
  };

  const regionObservations = useMemo(
    () => observations.filter((o) => o.bodyRegionId === selectedRegion.id),
    [observations, selectedRegion.id],
  );

  const linkedXrays = useMemo(
    () =>
      xrays.filter((x) => {
        const mappedId = mapXrayRegionToBodyId(x.bodyRegion, x.bodySide);
        return mappedId === selectedRegion.id || x.bodyRegion.toLowerCase() === selectedRegion.xrayRegionKey.toLowerCase();
      }),
    [xrays, selectedRegion],
  );

  const filteredRegions = useMemo(() => {
    return BODY_REGIONS.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (regionSearch.trim() && !r.name.toLowerCase().includes(regionSearch.toLowerCase())) return false;
      return true;
    });
  }, [categoryFilter, regionSearch]);

  const handleAddObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obsText.trim()) return;
    setSavingObs(true);
    try {
      await addObservation({
        bodyRegionId: selectedRegion.id,
        observation: obsText.trim(),
        severityLabel: obsSeverity,
        observationDate: obsDate,
      });
      setObsText('');
      setShowAddNote(false);
    } finally {
      setSavingObs(false);
    }
  };

  const handleRegionImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type.toLowerCase())) {
      setUploadStatus('Please choose a JPG or PNG photo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      await addXray({
        title: `${selectedRegion.name} Photo`,
        bodyRegion: selectedRegion.xrayRegionKey,
        bodySide: selectedRegion.side,
        analysisMode: 'experimental_ai',
        analysisStatus: 'pending',
        imageUrl: dataUrl,
        observationSummary: `Saved for ${selectedRegion.name}. Open X-Ray Explorer to look closer.`,
      });
      setUploadStatus(`Saved to ${selectedRegion.name}.`);
    };
    reader.readAsDataURL(file);
  };

  const hoveredRegionName = useMemo(
    () => (hoveredId ? BODY_REGIONS.find((r) => r.id === hoveredId)?.name : null),
    [hoveredId],
  );

  return (
    <div className="space-y-6">
      {/* Friendly Header & Simple View Controls */}
      <div className="calm-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F172A]">Explore Your Body</h2>
          <p className="text-[15px] text-slate-600">Tap any part of the body to explore.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['front', 'back', 'left', 'right', 'reset'] as CameraPreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => triggerPreset(p)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-semibold capitalize border transition-colors ${
                cameraPreset === p
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-[#F0F6FC]'
              }`}
            >
              {p === 'reset' ? (
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4" /> Reset
                </span>
              ) : (
                p
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 3D Body Viewport */}
        <div className="lg:col-span-7 calm-card overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 bg-[#F7FAFD] flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-700">Body Layer</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'clinical', label: 'Surface' },
                  { id: 'musculoskeletal', label: 'Muscles' },
                  { id: 'skeletal', label: 'Bones' },
                ] as Array<{ id: AnatomyLayerMode; label: string }>
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setLayerMode(mode.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-sm font-semibold border transition-colors ${
                    layerMode === mode.id
                      ? 'bg-[#E6F7F5] text-teal-900 border-teal-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative h-[500px] sm:h-[560px] w-full bg-[#F1F6FA]">
            {!webglFailed && !glbError ? (
              <>
                <Canvas
                  shadows={!isSoftwareGl}
                  dpr={isSoftwareGl ? 1 : [1, 2]}
                  camera={{ position: PRESET_VECTORS.front.pos, fov: 40, near: 0.08, far: 40 }}
                  gl={{ antialias: !isSoftwareGl, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
                  onCreated={({ gl }) => {
                    gl.domElement.addEventListener('webglcontextlost', (e) => {
                      e.preventDefault();
                      setWebglFailed(true);
                    });
                  }}
                >
                  <color attach="background" args={['#F1F6FA']} />
                  <fog attach="fog" args={['#F1F6FA', 5, 13]} />
                  <StudioSoftboxLights disableRectArea={isSoftwareGl} />
                  <ProceduralStudioEnvironment />

                  {gltf && (
                    <group position={[0, 0, 0]}>
                      <RealisticHumanAnatomy
                        gltf={gltf}
                        selectedRegionId={selectedRegion.id}
                        hoveredRegionId={hoveredId}
                        regionSeverityMap={regionSeverityMap}
                        layerMode={layerMode}
                        interactive
                        onSelectRegion={(id) => {
                          setSelectedBodyRegionId(id);
                          setLearnMoreOpen(false);
                        }}
                        onHoverRegion={(id) => setHoveredId(id)}
                      />
                      <mesh position={[0, -0.008, 0]} receiveShadow>
                        <cylinderGeometry args={[0.42, 0.45, 0.016, 48]} />
                        <meshStandardMaterial color="#E2E8F0" roughness={0.75} metalness={0.06} />
                      </mesh>
                    </group>
                  )}

                  {!isSoftwareGl && (
                    <ContactShadows position={[0, 0.001, 0]} opacity={0.32} scale={2.2} blur={2.2} far={1.8} />
                  )}

                  <OrbitControls
                    ref={controlsRef}
                    enableDamping={!isSoftwareGl}
                    dampingFactor={0.07}
                    enablePan
                    enableZoom
                    minDistance={0.45}
                    maxDistance={4.0}
                    target={PRESET_VECTORS.front.target}
                    onStart={() => setCancelKey((k) => k + 1)}
                  />
                  <CameraRig
                    targetPos={cameraGoal.pos}
                    targetLookAt={cameraGoal.target}
                    transitionKey={transitionKey}
                    cancelKey={cancelKey}
                    controlsRef={controlsRef}
                  />
                </Canvas>

                {!gltf && (
                  <div className="absolute inset-0 bg-[#F1F6FA]/95 flex flex-col items-center justify-center p-6 text-center space-y-3 z-10">
                    <Activity className="w-8 h-8 text-teal-600 animate-spin" />
                    <p className="text-base font-semibold text-[#0F172A]">Loading 3D body ({progress}%)...</p>
                    <div className="w-56 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-600 transition-all duration-200" style={{ width: `${Math.max(8, progress)}%` }} />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                <AlertCircle className="w-9 h-9 text-amber-600" />
                <p className="text-base font-bold text-[#0F172A]">The 3D view is taking a break</p>
                <p className="text-sm text-slate-600 max-w-sm">
                  You can still pick any body part from the list on the right to view and add notes.
                </p>
                {glbError && (
                  <button
                    type="button"
                    onClick={retryGlb}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
                  >
                    Try Again
                  </button>
                )}
              </div>
            )}

            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
              <div className="bg-white/95 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-700">
                Viewing: <strong>{selectedRegion.name}</strong>
                {hoveredRegionName && hoveredRegionName !== selectedRegion.name && (
                  <span className="text-slate-500"> · {hoveredRegionName}</span>
                )}
              </div>
              <div className="bg-white/95 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-600">
                Drag to turn · Scroll to zoom
              </div>
            </div>
          </div>

          {/* Simple Legend */}
          <div className="p-4 border-t border-slate-100 bg-white flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700">
            {(Object.keys(SEVERITY_COLORS) as SeverityLabel[]).map((key) => (
              <span key={key} className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: SEVERITY_COLORS[key].hex }} />
                {SEVERITY_COLORS[key].label}
              </span>
            ))}
          </div>
        </div>

        {/* Simple Right Information Card */}
        <div className="lg:col-span-5 space-y-5">
          <section className="calm-card p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-2xl font-bold text-[#0F172A]">{selectedRegion.name}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{selectedRegion.category}</p>
              </div>
              <button
                type="button"
                onClick={focusSelectedRegion}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-[#F0F6FC] inline-flex items-center gap-1.5 shrink-0"
              >
                <Focus className="w-4 h-4 text-teal-700" />
                Zoom In
              </button>
            </div>

            <p className="text-[15px] text-slate-700 leading-relaxed">{selectedRegion.description}</p>

            {/* Your Notes */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-base font-bold text-[#0F172A]">Your Notes ({regionObservations.length})</p>
                <button
                  type="button"
                  onClick={() => setShowAddNote((v) => !v)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Note
                </button>
              </div>

              {showAddNote && (
                <form onSubmit={handleAddObservation} className="calm-subcard p-4 space-y-3">
                  <textarea
                    rows={2}
                    required
                    value={obsText}
                    onChange={(e) => setObsText(e.target.value)}
                    placeholder={`Write how your ${selectedRegion.name.toLowerCase()} feels...`}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      value={obsSeverity}
                      onChange={(e) => setObsSeverity(e.target.value as SeverityLabel)}
                      className="min-h-[40px] px-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="green">Feels fine</option>
                      <option value="yellow">Mild note</option>
                      <option value="orange">Check soon</option>
                      <option value="red">Needs prompt care</option>
                    </select>
                    <input
                      type="date"
                      value={obsDate}
                      onChange={(e) => setObsDate(e.target.value)}
                      className="min-h-[40px] px-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white tabular-nums"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddNote(false)}
                      className="min-h-[38px] px-3.5 py-1.5 text-sm font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingObs || !obsText.trim()}
                      className="min-h-[38px] px-4 py-1.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50"
                    >
                      {savingObs ? 'Saving...' : 'Save Note'}
                    </button>
                  </div>
                </form>
              )}

              {regionObservations.length === 0 ? (
                <p className="text-sm text-slate-500">No notes saved for this area yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {regionObservations.map((obs) => (
                    <div key={obs.id} className="calm-subcard p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold ${SEVERITY_COLORS[obs.severityLabel].textClass}`}>
                          {SEVERITY_COLORS[obs.severityLabel].label}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500 tabular-nums">{obs.observationDate}</span>
                          <button
                            type="button"
                            onClick={() => deleteObservation(obs.id)}
                            aria-label="Remove note"
                            className="text-slate-400 hover:text-rose-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-800">{obs.observation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Reports & X-Rays */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-base font-bold text-[#0F172A]">Related Reports &amp; X-Rays</p>
                <button
                  type="button"
                  onClick={() => setActiveSection('xray')}
                  className="text-sm font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                >
                  <Scan className="w-4 h-4" /> X-Rays
                </button>
              </div>

              {linkedXrays.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setActiveSection('xray')}
                  className="w-full p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-left hover:bg-[#F7FAFD]"
                >
                  <span className="text-sm font-medium text-slate-900 truncate">{x.title}</span>
                  <span className="text-xs font-semibold text-teal-700 shrink-0">Open</span>
                </button>
              ))}

              {reports.slice(0, 2).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveSection('reports')}
                  className="w-full p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-left hover:bg-[#F7FAFD]"
                >
                  <span className="flex items-center gap-2 min-w-0 text-sm text-slate-800">
                    <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{r.reportName}</span>
                  </span>
                  <span className="text-xs font-semibold text-teal-700 shrink-0">Open</span>
                </button>
              ))}

              <label className="mt-2 w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-teal-200 bg-[#E6F7F5]/60 text-teal-900 text-sm font-semibold hover:bg-[#E6F7F5] cursor-pointer flex items-center justify-center gap-2">
                <Upload className="w-4 h-4" />
                Add a Photo for {selectedRegion.name}
                <input type="file" accept=".jpg,.jpeg,.png" onChange={handleRegionImageUpload} className="hidden" />
              </label>
              {uploadStatus && <p className="text-xs text-teal-800 font-medium">{uploadStatus}</p>}
            </div>

            {/* Expandable Learn More (Technical info hidden cleanly) */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <button
                type="button"
                onClick={() => setLearnMoreOpen((v) => !v)}
                className="text-sm font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
              >
                {learnMoreOpen ? 'Hide Technical Details' : 'Learn More'}
                {learnMoreOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {learnMoreOpen && (
                <div className="text-xs text-slate-600 space-y-3 bg-[#F7FAFD] p-4 rounded-xl border border-slate-200/80">
                  <div>
                    <p className="font-semibold text-slate-800 mb-1">Key Structures</p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {selectedRegion.keyStructures.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>
                  <p>
                    Reference ID: <span className="font-mono">{selectedRegion.id}</span> · Side: {selectedRegion.side}
                  </p>
                  <p className="text-slate-500">
                    3D anatomy model based on{' '}
                    <a href="https://www.z-anatomy.com/" target="_blank" rel="noopener noreferrer" className="underline text-teal-700">
                      Z-Anatomy
                    </a>{' '}
                    (CC BY-SA 4.0) for learning and tracking your notes.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Collapsible Body Part List for Easy Tap/Keyboard Access */}
          <section className="calm-card p-5 space-y-3">
            <button
              type="button"
              onClick={() => setShowBodyList((v) => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <span className="text-base font-bold text-[#0F172A]">Choose a Body Part from a List</span>
              {showBodyList ? <ChevronUp className="w-5 h-5 text-slate-500" /> : <ChevronDown className="w-5 h-5 text-slate-500" />}
            </button>

            {showBodyList && (
              <div className="space-y-3 pt-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={regionSearch}
                    onChange={(e) => setRegionSearch(e.target.value)}
                    placeholder="Find a body part..."
                    className="w-full min-h-[42px] pl-10 pr-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Head & Neck', 'Torso', 'Upper Limbs', 'Lower Limbs'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        categoryFilter === cat ? 'bg-[#E6F7F5] text-teal-900' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="max-h-52 overflow-y-auto grid grid-cols-2 gap-2">
                  {filteredRegions.map((r) => {
                    const sev = regionSeverityMap.get(r.id);
                    const selected = r.id === selectedRegion.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedBodyRegionId(r.id);
                          setLearnMoreOpen(false);
                        }}
                        className={`min-h-[40px] px-3 py-2 rounded-xl text-left text-sm border flex items-center justify-between gap-1 ${
                          selected
                            ? 'bg-[#E6F7F5] border-teal-400 text-teal-950 font-semibold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{r.name}</span>
                        {sev && (
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: SEVERITY_COLORS[sev].hex }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
