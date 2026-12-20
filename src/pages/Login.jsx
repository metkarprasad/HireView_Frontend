import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, ArrowRight, AlertCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';

const Login = () => {
  const { login, loginWithToken, user, apiUrl } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: location.state?.verifiedEmail || '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [unverifiedMeta, setUnverifiedMeta] = useState(null);
  const [processingGoogle, setProcessingGoogle] = useState(() => {
    return new URLSearchParams(window.location.search).has('google_token');
  });

  // Auto-redirect if already logged in and no Google OAuth params are being processed
  useEffect(() => {
    const hasGoogleToken = location.search.includes('google_token');
    const hasError = location.search.includes('error');
    const isAuthed = user || localStorage.getItem('token');

    if (isAuthed && !hasGoogleToken && !hasError) {
      window.location.replace('/');
    }
  }, [user, location.search]);

  // Handle incoming Google OAuth redirects
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const googleToken = params.get('google_token');
    const userDataStr = params.get('user');
    const oauthError = params.get('error');

    if (googleToken) {
      setProcessingGoogle(true);
      let userData = null;
      if (userDataStr) {
        try {
          userData = JSON.parse(userDataStr);
        } catch {
          try {
            userData = JSON.parse(decodeURIComponent(userDataStr));
          } catch (e) {
            console.warn('Could not parse user param:', e);
          }
        }
      }

      // Fallback: decode user id directly from JWT payload if user object parsing had issues
      if (!userData) {
        try {
          const payloadBase64 = googleToken.split('.')[1];
          const decoded = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')));
          userData = { id: decoded.id, email: '', username: 'Candidate' };
        } catch (e) {
          console.error('Failed to decode JWT token:', e);
        }
      }

      if (userData) {
        loginWithToken(googleToken, userData);
        window.location.replace('/');
        return;
      }
    }

    if (oauthError) {
      setProcessingGoogle(false);
      if (oauthError === 'google_cancelled') {
        setErrorMsg('Google sign-in was cancelled.');
      } else if (oauthError === 'google_not_configured') {
        setErrorMsg('Google sign-in is not yet configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.');
      } else {
        setErrorMsg('Unable to sign in with Google. Please try again.');
      }
    }
  }, [location.search, loginWithToken]);

  const handleGoogleLogin = () => {
    window.location.href = `${apiUrl}/auth/google`;
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setUnverifiedMeta(null);

    const res = await login(formData.email, formData.password);
    setLoading(false);

    if (res.success) {
      navigate('/');
    } else {
      if (res.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedMeta({
          email: res.email || formData.email,
          otpSent: res.otpSent,
          retryAfter: res.retryAfter,
          emailDeliveryFailed: res.emailDeliveryFailed,
          message: res.message,
        });
      }
      setErrorMsg(res.message);
    }
  };

  if (processingGoogle) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-4 bg-[#F8FAFC] dark:bg-darkBg">
        <div className="relative w-10 h-10 mb-4">
          <div className="absolute inset-0 border-[3px] border-orange-500/20 rounded-full"></div>
          <div className="absolute inset-0 border-[3px] border-t-[#F97316] rounded-full animate-spin"></div>
        </div>
        <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">Signing in with Google...</h3>
        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">Setting up your workspace session</p>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-10 bg-[#F8FAFC] dark:bg-darkBg">
      <div className="w-full max-w-md hv-card p-7 sm:p-8 shadow-xs">
        <div className="text-center mb-6">
          <div className="w-9 h-9 rounded-lg bg-[#F97316] text-white font-bold text-xs flex items-center justify-center mx-auto mb-3">
            HV
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
            Sign in to HireView
          </h1>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Enter your credentials to access your interview workspace
          </p>
        </div>

        {location.state?.verifiedEmail && !errorMsg && (
          <div className="mb-5 p-3.5 rounded-lg flex items-start gap-2.5 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/25 text-[#16A34A] dark:text-green-400 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Email verified successfully. You can now sign in with your credentials.</span>
          </div>
        )}

          {
            unverifiedMeta?(
          <div className="mb-5 p-3.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-[#D97706] dark:text-amber-400 text-xs space-y-2.5" >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#0F172A] dark:text-white">Email Verification Required</p>
                <p className="text-xs text-[#64748B] dark:text-slate-300 mt-0.5">
                  {unverifiedMeta.message || 'Your account requires email verification before you can sign in.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate('/verify-email', {
                  state: {
                    email: unverifiedMeta.email,
                    otpSent: unverifiedMeta.otpSent,
                    retryAfter: unverifiedMeta.retryAfter,
                    emailDeliveryFailed: unverifiedMeta.emailDeliveryFailed,
                  },
                })
              }
              className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-white bg-[#D97706] hover:bg-amber-700 transition-colors cursor-pointer"
            >
              Verify Email Now
            </button>
          </div>
      ) : errorMsg ? (
      <div className="mb-5 p-3.5 rounded-lg flex items-start gap-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-[#DC2626] dark:text-red-400 text-xs">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{errorMsg}</span>
      </div>
        ) : null}

      {/* Google OAuth Sign-In Button */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className="w-full hv-btn-secondary py-2.5 px-4 text-sm cursor-pointer"
      >
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>

      {/* Divider */}
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[#E2E8F0] dark:border-darkBorder"></div>
        </div>
        <div className="relative flex justify-center text-[11px] uppercase">
          <span className="bg-white dark:bg-darkCard px-3 text-[#64748B] font-medium tracking-wider">
            Or continue with email
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
            Email Address<span className="text-[#DC2626] ml-0.5">*</span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#64748B] pointer-events-none">
              <Mail className="w-4 h-4" />
            </span>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="hv-input pl-9 pr-3.5 py-2.5"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300">
              Password<span className="text-[#DC2626] ml-0.5">*</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#F97316] hover:text-[#EA580C] transition-colors"
            >
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#64748B] pointer-events-none">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type="password"
              name="password"
              required
              value={formData.password}
              onChange={handleChange}
              className="hv-input pl-9 pr-3.5 py-2.5"
              placeholder="••••••••"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full hv-btn-primary py-2.5 px-4 text-sm cursor-pointer"
        >
          {loading ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
          ) : (
            <>
              Sign In
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 text-center border-t border-[#E2E8F0] dark:border-darkBorder pt-5">
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Don't have an account?{' '}
          <Link
            to="/signup"
            className="font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors"
          >
            Sign up free
          </Link>
        </p>
      </div>
    </div>
    </div >
  );
};

export default Login;
