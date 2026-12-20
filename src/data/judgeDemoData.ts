import {
  AppointmentItem,
  ChatSession,
  FunctionalAssessment,
  FunctionalHealthDomainRecord,
  FunctionalRoadmap,
  FunctionalRoadmapTask,
  HealthObservation,
  MedicalHistoryItem,
  MedicalReport,
  MedicationItem,
  SymptomRecord,
  UserProfile,
  XrayRecord,
} from '../types/health';
import { computeContextFingerprint, domainNameToId } from '../utils/functionalMedicine';

export const DEMO_BANNER_LABEL = 'DEMO DATA — NOT A REAL PATIENT RECORD';

export const JUDGE_DEMO_UID = 'judge_demo_sandbox_user';

export function createInitialJudgeProfile(): UserProfile {
  return {
    userId: JUDGE_DEMO_UID,
    fullName: 'Aarav Sharma (Demo Profile)',
    dateOfBirth: '1994-05-18',
    biologicalSex: 'Male',
    heightCm: 175,
    weightKg: 72.4,
    emergencyContact: 'Priya Sharma · +91-98000-00000 (Fictional)',
    allergies: 'Seasonal pollen (mild)',
    existingConditions: 'Mild Vitamin D insufficiency (monitored)',
    currentMedications: 'Cholecalciferol (Vitamin D3) 2000 IU weekly',
    onboardingCompleted: true,
    dataProcessingConsent: true,
    aiContextConsent: true,
    createdAt: '2026-06-01T09:00:00Z',
    updatedAt: '2026-12-10T09:00:00Z',
  };
}

export function createInitialJudgeReports(): MedicalReport[] {
  return [
    {
      id: 'demo-report-cbc-2026',
      userId: JUDGE_DEMO_UID,
      reportName: 'Complete Blood Count (CBC) — Dec 2026',
      reportType: 'CBC',
      reportDate: '2026-12-08',
      fileName: 'Demo_CBC_Dec2026.pdf',
      analysisStatus: 'demo',
      isDemoData: true,
      importantFindings:
        'All primary red cell, white cell, and platelet indices fall within the printed laboratory reference intervals. Mean corpuscular volume (MCV) is slightly lower-normal compared to July 2026.',
      aiSummary:
        'DEMO DATA — NOT A REAL PATIENT RECORD: Simulated summary of a routine Complete Blood Count. Hemoglobin (14.6 g/dL), WBC (6.4 ×10³/µL), and Platelets (248 ×10³/µL) are within the laboratory reference intervals.',
      biomarkers: [
        {
          testName: 'Hemoglobin (Hb)',
          measuredValue: '14.6',
          numericValue: 14.6,
          unit: 'g/dL',
          referenceRange: '13.5 – 17.5',
          status: 'within',
          simpleExplanation: 'Measures the oxygen-carrying protein inside red blood cells.',
          possibleSignificance: 'Within the listed reference interval, suggesting adequate circulating hemoglobin.',
          doctorQuestions: ['Does my hemoglobin remain optimal for regular endurance running?'],
        },
        {
          testName: 'White Blood Cell (WBC) Count',
          measuredValue: '6.4',
          numericValue: 6.4,
          unit: '×10³/µL',
          referenceRange: '4.0 – 11.0',
          status: 'within',
          simpleExplanation: 'Reflects total circulating immune defense cells.',
          possibleSignificance: 'Within normal baseline range with no elevation suggesting acute inflammation.',
          doctorQuestions: ['Are any differential subtypes worth watching next cycle?'],
        },
        {
          testName: 'Platelet Count',
          measuredValue: '248',
          numericValue: 248,
          unit: '×10³/µL',
          referenceRange: '150 – 450',
          status: 'within',
          simpleExplanation: 'Cell fragments that assist normal blood clotting.',
          possibleSignificance: 'Normal clotting reserve.',
          doctorQuestions: ['No specific action indicated; routine monitoring only.'],
        },
        {
          testName: 'MCV (Mean Corpuscular Volume)',
          measuredValue: '84.2',
          numericValue: 84.2,
          unit: 'fL',
          referenceRange: '80.0 – 100.0',
          status: 'within',
          simpleExplanation: 'Average size of individual red blood cells.',
          possibleSignificance: 'Lower-normal range; ferritin check can be discussed if fatigue develops.',
          doctorQuestions: ['Should serum ferritin be included in my next annual blood panel?'],
        },
      ],
      createdAt: '2026-12-08T10:15:00Z',
    },
    {
      id: 'demo-report-lipid-2026',
      userId: JUDGE_DEMO_UID,
      reportName: 'Fasting Lipid Profile — Nov 2026',
      reportType: 'Lipid Profile',
      reportDate: '2026-11-14',
      fileName: 'Demo_Lipid_Nov2026.pdf',
      analysisStatus: 'demo',
      isDemoData: true,
      importantFindings:
        'LDL Cholesterol (134 mg/dL) is mildly above the printed <100 mg/dL optimal target, while HDL (52 mg/dL) and Triglycerides (118 mg/dL) are within reference intervals.',
      aiSummary:
        'DEMO DATA — NOT A REAL PATIENT RECORD: Simulated lipid profile review showing borderline-elevated LDL cholesterol alongside healthy HDL and triglyceride values. Worth reviewing nutrition and follow-up timeline with a clinician.',
      biomarkers: [
        {
          testName: 'Total Cholesterol',
          measuredValue: '208',
          numericValue: 208,
          unit: 'mg/dL',
          referenceRange: '< 200',
          status: 'above',
          simpleExplanation: 'Combined sum of LDL, HDL, and VLDL cholesterol fractions.',
          possibleSignificance: 'Mildly above the printed desirable limit; interpreted together with HDL and LDL.',
          doctorQuestions: ['Would dietary fiber adjustments be sufficient before rechecking in 3 months?'],
        },
        {
          testName: 'LDL Cholesterol (Direct)',
          measuredValue: '134',
          numericValue: 134,
          unit: 'mg/dL',
          referenceRange: '< 100',
          status: 'above',
          simpleExplanation: 'Often called "low-density lipoprotein", which carries cholesterol to tissues.',
          possibleSignificance: 'Above optimal reference target; lifestyle habits and family history guide next steps.',
          doctorQuestions: ['What LDL target is appropriate given my age and overall risk profile?'],
        },
        {
          testName: 'HDL Cholesterol',
          measuredValue: '52',
          numericValue: 52,
          unit: 'mg/dL',
          referenceRange: '> 40',
          status: 'within',
          simpleExplanation: 'High-density lipoprotein helps transport excess cholesterol back to the liver.',
          possibleSignificance: 'Within protective reference range.',
          doctorQuestions: ['How does my Total-to-HDL ratio look overall?'],
        },
        {
          testName: 'Triglycerides',
          measuredValue: '118',
          numericValue: 118,
          unit: 'mg/dL',
          referenceRange: '< 150',
          status: 'within',
          simpleExplanation: 'Circulating blood fats derived from diet and energy metabolism.',
          possibleSignificance: 'Within normal fasting range.',
          doctorQuestions: ['Should I continue fasting 10–12 hours before future lipid draws?'],
        },
      ],
      createdAt: '2026-11-14T08:40:00Z',
    },
    {
      id: 'demo-report-cbc-prev-2026',
      userId: JUDGE_DEMO_UID,
      reportName: 'Mid-Year Wellness Blood Panel — Jul 2026',
      reportType: 'Blood Report',
      reportDate: '2026-07-10',
      fileName: 'Demo_BloodPanel_Jul2026.pdf',
      analysisStatus: 'demo',
      isDemoData: true,
      importantFindings:
        'Vitamin D (25-OH) measured 22.4 ng/mL (below 30 ng/mL sufficiency range); Hemoglobin was 14.2 g/dL and LDL Cholesterol was 142 mg/dL (improved to 134 mg/dL by November).',
      aiSummary:
        'DEMO DATA — NOT A REAL PATIENT RECORD: Historical baseline panel used for multi-report comparison and trend tracking.',
      biomarkers: [
        {
          testName: 'Hemoglobin (Hb)',
          measuredValue: '14.2',
          numericValue: 14.2,
          unit: 'g/dL',
          referenceRange: '13.5 – 17.5',
          status: 'within',
          simpleExplanation: 'Oxygen-carrying protein in red blood cells.',
          possibleSignificance: 'Stable normal baseline.',
          doctorQuestions: ['Compare trend with December 2026 CBC.'],
        },
        {
          testName: 'LDL Cholesterol (Direct)',
          measuredValue: '142',
          numericValue: 142,
          unit: 'mg/dL',
          referenceRange: '< 100',
          status: 'above',
          simpleExplanation: 'Low-density lipoprotein cholesterol.',
          possibleSignificance: 'Previously elevated; decreased by 8 mg/dL by Nov 2026.',
          doctorQuestions: ['Note downward trend from 142 to 134 mg/dL.'],
        },
        {
          testName: '25-OH Vitamin D',
          measuredValue: '22.4',
          numericValue: 22.4,
          unit: 'ng/mL',
          referenceRange: '30.0 – 100.0',
          status: 'below',
          simpleExplanation: 'Reflects stored Vitamin D supporting bone and muscle health.',
          possibleSignificance: 'Below sufficiency threshold; clinician recommended periodic monitoring.',
          doctorQuestions: ['When should my 25-OH Vitamin D level be rechecked?'],
        },
      ],
      createdAt: '2026-07-10T09:00:00Z',
    },
  ];
}

