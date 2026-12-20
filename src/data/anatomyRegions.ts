export type AnatomyCategory = 'Head & Neck' | 'Torso' | 'Upper Limbs' | 'Lower Limbs';

export interface BodyRegionDefinition {
  id: string;
  name: string;
  category: AnatomyCategory;
  side: 'left' | 'right' | 'center' | 'bilateral';
  description: string;
  keyStructures: string[];
  xrayRegionKey: string;
  /** World-space ellipsoid center (in meters) aligned with /assets/models/body.glb */
  center: [number, number, number];
  /** World-space ellipsoid semi-axes [rx, ry, rz] (in meters) for surface selection & shader tinting */
  radii: [number, number, number];
  /** Camera orbit target when focusing this region */
  focusTarget: [number, number, number];
}

/**
 * 36 anatomical surface regions aligned with the real-world meter coordinates
 * of /assets/models/body.glb (Y: 0.008m feet -> 1.708m crown, X: -0.334..+0.334m, facing +Z).
 * Patient's anatomical Left = +X; Patient's anatomical Right = -X.
 */
export const BODY_REGIONS: BodyRegionDefinition[] = [
  // HEAD & NECK
  {
    id: 'skull',
    name: 'Skull (Cranium)',
    category: 'Head & Neck',
    side: 'center',
    description: 'Protective cranial vault housing the brain, meninges, and major cranial nerve pathways.',
    keyStructures: ['Frontal, parietal, temporal, and occipital bones', 'Epicranial aponeurosis', 'Cranial sutures'],
    xrayRegionKey: 'Head',
    center: [0, 1.635, -0.028],
    radii: [0.095, 0.085, 0.095],
    focusTarget: [0, 1.61, 0],
  },
  {
    id: 'forehead',
    name: 'Forehead',
    category: 'Head & Neck',
    side: 'center',
    description: 'Superior anterior facial region overlying the frontal bone and frontal sinuses.',
    keyStructures: ['Frontal bone', 'Frontalis muscle', 'Frontal sinuses', 'Supraorbital margin'],
    xrayRegionKey: 'Head',
    center: [0, 1.645, 0.068],
    radii: [0.072, 0.042, 0.048],
    focusTarget: [0, 1.63, 0.04],
  },
  {
    id: 'eyes',
    name: 'Eyes & Orbital Region',
    category: 'Head & Neck',
    side: 'bilateral',
    description: 'Paired orbital cavities protecting the globes, optic nerves, and extraocular muscles.',
    keyStructures: ['Orbicularis oculi', 'Bony orbits & lacrimal bone', 'Extraocular rectus & oblique muscles'],
    xrayRegionKey: 'Head',
    center: [0, 1.595, 0.075],
    radii: [0.068, 0.024, 0.042],
    focusTarget: [0, 1.595, 0.05],
  },
  {
    id: 'nose',
    name: 'Nose & Nasal Bridge',
    category: 'Head & Neck',
    side: 'center',
    description: 'Upper respiratory airway entrance supporting olfaction, air filtration, and humidification.',
    keyStructures: ['Nasal bones', 'Nasal septal & alar cartilages', 'Nasalis muscle'],
    xrayRegionKey: 'Head',
    center: [0, 1.585, 0.095],
    radii: [0.028, 0.032, 0.036],
    focusTarget: [0, 1.585, 0.06],
  },
  {
    id: 'face',
    name: 'Face (Maxilla & Cheeks)',
    category: 'Head & Neck',
    side: 'bilateral',
    description: 'Mid-facial skeleton and expression musculature spanning the zygomatic arches, maxilla, and oral region.',
    keyStructures: ['Maxilla & zygomatic bones', 'Orbicularis oris & buccinator', 'Zygomaticus major/minor'],
    xrayRegionKey: 'Head',
    center: [0, 1.568, 0.062],
    radii: [0.078, 0.048, 0.058],
    focusTarget: [0, 1.57, 0.04],
  },
  {
    id: 'jaw',
    name: 'Jaw (Mandible & TMJ)',
    category: 'Head & Neck',
    side: 'center',
    description: 'Lower facial skeleton articulating at the temporomandibular joints for mastication and speech.',
    keyStructures: ['Mandible', 'Temporomandibular joints (TMJ)', 'Masseter muscles', 'Lower dental arch'],
    xrayRegionKey: 'Head',
    center: [0, 1.532, 0.046],
    radii: [0.074, 0.044, 0.068],
    focusTarget: [0, 1.535, 0.03],
  },
  {
    id: 'neck',
    name: 'Neck (Cervical Region)',
    category: 'Head & Neck',
    side: 'center',
    description: 'Cervical spine (C1–C7), airway cartilages, and muscular support connecting cranium and thorax.',
    keyStructures: ['Cervical vertebrae C1–C7', 'Sternocleidomastoid & scalene muscles', 'Hyoid & thyroid cartilage'],
    xrayRegionKey: 'Spine',
    center: [0, 1.468, -0.008],
    radii: [0.072, 0.068, 0.074],
    focusTarget: [0, 1.47, 0],
  },

  // TORSO
  {
    id: 'chest',
    name: 'Chest (Thorax)',
    category: 'Torso',
    side: 'center',
    description: 'Thoracic cage protecting the heart, lungs, great vessels, and anterior chest wall musculature.',
    keyStructures: ['Sternum & ribs', 'Pectoralis major & minor', 'Intercostal muscles', 'Costal cartilages'],
    xrayRegionKey: 'Chest',
    center: [0, 1.275, 0.045],
    radii: [0.165, 0.135, 0.105],
    focusTarget: [0, 1.275, 0],
  },
  {
    id: 'abdomen',
    name: 'Abdomen',
    category: 'Torso',
    side: 'center',
    description: 'Central anterior trunk wall protecting digestive, hepatobiliary, and abdominal organs.',
    keyStructures: ['Rectus abdominis', 'External & internal obliques', 'Transversus abdominis', 'Linea alba'],
    xrayRegionKey: 'Abdomen',
    center: [0, 1.035, 0.052],
    radii: [0.145, 0.135, 0.095],
    focusTarget: [0, 1.035, 0],
  },
  {
    id: 'upper_back',
    name: 'Upper Back (Thoracic Spine)',
    category: 'Torso',
    side: 'center',
    description: 'Posterior thoracic spine (T1–T12), scapular stabilizers, and posterior rib cage.',
    keyStructures: ['Thoracic vertebrae T1–T12', 'Scapulae', 'Trapezius & rhomboids'],
    xrayRegionKey: 'Spine',
    center: [0, 1.285, -0.068],
    radii: [0.165, 0.145, 0.088],
    focusTarget: [0, 1.285, -0.04],
  },
  {
    id: 'lower_back',
    name: 'Lower Back (Lumbar Region)',
    category: 'Torso',
    side: 'center',
    description: 'Weight-bearing lumbar spine (L1–L5), paraspinal musculature, and thoracolumbar fascia.',
    keyStructures: ['Lumbar vertebrae L1–L5', 'Erector spinae', 'Latissimus dorsi', 'Quadratus lumborum'],
    xrayRegionKey: 'Spine',
    center: [0, 1.045, -0.058],
    radii: [0.135, 0.125, 0.082],
    focusTarget: [0, 1.045, -0.04],
  },
  {
    id: 'pelvis',
    name: 'Pelvis & Sacrum',
    category: 'Torso',
    side: 'center',
    description: 'Bony pelvic ring transferring upper-body load to the lower limbs and protecting pelvic organs.',
    keyStructures: ['Ilium, ischium & pubis', 'Sacrum & coccyx', 'Sacroiliac joints', 'Pelvic floor'],
    xrayRegionKey: 'Pelvis',
    center: [0, 0.885, 0.0],
    radii: [0.115, 0.095, 0.115],
    focusTarget: [0, 0.885, 0],
  },

  // UPPER LIMBS (Patient Left = +X, Patient Right = -X)
  {
    id: 'left_shoulder',
    name: 'Left Shoulder',
    category: 'Upper Limbs',
    side: 'left',
    description: 'Left glenohumeral joint, clavicle, acromion, and deltoid / rotator cuff complex.',
    keyStructures: ['Deltoid muscle', 'Humeral head & glenoid', 'Clavicle & acromion', 'Rotator cuff'],
    xrayRegionKey: 'Shoulder',
    center: [0.175, 1.355, -0.025],
    radii: [0.075, 0.075, 0.075],
    focusTarget: [0.175, 1.355, -0.02],
  },
  {
    id: 'right_shoulder',
    name: 'Right Shoulder',
    category: 'Upper Limbs',
    side: 'right',
    description: 'Right glenohumeral joint, clavicle, acromion, and deltoid / rotator cuff complex.',
    keyStructures: ['Deltoid muscle', 'Humeral head & glenoid', 'Clavicle & acromion', 'Rotator cuff'],
    xrayRegionKey: 'Shoulder',
    center: [-0.175, 1.355, -0.025],
    radii: [0.075, 0.075, 0.075],
    focusTarget: [-0.175, 1.355, -0.02],
  },
  {
    id: 'left_upper_arm',
    name: 'Left Upper Arm',
    category: 'Upper Limbs',
    side: 'left',
    description: 'Left humerus shaft surrounded by biceps brachii, brachialis, and triceps musculature.',
    keyStructures: ['Left humerus', 'Biceps & triceps brachii', 'Brachialis muscle'],
    xrayRegionKey: 'Arm',
    center: [0.195, 1.215, -0.018],
    radii: [0.062, 0.095, 0.062],
    focusTarget: [0.195, 1.215, -0.01],
  },
  {
    id: 'right_upper_arm',
    name: 'Right Upper Arm',
    category: 'Upper Limbs',
    side: 'right',
    description: 'Right humerus shaft surrounded by biceps brachii, brachialis, and triceps musculature.',
    keyStructures: ['Right humerus', 'Biceps & triceps brachii', 'Brachialis muscle'],
    xrayRegionKey: 'Arm',
    center: [-0.195, 1.215, -0.018],
    radii: [0.062, 0.095, 0.062],
    focusTarget: [-0.195, 1.215, -0.01],
  },
  {
    id: 'left_elbow',
    name: 'Left Elbow',
    category: 'Upper Limbs',
    side: 'left',
    description: 'Left hinge joint connecting distal humerus with proximal radius and ulna.',
    keyStructures: ['Olecranon & anconeus', 'Radial head', 'Humeral epicondyles', 'Cubital tunnel'],
    xrayRegionKey: 'Arm',
    center: [0.222, 1.085, -0.022],
    radii: [0.055, 0.055, 0.058],
    focusTarget: [0.222, 1.085, -0.02],
  },
  {
    id: 'right_elbow',
    name: 'Right Elbow',
    category: 'Upper Limbs',
    side: 'right',
    description: 'Right hinge joint connecting distal humerus with proximal radius and ulna.',
    keyStructures: ['Olecranon & anconeus', 'Radial head', 'Humeral epicondyles', 'Cubital tunnel'],
    xrayRegionKey: 'Arm',
    center: [-0.222, 1.085, -0.022],
    radii: [0.055, 0.055, 0.058],
    focusTarget: [-0.222, 1.085, -0.02],
  },
  {
    id: 'left_forearm',
    name: 'Left Forearm',
    category: 'Upper Limbs',
    side: 'left',
    description: 'Left radius and ulna supporting pronation, supination, and wrist flexor/extensor groups.',
    keyStructures: ['Left radius & ulna', 'Brachioradialis', 'Flexor & extensor compartments'],
    xrayRegionKey: 'Arm',
    center: [0.248, 0.968, 0.0],
    radii: [0.055, 0.088, 0.055],
    focusTarget: [0.248, 0.968, 0],
  },
  {
    id: 'right_forearm',
    name: 'Right Forearm',
    category: 'Upper Limbs',
    side: 'right',
    description: 'Right radius and ulna supporting pronation, supination, and wrist flexor/extensor groups.',
    keyStructures: ['Right radius & ulna', 'Brachioradialis', 'Flexor & extensor compartments'],
    xrayRegionKey: 'Arm',
    center: [-0.248, 0.968, 0.0],
    radii: [0.055, 0.088, 0.055],
    focusTarget: [-0.248, 0.968, 0],
  },
  {
    id: 'left_wrist',
    name: 'Left Wrist',
    category: 'Upper Limbs',
    side: 'left',
    description: 'Left radiocarpal joint, carpal tunnel, and scaphoid/lunate articulation.',
    keyStructures: ['Distal radius & ulna', 'Scaphoid, lunate & carpal bones', 'Carpal tunnel'],
    xrayRegionKey: 'Wrist',
    center: [0.270, 0.858, 0.018],
    radii: [0.048, 0.042, 0.048],
    focusTarget: [0.270, 0.858, 0.018],
  },
  {
    id: 'right_wrist',
    name: 'Right Wrist',
    category: 'Upper Limbs',
    side: 'right',
    description: 'Right radiocarpal joint, carpal tunnel, and scaphoid/lunate articulation.',
    keyStructures: ['Distal radius & ulna', 'Scaphoid, lunate & carpal bones', 'Carpal tunnel'],
    xrayRegionKey: 'Wrist',
    center: [-0.270, 0.858, 0.018],
    radii: [0.048, 0.042, 0.048],
    focusTarget: [-0.270, 0.858, 0.018],
  },
  {
    id: 'left_hand',
    name: 'Left Hand',
    category: 'Upper Limbs',
    side: 'left',
    description: 'Left metacarpals, phalanges, intrinsic hand muscles, and palmar arches.',
    keyStructures: ['5 metacarpals', '14 phalanges', 'Thenar & hypothenar muscles'],
    xrayRegionKey: 'Hand',
    center: [0.288, 0.768, 0.042],
    radii: [0.062, 0.072, 0.055],
    focusTarget: [0.288, 0.768, 0.04],
  },
  {
    id: 'right_hand',
    name: 'Right Hand',
    category: 'Upper Limbs',
    side: 'right',
    description: 'Right metacarpals, phalanges, intrinsic hand muscles, and palmar arches.',
    keyStructures: ['5 metacarpals', '14 phalanges', 'Thenar & hypothenar muscles'],
    xrayRegionKey: 'Hand',
    center: [-0.288, 0.768, 0.042],
    radii: [0.062, 0.072, 0.055],
    focusTarget: [-0.288, 0.768, 0.04],
  },

  // LOWER LIMBS
  {
    id: 'left_hip',
    name: 'Left Hip',
    category: 'Lower Limbs',
    side: 'left',
    description: 'Left ball-and-socket acetabulofemoral joint and gluteal musculature supporting gait.',
    keyStructures: ['Femoral head & trochanter', 'Acetabulum', 'Gluteus maximus & medius'],
    xrayRegionKey: 'Hip',
    center: [0.105, 0.845, -0.025],
    radii: [0.078, 0.088, 0.095],
    focusTarget: [0.105, 0.845, -0.01],
  },
  {
    id: 'right_hip',
    name: 'Right Hip',
    category: 'Lower Limbs',
    side: 'right',
    description: 'Right ball-and-socket acetabulofemoral joint and gluteal musculature supporting gait.',
    keyStructures: ['Femoral head & trochanter', 'Acetabulum', 'Gluteus maximus & medius'],
    xrayRegionKey: 'Hip',
    center: [-0.105, 0.845, -0.025],
    radii: [0.078, 0.088, 0.095],
    focusTarget: [-0.105, 0.845, -0.01],
  },
  {
    id: 'left_thigh',
    name: 'Left Thigh',
    category: 'Lower Limbs',
    side: 'left',
    description: 'Left femur shaft, quadriceps femoris, sartorius, adductor, and hamstring muscles.',
    keyStructures: ['Left femur', 'Rectus femoris & vastus muscles', 'Biceps femoris & semitendinosus'],
    xrayRegionKey: 'Leg',
    center: [0.096, 0.642, 0.0],
    radii: [0.082, 0.145, 0.085],
    focusTarget: [0.096, 0.642, 0],
  },
  {
    id: 'right_thigh',
    name: 'Right Thigh',
    category: 'Lower Limbs',
    side: 'right',
    description: 'Right femur shaft, quadriceps femoris, sartorius, adductor, and hamstring muscles.',
    keyStructures: ['Right femur', 'Rectus femoris & vastus muscles', 'Biceps femoris & semitendinosus'],
    xrayRegionKey: 'Leg',
    center: [-0.096, 0.642, 0.0],
    radii: [0.082, 0.145, 0.085],
    focusTarget: [-0.096, 0.642, 0],
  },
  {
    id: 'left_knee',
    name: 'Left Knee',
    category: 'Lower Limbs',
    side: 'left',
    description: 'Left tibiofemoral and patellofemoral joint stabilized by cruciate/collateral ligaments and patella.',
    keyStructures: ['Patella', 'Distal femur & proximal tibia', 'Popliteus & patellar bursae'],
    xrayRegionKey: 'Knee',
    center: [0.086, 0.442, -0.005],
    radii: [0.068, 0.058, 0.072],
    focusTarget: [0.086, 0.442, 0],
  },
  {
    id: 'right_knee',
    name: 'Right Knee',
    category: 'Lower Limbs',
    side: 'right',
    description: 'Right tibiofemoral and patellofemoral joint stabilized by cruciate/collateral ligaments and patella.',
    keyStructures: ['Patella', 'Distal femur & proximal tibia', 'Popliteus & patellar bursae'],
    xrayRegionKey: 'Knee',
    center: [-0.086, 0.442, -0.005],
    radii: [0.068, 0.058, 0.072],
    focusTarget: [-0.086, 0.442, 0],
  },
  {
    id: 'left_calf',
    name: 'Left Calf & Shin',
    category: 'Lower Limbs',
    side: 'left',
    description: 'Left tibia, fibula, gastrocnemius, soleus, and tibialis anterior.',
    keyStructures: ['Left tibia & fibula', 'Gastrocnemius & soleus', 'Tibialis anterior'],
    xrayRegionKey: 'Leg',
    center: [0.082, 0.255, -0.025],
    radii: [0.068, 0.135, 0.075],
    focusTarget: [0.082, 0.255, -0.02],
  },
  {
    id: 'right_calf',
    name: 'Right Calf & Shin',
    category: 'Lower Limbs',
    side: 'right',
    description: 'Right tibia, fibula, gastrocnemius, soleus, and tibialis anterior.',
    keyStructures: ['Right tibia & fibula', 'Gastrocnemius & soleus', 'Tibialis anterior'],
    xrayRegionKey: 'Leg',
    center: [-0.082, 0.255, -0.025],
    radii: [0.068, 0.135, 0.075],
    focusTarget: [-0.082, 0.255, -0.02],
  },
  {
    id: 'left_ankle',
    name: 'Left Ankle',
    category: 'Lower Limbs',
    side: 'left',
    description: 'Left talocrural joint connecting medial/lateral malleoli with the talus.',
    keyStructures: ['Medial & lateral malleoli', 'Talus', 'Achilles insertion & retinacula'],
    xrayRegionKey: 'Ankle',
    center: [0.076, 0.078, -0.032],
    radii: [0.055, 0.042, 0.058],
    focusTarget: [0.076, 0.078, -0.03],
  },
  {
    id: 'right_ankle',
    name: 'Right Ankle',
    category: 'Lower Limbs',
    side: 'right',
    description: 'Right talocrural joint connecting medial/lateral malleoli with the talus.',
    keyStructures: ['Medial & lateral malleoli', 'Talus', 'Achilles insertion & retinacula'],
    xrayRegionKey: 'Ankle',
    center: [-0.076, 0.078, -0.032],
    radii: [0.055, 0.042, 0.058],
    focusTarget: [-0.076, 0.078, -0.03],
  },
  {
    id: 'left_foot',
    name: 'Left Foot',
    category: 'Lower Limbs',
    side: 'left',
    description: 'Left calcaneus, tarsals, metatarsals, phalanges, and plantar arch musculature.',
    keyStructures: ['Calcaneus & tarsal bones', 'Metatarsals & phalanges', 'Plantar fascia'],
    xrayRegionKey: 'Foot',
    center: [0.095, 0.025, 0.032],
    radii: [0.068, 0.042, 0.115],
    focusTarget: [0.095, 0.025, 0.03],
  },
  {
    id: 'right_foot',
    name: 'Right Foot',
    category: 'Lower Limbs',
    side: 'right',
    description: 'Right calcaneus, tarsals, metatarsals, phalanges, and plantar arch musculature.',
    keyStructures: ['Calcaneus & tarsal bones', 'Metatarsals & phalanges', 'Plantar fascia'],
    xrayRegionKey: 'Foot',
    center: [-0.095, 0.025, 0.032],
    radii: [0.068, 0.042, 0.115],
    focusTarget: [-0.095, 0.025, 0.03],
  },
];

