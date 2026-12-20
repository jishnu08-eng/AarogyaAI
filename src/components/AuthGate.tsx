import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuthData } from '../context/AuthDataContext';
import friendlyHeroImg from '../assets/images/friendly_health_hero_1797673670664.jpg';

const SHOW_JUDGE_DEMO = import.meta.env.VITE_ENABLE_JUDGE_DEMO !== 'false';
const CONFIGURED_DEMO_EMAIL = import.meta.env.VITE_JUDGE_DEMO_EMAIL || 'judge@aarogyaai.demo';
const CONFIGURED_DEMO_PASSWORD = import.meta.env.VITE_JUDGE_DEMO_PASSWORD || 'AarogyaAI@2026Demo';

export function AuthGate() {
  const { loginWithGoogle, loginAsJudgeDemo } = useAuthData();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCredentialForm, setShowCredentialForm] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.';
      setError(msg.includes('popup-closed') ? 'The sign-in window closed before finishing. Please try again.' : msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleJudgeCredentialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (
      emailInput.trim().toLowerCase() === CONFIGURED_DEMO_EMAIL.toLowerCase() &&
      passwordInput === CONFIGURED_DEMO_PASSWORD
    ) {
      loginAsJudgeDemo();
    } else {
      setError('Those demo details do not match. You can tap "Continue as Judge" right above for instant access.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAFD] text-[#0F172A] flex flex-col">
      {/* Calm Minimal Header */}
      <header className="w-full bg-white border-b border-slate-200/80 px-6 py-4 flex items-center justify-between gap-6">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5" />
          </span>
          <span className="text-xl font-bold tracking-tight text-[#0F172A]">AarogyaAI</span>
        </div>
        {SHOW_JUDGE_DEMO ? (
          <button
            type="button"
            onClick={loginAsJudgeDemo}
            className="min-h-[42px] px-5 py-2 text-sm font-semibold rounded-xl bg-teal-600 text-white hover:bg-teal-700 transition-colors"
          >
            Try Demo
          </button>
        ) : (
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="min-h-[42px] px-5 py-2 text-sm font-semibold rounded-xl bg-[#0F172A] text-white hover:bg-slate-800 transition-colors"
          >
            Sign In
          </button>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Welcoming Companion Panel */}
        <section className="lg:col-span-6 calm-card overflow-hidden flex flex-col justify-between">
          <div className="p-8 sm:p-10 space-y-5">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] leading-tight">
              Your health, made easy to understand.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              A calm, friendly place to read your medical reports in plain language, keep track of daily medicines,
              explore your body in 3D, and build simple habits that help you feel your best.
            </p>

            <div className="pt-3 space-y-3 border-t border-slate-100">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                <p className="text-[15px] text-slate-700">Simple explanations without confusing medical jargon</p>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                <p className="text-[15px] text-slate-700">Your private health records stay safely in your account</p>
              </div>
            </div>
          </div>

          <div className="relative h-60 sm:h-64 bg-[#F0F6FC] border-t border-slate-100">
            {!imgFailed ? (
              <img
                src={friendlyHeroImg}
                alt="Sunlit calm wellness space with clean water and green eucalyptus"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#F0F6FC] via-teal-50 to-sky-100 flex items-center justify-center">
                <Heart className="w-12 h-12 text-teal-600" />
              </div>
            )}
          </div>
        </section>

        {/* Right Friendly Sign-In Options */}
        <section className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="calm-card p-8 sm:p-10 space-y-7">
            <div>
              <h2 className="text-2xl font-bold text-[#0F172A]">Welcome to AarogyaAI</h2>
              <p className="text-[15px] text-slate-600 mt-1">
                Sign in to your personal space, or explore right away with sample data.
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800" role="alert">
                {error}
              </div>
            )}

            {/* Regular Sign In */}
            <div className="space-y-3 pb-7 border-b border-slate-100">
              <p className="text-sm font-semibold text-slate-800">Personal Account</p>
              <button
                type="button"
                disabled={googleLoading}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#0F172A] text-white text-[15px] font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
              >
                <Lock className="w-4 h-4" />
                {googleLoading ? 'Signing you in...' : 'Continue with Google'}
              </button>
              <p className="text-xs text-slate-500">
                Keep your own reports, medicines, and notes privately backed up.
              </p>
            </div>

            {/* Judge Demo Access */}
            {SHOW_JUDGE_DEMO && (
              <div className="space-y-4">
                <p className="text-sm font-semibold text-slate-800">Hackathon Judge Demo</p>
                <button
                  type="button"
                  onClick={loginAsJudgeDemo}
                  className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-teal-600 text-white text-[15px] font-semibold hover:bg-teal-700 transition-colors flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-5 h-5" />
                  Continue as Judge (Demo Access)
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowCredentialForm((v) => !v)}
                  className="w-full text-sm font-medium text-slate-600 hover:text-slate-900 underline text-center py-1"
                >
                  {showCredentialForm ? 'Hide manual demo login' : 'Or type the demo email and password'}
                </button>

                {showCredentialForm && (
                  <form onSubmit={handleJudgeCredentialSubmit} className="space-y-4 pt-3 border-t border-slate-100">
                    <div>
                      <label htmlFor="judge-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Demo Email
                      </label>
                      <input
                        id="judge-email"
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder={CONFIGURED_DEMO_EMAIL}
                        required
                        className="w-full min-h-[46px] px-4 py-2.5 text-[15px] rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label htmlFor="judge-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Demo Password
                      </label>
                      <div className="relative">
                        <input
                          id="judge-password"
                          type={showPass ? 'text' : 'password'}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Enter demo password"
                          required
                          className="w-full min-h-[46px] px-4 py-2.5 pr-12 text-[15px] rounded-xl border border-slate-300"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          aria-label={showPass ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                        >
                          {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-teal-600 text-teal-800 text-sm font-semibold hover:bg-[#E6F7F5]"
                    >
                      Open Judge Demo
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {SHOW_JUDGE_DEMO && (
            <div className="calm-subcard p-5 space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">For Hackathon Judges</p>
              <p className="text-sm text-slate-600">
                Includes fictional sample reports, medicines, X-rays, and a Functional Medicine Journey—no sign-up needed.
              </p>
              <div className="bg-white rounded-xl border border-blue-100 p-3 font-mono text-xs text-slate-800 space-y-1 tabular-nums">
                <div><span className="text-slate-500">Email: </span><strong>{CONFIGURED_DEMO_EMAIL}</strong></div>
                <div><span className="text-slate-500">Password: </span><strong>{CONFIGURED_DEMO_PASSWORD}</strong></div>
              </div>
            </div>
          )}

          <p className="text-xs text-slate-500 text-center">
            AarogyaAI helps you understand health information better. It does not replace a doctor.
          </p>
        </section>
      </main>
    </div>
  );
}
