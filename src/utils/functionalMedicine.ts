import {
  FunctionalAssessmentData,
  FunctionalHealthDomainName,
  FunctionalHealthDomainRecord,
  FunctionalRoadmap,
  FunctionalRoadmapTask,
  HealthObservation,
  MedicalHistoryItem,
  MedicalReport,
  MedicationItem,
  SymptomRecord,
  UserProfile,
} from '../types/health';

export const FUNCTIONAL_DOMAINS: Array<{
  name: FunctionalHealthDomainName;
  shortTitle: string;
  description: string;
  educationalOverview: string;
  generalQuestions: string[];
}> = [
  {
    name: 'Gut and Digestive Health',
    shortTitle: 'Gut & Digestion',
    description: 'Digestion, comfort, bowel regularity, microbiome habits, and food tolerance.',
    educationalOverview:
      'Digestive well-being is shaped by dietary fiber diversity, hydration, meal regularity, stress signaling, and medication effects. Persistent discomfort should be evaluated by a clinician to rule out underlying GI conditions.',
    generalQuestions: [
      'Do any of my reported symptoms warrant basic screening (e.g., celiac, H. pylori, or stool studies)?',
      'How can I adjust fiber and meal timing gradually without worsening discomfort?',
    ],
  },
  {
    name: 'Metabolic Health',
    shortTitle: 'Metabolic Health',
    description: 'Blood sugar balance, energy stability, weight patterns, and lipid metabolism.',
    educationalOverview:
      'Metabolic health reflects how efficiently your body uses energy, influenced by physical activity, sleep, waist circumference, nutrition composition, and lab markers like fasting glucose, HbA1c, and triglycerides.',
    generalQuestions: [
      'Would fasting glucose or HbA1c help establish a useful metabolic baseline for me?',
      'What realistic movement goals best support my metabolic profile?',
    ],
  },
  {
    name: 'Hormonal Health',
    shortTitle: 'Hormonal Health',
    description: 'Thyroid function, energy regulation, temperature tolerance, and endocrine balance.',
    educationalOverview:
      'Hormonal systems coordinate metabolism, mood, stress responses, and reproductive health. Laboratory testing should always be guided by symptoms and medical history rather than broad unindicated panels.',
    generalQuestions: [
      'Based on my fatigue or weight changes, would thyroid screening (TSH) be appropriate?',
      'How might stress and sleep patterns influence my hormonal rhythm?',
    ],
  },
  {
    name: 'Cardiovascular Health',
    shortTitle: 'Cardiovascular',
    description: 'Blood pressure, lipid profile, aerobic fitness, and vascular wellness.',
    educationalOverview:
      'Cardiovascular risk is assessed by looking at blood pressure, LDL/HDL cholesterol, triglycerides, family history, activity levels, and tobacco exposure together rather than any single isolated value.',
    generalQuestions: [
      'What personal blood pressure and LDL cholesterol targets fit my overall risk profile?',
      'How frequently should my lipid panel be rechecked?',
    ],
  },
  {
    name: 'Immune Health',
    shortTitle: 'Immune Health',
    description: 'Infection resilience, seasonal sensitivities, inflammation, and WBC indices.',
    educationalOverview:
      'Immune regulation depends on adequate sleep, balanced micronutrients, stress management, and keeping routine preventive vaccinations up to date. Allergies and chronic inflammation benefit from targeted clinician guidance.',
    generalQuestions: [
      'Are my seasonal allergy or inflammatory symptoms well-controlled with my current routine?',
      'Which preventive immunizations or routine checks are due for my age?',
    ],
  },
  {
    name: 'Nutritional Health',
    shortTitle: 'Nutritional Health',
    description: 'Micronutrients (Vitamin D, iron/Hb, B12), protein intake, and dietary balance.',
    educationalOverview:
      'Nutritional adequacy is best supported through varied whole foods tailored to cultural and dietary preferences. Lab-confirmed deficiencies should guide targeted supplementation under clinician oversight.',
    generalQuestions: [
      'Based on my diet and blood work, are any targeted nutrient labs (e.g., Vitamin D, B12, ferritin) useful?',
      'How can I optimize protein and fiber intake within my preferred diet?',
    ],
  },
  {
    name: 'Sleep and Recovery',
    shortTitle: 'Sleep & Recovery',
    description: 'Sleep duration, sleep quality, circadian timing, and physical restoration.',
    educationalOverview:
      'Consistent 7–9 hours of restorative sleep supports cognitive focus, immune regulation, blood pressure, and metabolic stability. Loud snoring, gasping, or persistent insomnia warrants medical evaluation.',
    generalQuestions: [
      'Could poor sleep quality be contributing to my daytime fatigue or recovery issues?',
      'Should persistent sleep disruption be evaluated further?',
    ],
  },
  {
    name: 'Stress and Mental Well-being',
    shortTitle: 'Stress & Mind',
    description: 'Perceived stress load, work-life balance, emotional resilience, and burnout.',
    educationalOverview:
      'Chronic psychological stress activates autonomic and hormonal pathways that affect sleep, digestion, blood pressure, and pain perception. Evidence-informed habits include structured breaks, breathwork, social support, and counseling when needed.',
    generalQuestions: [
      'What practical stress-management or behavioral health resources would you recommend?',
      'How might work-related stress be affecting my physical symptoms?',
    ],
  },
  {
    name: 'Physical Activity and Musculoskeletal Health',
    shortTitle: 'Activity & Joints',
    description: 'Movement routine, strength, mobility, joint discomfort, and recovery.',
    educationalOverview:
      'Combining regular aerobic movement, resistance training, and joint mobility supports cardiovascular, metabolic, and bone health. Recurring joint pain or overuse injuries should be assessed by a clinician or physiotherapist.',
    generalQuestions: [
      'How should I modify exercise volume or load around any recurring joint discomfort?',
      'Would physiotherapy guidance help build safer joint stability?',
    ],
  },
  {
    name: 'Environmental and Lifestyle Factors',
    shortTitle: 'Environment & Habits',
    description: 'Allergens, indoor air quality, sunlight exposure, screen time, and substances.',
    educationalOverview:
      'Everyday surroundings—pollen exposure, air quality, safe sunlight habits, hydration, smoking, and alcohol—play a meaningful cumulative role in long-term well-being.',
    generalQuestions: [
      'What practical environmental steps can reduce seasonal or indoor allergen triggers?',
      'Are there any lifestyle exposure adjustments you would prioritize first?',
    ],
  },
];

