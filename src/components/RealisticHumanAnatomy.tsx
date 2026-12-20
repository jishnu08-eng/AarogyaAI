import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BODY_REGIONS, resolveBodyRegionFromHit } from '../data/anatomyRegions';
import { SeverityLabel } from '../types/health';
import { refineAnatomyGltf } from '../utils/anatomyRefinement';

export type AnatomyLayerMode = 'clinical' | 'musculoskeletal' | 'skeletal';

export const ANATOMY_GLB_PATH = '/assets/models/body.glb';

const MAX_ZONES = 10;

const SEVERITY_HEX: Record<SeverityLabel, string> = {
  green: '#16A34A',
  yellow: '#D97706',
  orange: '#EA580C',
  red: '#DC2626',
};

// Module-level GLTF cache so BodyExplorer3D and XRayAnalysisView share the decoded & refined asset
let cachedGltfPromise: Promise<GLTF> | null = null;
const progressListeners = new Set<(pct: number) => void>();

export function loadAnatomyGlb(forceReload = false): Promise<GLTF> {
  if (cachedGltfPromise && !forceReload) {
    return cachedGltfPromise;
  }

  cachedGltfPromise = new Promise<GLTF>((resolve, reject) => {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    dracoLoader.preload();

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      ANATOMY_GLB_PATH,
      (gltf) => {
        refineAnatomyGltf(gltf);
        progressListeners.forEach((cb) => cb(100));
        dracoLoader.dispose();
        resolve(gltf);
      },
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          progressListeners.forEach((cb) => cb(pct));
        }
      },
      (err) => {
        cachedGltfPromise = null;
        dracoLoader.dispose();
        reject(err instanceof Error ? err : new Error('Failed to load /assets/models/body.glb'));
      },
    );
  });

  return cachedGltfPromise;
}

export function useAnatomyGlbModel() {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;
    setError(null);

    const onProgress = (pct: number) => {
      if (mounted) setProgress(pct);
    };
    progressListeners.add(onProgress);

    loadAnatomyGlb(attempt > 0)
      .then((loaded) => {
        if (mounted) {
          setGltf(loaded);
          setProgress(100);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to load 3D human anatomy model.');
        }
      });

    return () => {
      mounted = false;
      progressListeners.delete(onProgress);
    };
  }, [attempt]);

  const retry = () => setAttempt((a) => a + 1);
  return { gltf, progress, error, retry };
}

