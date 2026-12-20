import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AppointmentItem,
  AuthMode,
  ChatMessage,
  ChatSession,
  DomainFocusStatus,
  FunctionalAssessment,
  FunctionalAssessmentData,
  FunctionalHealthDomainName,
  FunctionalHealthDomainRecord,
  FunctionalRoadmap,
  FunctionalRoadmapLifestylePlan,
  FunctionalRoadmapStage,
  FunctionalRoadmapTask,
  HealthObservation,
  MedicalHistoryItem,
  MedicalReport,
  MedicationItem,
  NavSection,
  RoadmapStageStatus,
  SymptomRecord,
  UserProfile,
  XrayRecord,
} from '../types/health';
import {
  JUDGE_DEMO_UID,
  createInitialJudgeAppointments,
  createInitialJudgeChats,
  createInitialJudgeFunctionalAssessment,
  createInitialJudgeFunctionalDomains,
  createInitialJudgeFunctionalRoadmaps,
  createInitialJudgeFunctionalTasks,
  createInitialJudgeHistory,
  createInitialJudgeMedications,
  createInitialJudgeObservations,
  createInitialJudgeProfile,
  createInitialJudgeReports,
  createInitialJudgeSymptoms,
  createInitialJudgeXrays,
} from '../data/judgeDemoData';
import { domainNameToId } from '../utils/functionalMedicine';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';

const JUDGE_STORAGE_KEY = 'aarogyaai_judge_demo_active';

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function cleanOptional<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export interface GuidedTourStep {
  title: string;
  description: string;
  section: NavSection;
}

export const JUDGE_TOUR_STEPS: GuidedTourStep[] = [
  {
    title: '1. Your Home Dashboard',
    description: 'See today’s medications, health progress, upcoming visits, and easy quick actions—all marked clearly as sample data.',
    section: 'dashboard',
  },
  {
    title: '2. Explore Your Body in 3D',
    description: 'Turn, zoom, and tap any part of the body to read simple explanations and personal notes.',
    section: 'body3d',
  },
  {
    title: '3. Easy-to-Read Reports',
    description: 'Open sample blood test reports with plain-language summaries, or upload your own PDF or photo.',
    section: 'reports',
  },
  {
    title: '4. Functional Medicine Journey',
    description: 'Follow simple daily habits, 5 easy stages, and 10 everyday wellness areas tailored to you.',
    section: 'functional_medicine',
  },
  {
    title: '5. X-ray Analysis & Symptom Guide',
    description: 'Explore X-rays linked to the 3D body or try the step-by-step symptom guide.',
    section: 'xray',
  },
  {
    title: '6. Health Toolkit & Find Care',
    description: 'Look up medicines, manage reminders, review history, and find nearby hospitals or pharmacies.',
    section: 'advanced',
  },
];

export type AdvancedToolTab = 'medicine' | 'prescription' | 'tracker' | 'providers' | 'appointments';

interface AuthDataContextValue {
  authMode: AuthMode;
  authReady: boolean;
  dataLoading: boolean;
  dataError: string | null;
  firebaseUser: User | null;
  geminiConfigured: boolean;
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  advancedToolsTab: AdvancedToolTab;
  setAdvancedToolsTab: (tab: AdvancedToolTab) => void;
  openMedicationTracker: () => void;
  openFindCare: () => void;
  selectedBodyRegionId: string;
  setSelectedBodyRegionId: (id: string) => void;
  profile: UserProfile | null;
  reports: MedicalReport[];
  xrays: XrayRecord[];
  observations: HealthObservation[];
  symptoms: SymptomRecord[];
  history: MedicalHistoryItem[];
  chats: ChatSession[];
  medications: MedicationItem[];
  appointments: AppointmentItem[];
  functionalAssessment: FunctionalAssessment | null;
  functionalRoadmaps: FunctionalRoadmap[];
  functionalTasks: FunctionalRoadmapTask[];
  functionalDomains: FunctionalHealthDomainRecord[];
  tourOpen: boolean;
  tourStepIndex: number;
  setTourOpen: (open: boolean) => void;
  setTourStepIndex: (idx: number) => void;
  loginWithGoogle: () => Promise<void>;
  loginAsJudgeDemo: () => void;
  logout: () => Promise<void>;
  resetDemoData: () => void;
  saveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  addReport: (report: Omit<MedicalReport, 'id' | 'userId' | 'createdAt'>) => Promise<MedicalReport>;
  deleteReport: (id: string) => Promise<void>;
  addXray: (xray: Omit<XrayRecord, 'id' | 'userId' | 'createdAt'>) => Promise<XrayRecord>;
  deleteXray: (id: string) => Promise<void>;
  addObservation: (obs: Omit<HealthObservation, 'id' | 'userId' | 'createdAt'>) => Promise<HealthObservation>;
  deleteObservation: (id: string) => Promise<void>;
  addSymptom: (sym: Omit<SymptomRecord, 'id' | 'userId' | 'createdAt'>) => Promise<SymptomRecord>;
  deleteSymptom: (id: string) => Promise<void>;
  addHistoryItem: (item: Omit<MedicalHistoryItem, 'id' | 'userId' | 'createdAt'>) => Promise<MedicalHistoryItem>;
  deleteHistoryItem: (id: string) => Promise<void>;
  createChatSession: (title: string, includePersonalContext: boolean) => Promise<ChatSession>;
  appendChatMessages: (
    sessionId: string,
    messages: Array<Omit<ChatMessage, 'id' | 'userId' | 'sessionId' | 'createdAt'>>,
    includePersonalContext?: boolean,
  ) => Promise<void>;
  deleteChatSession: (sessionId: string) => Promise<void>;
  addMedication: (med: Omit<MedicationItem, 'id' | 'userId' | 'createdAt'>) => Promise<MedicationItem>;
  toggleMedicationActive: (id: string, active: boolean) => Promise<void>;
  markMedicationTaken: (id: string, slotKey: string, taken: boolean) => Promise<void>;
  deleteMedication: (id: string) => Promise<void>;
  addAppointment: (appt: Omit<AppointmentItem, 'id' | 'userId' | 'createdAt'>) => Promise<AppointmentItem>;
  updateAppointmentStatus: (id: string, status: AppointmentItem['status']) => Promise<void>;
  deleteAppointment: (id: string) => Promise<void>;
  saveFunctionalAssessment: (data: FunctionalAssessmentData) => Promise<FunctionalAssessment>;
  saveGeneratedFunctionalRoadmap: (payload: {
    roadmapTitle: string;
    roadmapSummary: string;
    changeSummary?: string;
    sourceFingerprint: string;
    disclaimer: string;
    focusDomains: string[];
    stages: FunctionalRoadmapStage[];
    lifestylePlan: FunctionalRoadmapLifestylePlan;
    professionalEvalNotes: string[];
    progressPlan: string[];
    tasks: Array<{
      taskTitle: string;
      taskDescription: string;
      healthDomain: string;
      schedule: 'daily' | 'weekly';
    }>;
    domains: Array<{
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
    }>;
  }) => Promise<FunctionalRoadmap>;
  updateFunctionalStageStatus: (
    roadmapId: string,
    stageNumber: number,
    status: RoadmapStageStatus,
    progressPercent: number,
  ) => Promise<void>;
  toggleFunctionalTask: (taskId: string) => Promise<void>;
  addFunctionalTask: (task: {
    roadmapId: string;
    taskTitle: string;
    taskDescription: string;
    healthDomain: string;
    schedule: 'daily' | 'weekly';
  }) => Promise<FunctionalRoadmapTask>;
  deleteFunctionalTask: (taskId: string) => Promise<void>;
  updateFunctionalDomainNotes: (
    domainName: FunctionalHealthDomainName,
    observations: string,
    focusStatus: DomainFocusStatus,
  ) => Promise<void>;
}