export function createInitialJudgeXrays(): XrayRecord[] {
  return [
    {
      id: 'demo-xray-chest',
      userId: JUDGE_DEMO_UID,
      title: 'Sample PA Chest Radiograph (Demo)',
      bodyRegion: 'Chest',
      bodySide: 'center',
      analysisMode: 'demo',
      analysisStatus: 'demo',
      imageUrl: '/src/assets/images/sample_xray_chest_1797514966315.jpg',
      observationSummary:
        'SIMULATED DEMO OBSERVATION: Educational chest PA radiograph demonstrating symmetrical clavicles, thoracic rib arcs, clear bilateral lung fields, and central mediastinal silhouette.',
      suspectedLocation: 'Bilateral thoracic cage & lung fields (routine reference)',
      uncertaintyNote:
        'Simulated preconfigured demonstration note for educational preview only. Not an interpretation of a real patient study.',
      visibleStructures: ['Clavicles', 'Rib cage (1st–10th ribs)', 'Thoracic spine', 'Cardiac silhouette', 'Bilateral lung fields'],
      qualityLimitations: 'Preconfigured demo sample image compressed for web viewing; diagnostic evaluation requires original DICOM study.',
      severityStatement: 'Severity cannot be reliably determined from this image. Please consult a qualified radiologist or doctor.',
      createdAt: '2026-12-02T11:30:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-xray-wrist',
      userId: JUDGE_DEMO_UID,
      title: 'Sample Right Wrist AP Radiograph (Demo)',
      bodyRegion: 'Wrist',
      bodySide: 'right',
      analysisMode: 'demo',
      analysisStatus: 'demo',
      imageUrl: '/src/assets/images/sample_xray_wrist_1797514966618.jpg',
      observationSummary:
        'SIMULATED DEMO OBSERVATION: Educational right wrist AP view highlighting the distal radius, distal ulna, scaphoid, lunate, carpal row, and proximal metacarpal shafts.',
      suspectedLocation: 'Distal radius & radial styloid region (simulated ROI example)',
      uncertaintyNote:
        'Simulated preconfigured demonstration note. Hairline cortical irregularities require multi-view radiographs and radiologist review.',
      visibleStructures: ['Distal radius', 'Distal ulna', 'Scaphoid & lunate', 'Carpal bones', 'Metacarpals I–V'],
      qualityLimitations: 'Single AP demonstration view only; lateral and scaphoid views are typically required clinically.',
      severityStatement: 'Severity cannot be reliably determined from this image. Please consult a qualified radiologist or doctor.',
      createdAt: '2026-11-26T15:10:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-xray-knee',
      userId: JUDGE_DEMO_UID,
      title: 'Sample Right Knee AP Radiograph (Demo)',
      bodyRegion: 'Knee',
      bodySide: 'right',
      analysisMode: 'demo',
      analysisStatus: 'demo',
      imageUrl: '/src/assets/images/sample_xray_knee_1797514967532.jpg',
      observationSummary:
        'SIMULATED DEMO OBSERVATION: Educational right knee AP view showing distal femoral condyles, patellar shadow, medial/lateral joint space, tibial plateau, and fibular head.',
      suspectedLocation: 'Medial tibiofemoral joint compartment (simulated observation)',
      uncertaintyNote:
        'Simulated demonstration output. Soft tissues, menisci, and ligaments are not directly visualized on plain radiographs.',
      visibleStructures: ['Distal femur', 'Patella', 'Tibial plateau', 'Fibular head', 'Joint space'],
      qualityLimitations: 'Plain AP demonstration projection; weight-bearing or MRI studies provide deeper soft-tissue context.',
      severityStatement: 'Severity cannot be reliably determined from this image. Please consult a qualified radiologist or doctor.',
      createdAt: '2026-11-18T14:20:00Z',
      isDemoData: true,
    },
  ];
}