export function domainNameToId(name: FunctionalHealthDomainName): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function calculateAgeFromDob(dob?: string): string {
  if (!dob) return '';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '';
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? String(age) : '';
}

export function prefillAssessmentFromRecords(
  profile: UserProfile | null,
  history: MedicalHistoryItem[],
  medications: MedicationItem[],
  reports: MedicalReport[],
  existing?: FunctionalAssessmentData | null,
): FunctionalAssessmentData {
  const historyConditions = history
    .filter((h) => h.recordType === 'condition')
    .map((h) => h.title)
    .join(', ');
  const historyAllergies = history
    .filter((h) => h.recordType === 'allergy')
    .map((h) => h.title)
    .join(', ');
  const activeMeds = medications
    .filter((m) => m.active)
    .map((m) => `${m.name}${m.dosage ? ` (${m.dosage})` : ''}`)
    .join(', ');

  return {
    age: existing?.age || calculateAgeFromDob(profile?.dateOfBirth),
    biologicalSex: existing?.biologicalSex || profile?.biologicalSex || '',
    heightCm: existing?.heightCm || (profile?.heightCm ? String(profile.heightCm) : ''),
    weightKg: existing?.weightKg || (profile?.weightKg ? String(profile.weightKg) : ''),
    healthGoals: existing?.healthGoals || '',
    existingConditions:
      existing?.existingConditions || profile?.existingConditions || historyConditions || '',
    familyHistory: existing?.familyHistory || '',
    allergies: existing?.allergies || profile?.allergies || historyAllergies || '',
    currentMedications:
      existing?.currentMedications || profile?.currentMedications || activeMeds || '',
    previousSurgeries: existing?.previousSurgeries || '',
    previousConditions: existing?.previousConditions || '',
    dietaryHabits: existing?.dietaryHabits || '',
    dietPreference: existing?.dietPreference || '',
    dailyActivity: existing?.dailyActivity || '',
    exerciseRoutine: existing?.exerciseRoutine || '',
    sleepDuration: existing?.sleepDuration || '',
    sleepQuality: existing?.sleepQuality || '',
    stressLevel: existing?.stressLevel || '',
    workRoutine: existing?.workRoutine || '',
    smokingAlcohol: existing?.smokingAlcohol || '',
    energyLevel: existing?.energyLevel || '',
    digestiveHealth: existing?.digestiveHealth || '',
    sleepProblems: existing?.sleepProblems || '',
    skinConcerns: existing?.skinConcerns || '',
    weightChanges: existing?.weightChanges || '',
    generalFatigue: existing?.generalFatigue || '',
    otherSymptoms: existing?.otherSymptoms || '',
    linkedReportIds: existing?.linkedReportIds || reports.map((r) => r.id),
    consentGiven: Boolean(existing?.consentGiven),
  };
}