export const XRAY_SUPPORTED_REGIONS = [
  'Chest',
  'Spine',
  'Shoulder',
  'Arm',
  'Wrist',
  'Hand',
  'Pelvis',
  'Hip',
  'Knee',
  'Leg',
  'Ankle',
  'Foot',
] as const;

export function mapXrayRegionToBodyId(region: string, side: string): string {
  const r = region.toLowerCase();
  const s = side.toLowerCase();
  const isLeft = s === 'left';
  if (r.includes('chest')) return 'chest';
  if (r.includes('spine')) return 'upper_back';
  if (r.includes('pelvis')) return 'pelvis';
  if (r.includes('shoulder')) return isLeft ? 'left_shoulder' : 'right_shoulder';
  if (r.includes('arm')) return isLeft ? 'left_upper_arm' : 'right_upper_arm';
  if (r.includes('wrist')) return isLeft ? 'left_wrist' : 'right_wrist';
  if (r.includes('hand')) return isLeft ? 'left_hand' : 'right_hand';
  if (r.includes('hip')) return isLeft ? 'left_hip' : 'right_hip';
  if (r.includes('knee')) return isLeft ? 'left_knee' : 'right_knee';
  if (r.includes('leg')) return isLeft ? 'left_calf' : 'right_calf';
  if (r.includes('ankle')) return isLeft ? 'left_ankle' : 'right_ankle';
  if (r.includes('foot')) return isLeft ? 'left_foot' : 'right_foot';
  return 'chest';
}

