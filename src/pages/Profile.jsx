import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { User, Mail, Lock, CheckCircle, AlertCircle, Award, Brain, Target } from 'lucide-react';

const Profile = () => {
  const { user, updateProfile, apiUrl } = useAuth();
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Status indicators
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Analytics
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(`${apiUrl}/interviews/analytics/dashboard`);
        setStats(res.data.summary);
      } catch (err) {
        console.error('Failed to load profile stats:', err);
      }
    };
    fetchStats();
  }, [apiUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccess(false);

    if (password && password !== confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }

    setLoading(true);
    const res = await updateProfile(username, email, password || undefined);
    setLoading(false);

    if (res.success) {
      setSuccess(true);
      setPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccess(false), 4000);
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="pb-5 border-b border-[#E2E8F0] dark:border-darkBorder">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
            Profile & Account Settings
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            Manage your personal details, password, and overall interview summary.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Side: Profile Summary */}
          <div className="md:col-span-1 space-y-5">
            <div className="hv-card p-5 text-center flex flex-col items-center">
              <div className="w-16 h-16 rounded-xl bg-[#F97316] flex items-center justify-center text-white text-2xl font-semibold mb-3">
                {username ? username.charAt(0).toUpperCase() : 'C'}
              </div>

              <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">{username}</h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 truncate max-w-full">{email}</p>

              <div className="w-full border-t border-[#E2E8F0] dark:border-darkBorder my-4"></div>

              <div className="w-full space-y-3 text-left">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#64748B] dark:text-slate-400 font-medium">Role</span>
                  <span className="text-[#F97316] font-semibold">Candidate</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#64748B] dark:text-slate-400 font-medium">Completed</span>
                  <span className="text-[#0F172A] dark:text-slate-200 font-semibold tabular-nums">
                    {stats?.totalCompleted || 0} interviews
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#64748B] dark:text-slate-400 font-medium">Average Score</span>
                  <span className="text-[#16A34A] font-semibold tabular-nums">
                    {stats?.averageScore || 0}%
                  </span>
                </div>
              </div>
            </div>

            {/* Achievements */}
            <div className="hv-card p-5 space-y-3.5">
              <h3 className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 uppercase tracking-wider">
                Milestones
              </h3>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-500/10 text-[#F97316] flex items-center justify-center shrink-0">
                    <Brain className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-white">Interview Explorer</p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400">Active workspace member</p>
                  </div>
                </div>

                {stats?.averageScore >= 80 && (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-green-50 dark:bg-green-500/10 text-[#16A34A] flex items-center justify-center shrink-0">
                      <Award className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-white">High Performer</p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400">Average score &ge; 80%</p>
                    </div>
                  </div>
                )}

                {stats?.totalCompleted >= 5 && (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-[#2563EB] flex items-center justify-center shrink-0">
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-white">Consistent Practice</p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400">Completed 5+ sessions</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Side: Profile Settings form */}
          <div className="md:col-span-2">
            <div className="hv-card p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  Account Details
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                  Update your display name, email address, or security credentials.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-lg flex items-start gap-2.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-[#DC2626] dark:text-red-400 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {success && (
                <div className="p-3.5 rounded-lg flex items-start gap-2.5 bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/25 text-[#16A34A] dark:text-green-400 text-xs">
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Account settings successfully saved.</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
                      Full Name<span className="text-[#DC2626] ml-0.5">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#64748B] pointer-events-none">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="hv-input pl-9 pr-3.5 py-2"
                      />
                    </div>
                  </div>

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
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="hv-input pl-9 pr-3.5 py-2"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#E2E8F0] dark:border-darkBorder pt-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Change Password</h3>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      Leave blank if you do not wish to update your password.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
                        New Password
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#64748B] pointer-events-none">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="hv-input pl-9 pr-3.5 py-2"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#0F172A] dark:text-slate-300 mb-1.5">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#64748B] pointer-events-none">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="hv-input pl-9 pr-3.5 py-2"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#E2E8F0] dark:border-darkBorder pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="hv-btn-primary px-5 py-2 text-xs sm:text-sm cursor-pointer"
                  >
                    {loading ? (
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    ) : (
                      'Save Settings'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