export function computeAssessmentCompletion(data: FunctionalAssessmentData | null | undefined): {
  completedFields: number;
  totalFields: number;
  percent: number;
  missingCoreLabels: string[];
} {
  if (!data) {
    return {
      completedFields: 0,
      totalFields: 12,
      percent: 0,
      missingCoreLabels: [
        'Health goals',
        'Dietary habits',
        'Sleep duration & quality',
        'Physical activity routine',
        'Stress levels',
        'Energy & digestive check-in',
      ],
    };
  }

  const coreChecks: Array<{ label: string; filled: boolean }> = [
    { label: 'Age', filled: Boolean(data.age?.trim()) },
    { label: 'Height / Weight', filled: Boolean(data.heightCm?.trim() || data.weightKg?.trim()) },
    { label: 'Health goals', filled: Boolean(data.healthGoals?.trim()) },
    { label: 'Existing conditions / background', filled: Boolean(data.existingConditions?.trim() || data.previousConditions?.trim() || data.familyHistory?.trim()) },
    { label: 'Allergies & medications', filled: Boolean(data.allergies?.trim() || data.currentMedications?.trim()) },
    { label: 'Dietary habits & preference', filled: Boolean(data.dietaryHabits?.trim() || data.dietPreference?.trim()) },
    { label: 'Activity / exercise routine', filled: Boolean(data.dailyActivity?.trim() || data.exerciseRoutine?.trim()) },
    { label: 'Sleep duration', filled: Boolean(data.sleepDuration?.trim()) },
    { label: 'Sleep quality', filled: Boolean(data.sleepQuality?.trim()) },
    { label: 'Stress levels', filled: Boolean(data.stressLevel?.trim()) },
    { label: 'Work / daily routine', filled: Boolean(data.workRoutine?.trim()) },
    {
      label: 'Energy & symptom check-in',
      filled: Boolean(
        data.energyLevel?.trim() ||
          data.digestiveHealth?.trim() ||
          data.generalFatigue?.trim() ||
          data.otherSymptoms?.trim(),
      ),
    },
  ];

  const completedFields = coreChecks.filter((c) => c.filled).length;
  const percent = Math.round((completedFields / coreChecks.length) * 100);
  const missingCoreLabels = coreChecks.filter((c) => !c.filled).map((c) => c.label);

  return { completedFields, totalFields: coreChecks.length, percent, missingCoreLabels };
}