/**
 * Resolves a clicked 3D mesh name and world-space intersection point on body.glb
 * into the most accurate anatomical BodyRegionDefinition.
 */
export function resolveBodyRegionFromHit(meshName: string, hitPoint: [number, number, number]): BodyRegionDefinition {
  const n = meshName.toLowerCase();
  const [hx, hy, hz] = hitPoint;
  const side = hx >= 0 ? 'left' : 'right';

  // Exact structural overrides for unambiguous named bones/muscles
  if (n.includes('patella')) {
    return BODY_REGIONS.find((r) => r.id === `${side}_knee`) || BODY_REGIONS[0];
  }
  if (n.includes('mandible') || n.includes('masseter')) {
    return BODY_REGIONS.find((r) => r.id === 'jaw') || BODY_REGIONS[0];
  }
  if (n.includes('nasal') || n.includes('alar')) {
    return BODY_REGIONS.find((r) => r.id === 'nose') || BODY_REGIONS[0];
  }
  if (n.includes('orbicularis oculi') || n.includes('lacrimal')) {
    return BODY_REGIONS.find((r) => r.id === 'eyes') || BODY_REGIONS[0];
  }
  if (n.includes('sternocleidomastoid') || n.includes('hyoid') || n.includes('thyroid') || n.includes('cervical')) {
    return BODY_REGIONS.find((r) => r.id === 'neck') || BODY_REGIONS[0];
  }
  if (n.includes('scaphoid') || n.includes('lunate') || n.includes('carpal')) {
    return BODY_REGIONS.find((r) => r.id === `${side}_wrist`) || BODY_REGIONS[0];
  }

  // Nearest ellipsoid normalized distance to hitPoint
  let bestRegion = BODY_REGIONS[0];
  let bestDist2 = Number.POSITIVE_INFINITY;
  for (const reg of BODY_REGIONS) {
    const dx = (hx - reg.center[0]) / reg.radii[0];
    const dy = (hy - reg.center[1]) / reg.radii[1];
    const dz = (hz - reg.center[2]) / reg.radii[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestDist2) {
      bestDist2 = d2;
      bestRegion = reg;
    }
  }
  return bestRegion;
}
