import * as THREE from 'three';
import { type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

interface MuscleContourProfile {
  /** Peak outward surface fullness in meters along the muscle belly */
  bellyMeters: number;
  /** Directional emphasis in world space (added gently to belly normal) */
  bias?: [number, number, number];
}

/**
 * Physiologically balanced contour refinements for superficial musculature.
 * Displacements taper smoothly to 0 at tendons and joints so anatomical landmarks
 * remain accurate and no exaggerated bodybuilding bulk is introduced.
 */
function getContourProfile(lowerName: string): MuscleContourProfile | null {
  // Shoulders & Deltoids — rounded natural athletic cap
  if (lowerName.includes('deltoid')) {
    return { bellyMeters: 0.0044, bias: [0, 0.001, 0] };
  }
  // Chest & Pectorals — well-defined athletic pectoral plate
  if (lowerName.includes('pectoralis major')) {
    return { bellyMeters: 0.005, bias: [0, 0, 0.0018] };
  }
  // Upper arm — balanced biceps & triceps definition
  if (lowerName.includes('biceps brachii')) {
    return { bellyMeters: 0.0038, bias: [0, 0, 0.001] };
  }
  if (lowerName.includes('triceps brachii')) {
    return { bellyMeters: 0.0038, bias: [0, 0, -0.001] };
  }
  if (lowerName.includes('brachialis') || lowerName.includes('coracobrachialis')) {
    return { bellyMeters: 0.0024 };
  }
  // Forearm — natural athletic taper toward wrist
  if (
    lowerName.includes('brachioradialis') ||
    lowerName.includes('flexor carpi') ||
    lowerName.includes('extensor carpi') ||
    lowerName.includes('pronator teres')
  ) {
    return { bellyMeters: 0.0025 };
  }
  // Upper & lower back — trapezius slope & clean latissimus V-taper
  if (lowerName.includes('trapezius')) {
    return { bellyMeters: 0.0038, bias: [0, 0.0008, -0.001] };
  }
  if (lowerName.includes('latissimus dorsi')) {
    return { bellyMeters: 0.004, bias: [0, 0, -0.0012] };
  }
  if (
    lowerName.includes('infraspinatus') ||
    lowerName.includes('teres major') ||
    lowerName.includes('rhomboid') ||
    lowerName.includes('erector spinae')
  ) {
    return { bellyMeters: 0.0026 };
  }
  // Core & abdominals — healthy natural core tone (no exaggerated six-pack)
  if (lowerName.includes('rectus abdominis')) {
    return { bellyMeters: 0.0022, bias: [0, 0, 0.0008] };
  }
  if (lowerName.includes('external abdominal oblique') || lowerName.includes('internal abdominal oblique')) {
    return { bellyMeters: 0.0024 };
  }
  // Neck support
  if (lowerName.includes('sternocleidomastoid')) {
    return { bellyMeters: 0.0018 };
  }
  // Hips & gluteals
  if (lowerName.includes('gluteus maximus') || lowerName.includes('gluteus medius')) {
    return { bellyMeters: 0.0036, bias: [0, 0, -0.0012] };
  }
  // Thighs — quadriceps, adductors & hamstrings
  if (
    lowerName.includes('rectus femoris') ||
    lowerName.includes('vastus lateralis') ||
    lowerName.includes('vastus medialis') ||
    lowerName.includes('sartorius')
  ) {
    return { bellyMeters: 0.0046, bias: [0, 0, 0.001] };
  }
  if (
    lowerName.includes('biceps femoris') ||
    lowerName.includes('semitendinosus') ||
    lowerName.includes('semimembranosus') ||
    lowerName.includes('adductor magnus') ||
    lowerName.includes('adductor longus') ||
    lowerName.includes('gracilis')
  ) {
    return { bellyMeters: 0.0036 };
  }
  // Calves & shins — defined athletic gastrocnemius & soleus
  if (lowerName.includes('gastrocnemius')) {
    return { bellyMeters: 0.0042, bias: [0, 0, -0.0014] };
  }
  if (lowerName.includes('soleus') || lowerName.includes('tibialis anterior') || lowerName.includes('fibularis')) {
    return { bellyMeters: 0.0028 };
  }
  return null;
}

const SUBDIVIDE_PATTERN =
  /deltoid|pectoralis|biceps|triceps|brachioradialis|rectus abdominis|oblique|trapezius|latissimus|gluteus|rectus femoris|vastus|semitendinosus|gastrocnemius|soleus|tibialis|sternocleidomastoid|patella|clavicle|sternum/;

/**
 * Watertight 1-to-4 curved PN-triangle midpoint subdivision for indexed BufferGeometry.
 * Doubles silhouette smoothness on low-poly anatomical parts without splitting shared edges.
 */
function subdivideCurvedTriangles(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  const posAttr = geom.getAttribute('position');
  const normAttr = geom.getAttribute('normal');
  const uvAttr = geom.getAttribute('uv');
  const index = geom.getIndex();
  if (!posAttr || !normAttr || !index) return geom;

  const positions: number[] = Array.from(posAttr.array as ArrayLike<number>);
  const uvs: number[] | null = uvAttr ? Array.from(uvAttr.array as ArrayLike<number>) : null;
  const edgeMidpointMap = new Map<string, number>();

  const getOrCreateMidpoint = (ia: number, ib: number): number => {
    const minI = ia < ib ? ia : ib;
    const maxI = ia < ib ? ib : ia;
    const key = `${minI}_${maxI}`;
    const cached = edgeMidpointMap.get(key);
    if (cached !== undefined) return cached;

    const ax = posAttr.getX(ia);
    const ay = posAttr.getY(ia);
    const az = posAttr.getZ(ia);
    const bx = posAttr.getX(ib);
    const by = posAttr.getY(ib);
    const bz = posAttr.getZ(ib);

    const nax = normAttr.getX(ia);
    const nay = normAttr.getY(ia);
    const naz = normAttr.getZ(ia);
    const nbx = normAttr.getX(ib);
    const nby = normAttr.getY(ib);
    const nbz = normAttr.getZ(ib);

    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
    const edgeLen = Math.hypot(dx, dy, dz);

    // Project edge onto endpoint normals to estimate local convex/concave curvature
    const dA = dx * nax + dy * nay + dz * naz;
    const dB = -(dx * nbx + dy * nby + dz * nbz);

    let nx = nax + nbx;
    let ny = nay + nby;
    let nz = naz + nbz;
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 1e-5) {
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
    } else {
      nx = 0;
      ny = 0;
      nz = 0;
    }

    const rawLift = -(dA + dB) * 0.14;
    const maxLift = edgeLen * 0.095;
    const lift = Math.max(-maxLift, Math.min(maxLift, rawLift));

    const newIdx = positions.length / 3;
    positions.push(
      (ax + bx) * 0.5 + nx * lift,
      (ay + by) * 0.5 + ny * lift,
      (az + bz) * 0.5 + nz * lift,
    );

    if (uvs && uvAttr) {
      uvs.push(
        (uvAttr.getX(ia) + uvAttr.getX(ib)) * 0.5,
        (uvAttr.getY(ia) + uvAttr.getY(ib)) * 0.5,
      );
    }

    edgeMidpointMap.set(key, newIdx);
    return newIdx;
  };

  const newIndices: number[] = [];
  const triCount = index.count;
  for (let i = 0; i < triCount; i += 3) {
    const i0 = index.getX(i);
    const i1 = index.getX(i + 1);
    const i2 = index.getX(i + 2);

    const m01 = getOrCreateMidpoint(i0, i1);
    const m12 = getOrCreateMidpoint(i1, i2);
    const m20 = getOrCreateMidpoint(i2, i0);

    newIndices.push(i0, m01, m20);
    newIndices.push(m01, i1, m12);
    newIndices.push(m20, m12, i2);
    newIndices.push(m01, m12, m20);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (uvs) {
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  }
  out.setIndex(newIndices);
  out.computeVertexNormals();
  return out;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Applies smooth, belly-centered muscular volume refinement while pinning tendon ends.
 */
function applyMuscleContouring(geom: THREE.BufferGeometry, profile: MuscleContourProfile) {
  geom.computeBoundingBox();
  const box = geom.boundingBox;
  const posAttr = geom.getAttribute('position');
  const normAttr = geom.getAttribute('normal');
  if (!box || !posAttr || !normAttr) return;

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const hx = Math.max(size.x * 0.5, 0.01);
  const hy = Math.max(size.y * 0.5, 0.01);
  const hz = Math.max(size.z * 0.5, 0.01);
  const sideSign = center.x >= 0 ? 1 : -1;

  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    const pz = posAttr.getZ(i);

    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);

    const rx = (px - center.x) / hx;
    const ry = (py - center.y) / hy;
    const rz = (pz - center.z) / hz;
    const r = Math.hypot(rx, ry, rz);

    // Full at central muscle belly, smoothly tapering to 0 at tendon attachments
    const bellyWeight = smoothstep(1.28, 0.3, r);
    if (bellyWeight <= 0.001) continue;

    let dx = nx * profile.bellyMeters * bellyWeight;
    let dy = ny * profile.bellyMeters * bellyWeight;
    let dz = nz * profile.bellyMeters * bellyWeight;

    if (profile.bias) {
      dx += profile.bias[0] * sideSign * bellyWeight;
      dy += profile.bias[1] * bellyWeight;
      dz += profile.bias[2] * bellyWeight;
    }

    posAttr.setXYZ(i, px + dx, py + dy, pz + dz);
  }

  posAttr.needsUpdate = true;
  geom.computeVertexNormals();
}