/** Procedural studio reflection environment without external HDR network requests */
export function ProceduralStudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const renderTarget = pmrem.fromScene(roomEnv, 0.04);
    const prevEnv = scene.environment;
    scene.environment = renderTarget.texture;

    return () => {
      scene.environment = prevEnv;
      renderTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function cleanStructureLabel(rawName: string, userData?: Record<string, unknown>): string {
  const candidate =
    (typeof userData?.nameDetail === 'string' && userData.nameDetail.trim()) ||
    (typeof userData?.name === 'string' && userData.name.trim()) ||
    rawName;
  return candidate.replace(/\.\d+$/, '').trim();
}

interface HighlightUniforms {
  uZoneCenters: { value: THREE.Vector3[] };
  uZoneRadii: { value: THREE.Vector4[] };
  uZoneColors: { value: THREE.Color[] };
  uClinicalMode: { value: number };
}

function createHighlightUniforms(): HighlightUniforms {
  return {
    uZoneCenters: { value: Array.from({ length: MAX_ZONES }, () => new THREE.Vector3()) },
    uZoneRadii: { value: Array.from({ length: MAX_ZONES }, () => new THREE.Vector4(0.1, 0.1, 0.1, 0)) },
    uZoneColors: { value: Array.from({ length: MAX_ZONES }, () => new THREE.Color('#0891B2')) },
    uClinicalMode: { value: 1.0 },
  };
}

function attachAnatomicalSurfaceShader(
  material: THREE.MeshPhysicalMaterial,
  uniforms: HighlightUniforms,
  contourStrength = 1.0,
) {
  material.customProgramCacheKey = () => `aarogya-anatomy-surface-v2-${contourStrength.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uZoneCenters = uniforms.uZoneCenters;
    shader.uniforms.uZoneRadii = uniforms.uZoneRadii;
    shader.uniforms.uZoneColors = uniforms.uZoneColors;
    shader.uniforms.uClinicalMode = uniforms.uClinicalMode;

    shader.vertexShader =
      `attribute float aConvexity;\nvarying float vAnatomyConvexity;\nvarying vec3 vAnatomyWorldPos;\nvarying vec3 vAnatomyWorldNormal;\n` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
  vAnatomyWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vAnatomyWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
  vAnatomyConvexity = aConvexity;`,
      );

    shader.fragmentShader =
      `varying float vAnatomyConvexity;
varying vec3 vAnatomyWorldPos;
varying vec3 vAnatomyWorldNormal;
uniform float uClinicalMode;
uniform vec3 uZoneCenters[${MAX_ZONES}];
uniform vec4 uZoneRadii[${MAX_ZONES}];
uniform vec3 uZoneColors[${MAX_ZONES}];

float anatomyHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float anatomyNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(anatomyHash(i + vec3(0,0,0)), anatomyHash(i + vec3(1,0,0)), f.x),
        mix(anatomyHash(i + vec3(0,1,0)), anatomyHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(anatomyHash(i + vec3(0,0,1)), anatomyHash(i + vec3(1,0,1)), f.x),
        mix(anatomyHash(i + vec3(0,1,1)), anatomyHash(i + vec3(1,1,1)), f.x), f.y), f.z
  );
}
` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Subtle anatomical contour shading (warm physiological crease AO + belly clarity)
          float anatMicro = anatomyNoise(vAnatomyWorldPos * 115.0) - 0.5;
          float cStr = ${contourStrength.toFixed(2)};
          float creaseAO = mix(0.88, 1.0, smoothstep(-0.85, 0.25, vAnatomyConvexity));
          float bellyLift = smoothstep(0.05, 0.90, vAnatomyConvexity) * 0.045 * cStr;
          vec3 aoTint = mix(vec3(0.84, 0.68, 0.62), vec3(1.0), creaseAO);
          diffuseColor.rgb *= mix(vec3(1.0), aoTint, cStr);
          diffuseColor.rgb += diffuseColor.rgb * bellyLift + vec3(anatMicro * 0.022 * cStr);

          for (int i = 2; i < ${MAX_ZONES}; i++) {
            float act = uZoneRadii[i].w;
            if (act > 0.001) {
              vec3 d = (vAnatomyWorldPos - uZoneCenters[i]) / max(uZoneRadii[i].xyz, vec3(0.001));
              float mask = smoothstep(1.30, 0.34, dot(d, d)) * act;
              diffuseColor.rgb = mix(diffuseColor.rgb, uZoneColors[i], clamp(mask * 0.65, 0.0, 0.75));
            }
          }
          if (uZoneRadii[1].w > 0.001) {
            vec3 dh = (vAnatomyWorldPos - uZoneCenters[1]) / max(uZoneRadii[1].xyz, vec3(0.001));
            float maskH = smoothstep(1.22, 0.32, dot(dh, dh)) * uZoneRadii[1].w;
            diffuseColor.rgb = mix(diffuseColor.rgb, uZoneColors[1], clamp(maskH * 0.42, 0.0, 0.50));
          }
          if (uZoneRadii[0].w > 0.001) {
            vec3 ds = (vAnatomyWorldPos - uZoneCenters[0]) / max(uZoneRadii[0].xyz, vec3(0.001));
            float maskS = smoothstep(1.20, 0.30, dot(ds, ds)) * uZoneRadii[0].w;
            diffuseColor.rgb = mix(diffuseColor.rgb, uZoneColors[0], clamp(maskS * 0.62, 0.0, 0.74));
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          float anatRoughGrain = (anatomyNoise(vAnatomyWorldPos * 140.0) - 0.5) * 0.055 * ${contourStrength.toFixed(2)};
          roughnessFactor = clamp(roughnessFactor + anatRoughGrain - smoothstep(0.1, 0.9, vAnatomyConvexity) * 0.03, 0.25, 0.92);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          // Subtle living dermal subsurface wrap at grazing contours in Clinical Surface mode
          if (uClinicalMode > 0.5) {
            vec3 viewDirW = normalize(cameraPosition - vAnatomyWorldPos);
            float fresnel = pow(clamp(1.0 - abs(dot(normalize(vAnatomyWorldNormal), viewDirW)), 0.0, 1.0), 2.3);
            totalEmissiveRadiance += vec3(0.24, 0.11, 0.08) * (fresnel * 0.26 * ${contourStrength.toFixed(2)});
          }

          for (int i = 2; i < ${MAX_ZONES}; i++) {
            float actE = uZoneRadii[i].w;
            if (actE > 0.001) {
              vec3 dE = (vAnatomyWorldPos - uZoneCenters[i]) / max(uZoneRadii[i].xyz, vec3(0.001));
              float mE = smoothstep(1.22, 0.30, dot(dE, dE)) * actE;
              totalEmissiveRadiance += uZoneColors[i] * (mE * 0.24);
            }
          }
          if (uZoneRadii[1].w > 0.001) {
            vec3 dhE = (vAnatomyWorldPos - uZoneCenters[1]) / max(uZoneRadii[1].xyz, vec3(0.001));
            float mhE = smoothstep(1.18, 0.28, dot(dhE, dhE)) * uZoneRadii[1].w;
            totalEmissiveRadiance += uZoneColors[1] * (mhE * 0.18);
          }
          if (uZoneRadii[0].w > 0.001) {
            vec3 dsE = (vAnatomyWorldPos - uZoneCenters[0]) / max(uZoneRadii[0].xyz, vec3(0.001));
            float msE = smoothstep(1.16, 0.28, dot(dsE, dsE)) * uZoneRadii[0].w;
            totalEmissiveRadiance += uZoneColors[0] * (msE * 0.34);
          }`,
        );
  };
}

export interface RealisticHumanAnatomyProps {
  gltf: GLTF;
  selectedRegionId: string;
  hoveredRegionId?: string | null;
  regionSeverityMap?: Map<string, SeverityLabel>;
  layerMode?: AnatomyLayerMode;
  interactive?: boolean;
  onSelectRegion?: (regionId: string, clickedStructure?: string) => void;
  onHoverRegion?: (regionId: string | null, hoveredStructure?: string | null) => void;
}

export function RealisticHumanAnatomy({
  gltf,
  selectedRegionId,
  hoveredRegionId = null,
  regionSeverityMap,
  layerMode = 'clinical',
  interactive = true,
  onSelectRegion,
  onHoverRegion,
}: RealisticHumanAnatomyProps) {
  const uniforms = useMemo(() => createHighlightUniforms(), []);
  const lastHoverTimeRef = useRef(0);

  // Clone scene graph and bind custom PBR anatomical surface materials
  const { modelScene, materials, meshGroups } = useMemo(() => {
    const cloned = gltf.scene.clone(true);

    const muscleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#D5AC92'),
      roughness: 0.45,
      metalness: 0.01,
      sheen: 0.38,
      sheenRoughness: 0.56,
      sheenColor: new THREE.Color('#FAE3D6'),
      clearcoat: 0.08,
      clearcoatRoughness: 0.46,
      envMapIntensity: 0.9,
    });

    const tendonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DAB8A2'),
      roughness: 0.41,
      metalness: 0.02,
      sheen: 0.25,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color('#F8EDE5'),
      clearcoat: 0.1,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.9,
    });

    const boneMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DDC1AE'),
      roughness: 0.43,
      metalness: 0.01,
      clearcoat: 0.08,
      clearcoatRoughness: 0.44,
      envMapIntensity: 0.88,
    });

    const bursaMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#93C5FD'),
      roughness: 0.34,
      metalness: 0.04,
      transparent: true,
      opacity: 0.85,
      envMapIntensity: 0.9,
    });

    attachAnatomicalSurfaceShader(muscleMat, uniforms, 1.0);
    attachAnatomicalSurfaceShader(tendonMat, uniforms, 0.72);
    attachAnatomicalSurfaceShader(boneMat, uniforms, 0.45);
    attachAnatomicalSurfaceShader(bursaMat, uniforms, 0.2);

    const muscles: THREE.Mesh[] = [];
    const tendons: THREE.Mesh[] = [];
    const bones: THREE.Mesh[] = [];
    const bursae: THREE.Mesh[] = [];

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const kind = typeof mesh.userData?.type === 'string' ? mesh.userData.type : 'other';
        const lowerName = (mesh.name || '').toLowerCase();
        const isTendon = /aponeurosis|linea alba|tendon|retinaculum|ligament|fascia/.test(lowerName);
        const isSheath = /sheath/.test(lowerName);

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        if (kind === 'muscle' && isTendon) {
          mesh.material = tendonMat;
          tendons.push(mesh);
        } else if (kind === 'muscle') {
          mesh.material = muscleMat;
          muscles.push(mesh);
        } else if (kind === 'bone') {
          mesh.material = boneMat;
          bones.push(mesh);
        } else if (isSheath) {
          mesh.material = tendonMat;
          tendons.push(mesh);
        } else {
          mesh.material = bursaMat;
          bursae.push(mesh);
        }
      }
    });

    return {
      modelScene: cloned,
      materials: { muscleMat, tendonMat, boneMat, bursaMat },
      meshGroups: { muscles, tendons, bones, bursae },
    };
  }, [gltf, uniforms]);

  // Clean up cloned materials on unmount
  useEffect(() => {
    return () => {
      materials.muscleMat.dispose();
      materials.tendonMat.dispose();
      materials.boneMat.dispose();
      materials.bursaMat.dispose();
    };
  }, [materials]);

  // Update layer appearance (Clinical Surface vs Musculoskeletal vs Skeletal Focus)
  useEffect(() => {
    const { muscleMat, tendonMat, boneMat, bursaMat } = materials;
    if (layerMode === 'clinical') {
      uniforms.uClinicalMode.value = 1.0;

      muscleMat.color.set('#D5AC92');
      muscleMat.sheenColor.set('#FAE3D6');
      muscleMat.roughness = 0.45;
      muscleMat.clearcoat = 0.08;
      muscleMat.transparent = false;
      muscleMat.opacity = 1;
      muscleMat.depthWrite = true;

      tendonMat.color.set('#DAB8A2');
      tendonMat.roughness = 0.41;
      tendonMat.transparent = false;
      tendonMat.opacity = 1;
      tendonMat.depthWrite = true;

      // Subcutaneous bony landmarks harmonize seamlessly with skin tone in Clinical Surface mode
      boneMat.color.set('#DDC1AE');
      boneMat.roughness = 0.43;
      boneMat.transparent = false;
      boneMat.opacity = 1;

      meshGroups.bursae.forEach((m) => {
        m.visible = false;
      });
      meshGroups.tendons.forEach((m) => {
        const lower = (m.name || '').toLowerCase();
        m.visible = !lower.includes('sheath');
      });
    } else if (layerMode === 'musculoskeletal') {
      uniforms.uClinicalMode.value = 0.0;

      muscleMat.color.set('#A54742');
      muscleMat.sheenColor.set('#E69C96');
      muscleMat.roughness = 0.42;
      muscleMat.clearcoat = 0.06;
      muscleMat.transparent = false;
      muscleMat.opacity = 1;
      muscleMat.depthWrite = true;

      tendonMat.color.set('#E6DFD3');
      tendonMat.roughness = 0.36;
      tendonMat.transparent = false;
      tendonMat.opacity = 1;
      tendonMat.depthWrite = true;

      boneMat.color.set('#EFE8D8');
      boneMat.roughness = 0.46;
      boneMat.transparent = false;
      boneMat.opacity = 1;

      bursaMat.color.set('#93C5FD');
      meshGroups.bursae.forEach((m) => {
        m.visible = true;
      });
      meshGroups.tendons.forEach((m) => {
        m.visible = true;
      });
    } else {
      uniforms.uClinicalMode.value = 0.0;

      // Skeletal Focus: soft translucent anatomical silhouette over ivory skeleton
      muscleMat.color.set('#CBD5E1');
      muscleMat.sheenColor.set('#F8FAFC');
      muscleMat.roughness = 0.65;
      muscleMat.clearcoat = 0.02;
      muscleMat.transparent = true;
      muscleMat.opacity = 0.14;
      muscleMat.depthWrite = false;

      tendonMat.color.set('#E2E8F0');
      tendonMat.roughness = 0.6;
      tendonMat.transparent = true;
      tendonMat.opacity = 0.16;
      tendonMat.depthWrite = false;

      boneMat.color.set('#EFE8D8');
      boneMat.roughness = 0.44;
      boneMat.transparent = false;
      boneMat.opacity = 1;

      meshGroups.bursae.forEach((m) => {
        m.visible = false;
      });
      meshGroups.tendons.forEach((m) => {
        m.visible = false;
      });
    }
    muscleMat.needsUpdate = true;
    tendonMat.needsUpdate = true;
    boneMat.needsUpdate = true;
    bursaMat.needsUpdate = true;
  }, [layerMode, materials, meshGroups, uniforms]);

  // Synchronize shader zone uniforms for selected, hovered, and severity-flagged body regions
  useEffect(() => {
    const selected = BODY_REGIONS.find((r) => r.id === selectedRegionId);
    if (selected) {
      uniforms.uZoneCenters.value[0].set(...selected.center);
      uniforms.uZoneRadii.value[0].set(selected.radii[0], selected.radii[1], selected.radii[2], 1.0);
      uniforms.uZoneColors.value[0].set('#0891B2');
    } else {
      uniforms.uZoneRadii.value[0].w = 0;
    }

    const hovered =
      hoveredRegionId && hoveredRegionId !== selectedRegionId
        ? BODY_REGIONS.find((r) => r.id === hoveredRegionId)
        : null;
    if (hovered) {
      uniforms.uZoneCenters.value[1].set(...hovered.center);
      uniforms.uZoneRadii.value[1].set(hovered.radii[0], hovered.radii[1], hovered.radii[2], 1.0);
      uniforms.uZoneColors.value[1].set('#38BDF8');
    } else {
      uniforms.uZoneRadii.value[1].w = 0;
    }

    // Populate slots 2..9 with severity observations (prioritizing red > orange > yellow > green)
    for (let i = 2; i < MAX_ZONES; i++) {
      uniforms.uZoneRadii.value[i].w = 0;
    }
    if (regionSeverityMap && regionSeverityMap.size > 0) {
      const rank: Record<SeverityLabel, number> = { red: 4, orange: 3, yellow: 2, green: 1 };
      const sortedEntries = Array.from(regionSeverityMap.entries()).sort((a, b) => rank[b[1]] - rank[a[1]]);
      let slot = 2;
      for (const [regId, sev] of sortedEntries) {
        if (slot >= MAX_ZONES) break;
        const reg = BODY_REGIONS.find((r) => r.id === regId);
        if (!reg) continue;
        uniforms.uZoneCenters.value[slot].set(...reg.center);
        uniforms.uZoneRadii.value[slot].set(reg.radii[0], reg.radii[1], reg.radii[2], 1.0);
        uniforms.uZoneColors.value[slot].set(SEVERITY_HEX[sev]);
        slot += 1;
      }
    }
  }, [selectedRegionId, hoveredRegionId, regionSeverityMap, uniforms]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || !onSelectRegion) return;
    if (e.delta > 6) return; // Ignore drag release from OrbitControls
    e.stopPropagation();
    const region = resolveBodyRegionFromHit(e.object.name || '', [e.point.x, e.point.y, e.point.z]);
    const structure = cleanStructureLabel(e.object.name || '', e.object.userData);
    onSelectRegion(region.id, structure);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive || !onHoverRegion) return;
    e.stopPropagation();
    const now = performance.now();
    if (now - lastHoverTimeRef.current < 35) return;
    lastHoverTimeRef.current = now;
    const region = resolveBodyRegionFromHit(e.object.name || '', [e.point.x, e.point.y, e.point.z]);
    const structure = cleanStructureLabel(e.object.name || '', e.object.userData);
    onHoverRegion(region.id, structure);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    if (!interactive || !onHoverRegion) return;
    onHoverRegion(null, null);
    document.body.style.cursor = 'default';
  };

  return (
    <primitive
      object={modelScene}
      onClick={interactive ? handleClick : undefined}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerOut={interactive ? handlePointerOut : undefined}
    />
  );
}
