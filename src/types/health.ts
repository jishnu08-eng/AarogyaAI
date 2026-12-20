export type NavSection =
  | 'dashboard'
  | 'body3d'
  | 'reports'
  | 'xray'
  | 'symptoms'
  | 'functional_medicine'
  | 'history'
  | 'advanced'
  | 'settings'
  | 'profile';

export type SeverityLabel = 'green' | 'yellow' | 'orange' | 'red';

export type AuthMode = 'unauthenticated' | 'google' | 'judge_demo';

export interface UserProfile {
  userId: string;
  fullName: string;
  dateOfBirth?: string;
  biologicalSex?: string;
  heightCm?: number;
  weightKg?: number;
  emergencyContact?: string;
  allergies?: string;
  existingConditions?: string;
  currentMedications?: string;
  onboardingCompleted: boolean;
  dataProcessingConsent: boolean;
  aiContextConsent: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BiomarkerItem {
  testName: string;
  measuredValue: string;
  numericValue?: number;
  unit: string;
  referenceRange: string;
  status: 'below' | 'within' | 'above' | 'not_specified';
  simpleExplanation: string;
  possibleSignificance: string;
  doctorQuestions: string[];
}

export interface MedicalReport {
  id: string;
  userId: string;
  reportName: string;
  reportType: string;
  reportDate: string;
  fileName?: string;
  analysisStatus: 'completed' | 'demo' | 'pending' | 'error';
  aiSummary?: string;
  importantFindings?: string;
  biomarkers?: BiomarkerItem[];
  createdAt?: string;
  isDemoData?: boolean;
}

export interface XrayRecord {
  id: string;
  userId: string;
  title: string;
  bodyRegion: string;
  bodySide: 'left' | 'right' | 'center' | 'bilateral';
  analysisMode: 'demo' | 'experimental_ai';
  analysisStatus: 'completed' | 'demo' | 'pending' | 'error';
  imageUrl?: string;
  observationSummary?: string;
  plainExplanation?: string;
  suspectedLocation?: string;
  highlightBox?: { x: number; y: number; width: number; height: number } | null;
  uncertaintyNote?: string;
  userNotes?: string;
  isDicomFile?: boolean;
  visibleStructures?: string[];
  qualityLimitations?: string;
  severityStatement?: string;
  createdAt?: string;
  isDemoData?: boolean;
}

export interface HealthObservation {
  id: string;
  userId: string;
  bodyRegionId: string;
  observation: string;
  severityLabel: SeverityLabel;
  observationDate: string;
  createdAt?: string;
  isDemoData?: boolean;
}

export interface SymptomRecord {
  id: string;
  userId: string;
  symptoms: string;
  bodyRegion: string;
  duration: string;
  severity: string;
  frequency?: string;
  additionalSymptoms?: string;
  modifiers?: string;
  emergencyFlagged: boolean;
  aiResponse?: string;
  structuredGuidance?: {
    symptomSummary: string;
    possibleExplanations: string[];
    warningSigns: string[];
    recommendedNextSteps: string[];
    professionalEvaluationAdvisable: string;
    doctorQuestions: string[];
    emergencyNumber?: string;
  };
  createdAt?: string;
  isDemoData?: boolean;
}

export interface MedicalHistoryItem {
  id: string;
  userId: string;
  recordType: 'allergy' | 'condition' | 'medication' | 'measurement' | 'observation';
  title: string;
  recordDetails: string;
  numericValue?: number;
  unit?: string;
  recordDate: string;
  createdAt?: string;
  isDemoData?: boolean;
}

export interface CitationLink {
  title: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  sessionId: string;
  role: 'user' | 'assistant';
  message: string;
  citations?: CitationLink[];
  createdAt?: string;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  includePersonalContext: boolean;
  createdAt?: string;
  updatedAt?: string;
  messages?: ChatMessage[];
}

export interface MedicationItem {
  id: string;
  userId: string;
  name: string;
  dosage?: string;
  schedule: string;
  timeOfDay?: string;
  active: boolean;
  notes?: string;
  instructions?: string;
  lastTakenAt?: string;
  takenSlotKeys?: string[];
  createdAt?: string;
  isDemoData?: boolean;
}

export interface AppointmentItem {
  id: string;
  userId: string;
  doctorName: string;
  specialty?: string;
  facility?: string;
  appointmentDate: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  createdAt?: string;
  isDemoData?: boolean;
}

export type FunctionalHealthDomainName =
  | 'Gut and Digestive Health'
  | 'Metabolic Health'
  | 'Hormonal Health'
  | 'Cardiovascular Health'
  | 'Immune Health'
  | 'Nutritional Health'
  | 'Sleep and Recovery'
  | 'Stress and Mental Well-being'
  | 'Physical Activity and Musculoskeletal Health'
  | 'Environmental and Lifestyle Factors';

export type RoadmapStageStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_review';
export type DomainFocusStatus = 'on_track' | 'focus' | 'needs_review' | 'insufficient_data';

export interface FunctionalAssessmentData {
  // Personal Information (reuses profile fields cleanly)
  age?: string;
  biologicalSex?: string;
  heightCm?: string;
  weightKg?: string;
  healthGoals: string;
  // Medical Background
  existingConditions?: string;
  familyHistory?: string;
  allergies?: string;
  currentMedications?: string;
  previousSurgeries?: string;
  previousConditions?: string;
  // Lifestyle
  dietaryHabits?: string;
  dietPreference?: string;
  dailyActivity?: string;
  exerciseRoutine?: string;
  sleepDuration?: string;
  sleepQuality?: string;
  stressLevel?: string;
  workRoutine?: string;
  smokingAlcohol?: string;
  // Symptoms & Concerns
  energyLevel?: string;
  digestiveHealth?: string;
  sleepProblems?: string;
  skinConcerns?: string;
  weightChanges?: string;
  generalFatigue?: string;
  otherSymptoms?: string;
  // Linked report IDs reviewed
  linkedReportIds?: string[];
  // Explicit informed consent before personalized processing
  consentGiven: boolean;
}

export interface FunctionalAssessment {
  id: string;
  userId: string;
  assessmentData: FunctionalAssessmentData;
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  isDemoData?: boolean;
}

export interface FunctionalRoadmapStage {
  stageNumber: number;
  title: string;
  explanation: string;
  status: RoadmapStageStatus;
  progressPercent: number;
  healthDomain: string;
  keyActions: string[];
  supportingInfo: string;
  documentedFindings: string[];
  possibleFactors: string[];
  missingInfo: string[];
  professionalQuestions: string[];
}

export interface FunctionalRoadmapLifestylePlan {
  nutrition: string[];
  physicalActivity: string[];
  sleep: string[];
  stressManagement: string[];
  dailyHabits: string[];
  hydration: string[];
  preventiveCare: string[];
}

export interface FunctionalRoadmap {
  id: string;
  userId: string;
  roadmapTitle: string;
  roadmapSummary: string;
  versionNumber: number;
  status: 'active' | 'archived';
  sourceFingerprint?: string;
  changeSummary?: string;
  disclaimer: string;
  stages: FunctionalRoadmapStage[];
  focusDomains: string[];
  lifestylePlan: FunctionalRoadmapLifestylePlan;
  professionalEvalNotes: string[];
  progressPlan: string[];
  createdAt?: string;
  updatedAt?: string;
  isDemoData?: boolean;
}

export interface FunctionalRoadmapTask {
  id: string;
  userId: string;
  roadmapId: string;
  taskTitle: string;
  taskDescription: string;
  healthDomain: string;
  schedule: 'daily' | 'weekly';
  completionStatus: 'pending' | 'completed';
  completedAt?: string;
  createdAt?: string;
  isDemoData?: boolean;
}

export interface FunctionalHealthDomainRecord {
  id: string;
  userId: string;
  domainName: FunctionalHealthDomainName;
  observations: string;
  reportedConcerns: string[];
  reportFindings: string[];
  lifestyleFactors: string[];
  educationalOverview: string;
  evidenceInformedConsiderations: string[];
  areasForAssessment: string[];
  doctorQuestions: string[];
  focusStatus: DomainFocusStatus;
  createdAt?: string;
  updatedAt?: string;
  isDemoData?: boolean;
}

