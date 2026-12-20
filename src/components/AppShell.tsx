import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Activity,
  Bell,
  BriefcaseMedical,
  Calendar,
  Compass,
  FileText,
  FolderHeart,
  Heart,
  HeartPulse,
  Home,
  LogOut,
  MapPin,
  Menu,
  Pill,
  RotateCcw,
  Scan,
  Settings,
  User,
  X,
} from 'lucide-react';
import { JUDGE_TOUR_STEPS, useAuthData } from '../context/AuthDataContext';
import { DEMO_BANNER_LABEL } from '../data/judgeDemoData';
import { NavSection } from '../types/health';
import { buildTodaysMedicationSchedule } from '../utils/medicationSchedule';

type SimpleNavId = 'dashboard' | 'body3d' | 'reports' | 'xray' | 'functional_medicine' | 'advanced' | 'find_care';

const PRIMARY_NAV_ITEMS: Array<{
  id: SimpleNavId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'body3d', label: 'My Body', icon: Activity },
  { id: 'reports', label: 'My Reports', icon: FileText },
  { id: 'xray', label: 'X-ray Analysis', icon: Scan },
  { id: 'functional_medicine', label: 'Functional Medicine Journey', icon: HeartPulse },
  { id: 'advanced', label: 'Health Toolkit', icon: BriefcaseMedical },
  { id: 'find_care', label: 'Find Care', icon: MapPin },
];