export function createInitialJudgeObservations(): HealthObservation[] {
  return [
    {
      id: 'demo-obs-wrist',
      userId: JUDGE_DEMO_UID,
      bodyRegionId: 'right_wrist',
      observation: 'Mild soreness after typing and racket sports; mild stiffness in the morning (Demo Observation).',
      severityLabel: 'yellow',
      observationDate: '2026-12-06',
      createdAt: '2026-12-06T09:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-obs-knee',
      userId: JUDGE_DEMO_UID,
      bodyRegionId: 'right_knee',
      observation: 'Recurring ache around medial knee after 8 km runs; warrants orthopedic or sports physio review if persistent (Demo Observation).',
      severityLabel: 'orange',
      observationDate: '2026-11-28',
      createdAt: '2026-11-28T17:30:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-obs-chest',
      userId: JUDGE_DEMO_UID,
      bodyRegionId: 'chest',
      observation: 'Annual preventive checkup and demo chest radiograph reviewed; no active concern recorded.',
      severityLabel: 'green',
      observationDate: '2026-12-02',
      createdAt: '2026-12-02T12:00:00Z',
      isDemoData: true,
    },
  ];
}

export function createInitialJudgeSymptoms(): SymptomRecord[] {
  return [
    {
      id: 'demo-sym-1',
      userId: JUDGE_DEMO_UID,
      symptoms: 'Mild aching around the right knee after downhill jogging',
      bodyRegion: 'right_knee',
      duration: '10 days',
      severity: 'Moderate (4/10)',
      frequency: 'Intermittent',
      additionalSymptoms: 'Slight tightness after sitting',
      modifiers: 'Better with rest and gentle stretching; worse on stairs',
      emergencyFlagged: false,
      isDemoData: true,
      structuredGuidance: {
        symptomSummary:
          'Intermittent moderate right knee discomfort over 10 days, aggravated by stairs and running.',
        possibleExplanations: [
          'Patellofemoral overuse or runner\'s knee irritation',
          'Mild tendon strain around the patellar or pes anserinus region',
          'Early meniscal irritation requiring physical examination',
        ],
        warningSigns: [
          'Inability to bear weight or joint locking',
          'Marked swelling, warmth, or fever',
          'Sudden instability or giving way',
        ],
        recommendedNextSteps: [
          'Pause high-impact downhill running temporarily and monitor swelling',
          'Schedule a routine sports medicine or orthopedic evaluation if pain persists beyond 2 weeks',
        ],
        professionalEvaluationAdvisable: 'Routine outpatient evaluation recommended if symptoms continue.',
        doctorQuestions: [
          'Could physical therapy targeting quadriceps and hip stabilizers help?',
          'Is any follow-up imaging needed beyond a physical knee exam?',
        ],
      },
      createdAt: '2026-11-29T10:00:00Z',
    },
  ];
}

export function createInitialJudgeHistory(): MedicalHistoryItem[] {
  return [
    {
      id: 'demo-hist-w1',
      userId: JUDGE_DEMO_UID,
      recordType: 'measurement',
      title: 'Body Weight',
      recordDetails: 'Morning fasting scale check (Demo trend baseline)',
      numericValue: 74.8,
      unit: 'kg',
      recordDate: '2026-07-10',
      createdAt: '2026-07-10T07:30:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-hist-w2',
      userId: JUDGE_DEMO_UID,
      recordType: 'measurement',
      title: 'Body Weight',
      recordDetails: 'Monthly wellness check',
      numericValue: 73.9,
      unit: 'kg',
      recordDate: '2026-09-05',
      createdAt: '2026-09-05T07:30:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-hist-w3',
      userId: JUDGE_DEMO_UID,
      recordType: 'measurement',
      title: 'Body Weight',
      recordDetails: 'Post-training cycle weight',
      numericValue: 73.1,
      unit: 'kg',
      recordDate: '2026-10-18',
      createdAt: '2026-10-18T07:30:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-hist-w4',
      userId: JUDGE_DEMO_UID,
      recordType: 'measurement',
      title: 'Body Weight',
      recordDetails: 'Current December check-in',
      numericValue: 72.4,
      unit: 'kg',
      recordDate: '2026-12-10',
      createdAt: '2026-12-10T07:30:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-hist-bp1',
      userId: JUDGE_DEMO_UID,
      recordType: 'measurement',
      title: 'Blood Pressure (Systolic)',
      recordDetails: 'Resting home cuff measurement: 118/76 mmHg',
      numericValue: 118,
      unit: 'mmHg',
      recordDate: '2026-12-08',
      createdAt: '2026-12-08T08:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-hist-allergy',
      userId: JUDGE_DEMO_UID,
      recordType: 'allergy',
      title: 'Seasonal Pollen Sensitivity',
      recordDetails: 'Mild nasal congestion during spring bloom; managed with saline rinse.',
      recordDate: '2026-04-02',
      createdAt: '2026-04-02T10:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-hist-cond',
      userId: JUDGE_DEMO_UID,
      recordType: 'condition',
      title: 'Vitamin D Insufficiency (Monitored)',
      recordDetails: 'Noted at 22.4 ng/mL in July 2026 panel; follow-up scheduled.',
      recordDate: '2026-07-12',
      createdAt: '2026-07-12T10:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-hist-med',
      userId: JUDGE_DEMO_UID,
      recordType: 'medication',
      title: 'Cholecalciferol (Vitamin D3)',
      recordDetails: '2000 IU weekly supplement logged by user.',
      recordDate: '2026-07-15',
      createdAt: '2026-07-15T10:00:00Z',
      isDemoData: true,
    },
  ];
}

export function createInitialJudgeChats(): ChatSession[] {
  return [
    {
      id: 'demo-chat-1',
      userId: JUDGE_DEMO_UID,
      title: 'Understanding LDL Cholesterol Trend',
      includePersonalContext: true,
      createdAt: '2026-12-09T11:00:00Z',
      updatedAt: '2026-12-09T11:02:00Z',
      messages: [
        {
          id: 'demo-msg-1',
          userId: JUDGE_DEMO_UID,
          sessionId: 'demo-chat-1',
          role: 'user',
          message: 'My LDL went from 142 to 134 mg/dL, which is still above 100. What questions should I ask my doctor?',
          createdAt: '2026-12-09T11:00:00Z',
        },
        {
          id: 'demo-msg-2',
          userId: JUDGE_DEMO_UID,
          sessionId: 'demo-chat-1',
          role: 'assistant',
          message:
            'In your demo lipid records, your LDL cholesterol decreased from **142 mg/dL** (July 2026) to **134 mg/dL** (November 2026), while your HDL (**52 mg/dL**) and triglycerides (**118 mg/dL**) stayed within the listed reference range.\n\n**General Medical Information:** Clinicians evaluate LDL cholesterol alongside age, blood pressure, family history, and overall cardiovascular risk rather than as a single isolated number.\n\n**Questions to ask your doctor:**\n1. Given my overall health profile, what personal LDL target should we aim for?\n2. Are soluble-fiber and dietary fat adjustments sufficient before retesting in 3–6 months?\n3. Would an ApoB or Lp(a) test add useful context?',
          citations: [
            { title: 'MedlinePlus — Cholesterol Levels & What They Mean', url: 'https://medlineplus.gov/cholesterollevelswhatyouneedtoknow.html' },
            { title: 'CDC — About Cholesterol', url: 'https://www.cdc.gov/cholesterol/about/index.html' },
          ],
          createdAt: '2026-12-09T11:02:00Z',
        },
      ],
    },
  ];
}