/**
 * Computes per-vertex convexity [-1..+1] from adjacent mesh edges and smooth vertex normals.
 * Positive values mark outer muscle bellies; negative values softly mark anatomical creases.
 */
function attachConvexityAttribute(geom: THREE.BufferGeometry) {
  const posAttr = geom.getAttribute('position');
  const normAttr = geom.getAttribute('normal');
  const index = geom.getIndex();
  if (!posAttr || !normAttr) return;

  const count = posAttr.count;
  const accum = new Float32Array(count);
  const weights = new Float32Array(count);

  const accumulateEdge = (a: number, b: number) => {
    const ex = posAttr.getX(b) - posAttr.getX(a);
    const ey = posAttr.getY(b) - posAttr.getY(a);
    const ez = posAttr.getZ(b) - posAttr.getZ(a);
    const len = Math.hypot(ex, ey, ez);
    if (len < 1e-6) return;

    const projA = (ex * normAttr.getX(a) + ey * normAttr.getY(a) + ez * normAttr.getZ(a)) / len;
    const projB = (-ex * normAttr.getX(b) - ey * normAttr.getY(b) - ez * normAttr.getZ(b)) / len;

    // Negative dot product means neighbor recedes behind tangent plane => convex ridge
    accum[a] += -projA;
    weights[a] += 1;
    accum[b] += -projB;
    weights[b] += 1;
  };

  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const i0 = index.getX(i);
      const i1 = index.getX(i + 1);
      const i2 = index.getX(i + 2);
      accumulateEdge(i0, i1);
      accumulateEdge(i1, i2);
      accumulateEdge(i2, i0);
    }
  } else {
    for (let i = 0; i < count; i += 3) {
      accumulateEdge(i, i + 1);
      accumulateEdge(i + 1, i + 2);
      accumulateEdge(i + 2, i);
    }
  }

  const convexity = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const avg = weights[i] > 0 ? accum[i] / weights[i] : 0;
    convexity[i] = Math.max(-1, Math.min(1, avg * 2.8));
  }

  geom.setAttribute('aConvexity', new THREE.BufferAttribute(convexity, 1));
}