const AuthDataContext = createContext<AuthDataContextValue | null>(null);

export function AuthDataProvider({ children }: { children: React.ReactNode }) {
  const [authMode, setAuthMode] = useState<AuthMode>('unauthenticated');
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(true);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [advancedToolsTab, setAdvancedToolsTab] = useState<AdvancedToolTab>('medicine');
  const [selectedBodyRegionId, setSelectedBodyRegionId] = useState<string>('chest');

  const openMedicationTracker = useCallback(() => {
    setAdvancedToolsTab('tracker');
    setActiveSection('advanced');
  }, []);

  const openFindCare = useCallback(() => {
    setAdvancedToolsTab('providers');
    setActiveSection('advanced');
  }, []);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [xrays, setXrays] = useState<XrayRecord[]>([]);
  const [observations, setObservations] = useState<HealthObservation[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomRecord[]>([]);
  const [history, setHistory] = useState<MedicalHistoryItem[]>([]);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [medications, setMedications] = useState<MedicationItem[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [functionalAssessment, setFunctionalAssessment] = useState<FunctionalAssessment | null>(null);
  const [functionalRoadmaps, setFunctionalRoadmaps] = useState<FunctionalRoadmap[]>([]);
  const [functionalTasks, setFunctionalTasks] = useState<FunctionalRoadmapTask[]>([]);
  const [functionalDomains, setFunctionalDomains] = useState<FunctionalHealthDomainRecord[]>([]);

  const [tourOpen, setTourOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);

  const loadJudgeDemoState = useCallback(() => {
    setProfile(createInitialJudgeProfile());
    setReports(createInitialJudgeReports());
    setXrays(createInitialJudgeXrays());
    setObservations(createInitialJudgeObservations());
    setSymptoms(createInitialJudgeSymptoms());
    setHistory(createInitialJudgeHistory());
    setChats(createInitialJudgeChats());
    setMedications(createInitialJudgeMedications());
    setAppointments(createInitialJudgeAppointments());
    setFunctionalAssessment(createInitialJudgeFunctionalAssessment());
    setFunctionalRoadmaps(createInitialJudgeFunctionalRoadmaps());
    setFunctionalTasks(createInitialJudgeFunctionalTasks());
    setFunctionalDomains(createInitialJudgeFunctionalDomains());
    setDataError(null);
  }, []);

  const clearAllUserState = useCallback(() => {
    setProfile(null);
    setReports([]);
    setXrays([]);
    setObservations([]);
    setSymptoms([]);
    setHistory([]);
    setChats([]);
    setMedications([]);
    setAppointments([]);
    setFunctionalAssessment(null);
    setFunctionalRoadmaps([]);
    setFunctionalTasks([]);
    setFunctionalDomains([]);
    setDataError(null);
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { geminiConfigured?: boolean }) => {
        setGeminiConfigured(Boolean(d.geminiConfigured));
      })
      .catch(() => {
        setGeminiConfigured(false);
      });
  }, []);

  const loadFirebaseUserData = useCallback(async (user: User) => {
    setDataLoading(true);
    setDataError(null);
    const uid = user.uid;
    try {
      const userDocRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userDocRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      if (!userSnap.exists()) {
        const newProfilePayload = {
          userId: uid,
          fullName: user.displayName || user.email?.split('@')[0] || 'AarogyaAI User',
          onboardingCompleted: false,
          dataProcessingConsent: false,
          aiContextConsent: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(userDocRef, newProfilePayload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
        setProfile({
          userId: uid,
          fullName: newProfilePayload.fullName,
          onboardingCompleted: false,
          dataProcessingConsent: false,
          aiContextConsent: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } else {
        const d = userSnap.data();
        setProfile({
          userId: d.userId,
          fullName: d.fullName,
          dateOfBirth: d.dateOfBirth,
          biologicalSex: d.biologicalSex,
          heightCm: d.heightCm,
          weightKg: d.weightKg,
          emergencyContact: d.emergencyContact,
          allergies: d.allergies,
          existingConditions: d.existingConditions,
          currentMedications: d.currentMedications,
          onboardingCompleted: Boolean(d.onboardingCompleted),
          dataProcessingConsent: Boolean(d.dataProcessingConsent),
          aiContextConsent: Boolean(d.aiContextConsent),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        });
      }

      const fetchSub = async <T extends { id: string; createdAt?: string }>(subName: string): Promise<T[]> => {
        const path = `users/${uid}/${subName}`;
        try {
          const q = query(collection(db, 'users', uid, subName), where('userId', '==', uid), limit(50));
          const snap = await getDocs(q);
          const list = snap.docs.map((docSnap) => {
            const raw = docSnap.data();
            return {
              ...raw,
              id: docSnap.id,
              createdAt: toIsoString(raw.createdAt),
              ...(raw.updatedAt ? { updatedAt: toIsoString(raw.updatedAt) } : {}),
            } as unknown as T;
          });
          return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, path);
        }
      };

      const [
        repList,
        xrayList,
        obsList,
        symList,
        histList,
        chatList,
        medList,
        apptList,
        fmAssessList,
        fmRoadmapList,
        fmTaskList,
        fmDomainList,
      ] = await Promise.all([
        fetchSub<MedicalReport>('medical_reports'),
        fetchSub<XrayRecord>('xray_records'),
        fetchSub<HealthObservation>('health_observations'),
        fetchSub<SymptomRecord>('symptom_records'),
        fetchSub<MedicalHistoryItem>('medical_history'),
        fetchSub<ChatSession>('chat_sessions'),
        fetchSub<MedicationItem>('medications'),
        fetchSub<AppointmentItem>('appointments'),
        fetchSub<FunctionalAssessment>('functional_assessments'),
        fetchSub<FunctionalRoadmap>('functional_roadmaps'),
        fetchSub<FunctionalRoadmapTask>('functional_roadmap_tasks'),
        fetchSub<FunctionalHealthDomainRecord>('functional_health_domains'),
      ]);

      // Fetch messages for the top 5 recent chat sessions cleanly
      const chatsWithMessages = await Promise.all(
        chatList.slice(0, 5).map(async (session) => {
          const msgPath = `users/${uid}/chat_sessions/${session.id}/messages`;
          try {
            const mq = query(
              collection(db, 'users', uid, 'chat_sessions', session.id, 'messages'),
              where('userId', '==', uid),
              limit(60),
            );
            const mSnap = await getDocs(mq);
            const msgs = mSnap.docs
              .map((mDoc) => {
                const raw = mDoc.data();
                return {
                  ...raw,
                  id: mDoc.id,
                  createdAt: toIsoString(raw.createdAt),
                } as ChatMessage;
              })
              .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
            return { ...session, messages: msgs };
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, msgPath);
          }
        }),
      );

      setReports(repList);
      setXrays(xrayList);
      setObservations(obsList);
      setSymptoms(symList);
      setHistory(histList);
      setChats(chatsWithMessages);
      setMedications(medList);
      setAppointments(apptList);
      setFunctionalAssessment(fmAssessList[0] || null);
      setFunctionalRoadmaps(fmRoadmapList.sort((a, b) => (b.versionNumber || 0) - (a.versionNumber || 0)));
      setFunctionalTasks(fmTaskList);
      setFunctionalDomains(fmDomainList);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load your health records.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        sessionStorage.removeItem(JUDGE_STORAGE_KEY);
        setAuthMode('google');
        loadFirebaseUserData(user);
      } else if (sessionStorage.getItem(JUDGE_STORAGE_KEY) === 'true') {
        setAuthMode('judge_demo');
        loadJudgeDemoState();
      } else {
        setAuthMode('unauthenticated');
        clearAllUserState();
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [clearAllUserState, loadFirebaseUserData, loadJudgeDemoState]);

  const loginWithGoogle = async () => {
    sessionStorage.removeItem(JUDGE_STORAGE_KEY);
    await signInWithPopup(auth, googleProvider);
  };

  const loginAsJudgeDemo = () => {
    sessionStorage.setItem(JUDGE_STORAGE_KEY, 'true');
    setAuthMode('judge_demo');
    loadJudgeDemoState();
    setActiveSection('dashboard');
    setTourStepIndex(0);
    setTourOpen(true);
  };

  const logout = async () => {
    sessionStorage.removeItem(JUDGE_STORAGE_KEY);
    setTourOpen(false);
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    setAuthMode('unauthenticated');
    clearAllUserState();
    setActiveSection('dashboard');
  };

  const resetDemoData = () => {
    if (authMode === 'judge_demo') {
      loadJudgeDemoState();
    }
  };

  const saveProfile = async (updates: Partial<UserProfile>) => {
    if (authMode === 'judge_demo') {
      setProfile((prev) => (prev ? { ...prev, ...updates, updatedAt: new Date().toISOString() } : prev));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const allowedUpdates = cleanOptional({
      fullName: updates.fullName ?? profile?.fullName ?? 'AarogyaAI User',
      dateOfBirth: updates.dateOfBirth ?? profile?.dateOfBirth,
      biologicalSex: updates.biologicalSex ?? profile?.biologicalSex,
      heightCm: updates.heightCm ?? profile?.heightCm,
      weightKg: updates.weightKg ?? profile?.weightKg,
      emergencyContact: updates.emergencyContact ?? profile?.emergencyContact,
      allergies: updates.allergies ?? profile?.allergies,
      existingConditions: updates.existingConditions ?? profile?.existingConditions,
      currentMedications: updates.currentMedications ?? profile?.currentMedications,
      onboardingCompleted: updates.onboardingCompleted ?? profile?.onboardingCompleted ?? true,
      dataProcessingConsent: updates.dataProcessingConsent ?? profile?.dataProcessingConsent ?? true,
      aiContextConsent: updates.aiContextConsent ?? profile?.aiContextConsent ?? false,
      updatedAt: serverTimestamp(),
    });
    try {
      await updateDoc(doc(db, 'users', uid), allowedUpdates);
      setProfile((prev) => (prev ? { ...prev, ...updates, updatedAt: new Date().toISOString() } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const addReport = async (report: Omit<MedicalReport, 'id' | 'userId' | 'createdAt'>): Promise<MedicalReport> => {
    const id = makeId('rep');
    if (authMode === 'judge_demo') {
      const created: MedicalReport = {
        ...report,
        id,
        userId: JUDGE_DEMO_UID,
        createdAt: new Date().toISOString(),
        isDemoData: true,
      };
      setReports((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    const payload = cleanOptional({
      userId: uid,
      reportName: report.reportName.slice(0, 180),
      reportType: report.reportType.slice(0, 64),
      reportDate: report.reportDate.slice(0, 32),
      fileName: report.fileName?.slice(0, 200),
      analysisStatus: report.analysisStatus,
      aiSummary: report.aiSummary?.slice(0, 4000),
      importantFindings: report.importantFindings?.slice(0, 2000),
      biomarkers: (report.biomarkers || []).slice(0, 80),
      createdAt: serverTimestamp(),
    });
    try {
      await setDoc(doc(db, 'users', uid, 'medical_reports', id), payload);
      const created: MedicalReport = { ...report, id, userId: uid, createdAt: new Date().toISOString() };
      setReports((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/medical_reports/${id}`);
    }
  };

  const deleteReport = async (id: string) => {
    if (authMode === 'judge_demo') {
      setReports((prev) => prev.filter((r) => r.id !== id));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'medical_reports', id));
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/medical_reports/${id}`);
    }
  };

  const addXray = async (xray: Omit<XrayRecord, 'id' | 'userId' | 'createdAt'>): Promise<XrayRecord> => {
    const id = makeId('xray');
    if (authMode === 'judge_demo') {
      const created: XrayRecord = {
        ...xray,
        id,
        userId: JUDGE_DEMO_UID,
        createdAt: new Date().toISOString(),
        isDemoData: true,
      };
      setXrays((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    const combinedSummary = [
      xray.observationSummary,
      xray.plainExplanation && xray.plainExplanation !== xray.observationSummary
        ? `What this means: ${xray.plainExplanation}`
        : undefined,
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 3000);
    const combinedUncertainty = [
      xray.userNotes ? `User notes: ${xray.userNotes}` : undefined,
      xray.uncertaintyNote,
    ]
      .filter(Boolean)
      .join(' | ')
      .slice(0, 600);
    const payload = cleanOptional({
      userId: uid,
      title: xray.title.slice(0, 160),
      bodyRegion: xray.bodyRegion.slice(0, 64),
      bodySide: xray.bodySide,
      analysisMode: xray.analysisMode,
      analysisStatus: xray.analysisStatus,
      observationSummary: combinedSummary || undefined,
      suspectedLocation: xray.suspectedLocation?.slice(0, 200),
      uncertaintyNote: combinedUncertainty || undefined,
      createdAt: serverTimestamp(),
    });
    try {
      await setDoc(doc(db, 'users', uid, 'xray_records', id), payload);
      const created: XrayRecord = { ...xray, id, userId: uid, createdAt: new Date().toISOString() };
      setXrays((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/xray_records/${id}`);
    }
  };

  const deleteXray = async (id: string) => {
    if (authMode === 'judge_demo') {
      setXrays((prev) => prev.filter((x) => x.id !== id));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'xray_records', id));
      setXrays((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/xray_records/${id}`);
    }
  };

  const addObservation = async (
    obs: Omit<HealthObservation, 'id' | 'userId' | 'createdAt'>,
  ): Promise<HealthObservation> => {
    const id = makeId('obs');
    if (authMode === 'judge_demo') {
      const created: HealthObservation = {
        ...obs,
        id,
        userId: JUDGE_DEMO_UID,
        createdAt: new Date().toISOString(),
        isDemoData: true,
      };
      setObservations((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    const payload = {
      userId: uid,
      bodyRegionId: obs.bodyRegionId.slice(0, 64),
      observation: obs.observation.slice(0, 1000),
      severityLabel: obs.severityLabel,
      observationDate: obs.observationDate.slice(0, 32),
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'health_observations', id), payload);
      const created: HealthObservation = { ...obs, id, userId: uid, createdAt: new Date().toISOString() };
      setObservations((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/health_observations/${id}`);
    }
  };

  const deleteObservation = async (id: string) => {
    if (authMode === 'judge_demo') {
      setObservations((prev) => prev.filter((o) => o.id !== id));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'health_observations', id));
      setObservations((prev) => prev.filter((o) => o.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/health_observations/${id}`);
    }
  };

  const addSymptom = async (sym: Omit<SymptomRecord, 'id' | 'userId' | 'createdAt'>): Promise<SymptomRecord> => {
    const id = makeId('sym');
    if (authMode === 'judge_demo') {
      const created: SymptomRecord = {
        ...sym,
        id,
        userId: JUDGE_DEMO_UID,
        createdAt: new Date().toISOString(),
        isDemoData: true,
      };
      setSymptoms((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    const serializedGuidance = sym.structuredGuidance
      ? JSON.stringify(sym.structuredGuidance).slice(0, 3900)
      : sym.aiResponse?.slice(0, 4000);
    const payload = cleanOptional({
      userId: uid,
      symptoms: sym.symptoms.slice(0, 1000),
      bodyRegion: sym.bodyRegion.slice(0, 64),
      duration: sym.duration.slice(0, 120),
      severity: sym.severity.slice(0, 32),
      frequency: sym.frequency?.slice(0, 64),
      additionalSymptoms: sym.additionalSymptoms?.slice(0, 500),
      modifiers: sym.modifiers?.slice(0, 500),
      emergencyFlagged: Boolean(sym.emergencyFlagged),
      aiResponse: serializedGuidance,
      createdAt: serverTimestamp(),
    });
    try {
      await setDoc(doc(db, 'users', uid, 'symptom_records', id), payload);
      const created: SymptomRecord = { ...sym, id, userId: uid, createdAt: new Date().toISOString() };
      setSymptoms((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/symptom_records/${id}`);
    }
  };

  const deleteSymptom = async (id: string) => {
    if (authMode === 'judge_demo') {
      setSymptoms((prev) => prev.filter((s) => s.id !== id));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'symptom_records', id));
      setSymptoms((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/symptom_records/${id}`);
    }
  };

  const addHistoryItem = async (
    item: Omit<MedicalHistoryItem, 'id' | 'userId' | 'createdAt'>,
  ): Promise<MedicalHistoryItem> => {
    const id = makeId('hist');
    if (authMode === 'judge_demo') {
      const created: MedicalHistoryItem = {
        ...item,
        id,
        userId: JUDGE_DEMO_UID,
        createdAt: new Date().toISOString(),
        isDemoData: true,
      };
      setHistory((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    const payload = cleanOptional({
      userId: uid,
      recordType: item.recordType,
      title: item.title.slice(0, 180),
      recordDetails: item.recordDetails.slice(0, 1500),
      numericValue: typeof item.numericValue === 'number' && Number.isFinite(item.numericValue) ? item.numericValue : undefined,
      unit: item.unit?.slice(0, 32),
      recordDate: item.recordDate.slice(0, 32),
      createdAt: serverTimestamp(),
    });
    try {
      await setDoc(doc(db, 'users', uid, 'medical_history', id), payload);
      const created: MedicalHistoryItem = { ...item, id, userId: uid, createdAt: new Date().toISOString() };
      setHistory((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/medical_history/${id}`);
    }
  };

  const deleteHistoryItem = async (id: string) => {
    if (authMode === 'judge_demo') {
      setHistory((prev) => prev.filter((h) => h.id !== id));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'medical_history', id));
      setHistory((prev) => prev.filter((h) => h.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/medical_history/${id}`);
    }
  };

  const createChatSession = async (title: string, includePersonalContext: boolean): Promise<ChatSession> => {
    const id = makeId('chat');
    if (authMode === 'judge_demo') {
      const created: ChatSession = {
        id,
        userId: JUDGE_DEMO_UID,
        title,
        includePersonalContext,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      setChats((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    try {
      await setDoc(doc(db, 'users', uid, 'chat_sessions', id), {
        userId: uid,
        title: title.slice(0, 160),
        includePersonalContext,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const created: ChatSession = {
        id,
        userId: uid,
        title,
        includePersonalContext,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      setChats((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/chat_sessions/${id}`);
    }
  };

  const appendChatMessages = async (
    sessionId: string,
    newMsgs: Array<Omit<ChatMessage, 'id' | 'userId' | 'sessionId' | 'createdAt'>>,
    includePersonalContext?: boolean,
  ) => {
    const nowIso = new Date().toISOString();
    const uid = authMode === 'judge_demo' ? JUDGE_DEMO_UID : firebaseUser?.uid;
    if (!uid) return;

    const prepared: ChatMessage[] = newMsgs.map((m, idx) => ({
      ...m,
      id: makeId(`msg${idx}`),
      userId: uid,
      sessionId,
      createdAt: nowIso,
    }));

    if (authMode === 'judge_demo') {
      setChats((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                includePersonalContext: includePersonalContext ?? s.includePersonalContext,
                updatedAt: nowIso,
                messages: [...(s.messages || []), ...prepared],
              }
            : s,
        ),
      );
      return;
    }

    for (const msg of prepared) {
      try {
        await setDoc(
          doc(db, 'users', uid, 'chat_sessions', sessionId, 'messages', msg.id),
          cleanOptional({
            userId: uid,
            sessionId,
            role: msg.role,
            message: msg.message.slice(0, 6000),
            citations: msg.citations?.slice(0, 20),
            createdAt: serverTimestamp(),
          }),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/chat_sessions/${sessionId}/messages/${msg.id}`);
      }
    }
    try {
      await updateDoc(doc(db, 'users', uid, 'chat_sessions', sessionId), {
        updatedAt: serverTimestamp(),
        ...(typeof includePersonalContext === 'boolean' ? { includePersonalContext } : {}),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/chat_sessions/${sessionId}`);
    }

    setChats((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              includePersonalContext: includePersonalContext ?? s.includePersonalContext,
              updatedAt: nowIso,
              messages: [...(s.messages || []), ...prepared],
            }
          : s,
      ),
    );
  };

  const deleteChatSession = async (sessionId: string) => {
    if (authMode === 'judge_demo') {
      setChats((prev) => prev.filter((c) => c.id !== sessionId));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'chat_sessions', sessionId));
      setChats((prev) => prev.filter((c) => c.id !== sessionId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/chat_sessions/${sessionId}`);
    }
  };

  const addMedication = async (med: Omit<MedicationItem, 'id' | 'userId' | 'createdAt'>): Promise<MedicationItem> => {
    const id = makeId('med');
    if (authMode === 'judge_demo') {
      const created: MedicationItem = {
        ...med,
        id,
        userId: JUDGE_DEMO_UID,
        createdAt: new Date().toISOString(),
        isDemoData: true,
      };
      setMedications((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    try {
      await setDoc(
        doc(db, 'users', uid, 'medications', id),
        cleanOptional({
          userId: uid,
          name: med.name.slice(0, 140),
          dosage: med.dosage?.slice(0, 80),
          schedule: med.schedule.slice(0, 120),
          timeOfDay: med.timeOfDay?.slice(0, 60),
          active: Boolean(med.active),
          notes: med.notes?.slice(0, 400),
          instructions: med.instructions?.slice(0, 400),
          createdAt: serverTimestamp(),
        }),
      );
      const created: MedicationItem = { ...med, id, userId: uid, createdAt: new Date().toISOString() };
      setMedications((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/medications/${id}`);
    }
  };

  const toggleMedicationActive = async (id: string, active: boolean) => {
    if (authMode === 'judge_demo') {
      setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, active } : m)));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid, 'medications', id), { active });
      setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, active } : m)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/medications/${id}`);
    }
  };

  const markMedicationTaken = async (id: string, slotKey: string, taken: boolean) => {
    const target = medications.find((m) => m.id === id);
    if (!target) return;

    const existingKeys = Array.isArray(target.takenSlotKeys) ? target.takenSlotKeys : [];
    const safeSlotKey = slotKey.slice(0, 32);
    const updatedKeys = taken
      ? Array.from(new Set([...existingKeys.filter((k) => k.startsWith(safeSlotKey.slice(0, 10))), safeSlotKey])).slice(-14)
      : existingKeys.filter((k) => k !== safeSlotKey);
    const nextLastTakenAt = taken ? new Date().toISOString() : '';

    if (authMode === 'judge_demo') {
      setMedications((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                takenSlotKeys: updatedKeys,
                lastTakenAt: taken ? nextLastTakenAt : undefined,
              }
            : m,
        ),
      );
      return;
    }

    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid, 'medications', id), {
        takenSlotKeys: updatedKeys,
        lastTakenAt: nextLastTakenAt,
      });
      setMedications((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                takenSlotKeys: updatedKeys,
                lastTakenAt: taken ? nextLastTakenAt : undefined,
              }
            : m,
        ),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/medications/${id}`);
    }
  };

  const deleteMedication = async (id: string) => {
    if (authMode === 'judge_demo') {
      setMedications((prev) => prev.filter((m) => m.id !== id));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'medications', id));
      setMedications((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/medications/${id}`);
    }
  };

  const addAppointment = async (appt: Omit<AppointmentItem, 'id' | 'userId' | 'createdAt'>): Promise<AppointmentItem> => {
    const id = makeId('appt');
    if (authMode === 'judge_demo') {
      const created: AppointmentItem = {
        ...appt,
        id,
        userId: JUDGE_DEMO_UID,
        createdAt: new Date().toISOString(),
        isDemoData: true,
      };
      setAppointments((prev) => [created, ...prev]);
      return created;
    }
    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    try {
      await setDoc(
        doc(db, 'users', uid, 'appointments', id),
        cleanOptional({
          userId: uid,
          doctorName: appt.doctorName.slice(0, 140),
          specialty: appt.specialty?.slice(0, 100),
          facility: appt.facility?.slice(0, 180),
          appointmentDate: appt.appointmentDate.slice(0, 40),
          status: appt.status,
          notes: appt.notes?.slice(0, 500),
          createdAt: serverTimestamp(),
        }),
      );
      const created: AppointmentItem = { ...appt, id, userId: uid, createdAt: new Date().toISOString() };
      setAppointments((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/appointments/${id}`);
    }
  };

  const updateAppointmentStatus = async (id: string, status: AppointmentItem['status']) => {
    if (authMode === 'judge_demo') {
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid, 'appointments', id), { status });
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/appointments/${id}`);
    }
  };

  const deleteAppointment = async (id: string) => {
    if (authMode === 'judge_demo') {
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'appointments', id));
      setAppointments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/appointments/${id}`);
    }
  };

  const saveFunctionalAssessment = async (data: FunctionalAssessmentData): Promise<FunctionalAssessment> => {
    const nowIso = new Date().toISOString();
    const id = functionalAssessment?.id || 'primary_assessment';
    const sanitizedData: Record<string, unknown> = { consentGiven: Boolean(data.consentGiven) };
    for (const [k, v] of Object.entries(data)) {
      if (k === 'consentGiven' || v === undefined) continue;
      if (Array.isArray(v)) {
        sanitizedData[k] = v.slice(0, 20).map((item) => String(item).slice(0, 120));
      } else {
        sanitizedData[k] = String(v).slice(0, 1000);
      }
    }

    if (authMode === 'judge_demo') {
      const updated: FunctionalAssessment = {
        id,
        userId: JUDGE_DEMO_UID,
        assessmentData: { ...data, consentGiven: Boolean(data.consentGiven) },
        completedAt: nowIso,
        createdAt: functionalAssessment?.createdAt || nowIso,
        updatedAt: nowIso,
        isDemoData: true,
      };
      setFunctionalAssessment(updated);
      return updated;
    }

    if (!firebaseUser) throw new Error('Authentication required');
    const uid = firebaseUser.uid;
    const ref = doc(db, 'users', uid, 'functional_assessments', id);
    try {
      if (functionalAssessment?.id === id) {
        await updateDoc(ref, {
          assessmentData: sanitizedData,
          completedAt: nowIso,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: uid,
          assessmentData: sanitizedData,
          completedAt: nowIso,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const saved: FunctionalAssessment = {
        id,
        userId: uid,
        assessmentData: { ...data, consentGiven: Boolean(data.consentGiven) },
        completedAt: nowIso,
        createdAt: functionalAssessment?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      setFunctionalAssessment(saved);
      return saved;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/functional_assessments/${id}`);
    }
  };

  const saveGeneratedFunctionalRoadmap: AuthDataContextValue['saveGeneratedFunctionalRoadmap'] = async (payload) => {
    const nowIso = new Date().toISOString();
    const id = makeId('fmroad');
    const maxVersion = functionalRoadmaps.reduce((acc, r) => Math.max(acc, r.versionNumber || 0), 0);
    const versionNumber = maxVersion + 1;
    const uid = authMode === 'judge_demo' ? JUDGE_DEMO_UID : firebaseUser?.uid;
    if (!uid) throw new Error('Authentication required');

    const safeStages: FunctionalRoadmapStage[] = payload.stages.slice(0, 10).map((s, idx) => ({
      stageNumber: typeof s.stageNumber === 'number' ? s.stageNumber : idx + 1,
      title: String(s.title || `Stage ${idx + 1}`).slice(0, 180),
      explanation: String(s.explanation || '').slice(0, 1000),
      status: s.status || 'not_started',
      progressPercent: Math.max(0, Math.min(100, Math.round(Number(s.progressPercent) || 0))),
      healthDomain: String(s.healthDomain || 'General Wellness').slice(0, 100),
      keyActions: (s.keyActions || []).slice(0, 10).map((a) => String(a).slice(0, 300)),
      supportingInfo: String(s.supportingInfo || '').slice(0, 500),
      documentedFindings: (s.documentedFindings || []).slice(0, 10).map((f) => String(f).slice(0, 300)),
      possibleFactors: (s.possibleFactors || []).slice(0, 10).map((f) => String(f).slice(0, 300)),
      missingInfo: (s.missingInfo || []).slice(0, 10).map((m) => String(m).slice(0, 300)),
      professionalQuestions: (s.professionalQuestions || []).slice(0, 10).map((q) => String(q).slice(0, 300)),
    }));

    const safeFocusDomains = (payload.focusDomains || []).slice(0, 12).map((d) => String(d).slice(0, 100));
    const safeEvalNotes = (payload.professionalEvalNotes || []).slice(0, 20).map((n) => String(n).slice(0, 400));
    const safeProgressPlan = (payload.progressPlan || []).slice(0, 20).map((n) => String(n).slice(0, 400));

    const safeLifestyle: FunctionalRoadmapLifestylePlan = {
      nutrition: (payload.lifestylePlan?.nutrition || []).slice(0, 10).map((x) => String(x).slice(0, 300)),
      physicalActivity: (payload.lifestylePlan?.physicalActivity || []).slice(0, 10).map((x) => String(x).slice(0, 300)),
      sleep: (payload.lifestylePlan?.sleep || []).slice(0, 10).map((x) => String(x).slice(0, 300)),
      stressManagement: (payload.lifestylePlan?.stressManagement || []).slice(0, 10).map((x) => String(x).slice(0, 300)),
      dailyHabits: (payload.lifestylePlan?.dailyHabits || []).slice(0, 10).map((x) => String(x).slice(0, 300)),
      hydration: (payload.lifestylePlan?.hydration || []).slice(0, 10).map((x) => String(x).slice(0, 300)),
      preventiveCare: (payload.lifestylePlan?.preventiveCare || []).slice(0, 10).map((x) => String(x).slice(0, 300)),
    };

    const createdRoadmap: FunctionalRoadmap = {
      id,
      userId: uid,
      roadmapTitle: String(payload.roadmapTitle || 'Personalized Functional Health Roadmap').slice(0, 200),
      roadmapSummary: String(payload.roadmapSummary || 'Personalized overview based on your assessment and records.').slice(0, 4000),
      versionNumber,
      status: 'active',
      sourceFingerprint: payload.sourceFingerprint.slice(0, 120),
      changeSummary: payload.changeSummary ? String(payload.changeSummary).slice(0, 1500) : undefined,
      disclaimer: String(
        payload.disclaimer ||
          'Educational, non-diagnostic wellness roadmap. Always consult a qualified healthcare professional before making medical decisions.',
      ).slice(0, 1000),
      stages: safeStages,
      focusDomains: safeFocusDomains,
      lifestylePlan: safeLifestyle,
      professionalEvalNotes: safeEvalNotes,
      progressPlan: safeProgressPlan,
      createdAt: nowIso,
      updatedAt: nowIso,
      ...(authMode === 'judge_demo' ? { isDemoData: true } : {}),
    };

    const createdTasks: FunctionalRoadmapTask[] = (payload.tasks || []).slice(0, 24).map((t, idx) => ({
      id: makeId(`fmt${idx}`),
      userId: uid,
      roadmapId: id,
      taskTitle: String(t.taskTitle || 'Wellness action').slice(0, 180),
      taskDescription: String(t.taskDescription || '').slice(0, 600),
      healthDomain: String(t.healthDomain || 'General Wellness').slice(0, 80),
      schedule: t.schedule === 'weekly' ? 'weekly' : 'daily',
      completionStatus: 'pending',
      createdAt: nowIso,
      ...(authMode === 'judge_demo' ? { isDemoData: true } : {}),
    }));

    const createdDomains: FunctionalHealthDomainRecord[] = (payload.domains || []).slice(0, 10).map((d) => ({
      id: domainNameToId(d.domainName),
      userId: uid,
      domainName: d.domainName,
      observations: String(d.observations || '').slice(0, 2000),
      reportedConcerns: (d.reportedConcerns || []).slice(0, 20).map((x) => String(x).slice(0, 300)),
      reportFindings: (d.reportFindings || []).slice(0, 20).map((x) => String(x).slice(0, 300)),
      lifestyleFactors: (d.lifestyleFactors || []).slice(0, 20).map((x) => String(x).slice(0, 300)),
      educationalOverview: String(d.educationalOverview || '').slice(0, 1200),
      evidenceInformedConsiderations: (d.evidenceInformedConsiderations || []).slice(0, 20).map((x) => String(x).slice(0, 300)),
      areasForAssessment: (d.areasForAssessment || []).slice(0, 20).map((x) => String(x).slice(0, 300)),
      doctorQuestions: (d.doctorQuestions || []).slice(0, 20).map((x) => String(x).slice(0, 300)),
      focusStatus: d.focusStatus || 'insufficient_data',
      createdAt: nowIso,
      updatedAt: nowIso,
      ...(authMode === 'judge_demo' ? { isDemoData: true } : {}),
    }));

    if (authMode === 'judge_demo') {
      setFunctionalRoadmaps((prev) => [
        createdRoadmap,
        ...prev.map((r) => (r.status === 'active' ? { ...r, status: 'archived' as const, updatedAt: nowIso } : r)),
      ]);
      setFunctionalTasks((prev) => [...createdTasks, ...prev]);
      if (createdDomains.length > 0) setFunctionalDomains(createdDomains);
      return createdRoadmap;
    }

    // Archive existing active roadmaps in Firestore
    for (const old of functionalRoadmaps.filter((r) => r.status === 'active')) {
      try {
        await updateDoc(doc(db, 'users', uid, 'functional_roadmaps', old.id), {
          status: 'archived',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/functional_roadmaps/${old.id}`);
      }
    }

    // Create new active roadmap
    try {
      await setDoc(
        doc(db, 'users', uid, 'functional_roadmaps', id),
        cleanOptional({
          userId: uid,
          roadmapTitle: createdRoadmap.roadmapTitle,
          roadmapSummary: createdRoadmap.roadmapSummary,
          versionNumber: createdRoadmap.versionNumber,
          status: 'active',
          sourceFingerprint: createdRoadmap.sourceFingerprint,
          changeSummary: createdRoadmap.changeSummary,
          disclaimer: createdRoadmap.disclaimer,
          stages: createdRoadmap.stages,
          focusDomains: createdRoadmap.focusDomains,
          lifestylePlan: createdRoadmap.lifestylePlan,
          professionalEvalNotes: createdRoadmap.professionalEvalNotes,
          progressPlan: createdRoadmap.progressPlan,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/functional_roadmaps/${id}`);
    }

    // Persist generated tasks
    for (const t of createdTasks) {
      try {
        await setDoc(doc(db, 'users', uid, 'functional_roadmap_tasks', t.id), {
          userId: uid,
          roadmapId: id,
          taskTitle: t.taskTitle,
          taskDescription: t.taskDescription,
          healthDomain: t.healthDomain,
          schedule: t.schedule,
          completionStatus: 'pending',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/functional_roadmap_tasks/${t.id}`);
      }
    }

    // Upsert all functional health domains
    for (const d of createdDomains) {
      const dRef = doc(db, 'users', uid, 'functional_health_domains', d.id);
      const exists = functionalDomains.some((existingDom) => existingDom.id === d.id);
      try {
        if (exists) {
          await updateDoc(dRef, {
            observations: d.observations,
            reportedConcerns: d.reportedConcerns,
            reportFindings: d.reportFindings,
            lifestyleFactors: d.lifestyleFactors,
            educationalOverview: d.educationalOverview,
            evidenceInformedConsiderations: d.evidenceInformedConsiderations,
            areasForAssessment: d.areasForAssessment,
            doctorQuestions: d.doctorQuestions,
            focusStatus: d.focusStatus,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(dRef, {
            userId: uid,
            domainName: d.domainName,
            observations: d.observations,
            reportedConcerns: d.reportedConcerns,
            reportFindings: d.reportFindings,
            lifestyleFactors: d.lifestyleFactors,
            educationalOverview: d.educationalOverview,
            evidenceInformedConsiderations: d.evidenceInformedConsiderations,
            areasForAssessment: d.areasForAssessment,
            doctorQuestions: d.doctorQuestions,
            focusStatus: d.focusStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/functional_health_domains/${d.id}`);
      }
    }

    setFunctionalRoadmaps((prev) => [
      createdRoadmap,
      ...prev.map((r) => (r.status === 'active' ? { ...r, status: 'archived' as const, updatedAt: nowIso } : r)),
    ]);
    setFunctionalTasks((prev) => [...createdTasks, ...prev]);
    if (createdDomains.length > 0) setFunctionalDomains(createdDomains);
    return createdRoadmap;
  };

  const updateFunctionalStageStatus = async (
    roadmapId: string,
    stageNumber: number,
    status: RoadmapStageStatus,
    progressPercent: number,
  ) => {
    const target = functionalRoadmaps.find((r) => r.id === roadmapId);
    if (!target) return;
    const boundedProgress = Math.max(0, Math.min(100, Math.round(progressPercent)));
    const nextStages = target.stages.map((s) =>
      s.stageNumber === stageNumber ? { ...s, status, progressPercent: boundedProgress } : s,
    );
    const nowIso = new Date().toISOString();

    if (authMode === 'judge_demo') {
      setFunctionalRoadmaps((prev) =>
        prev.map((r) => (r.id === roadmapId ? { ...r, stages: nextStages, updatedAt: nowIso } : r)),
      );
      return;
    }

    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid, 'functional_roadmaps', roadmapId), {
        stages: nextStages,
        updatedAt: serverTimestamp(),
      });
      setFunctionalRoadmaps((prev) =>
        prev.map((r) => (r.id === roadmapId ? { ...r, stages: nextStages, updatedAt: nowIso } : r)),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/functional_roadmaps/${roadmapId}`);
    }
  };

  const toggleFunctionalTask = async (taskId: string) => {
    const target = functionalTasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextStatus = target.completionStatus === 'completed' ? 'pending' : 'completed';
    const nextCompletedAt = nextStatus === 'completed' ? new Date().toISOString() : '';

    if (authMode === 'judge_demo') {
      setFunctionalTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, completionStatus: nextStatus, completedAt: nextCompletedAt || undefined }
            : t,
        ),
      );
      return;
    }

    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'users', uid, 'functional_roadmap_tasks', taskId), {
        completionStatus: nextStatus,
        completedAt: nextCompletedAt,
      });
      setFunctionalTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, completionStatus: nextStatus, completedAt: nextCompletedAt || undefined }
            : t,
        ),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/functional_roadmap_tasks/${taskId}`);
    }
  };

  const addFunctionalTask: AuthDataContextValue['addFunctionalTask'] = async (task) => {
    const id = makeId('fmt');
    const nowIso = new Date().toISOString();
    const uid = authMode === 'judge_demo' ? JUDGE_DEMO_UID : firebaseUser?.uid;
    if (!uid) throw new Error('Authentication required');

    const created: FunctionalRoadmapTask = {
      id,
      userId: uid,
      roadmapId: task.roadmapId,
      taskTitle: task.taskTitle.trim().slice(0, 180),
      taskDescription: task.taskDescription.trim().slice(0, 600),
      healthDomain: task.healthDomain.trim().slice(0, 80) || 'General Wellness',
      schedule: task.schedule,
      completionStatus: 'pending',
      createdAt: nowIso,
      ...(authMode === 'judge_demo' ? { isDemoData: true } : {}),
    };

    if (authMode === 'judge_demo') {
      setFunctionalTasks((prev) => [created, ...prev]);
      return created;
    }

    try {
      await setDoc(doc(db, 'users', uid, 'functional_roadmap_tasks', id), {
        userId: uid,
        roadmapId: created.roadmapId,
        taskTitle: created.taskTitle,
        taskDescription: created.taskDescription,
        healthDomain: created.healthDomain,
        schedule: created.schedule,
        completionStatus: 'pending',
        createdAt: serverTimestamp(),
      });
      setFunctionalTasks((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/functional_roadmap_tasks/${id}`);
    }
  };

  const deleteFunctionalTask = async (taskId: string) => {
    if (authMode === 'judge_demo') {
      setFunctionalTasks((prev) => prev.filter((t) => t.id !== taskId));
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'functional_roadmap_tasks', taskId));
      setFunctionalTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/functional_roadmap_tasks/${taskId}`);
    }
  };

  const updateFunctionalDomainNotes = async (
    domainName: FunctionalHealthDomainName,
    observationsText: string,
    focusStatus: DomainFocusStatus,
  ) => {
    const id = domainNameToId(domainName);
    const nowIso = new Date().toISOString();
    const safeNotes = observationsText.slice(0, 2000);
    const existingDom = functionalDomains.find((d) => d.domainName === domainName);

    if (authMode === 'judge_demo') {
      setFunctionalDomains((prev) => {
        if (existingDom) {
          return prev.map((d) =>
            d.domainName === domainName ? { ...d, observations: safeNotes, focusStatus, updatedAt: nowIso } : d,
          );
        }
        return [
          ...prev,
          {
            id,
            userId: JUDGE_DEMO_UID,
            domainName,
            observations: safeNotes,
            reportedConcerns: [],
            reportFindings: [],
            lifestyleFactors: [],
            educationalOverview: '',
            evidenceInformedConsiderations: [],
            areasForAssessment: [],
            doctorQuestions: [],
            focusStatus,
            createdAt: nowIso,
            updatedAt: nowIso,
            isDemoData: true,
          },
        ];
      });
      return;
    }

    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const docId = existingDom?.id || id;
    const ref = doc(db, 'users', uid, 'functional_health_domains', docId);
    try {
      if (existingDom) {
        await updateDoc(ref, {
          observations: safeNotes,
          focusStatus,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          userId: uid,
          domainName,
          observations: safeNotes,
          reportedConcerns: [],
          reportFindings: [],
          lifestyleFactors: [],
          educationalOverview: '',
          evidenceInformedConsiderations: [],
          areasForAssessment: [],
          doctorQuestions: [],
          focusStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setFunctionalDomains((prev) => {
        if (existingDom) {
          return prev.map((d) =>
            d.domainName === domainName ? { ...d, observations: safeNotes, focusStatus, updatedAt: nowIso } : d,
          );
        }
        return [
          ...prev,
          {
            id: docId,
            userId: uid,
            domainName,
            observations: safeNotes,
            reportedConcerns: [],
            reportFindings: [],
            lifestyleFactors: [],
            educationalOverview: '',
            evidenceInformedConsiderations: [],
            areasForAssessment: [],
            doctorQuestions: [],
            focusStatus,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
        ];
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/functional_health_domains/${docId}`);
    }
  };

  return (
    <AuthDataContext.Provider
      value={{
        authMode,
        authReady,
        dataLoading,
        dataError,
        firebaseUser,
        geminiConfigured,
        activeSection,
        setActiveSection,
        advancedToolsTab,
        setAdvancedToolsTab,
        openMedicationTracker,
        openFindCare,
        selectedBodyRegionId,
        setSelectedBodyRegionId,
        profile,
        reports,
        xrays,
        observations,
        symptoms,
        history,
        chats,
        medications,
        appointments,
        functionalAssessment,
        functionalRoadmaps,
        functionalTasks,
        functionalDomains,
        tourOpen,
        tourStepIndex,
        setTourOpen,
        setTourStepIndex,
        loginWithGoogle,
        loginAsJudgeDemo,
        logout,
        resetDemoData,
        saveProfile,
        addReport,
        deleteReport,
        addXray,
        deleteXray,
        addObservation,
        deleteObservation,
        addSymptom,
        deleteSymptom,
        addHistoryItem,
        deleteHistoryItem,
        createChatSession,
        appendChatMessages,
        deleteChatSession,
        addMedication,
        toggleMedicationActive,
        markMedicationTaken,
        deleteMedication,
        addAppointment,
        updateAppointmentStatus,
        deleteAppointment,
        saveFunctionalAssessment,
        saveGeneratedFunctionalRoadmap,
        updateFunctionalStageStatus,
        toggleFunctionalTask,
        addFunctionalTask,
        deleteFunctionalTask,
        updateFunctionalDomainNotes,
      }}
    >
      {children}
    </AuthDataContext.Provider>
  );
}

export function useAuthData() {
  const ctx = useContext(AuthDataContext);
  if (!ctx) throw new Error('useAuthData must be used inside AuthDataProvider');
  return ctx;
}