export function createInitialJudgeMedications(): MedicationItem[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const todayKey = `${y}-${m}-${d}`;
  const morningTakenIso = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 5, 0).toISOString();

  return [
    {
      id: 'demo-med-1',
      userId: JUDGE_DEMO_UID,
      name: 'B-Complex Wellness Tablet',
      dosage: '1 tablet',
      schedule: 'Once daily',
      timeOfDay: '08:00 AM',
      instructions: 'Before breakfast with water',
      active: true,
      notes: 'DEMO DATA — NOT A REAL PATIENT RECORD. Routine daily nutrition demo item.',
      lastTakenAt: morningTakenIso,
      takenSlotKeys: [`${todayKey}|08:00`],
      createdAt: '2026-07-15T08:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-med-2',
      userId: JUDGE_DEMO_UID,
      name: 'Cholecalciferol (Vitamin D3)',
      dosage: '2000 IU',
      schedule: 'Once daily',
      timeOfDay: '09:00 AM',
      instructions: 'After breakfast',
      active: true,
      notes: 'DEMO DATA — NOT A REAL PATIENT RECORD. Always follow clinician guidance.',
      createdAt: '2026-07-15T09:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-med-3',
      userId: JUDGE_DEMO_UID,
      name: 'Omega-3 Fish Oil Capsule',
      dosage: '1000 mg',
      schedule: 'Once daily',
      timeOfDay: '01:00 PM',
      instructions: 'After lunch',
      active: true,
      notes: 'DEMO DATA — NOT A REAL PATIENT RECORD. Lipid support dietary demo entry.',
      createdAt: '2026-11-15T13:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-med-4',
      userId: JUDGE_DEMO_UID,
      name: 'Saline Nasal Spray',
      dosage: '2 sprays per nostril',
      schedule: 'Once daily (Pollen season)',
      timeOfDay: '08:00 PM',
      instructions: 'After dinner before rest',
      active: true,
      notes: 'DEMO DATA — NOT A REAL PATIENT RECORD. Non-medicated isotonic rinse.',
      createdAt: '2026-04-05T20:00:00Z',
      isDemoData: true,
    },
  ];
}

export function createInitialJudgeAppointments(): AppointmentItem[] {
  return [
    {
      id: 'demo-appt-1',
      userId: JUDGE_DEMO_UID,
      doctorName: 'Dr. Ananya Rao (Fictional Demo)',
      specialty: 'Preventive Internal Medicine',
      facility: 'City Care Outpatient Clinic (Demo)',
      appointmentDate: '2026-12-28 10:30',
      status: 'scheduled',
      notes: 'Bring Nov lipid panel & Dec CBC for annual follow-up.',
      createdAt: '2026-12-10T10:00:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-appt-2',
      userId: JUDGE_DEMO_UID,
      doctorName: 'Dr. Vikram Mehta (Fictional Demo)',
      specialty: 'Sports Orthopedics',
      facility: 'Metro Rehab Center (Demo)',
      appointmentDate: '2026-11-20 16:00',
      status: 'completed',
      notes: 'Discussed right knee runner soreness and stretching regimen.',
      createdAt: '2026-11-15T10:00:00Z',
      isDemoData: true,
    },
  ];
}

const DEMO_FM_ASSESSMENT_UPDATED_AT = '2026-12-10T11:30:00Z';

export function createInitialJudgeFunctionalAssessment(): FunctionalAssessment {
  return {
    id: 'demo-fm-assessment-1',
    userId: JUDGE_DEMO_UID,
    assessmentData: {
      age: '32',
      biologicalSex: 'Male',
      heightCm: '175',
      weightKg: '72.4',
      healthGoals:
        'Support long-term cardiovascular wellness (monitoring LDL trend), maintain healthy Vitamin D status, and return safely to comfortable running without right knee discomfort.',
      existingConditions: 'Mild Vitamin D insufficiency (monitored)',
      familyHistory: 'Not provided in demo record',
      allergies: 'Seasonal pollen (mild)',
      currentMedications: 'Cholecalciferol (Vitamin D3) 2000 IU weekly',
      previousSurgeries: '',
      previousConditions: '',
      dietaryHabits: 'Mostly home-cooked Indian meals; moderate refined carbs; working on adding more soluble fiber.',
      dietPreference: 'Omnivore (balanced home-cooked)',
      dailyActivity: 'Desk-based workday with regular evening walks',
      exerciseRoutine: 'Jogging 3x/week (paused downhill runs due to right knee discomfort)',
      sleepDuration: '6.5 - 7 hours',
      sleepQuality: 'Generally good (not formally tracked)',
      stressLevel: 'Moderate',
      workRoutine: 'Full-time software engineering (long typing & screen sessions)',
      smokingAlcohol: 'Non-smoker; occasional social drinks (demo)',
      energyLevel: 'Steady most mornings; occasional mild afternoon dip',
      digestiveHealth: '',
      sleepProblems: '',
      skinConcerns: '',
      weightChanges: 'Gradual intentional drop from 74.8 kg (Jul 2026) to 72.4 kg (Dec 2026)',
      generalFatigue: '',
      otherSymptoms: 'Intermittent right knee soreness on stairs and mild right wrist stiffness after racket sports/typing.',
      linkedReportIds: ['demo-report-cbc-2026', 'demo-report-lipid-2026', 'demo-report-cbc-prev-2026'],
      consentGiven: true,
    },
    completedAt: DEMO_FM_ASSESSMENT_UPDATED_AT,
    createdAt: '2026-07-15T11:00:00Z',
    updatedAt: DEMO_FM_ASSESSMENT_UPDATED_AT,
    isDemoData: true,
  };
}

