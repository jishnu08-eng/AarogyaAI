/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, X } from 'lucide-react';
import { AuthDataProvider, useAuthData } from './context/AuthDataContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { OnboardingModal } from './components/OnboardingModal';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { BodyExplorer3D } from './components/BodyExplorer3D';
import { MedicalReportsView } from './components/MedicalReportsView';
import { XRayAnalysisView } from './components/XRayAnalysisView';
import { SymptomCheckerView } from './components/SymptomCheckerView';
import { FunctionalMedicineView } from './components/FunctionalMedicineView';
import { MedicalHistoryView } from './components/MedicalHistoryView';
import { AdvancedToolsView } from './components/AdvancedToolsView';
import { ProfileSettingsView } from './components/ProfileSettingsView';

function AarogyaWorkspace() {
  const { authMode, authReady, dataLoading, activeSection } = useAuthData();
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 flex items-center gap-3">
          <Activity className="w-5 h-5 text-cyan-700 animate-spin" />
          <span className="text-sm font-medium text-slate-700">Initializing AarogyaAI workspace...</span>
        </div>
      </div>
    );
  }

  if (authMode === 'unauthenticated') {
    return <AuthGate />;
  }

  const renderActiveView = () => {
    if (dataLoading && authMode === 'google') {
      return (
        <div className="bg-white border border-slate-200 rounded-xl p-10 flex items-center justify-center gap-3">
          <Activity className="w-5 h-5 text-cyan-700 animate-spin" />
          <span className="text-sm text-slate-600">Loading your private health records...</span>
        </div>
      );
    }

    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'body3d':
        return <BodyExplorer3D />;
      case 'reports':
        return <MedicalReportsView />;
      case 'xray':
        return <XRayAnalysisView />;
      case 'symptoms':
        return <SymptomCheckerView />;
      case 'functional_medicine':
        return <FunctionalMedicineView />;
      case 'history':
        return <MedicalHistoryView />;
      case 'advanced':
        return <AdvancedToolsView />;
      case 'settings':
        return <ProfileSettingsView mode="settings" />;
      case 'profile':
        return <ProfileSettingsView mode="profile" />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Google Maps Demo Key quota reached.</strong> Upgrade or switch to your own Cloud billing key for uninterrupted map and Places requests.{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold"
              >
                Learn how to resolve quota errors
              </a>
            </span>
          </span>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            aria-label="Dismiss Google Maps quota notice"
            className="p-1 text-amber-700 hover:text-amber-950"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <OnboardingModal />
      <AppShell>{renderActiveView()}</AppShell>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthDataProvider>
        <AarogyaWorkspace />
      </AuthDataProvider>
    </ErrorBoundary>
  );
}