const SECONDARY_LINKS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'history', label: 'My History', icon: FolderHeart },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<NavSection, string> = {
  dashboard: 'Home',
  body3d: 'My Body',
  reports: 'My Reports',
  xray: 'X-ray Analysis',
  symptoms: 'Symptom Guide',
  functional_medicine: 'Functional Medicine Journey',
  history: 'My History',
  advanced: 'Health Toolkit',
  settings: 'Settings',
  profile: 'Profile',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    authMode,
    profile,
    medications,
    appointments,
    activeSection,
    setActiveSection,
    advancedToolsTab,
    setAdvancedToolsTab,
    openFindCare,
    openMedicationTracker,
    logout,
    resetDemoData,
    tourOpen,
    tourStepIndex,
    setTourOpen,
    setTourStepIndex,
    dataError,
  } = useAuthData();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const schedule = useMemo(() => buildTodaysMedicationSchedule(medications, new Date()), [medications]);
  const upcomingAppointments = useMemo(
    () => appointments.filter((a) => a.status === 'scheduled').slice(0, 3),
    [appointments],
  );
  const alertCount = schedule.dueNowList.length + upcomingAppointments.length;

  const isNavActive = (itemId: SimpleNavId) => {
    if (itemId === 'find_care') return activeSection === 'advanced' && advancedToolsTab === 'providers';
    if (itemId === 'advanced') return activeSection === 'advanced' && advancedToolsTab !== 'providers';
    return activeSection === itemId;
  };

  const handleNavClick = (itemId: SimpleNavId) => {
    if (itemId === 'find_care') {
      openFindCare();
    } else if (itemId === 'advanced') {
      if (advancedToolsTab === 'providers') {
        setAdvancedToolsTab('medicine');
      }
      setActiveSection('advanced');
    } else {
      setActiveSection(itemId);
    }
    setMobileMenuOpen(false);
  };

  const handleSelectSection = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const currentNavLabel =
    activeSection === 'advanced' && advancedToolsTab === 'providers'
      ? 'Find Care'
      : PAGE_TITLES[activeSection] || 'Home';

  const currentTourStep = JUDGE_TOUR_STEPS[tourStepIndex];

  const userInitials = useMemo(() => {
    const name = (profile?.fullName || 'User').trim();
    const parts = name.split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
  }, [profile?.fullName]);

  return (
    <div className="min-h-screen bg-[#F7FAFD] text-[#0F172A] flex flex-col lg:flex-row">
      {/* Desktop Calm Sidebar */}
      <aside className="hidden lg:flex lg:w-[264px] lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/90 z-30">
        <div className="px-6 py-5 border-b border-slate-100">
          <button
            type="button"
            onClick={() => handleSelectSection('dashboard')}
            className="flex items-center gap-2.5 text-left rounded-lg focus:outline-none"
          >
            <span className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5" />
            </span>
            <div>
              <span className="block text-lg font-bold tracking-tight text-[#0F172A] leading-tight">
                AarogyaAI
              </span>
              <span className="block text-[12px] text-slate-500 leading-tight">
                Your health companion
              </span>
            </div>
          </button>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto" aria-label="Main navigation">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[44px] flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#E6F7F5] text-teal-900 font-semibold'
                    : 'text-slate-600 hover:bg-[#F0F6FC] hover:text-[#0F172A]'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-100 space-y-1">
            {SECONDARY_LINKS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[40px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-[14px] font-medium transition-colors text-left ${
                    active
                      ? 'bg-[#F0F6FC] text-[#0F172A] font-semibold'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          {authMode === 'judge_demo' && (
            <div className="p-3.5 rounded-xl bg-[#F0F6FC] border border-blue-100 space-y-2.5">
              <p className="text-[13px] font-semibold text-[#0F172A]">Demo Mode Active</p>
              <p className="text-[12px] text-slate-600 leading-snug">
                Exploring sample data safely.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTourStepIndex(0);
                    setTourOpen(true);
                  }}
                  className="flex-1 min-h-[36px] px-2.5 py-1.5 text-[12px] font-semibold bg-white border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-50 inline-flex items-center justify-center gap-1"
                >
                  <Compass className="w-3.5 h-3.5 text-teal-700" />
                  Tour
                </button>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="flex-1 min-h-[36px] px-2.5 py-1.5 text-[12px] font-semibold bg-white border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-50 inline-flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-teal-700" />
                  Reset
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => handleSelectSection('profile')}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition-opacity"
            >
              <span className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 font-semibold text-xs flex items-center justify-center shrink-0">
                {userInitials || 'U'}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-slate-900 truncate">
                  {profile?.fullName || 'Your Profile'}
                </span>
                <span className="block text-[12px] text-slate-500 truncate">
                  {authMode === 'judge_demo' ? 'Sample account' : 'Private account'}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors flex items-center justify-center shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[264px] flex flex-col min-w-0">
        {/* Clean Minimal Top Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-lg sm:text-xl font-bold text-[#0F172A] truncate leading-tight">
                {currentNavLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Live Notification Bell Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={`Reminders and notifications${alertCount > 0 ? `, ${alertCount} items` : ''}`}
                aria-expanded={notifOpen}
                className="relative min-w-[42px] min-h-[42px] rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-[#F0F6FC] flex items-center justify-center transition-colors"
              >
                <Bell className="w-5 h-5" />
                {alertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {alertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Your daily reminders"
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-40"
                >
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <p className="text-sm font-bold text-[#0F172A]">Your Reminders</p>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close reminders"
                      className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {schedule.dueNowList.length > 0 && (
                      <div className="p-4 space-y-2">
                        <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                          <Pill className="w-3.5 h-3.5" /> Medicines Due Now
                        </p>
                        {schedule.dueNowList.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              handleSelectSection('dashboard');
                            }}
                            className="w-full text-left p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100/70 transition-colors"
                          >
                            <p className="text-sm font-semibold text-slate-900">{d.medication.name}</p>
                            <p className="text-xs text-slate-600">
                              {d.scheduledTimeLabel} · {d.instructions}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}

                    {upcomingAppointments.length > 0 && (
                      <div className="p-4 space-y-2">
                        <p className="text-xs font-semibold text-teal-800 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" /> Upcoming Visits
                        </p>
                        {upcomingAppointments.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              setAdvancedToolsTab('appointments');
                              setActiveSection('advanced');
                            }}
                            className="w-full text-left p-2.5 rounded-xl bg-[#F0F6FC] hover:bg-blue-100/60 transition-colors"
                          >
                            <p className="text-sm font-semibold text-slate-900">{a.doctorName}</p>
                            <p className="text-xs text-slate-600">
                              {a.appointmentDate} {a.facility ? `· ${a.facility}` : ''}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}

                    {schedule.dueNowList.length === 0 && upcomingAppointments.length === 0 && (
                      <div className="p-6 text-center space-y-1">
                        <p className="text-sm font-medium text-slate-800">You&apos;re all caught up</p>
                        <p className="text-xs text-slate-500">
                          No medicines due right now or upcoming visits scheduled.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="px-4 py-2.5 bg-[#F7FAFD] border-t border-slate-100 flex justify-between text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        openMedicationTracker();
                      }}
                      className="text-teal-700 hover:underline"
                    >
                      Manage Medicines
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        setAdvancedToolsTab('appointments');
                        setActiveSection('advanced');
                      }}
                      className="text-slate-700 hover:underline"
                    >
                      View Visits
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleSelectSection('symptoms')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors whitespace-nowrap"
            >
              Check Symptoms
            </button>

            <button
              type="button"
              onClick={() => handleSelectSection('profile')}
              aria-label="Open your profile"
              className="hidden sm:flex w-10 h-10 rounded-full bg-teal-100 text-teal-800 font-semibold text-xs items-center justify-center hover:bg-teal-200 transition-colors shrink-0"
            >
              {userInitials || 'U'}
            </button>
          </div>
        </header>

        {/* Quiet Judge Demo Notice */}
        {authMode === 'judge_demo' && (
          <div className="bg-[#F0F6FC] border-b border-blue-100 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-slate-700">
              <strong className="text-[#0F172A]">Sample Demo Account:</strong>{' '}
              {DEMO_BANNER_LABEL}. Feel free to tap around and try everything.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTourStepIndex(0);
                  setTourOpen(true);
                }}
                className="min-h-[34px] px-3 py-1 text-xs font-semibold bg-white border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-50"
              >
                Quick Tour
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="min-h-[34px] px-3 py-1 text-xs font-semibold bg-white border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-50"
              >
                Reset Sample Data
              </button>
            </div>
          </div>
        )}

        {/* Friendly Guided Tour Bar */}
        {authMode === 'judge_demo' && tourOpen && currentTourStep && (
          <div className="bg-white border-b border-teal-200 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5 max-w-2xl">
              <p className="text-sm font-semibold text-teal-900">
                Step {tourStepIndex + 1} of {JUDGE_TOUR_STEPS.length}: {currentTourStep.title}
              </p>
              <p className="text-[13px] text-slate-600">{currentTourStep.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectSection(currentTourStep.section)}
                className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-700"
              >
                Take Me There
              </button>
              <button
                type="button"
                disabled={tourStepIndex === 0}
                onClick={() => {
                  const prevIdx = Math.max(0, tourStepIndex - 1);
                  setTourStepIndex(prevIdx);
                  setActiveSection(JUDGE_TOUR_STEPS[prevIdx].section);
                }}
                className="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (tourStepIndex + 1 < JUDGE_TOUR_STEPS.length) {
                    const nextIdx = tourStepIndex + 1;
                    setTourStepIndex(nextIdx);
                    setActiveSection(JUDGE_TOUR_STEPS[nextIdx].section);
                  } else {
                    setTourOpen(false);
                  }
                }}
                className="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                {tourStepIndex + 1 < JUDGE_TOUR_STEPS.length ? 'Next' : 'Done'}
              </button>
              <button
                type="button"
                onClick={() => setTourOpen(false)}
                aria-label="Close quick tour"
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {dataError && (
          <div
            className="mx-4 sm:mx-8 mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800"
            role="alert"
          >
            {dataError}
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-8 pb-24 lg:pb-10 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Full Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-80 max-w-[88vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                  <Heart className="w-4 h-4" />
                </span>
                <span className="text-lg font-bold text-[#0F172A]">AarogyaAI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full min-h-[46px] flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-[15px] font-medium ${
                      active ? 'bg-[#E6F7F5] text-teal-900 font-semibold' : 'text-slate-700 hover:bg-[#F0F6FC]'
                    }`}
                  >
                    <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-4 mt-4 border-t border-slate-100 space-y-1">
                {SECONDARY_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSection(item.id)}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-4 py-2 rounded-xl text-[15px] font-medium ${
                        active ? 'bg-[#F0F6FC] text-[#0F172A] font-semibold' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-800 truncate">{profile?.fullName}</span>
              <button
                type="button"
                onClick={logout}
                className="min-h-[40px] px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 rounded-xl"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Bottom Quick Bar (<= 15% viewport height) */}
      <nav
        aria-label="Quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-20 grid grid-cols-6 h-16"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', fullLabel: 'Home', icon: Home },
            { id: 'body3d', label: 'Body', fullLabel: 'My Body', icon: Activity },
            { id: 'reports', label: 'Reports', fullLabel: 'My Reports', icon: FileText },
            { id: 'xray', label: 'X-ray', fullLabel: 'X-ray Analysis', icon: Scan },
            { id: 'functional_medicine', label: 'Journey', fullLabel: 'Functional Medicine Journey', icon: HeartPulse },
            { id: 'find_care', label: 'Care', fullLabel: 'Find Care', icon: MapPin },
          ] as Array<{ id: SimpleNavId; label: string; fullLabel: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = isNavActive(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              aria-label={tab.fullLabel}
              onClick={() => handleNavClick(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-teal-700 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