export function createInitialJudgeFunctionalRoadmaps(): FunctionalRoadmap[] {
  const baselineFingerprint = computeContextFingerprint({
    reports: createInitialJudgeReports(),
    symptoms: createInitialJudgeSymptoms(),
    observations: createInitialJudgeObservations(),
    assessmentUpdatedAt: DEMO_FM_ASSESSMENT_UPDATED_AT,
  });

  const activeRoadmap: FunctionalRoadmap = {
    id: 'demo-fm-roadmap-v2',
    userId: JUDGE_DEMO_UID,
    roadmapTitle: 'Cardiovascular, Nutrient & Joint-Resilience Wellness Roadmap',
    roadmapSummary:
      'DEMO DATA — NOT A REAL PATIENT RECORD. Built from fictional demo CBC, Lipid Profile, and Vitamin D panels alongside logged right knee/wrist observations. LDL cholesterol trended down from 142 to 134 mg/dL (still above the printed <100 mg/dL target), Vitamin D measured 22.4 ng/mL in July 2026, and weight moved from 74.8 to 72.4 kg.',
    versionNumber: 2,
    status: 'active',
    sourceFingerprint: baselineFingerprint,
    changeSummary:
      'Updated from v1 after reviewing November 2026 Lipid Profile (LDL improved 142 → 134 mg/dL), December 2026 CBC, and newly logged right knee and right wrist observations.',
    disclaimer:
      'DEMO DATA — NOT A REAL PATIENT RECORD. Educational, non-diagnostic wellness roadmap. AarogyaAI does not diagnose diseases, prescribe supplements or medications, or replace qualified medical care.',
    focusDomains: [
      'Cardiovascular Health',
      'Nutritional Health',
      'Physical Activity and Musculoskeletal Health',
      'Environmental and Lifestyle Factors',
    ],
    stages: [
      {
        stageNumber: 1,
        title: 'Stage 1: Understand Your Health',
        explanation:
          'Synthesize existing demo profile details, three blood panels (Jul–Dec 2026), resting blood pressure (118/76 mmHg), and regional joint observations into a clear baseline.',
        status: 'completed',
        progressPercent: 100,
        healthDomain: 'Metabolic Health',
        keyActions: [
          'Review side-by-side lipid changes from July to November 2026.',
          'Confirm active medication/supplement entries with prescribing clinician.',
          'Keep weight and blood pressure trend logs updated monthly.',
        ],
        supportingInfo: 'Three demo blood panels, weight history (4 readings), resting BP, and 3D body observations are linked.',
        documentedFindings: [
          'LDL Cholesterol decreased from 142 mg/dL (Jul 2026) to 134 mg/dL (Nov 2026), remaining above printed <100 mg/dL target.',
          'Total Cholesterol: 208 mg/dL (Nov 2026, above <200 mg/dL desirable range); HDL 52 mg/dL; Triglycerides 118 mg/dL.',
          '25-OH Vitamin D: 22.4 ng/mL (Jul 2026, below 30.0–100.0 ng/mL printed interval).',
          'December 2026 CBC indices (Hb 14.6 g/dL, WBC 6.4, Platelets 248, MCV 84.2 fL) within reference intervals.',
          'Resting home blood pressure: 118/76 mmHg (Dec 2026).',
        ],
        possibleFactors: [
          'Moderate refined carbohydrate intake and lower soluble fiber may contribute to borderline-elevated LDL.',
          'Desk-bound daytime work and limited outdoor sunlight can relate to lower Vitamin D stores.',
          'Downhill jogging volume and typing posture may contribute to right knee and right wrist discomfort.',
        ],
        missingInfo: [
          'Family history of early cardiovascular disease not provided.',
          'Digestive health, formal sleep tracking, and thyroid/HbA1c baseline panels are not recorded.',
        ],
        professionalQuestions: [
          'What personal LDL target fits my overall cardiovascular risk given my normal HDL, triglycerides, and BP?',
          'When is the right time to recheck 25-OH Vitamin D?',
        ],
      },
      {
        stageNumber: 2,
        title: 'Stage 2: Identify Areas of Focus',
        explanation:
          'Prioritize the four domains where demo records or user observations provide clear signals while avoiding assumptions about areas without data.',
        status: 'completed',
        progressPercent: 100,
        healthDomain: 'Cardiovascular Health',
        keyActions: [
          'Focus nutrition conversations around soluble fiber and healthy fats for LDL support.',
          'Protect right knee load during exercise while tracking wrist ergonomics.',
          'Follow up on seasonal pollen trigger management strategies.',
        ],
        supportingInfo: 'Selected strictly from documented demo values and symptom logs; unassessed domains remain marked insufficient data.',
        documentedFindings: [
          'Cardiovascular: LDL 134 mg/dL and Total Cholesterol 208 mg/dL remain above printed optimal thresholds.',
          'Musculoskeletal: Recurring right knee ache after running (10-day symptom log) and mild right wrist soreness.',
          'Nutritional: Historical 25-OH Vitamin D of 22.4 ng/mL (below 30 ng/mL).',
          'Immune/Environmental: Mild seasonal pollen sensitivity noted.',
        ],
        possibleFactors: [
          'Mechanical overuse (stairs/downhill running) and wrist load (typing/racket sports).',
          'Dietary fat balance and soluble fiber quantity.',
        ],
        missingInfo: [
          'No digestive symptoms, hormonal lab values, or structured stress journal entered.',
        ],
        professionalQuestions: [
          'Would serum ferritin or HbA1c add helpful context at my next routine annual visit?',
        ],
      },
      {
        stageNumber: 3,
        title: 'Stage 3: Personalized Lifestyle Roadmap',
        explanation:
          'Practical, sustainable daily and weekly habits tailored to home-cooked meals, desk work, and joint-friendly movement—without restrictive diets or unapproved supplements.',
        status: 'in_progress',
        progressPercent: 55,
        healthDomain: 'Nutritional Health',
        keyActions: [
          'Include one soluble-fiber food source daily (oats, dal/lentils, chia, or fruit).',
          'Swap high-impact downhill runs for flat walking, cycling, or gentle strength work while monitoring the knee.',
          'Use ergonomic wrist breaks every 60 minutes during screen work.',
          'Aim for consistent 7–8 hour sleep window and safe morning daylight exposure.',
        ],
        supportingInfo: 'Aligned with user preference for balanced home-cooked meals and desk-work routine.',
        documentedFindings: [
          'User lost 2.4 kg gradually between July and December 2026 alongside improving LDL trend.',
        ],
        possibleFactors: [
          'Consistent aerobic movement and dietary fiber intake support lipid trends and energy stability.',
        ],
        missingInfo: [
          'Exact daily hydration volume and detailed sleep consistency notes not yet logged.',
        ],
        professionalQuestions: [
          'Are there specific low-impact cardio options best suited while evaluating my right knee?',
        ],
      },
      {
        stageNumber: 4,
        title: 'Stage 4: Professional Evaluation',
        explanation:
          'Prepare focused discussion points for your scheduled December 28 preventive visit and orthopedic/physiotherapy follow-up if knee symptoms persist.',
        status: 'needs_review',
        progressPercent: 30,
        healthDomain: 'Physical Activity and Musculoskeletal Health',
        keyActions: [
          'Bring printed/downloaded Nov Lipid Panel and Dec CBC to Dr. Ananya Rao (Dec 28 demo appointment).',
          'Review right knee stair pain and right wrist stiffness with a clinician or physiotherapist if persisting > 2 weeks.',
          'Confirm appropriate retest cadence for 25-OH Vitamin D and LDL cholesterol.',
        ],
        supportingInfo: 'Linked to demo appointment on 2026-12-28 (Preventive Internal Medicine).',
        documentedFindings: [
          'Demo appointment scheduled with Dr. Ananya Rao on 2026-12-28.',
          'Right knee observation marked orange (further outpatient evaluation advised if persistent).',
        ],
        possibleFactors: [
          'Targeted physical exam can clarify patellofemoral vs. tendon overuse patterns.',
        ],
        missingInfo: [
          'Confirm whether family cardiac history changes clinician screening targets.',
        ],
        professionalQuestions: [
          'Should I continue my current clinician-guided Vitamin D regimen before retesting?',
          'Could targeted hip and quadriceps physiotherapy support my return to running?',
          'Would ApoB or Lp(a) testing ever be relevant for me?',
        ],
      },
      {
        stageNumber: 5,
        title: 'Stage 5: Monitor and Track Progress',
        explanation:
          'Track realistic biomarkers, daily habits, and symptom trends over the next 8–12 weeks rather than chasing daily fluctuations.',
        status: 'not_started',
        progressPercent: 10,
        healthDomain: 'Environmental and Lifestyle Factors',
        keyActions: [
          'Log morning resting blood pressure and weight once a month in Medical History.',
          'Update right knee and wrist symptom severity after activity modifications.',
          'Review updated roadmap whenever a new blood report or clinician note is uploaded.',
        ],
        supportingInfo: 'Progress tracking connects directly with Action Plan checkboxes and Medical Reports trends.',
        documentedFindings: [
          'Baseline tracking established across weight (4 entries), CBC/Lipid panels (3 reports), and 3D Body observations.',
        ],
        possibleFactors: [
          'Gradual, sustainable habits tend to show measurable lipid changes over 8–12 weeks.',
        ],
        missingInfo: [
          'Follow-up lipid and Vitamin D values will be compared once next lab panel is completed.',
        ],
        professionalQuestions: [
          'What milestones indicate it is safe to gradually reintroduce running volume?',
        ],
      },
    ],
    lifestylePlan: {
      nutrition: [
        'Add soluble-fiber staples daily within home-cooked meals (oats, legumes/dal, flaxseed, apples, or okra).',
        'Prioritize unsaturated fats (nuts, seeds, olive/mustard oil in moderation) over deep-fried snacks.',
        'Include balanced protein at main meals to support muscle recovery and steady afternoon energy.',
      ],
      physicalActivity: [
        'Temporarily reduce downhill running while monitoring right knee discomfort; favor flat brisk walks or stationary cycling.',
        'Include gentle core and lower-body stability work twice weekly once cleared by a clinician or physiotherapist.',
      ],
      sleep: [
        'Keep a consistent weekday/weekend bedtime to gently lift duration from 6.5 hours toward 7–8 hours.',
        'Wind down from screens 30 minutes before sleep.',
      ],
      stressManagement: [
        'Take brief 5-minute posture and slow-breathing resets between extended coding blocks.',
        'Protect an unplugged evening walk to decompress after work.',
      ],
      dailyHabits: [
        'Adjust desk chair and keyboard height to keep wrists neutral during typing.',
        'Follow routine saline nasal rinse notes if seasonal pollen triggers congestion.',
      ],
      hydration: [
        'Keep water accessible at the desk and sip steadily throughout the workday, especially around walks.',
      ],
      preventiveCare: [
        'Attend the scheduled preventive internal medicine follow-up with current lab reports.',
        'Review any new swelling, joint locking, or worsening pain promptly with a healthcare professional.',
      ],
    },
    professionalEvalNotes: [
      'Discuss personal LDL target considering improving trend (142 → 134 mg/dL), HDL 52 mg/dL, Triglycerides 118 mg/dL, and BP 118/76 mmHg.',
      'Confirm follow-up timing for 25-OH Vitamin D (22.4 ng/mL in Jul 2026) and do not alter prescribed doses without clinician advice.',
      'Obtain an outpatient orthopedic/physiotherapy assessment if right knee pain on stairs persists or worsens.',
    ],
    progressPlan: [
      'Weekly Action Plan review every Sunday to monitor consistency without perfectionism.',
      'Monthly weight and resting blood pressure check-in inside Medical History.',
      'Update this roadmap with user consent after the next blood test panel or clinician visit.',
    ],
    createdAt: '2026-12-10T11:35:00Z',
    updatedAt: '2026-12-10T11:35:00Z',
    isDemoData: true,
  };

  const archivedV1: FunctionalRoadmap = {
    id: 'demo-fm-roadmap-v1',
    userId: JUDGE_DEMO_UID,
    roadmapTitle: 'Initial Preventive Wellness Roadmap (v1 Baseline)',
    roadmapSummary:
      'DEMO DATA — NOT A REAL PATIENT RECORD. Initial July 2026 roadmap focused on Vitamin D insufficiency (22.4 ng/mL) and elevated baseline LDL (142 mg/dL) prior to the November lipid panel and December joint observations.',
    versionNumber: 1,
    status: 'archived',
    sourceFingerprint: 'fp_1_0_0_demo_v1',
    changeSummary: 'Initial baseline roadmap generated after July 2026 Wellness Blood Panel.',
    disclaimer:
      'DEMO DATA — NOT A REAL PATIENT RECORD. Educational, non-diagnostic wellness roadmap.',
    focusDomains: ['Nutritional Health', 'Cardiovascular Health'],
    stages: activeRoadmap.stages.map((s) => ({
      ...s,
      status: s.stageNumber <= 2 ? 'completed' : 'completed',
      progressPercent: 100,
    })),
    lifestylePlan: activeRoadmap.lifestylePlan,
    professionalEvalNotes: ['Recheck lipid profile in 3–4 months and review Vitamin D monitoring plan.'],
    progressPlan: ['Upload follow-up blood panel in November/December 2026.'],
    createdAt: '2026-07-15T11:15:00Z',
    updatedAt: '2026-12-10T11:34:00Z',
    isDemoData: true,
  };

  return [activeRoadmap, archivedV1];
}