export function computeContextFingerprint(params: {
  reports: MedicalReport[];
  symptoms: SymptomRecord[];
  observations: HealthObservation[];
  assessmentUpdatedAt?: string;
}): string {
  const reportPart = params.reports
    .map((r) => `${r.id}:${r.reportDate}`)
    .sort()
    .join(',');
  const symPart = params.symptoms
    .map((s) => s.id)
    .sort()
    .join(',');
  const obsPart = params.observations
    .map((o) => `${o.id}:${o.severityLabel}`)
    .sort()
    .join(',');
  const raw = `R[${reportPart}]|S[${symPart}]|O[${obsPart}]|A[${params.assessmentUpdatedAt || ''}]`;
  // Compact deterministic hash string (< 64 chars)
  let h1 = 5381;
  let h2 = 52711;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = (h1 * 33) ^ ch;
    h2 = (h2 * 33) ^ ch;
  }
  return `fp_${params.reports.length}_${params.symptoms.length}_${params.observations.length}_${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

export function formatRoadmapDownloadText(
  roadmap: FunctionalRoadmap,
  tasks: FunctionalRoadmapTask[],
  domains: FunctionalHealthDomainRecord[],
): string {
  const lines: string[] = [
    `AAROGYAAI — PERSONALIZED FUNCTIONAL HEALTH ROADMAP (v${roadmap.versionNumber})`,
    `Title: ${roadmap.roadmapTitle}`,
    `Generated / Updated: ${roadmap.updatedAt || roadmap.createdAt || ''}`,
    '',
    'MEDICAL DISCLAIMER:',
    roadmap.disclaimer,
    '',
    'SUMMARY:',
    roadmap.roadmapSummary,
    '',
    `FOCUS DOMAINS: ${roadmap.focusDomains.join(', ') || 'None specified'}`,
    '',
    '=== ROADMAP STAGES ===',
  ];

  for (const stage of roadmap.stages) {
    lines.push(
      `\nSTAGE ${stage.stageNumber}: ${stage.title} [${stage.status.toUpperCase()} — ${stage.progressPercent}%]`,
      `Domain: ${stage.healthDomain}`,
      stage.explanation,
      ...(stage.keyActions.length ? ['Key Actions:', ...stage.keyActions.map((a) => `  - ${a}`)] : []),
      ...(stage.documentedFindings.length ? ['Documented Findings:', ...stage.documentedFindings.map((f) => `  - ${f}`)] : []),
      ...(stage.possibleFactors.length ? ['Possible Contributing Factors (AI-generated, non-diagnostic):', ...stage.possibleFactors.map((f) => `  - ${f}`)] : []),
      ...(stage.missingInfo.length ? ['Missing Information:', ...stage.missingInfo.map((m) => `  - ${m}`)] : []),
      ...(stage.professionalQuestions.length ? ['Questions for a Healthcare Professional:', ...stage.professionalQuestions.map((q) => `  - ${q}`)] : []),
    );
  }

  lines.push('\n=== ACTION PLAN ===');
  for (const sched of ['daily', 'weekly'] as const) {
    const group = tasks.filter((t) => t.roadmapId === roadmap.id && t.schedule === sched);
    if (group.length > 0) {
      lines.push(`\n${sched.toUpperCase()} TASKS:`);
      group.forEach((t) => {
        lines.push(`  [${t.completionStatus === 'completed' ? 'x' : ' '}] ${t.taskTitle} (${t.healthDomain}) — ${t.taskDescription}`);
      });
    }
  }

  if (domains.length > 0) {
    lines.push('\n=== FUNCTIONAL HEALTH DOMAINS ===');
    for (const d of domains) {
      lines.push(
        `\n${d.domainName} [${d.focusStatus.toUpperCase()}]`,
        `Notes: ${d.observations || 'None recorded.'}`,
        ...(d.doctorQuestions.length ? ['Doctor Questions:', ...d.doctorQuestions.map((q) => `  - ${q}`)] : []),
      );
    }
  }

  return lines.join('\n');
}