/**
 * Refines all meshes inside the cached body.glb GLTF once after loading:
 * 1. Welds split vertices and recomputes smooth normals.
 * 2. Applies curved midpoint subdivision on low-poly superficial musculature and key joints.
 * 3. Sculpts balanced athletic muscle belly fullness while preserving all joint positions.
 * 4. Computes per-vertex anatomical convexity for natural surface crease & contour shading.
 */
export function refineAnatomyGltf(gltf: GLTF): void {
  if ((gltf.userData as Record<string, unknown>)?.aarogyaRefined) return;

  gltf.scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const lowerName = (mesh.name || '').toLowerCase();
    const kind = typeof mesh.userData?.type === 'string' ? mesh.userData.type : 'other';

    let geom = mesh.geometry;
    if (!geom || !geom.getAttribute('position')) return;

    // Weld seam duplicates safely and compute smooth vertex normals
    try {
      const merged = mergeVertices(geom, 1e-4);
      merged.computeVertexNormals();
      if (merged !== geom) {
        geom.dispose();
        geom = merged;
      }
    } catch {
      geom.computeVertexNormals();
    }

    // Subdivide low-poly superficial muscles & key skeletal landmarks for smooth contours
    const vertCount = geom.getAttribute('position').count;
    if (vertCount <= 340 && geom.getIndex() && SUBDIVIDE_PATTERN.test(lowerName)) {
      const sub = subdivideCurvedTriangles(geom);
      if (sub !== geom) {
        geom.dispose();
        geom = sub;
      }
    }

    // Apply balanced athletic muscle belly contouring on superficial muscles
    if (kind === 'muscle') {
      const profile = getContourProfile(lowerName);
      if (profile) {
        applyMuscleContouring(geom, profile);
      }
    }

    // Attach anatomical convexity attribute for seamless shader shading
    attachConvexityAttribute(geom);

    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    mesh.geometry = geom;
  });

  gltf.userData = { ...(gltf.userData || {}), aarogyaRefined: true };
}