export function createInitialJudgeFunctionalTasks(): FunctionalRoadmapTask[] {
  return [
    {
      id: 'demo-fm-task-1',
      userId: JUDGE_DEMO_UID,
      roadmapId: 'demo-fm-roadmap-v2',
      taskTitle: 'Include a soluble-fiber food with breakfast or lunch',
      taskDescription: 'Examples: oats, dal/lentils, chia seeds, fruit, or beans to support healthy lipid habits.',
      healthDomain: 'Cardiovascular Health',
      schedule: 'daily',
      completionStatus: 'completed',
      completedAt: new Date().toISOString(),
      createdAt: '2026-12-10T11:35:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-fm-task-2',
      userId: JUDGE_DEMO_UID,
      roadmapId: 'demo-fm-roadmap-v2',
      taskTitle: 'Take 2-minute wrist & posture reset breaks',
      taskDescription: 'Gentle forearm stretch and neutral wrist check every 60–90 minutes of desk typing.',
      healthDomain: 'Physical Activity and Musculoskeletal Health',
      schedule: 'daily',
      completionStatus: 'pending',
      createdAt: '2026-12-10T11:35:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-fm-task-3',
      userId: JUDGE_DEMO_UID,
      roadmapId: 'demo-fm-roadmap-v2',
      taskTitle: '15–20 min safe morning daylight walk',
      taskDescription: 'Flat-surface walk supporting circadian rhythm, sunlight habits, and joint-friendly movement.',
      healthDomain: 'Nutritional Health',
      schedule: 'daily',
      completionStatus: 'pending',
      createdAt: '2026-12-10T11:35:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-fm-task-4',
      userId: JUDGE_DEMO_UID,
      roadmapId: 'demo-fm-roadmap-v2',
      taskTitle: 'Keep consistent wind-down routine before sleep',
      taskDescription: 'Dim bright screens 30 minutes before bed to support moving toward 7–8 hours of sleep.',
      healthDomain: 'Sleep and Recovery',
      schedule: 'daily',
      completionStatus: 'pending',
      createdAt: '2026-12-10T11:35:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-fm-task-5',
      userId: JUDGE_DEMO_UID,
      roadmapId: 'demo-fm-roadmap-v2',
      taskTitle: 'Log right knee comfort after exercise',
      taskDescription: 'Note stair comfort, swelling, or stiffness once weekly in 3D Body Explorer.',
      healthDomain: 'Physical Activity and Musculoskeletal Health',
      schedule: 'weekly',
      completionStatus: 'completed',
      completedAt: new Date().toISOString(),
      createdAt: '2026-12-10T11:35:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-fm-task-6',
      userId: JUDGE_DEMO_UID,
      roadmapId: 'demo-fm-roadmap-v2',
      taskTitle: 'Prepare doctor questions for Dec 28 check-up',
      taskDescription: 'Review LDL trend (142 → 134 mg/dL), Vitamin D recheck timing, and knee evaluation questions.',
      healthDomain: 'Cardiovascular Health',
      schedule: 'weekly',
      completionStatus: 'pending',
      createdAt: '2026-12-10T11:35:00Z',
      isDemoData: true,
    },
    {
      id: 'demo-fm-task-7',
      userId: JUDGE_DEMO_UID,
      roadmapId: 'demo-fm-roadmap-v2',
      taskTitle: 'Review pollen forecast & nasal rinse routine',
      taskDescription: 'Adjust outdoor activity windows when pollen counts spike.',
      healthDomain: 'Environmental and Lifestyle Factors',
      schedule: 'weekly',
      completionStatus: 'pending',
      createdAt: '2026-12-10T11:35:00Z',
      isDemoData: true,
    },
  ];
}

