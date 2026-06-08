import React, { useState, useEffect } from 'react';
import { useStore } from '../store';
import { Database, Lock, Mail, Loader2, AlertCircle, Eye, EyeOff, Search } from 'lucide-react';

export default function Login() {
  const login = useStore(s => s.login);
  const signup = useStore(s => s.signup);
  const loading = useStore(s => s.loading);
  const error = useStore(s => s.error);
  const checkRequestStatus = useStore(s => s.checkRequestStatus);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  // Prevent instant browser autofill on mount, but keep autocomplete active on user focus
  const [emailReadOnly, setEmailReadOnly] = useState(true);
  const [passReadOnly, setPassReadOnly] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setEmailReadOnly(false);
      setPassReadOnly(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Status check states
  const [showStatusCheck, setShowStatusCheck] = useState(false);
  const [statusEmail, setStatusEmail] = useState('');
  const [checkedStatus, setCheckedStatus] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [signupSuccessMsg, setSignupSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setSignupSuccessMsg('');
    try {
      if (isSignUp) {
        const res = await signup(email.trim(), password.trim());
        setSignupSuccessMsg(res?.message || 'Registration request submitted. Pending Admin approval.');
        setIsSignUp(false);
        setEmail('');
        setPassword('');
      } else {
        await login(email.trim(), password.trim());
      }
    } catch (err) {
      // Error handled by store
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Gradients */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-zinc-950/40 border border-zinc-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-500">

        {/* Header / Logo */}
        <div className="flex flex-col items-center mb-8 select-none">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-emerald-400 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-4 animate-bounce duration-[3000ms]">
            <Database className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight transition-all duration-350">
            {isSignUp ? 'Create Your Account' : 'Welcome to SkillMatrix'}
          </h1>
          <p className="text-xs text-zinc-500 mt-1.5 text-center transition-all duration-350">
            {isSignUp ? 'Set up your HR Administrator access' : 'Workforce Capability & Talent Intelligence'}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-start gap-2.5 animate-in shake duration-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">{isSignUp ? 'Registration Failed' : 'Authentication Failed'}</p>
              <p className="mt-0.5 opacity-90">{error}</p>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {signupSuccessMsg && (
          <div className="mb-6 p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-start gap-2.5 animate-in fade-in duration-300">
            <div className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            </div>
            <div>
              <p className="font-bold">Request Submitted</p>
              <p className="mt-0.5 opacity-90">{signupSuccessMsg}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Corporate Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="e.g. hr@igsglobal.com"
                readOnly={emailReadOnly}
                onFocus={() => setEmailReadOnly(false)}
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-650 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                readOnly={passReadOnly}
                onFocus={() => setPassReadOnly(false)}
                className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl py-2.5 pl-10 pr-10 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-650 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 focus:outline-none transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {isSignUp && (
              <p className="text-[10px] text-zinc-500 mt-1.5 leading-normal">
                Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (e.g., @$!%*?&).
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-650 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isSignUp ? 'Creating account...' : 'Signing in...'}
              </>
            ) : (
              isSignUp ? 'Create Account & Sign In' : 'Sign In'
            )}
          </button>
        </form>

        {/* Toggle sign in / sign up link */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setSignupSuccessMsg('');
            }}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer underline decoration-indigo-500/30 hover:decoration-indigo-400/80 transition-all select-none"
          >
            {isSignUp ? 'Already have an HR account? Sign In' : "Don't have an HR account? Sign Up"}
          </button>
        </div>

        {/* Registration Status Check Form */}
        <div className="mt-6 border-t border-zinc-800/80 pt-5">
          {showStatusCheck ? (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Check Account Status</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowStatusCheck(false);
                    setCheckedStatus(null);
                    setStatusEmail('');
                  }}
                  className="text-[10px] text-zinc-400 hover:text-zinc-200 cursor-pointer font-medium"
                >
                  Cancel
                </button>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                  <input
                    type="email"
                    placeholder="Enter your corporate email"
                    value={statusEmail}
                    onChange={(e) => setStatusEmail(e.target.value)}
                    className="w-full bg-zinc-950/80 border border-zinc-800 rounded-xl py-2 pl-9 pr-3 text-[11px] text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-650 transition-colors"
                  />
                </div>
                <button
                  type="button"
                  disabled={checkingStatus || !statusEmail.trim()}
                  onClick={async () => {
                    if (!statusEmail.trim()) return;
                    setCheckingStatus(true);
                    setCheckedStatus(null);
                    try {
                      const data = await checkRequestStatus(statusEmail.trim());
                      setCheckedStatus(data);
                    } catch (err) {
                      setCheckedStatus({ error: err.message });
                    } finally {
                      setCheckingStatus(false);
                    }
                  }}
                  className="px-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-white rounded-xl text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {checkingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  Check
                </button>
              </div>

              {checkedStatus && (
                <div className="mt-2.5 p-3 rounded-xl border border-zinc-800 bg-zinc-950/60 animate-in slide-in-from-top-1 duration-200 text-xs">
                  {checkedStatus.error ? (
                    <div className="text-red-400 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>{checkedStatus.error}</p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-semibold text-white">Status for {checkedStatus.email}:</p>
                      {checkedStatus.status === 'pending' && (
                        <p className="mt-1 text-amber-400 font-medium flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                          Pending Review (Awaiting Admin approval)
                        </p>
                      )}
                      {checkedStatus.status === 'approved' && (
                        <p className="mt-1 text-emerald-400 font-medium flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                          Approved! You can now sign in.
                        </p>
                      )}
                      {checkedStatus.status === 'rejected' && (
                        <p className="mt-1 text-red-400 font-medium flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                          Rejected. Please contact HR.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowStatusCheck(true)}
                className="text-[11px] text-zinc-500 hover:text-zinc-400 transition-colors font-medium cursor-pointer"
              >
                Already submitted a request? <span className="text-indigo-400 hover:underline">Check status here</span>
              </button>
            </div>
          )}
        </div>


      </div>
    </div>
  );
}