export function createInitialJudgeFunctionalDomains(): FunctionalHealthDomainRecord[] {
  const now = '2026-12-10T11:35:00Z';
  const records: Array<Omit<FunctionalHealthDomainRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'isDemoData'>> = [
    {
      domainName: 'Gut and Digestive Health',
      observations: 'No digestive concerns or GI lab reports recorded in demo data. Add notes if you want this domain personalized.',
      reportedConcerns: [],
      reportFindings: [],
      lifestyleFactors: ['Balanced home-cooked meals noted; dietary fiber intake being increased gradually.'],
      educationalOverview:
        'Digestive wellness is influenced by fiber diversity, hydration, meal regularity, and stress signaling. Persistent GI symptoms warrant clinician evaluation.',
      evidenceInformedConsiderations: ['No specific concern documented; maintain varied whole-food fiber intake as tolerated.'],
      areasForAssessment: ['Share any bloating, reflux, bowel regularity changes, or food intolerances in the Health Assessment.'],
      doctorQuestions: ['Are any routine digestive screenings relevant for my age and history?'],
      focusStatus: 'insufficient_data',
    },
    {
      domainName: 'Metabolic Health',
      observations: 'Weight trend moving gradually from 74.8 kg (Jul) to 72.4 kg (Dec 2026); fasting glucose / HbA1c not yet included in demo panels.',
      reportedConcerns: ['Occasional mild afternoon energy dip.'],
      reportFindings: ['Triglycerides 118 mg/dL (within <150 mg/dL range, Nov 2026).', 'Weight trend: 74.8 → 72.4 kg over 5 months.'],
      lifestyleFactors: ['Moderate refined carbohydrate intake; desk-based workday with evening walks.'],
      educationalOverview:
        'Metabolic health reflects energy regulation, weight stability, blood lipids, and blood sugar control assessed over time.',
      evidenceInformedConsiderations: [
        'Balanced meal timing with protein and fiber can support steadier afternoon energy.',
        'Regular post-meal walking fits comfortably into a desk-work schedule.',
      ],
      areasForAssessment: ['Consider discussing whether baseline fasting glucose or HbA1c belongs in a future routine panel.'],
      doctorQuestions: ['Should fasting glucose or HbA1c be added at my upcoming preventive visit?'],
      focusStatus: 'on_track',
    },
    {
      domainName: 'Hormonal Health',
      observations: 'No thyroid or endocrine labs or hormonal symptoms recorded in demo data.',
      reportedConcerns: [],
      reportFindings: [],
      lifestyleFactors: [],
      educationalOverview:
        'Hormonal systems coordinate metabolism, temperature, mood, and energy. Testing is guided by symptoms and medical history rather than automatic broad panels.',
      evidenceInformedConsiderations: ['No active concern recorded in available demo data.'],
      areasForAssessment: ['Update assessment if you experience persistent fatigue, temperature sensitivity, or unexplained weight shifts.'],
      doctorQuestions: ['Based on my age and overall history, is periodic thyroid screening indicated?'],
      focusStatus: 'insufficient_data',
    },
    {
      domainName: 'Cardiovascular Health',
      observations: 'Primary demo focus: LDL cholesterol improved from 142 mg/dL (Jul) to 134 mg/dL (Nov) but remains above the <100 mg/dL printed target.',
      reportedConcerns: ['Goal to support long-term cardiovascular wellness.'],
      reportFindings: [
        'LDL Cholesterol: 134 mg/dL (Nov 2026, down from 142 mg/dL in Jul 2026; target <100 mg/dL).',
        'Total Cholesterol: 208 mg/dL (above <200 mg/dL).',
        'HDL Cholesterol: 52 mg/dL (within >40 mg/dL range).',
        'Resting Blood Pressure: 118/76 mmHg (Dec 2026).',
      ],
      lifestyleFactors: ['Non-smoker', 'Regular walking and jogging routine', 'Increasing soluble fiber intake'],
      educationalOverview:
        'Cardiovascular wellness evaluates LDL, HDL, triglycerides, blood pressure, family history, and lifestyle habits together.',
      evidenceInformedConsiderations: [
        'Daily soluble fiber (oats, legumes, fruits) and unsaturated fats support healthy lipid trends.',
        'Discuss personal LDL goals and recheck intervals with your clinician.',
      ],
      areasForAssessment: ['Family history of heart disease or high cholesterol is not yet recorded.'],
      doctorQuestions: [
        'What LDL target is appropriate given my normal HDL, triglycerides, and blood pressure?',
        'When should we repeat my fasting lipid panel?',
      ],
      focusStatus: 'focus',
    },
    {
      domainName: 'Immune Health',
      observations: 'December 2026 WBC count is within reference range; mild seasonal pollen sensitivity logged.',
      reportedConcerns: ['Mild seasonal pollen sensitivity (nasal congestion in spring).'],
      reportFindings: ['WBC Count: 6.4 ×10³/µL (Dec 2026, ref 4.0–11.0).'],
      lifestyleFactors: ['Saline nasal spray used seasonally per demo history.'],
      educationalOverview:
        'Immune balance benefits from adequate sleep, balanced micronutrients, preventive vaccinations, and structured allergy management.',
      evidenceInformedConsiderations: ['Continue tracking seasonal allergy patterns and confirming preventive immunizations with your doctor.'],
      areasForAssessment: ['Note whether spring congestion affects sleep quality or exercise tolerance.'],
      doctorQuestions: ['Are any routine adult vaccinations due during my upcoming check-up?'],
      focusStatus: 'on_track',
    },
    {
      domainName: 'Nutritional Health',
      observations: 'Historical 25-OH Vitamin D measured 22.4 ng/mL (below 30 ng/mL) in July 2026; Hemoglobin 14.6 g/dL and MCV 84.2 fL (lower-normal) in December.',
      reportedConcerns: ['Ongoing monitoring of mild Vitamin D insufficiency.'],
      reportFindings: [
        '25-OH Vitamin D: 22.4 ng/mL (Jul 2026, ref 30.0–100.0).',
        'Hemoglobin: 14.6 g/dL (Dec 2026, ref 13.5–17.5).',
        'MCV: 84.2 fL (Dec 2026, lower-normal within 80.0–100.0).',
      ],
      lifestyleFactors: ['Home-cooked Indian diet; limited daytime sunlight due to desk work.', 'Clinician-monitored Vitamin D3 entry in demo log.'],
      educationalOverview:
        'Micronutrient adequacy is best supported through varied whole foods and targeted clinician-guided supplementation when deficiency is lab-confirmed.',
      evidenceInformedConsiderations: [
        'Never change prescribed Vitamin D doses without consulting a clinician.',
        'Include diverse protein, leafy greens, and morning daylight habits.',
      ],
      areasForAssessment: ['Updated 25-OH Vitamin D level needed when clinician recommends retesting; ferritin optional if fatigue emerges.'],
      doctorQuestions: [
        'When should 25-OH Vitamin D be rechecked?',
        'Given lower-normal MCV (84.2 fL), would ferritin ever be helpful in my next routine blood test?',
      ],
      focusStatus: 'focus',
    },
    {
      domainName: 'Sleep and Recovery',
      observations: 'Self-reported 6.5–7 hours sleep duration with no major sleep complaints logged.',
      reportedConcerns: [],
      reportFindings: [],
      lifestyleFactors: ['Desk work and evening screen exposure; aiming for consistent 7–8 hours.'],
      educationalOverview:
        'Consistent restorative sleep (typically 7–9 hours for adults) supports cardiovascular health, immunity, and joint recovery.',
      evidenceInformedConsiderations: ['Gradually protecting a consistent bedtime window can support recovery without rigid rules.'],
      areasForAssessment: ['Log any snoring, nighttime awakenings, or non-refreshing mornings if they occur.'],
      doctorQuestions: ['Could extending sleep slightly help with afternoon energy dips?'],
      focusStatus: 'insufficient_data',
    },
    {
      domainName: 'Stress and Mental Well-being',
      observations: 'Moderate perceived stress noted from full-time software engineering role; no specific mental health concerns logged.',
      reportedConcerns: [],
      reportFindings: [],
      lifestyleFactors: ['Long screen/typing blocks; evening walks help decompress.'],
      educationalOverview:
        'Stress affects sleep, muscle tension, digestion, and blood pressure. Short structured resets and supportive routines build resilience.',
      evidenceInformedConsiderations: ['Short movement and slow-breathing breaks between work blocks.'],
      areasForAssessment: ['Share more details if work stress begins disrupting sleep, mood, or energy.'],
      doctorQuestions: ['What practical stress-management habits do you recommend alongside regular exercise?'],
      focusStatus: 'insufficient_data',
    },
    {
      domainName: 'Physical Activity and Musculoskeletal Health',
      observations: 'Right knee observation flagged orange (recurring ache after running/stairs) and right wrist flagged yellow (mild soreness after typing/racket sports).',
      reportedConcerns: [
        'Intermittent right knee aching (4/10) after downhill jogging over 10 days.',
        'Mild right wrist stiffness/soreness after extended typing or racket sports.',
      ],
      reportFindings: [
        'Demo right knee and right wrist radiographs stored as simulated educational reference images (not real clinical diagnoses).',
      ],
      lifestyleFactors: ['Desk typing posture; regular jogging 3x/week (downhill paused).'],
      educationalOverview:
        'Joint resilience relies on progressive training load, strength symmetry, ergonomics, and timely physical examination for persistent pain.',
      evidenceInformedConsiderations: [
        'Temporarily favoring low-impact movement while monitoring stair discomfort.',
        'Ergonomic wrist setup and micro-breaks during typing.',
      ],
      areasForAssessment: ['Physical exam of the right knee and wrist if discomfort persists beyond 2 weeks or worsens.'],
      doctorQuestions: [
        'Would physiotherapy targeting hip and quadriceps strength help protect my right knee?',
        'What ergonomic changes help prevent recurring wrist stiffness?',
      ],
      focusStatus: 'needs_review',
    },
    {
      domainName: 'Environmental and Lifestyle Factors',
      observations: 'Seasonal pollen sensitivity documented; non-smoker with occasional social drinks (demo).',
      reportedConcerns: ['Seasonal pollen congestion during spring.'],
      reportFindings: [],
      lifestyleFactors: ['Indoor desk environment with limited midday sunlight.', 'Saline rinse used seasonally.'],
      educationalOverview:
        'Indoor air quality, allergen exposure, daylight patterns, tobacco avoidance, and alcohol moderation meaningfully shape long-term wellness.',
      evidenceInformedConsiderations: [
        'Plan outdoor exercise windows thoughtfully during high-pollen days.',
        'Maintain safe morning daylight breaks for routine energy rhythm.',
      ],
      areasForAssessment: ['Indoor workspace lighting, air ventilation, and screen ergonomics.'],
      doctorQuestions: ['Are there preventive environmental steps recommended for my mild seasonal pollen sensitivity?'],
      focusStatus: 'on_track',
    },
  ];

  return records.map((r) => ({
    ...r,
    id: `demo-fm-dom-${domainNameToId(r.domainName)}`,
    userId: JUDGE_DEMO_UID,
    createdAt: now,
    updatedAt: now,
    isDemoData: true,
  }));
}
