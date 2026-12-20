import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Lock, Loader2 } from 'lucide-react';
import { validateMeetingAccessAPI } from '../Redux/API\'s/Live-interview';
import PreJoinScreen from '../components/oneOnOne/PreJoinScreen';
import LiveMeetingRoom from '../components/oneOnOne/LiveMeetingRoom';

const MeetingAccess = () => {
  const { meetingId } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [accessData, setAccessData] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);
  const [joinPreferences, setJoinPreferences] = useState(null);

  useEffect(() => {
    let active = true;
    const checkAccess = async () => {
      setLoading(true);
      setErrorInfo(null);
      setJoinPreferences(null);
      try {
        const res = await validateMeetingAccessAPI(meetingId, token);
        if (active) {
          setAccessData(res.data);
        }
      } catch (err) {
        if (active) {
          setErrorInfo({
            status: err.response?.status,
            code: err.response?.data?.code || 'ACCESS_DENIED',
            message:
              err.response?.data?.message ||
              'Unable to verify access to this interview meeting.',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    checkAccess();
    const handlePageShow = (event) => {
      if (event.persisted) {
        checkAccess();
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      active = false;
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [meetingId, token]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] dark:bg-darkBg bg-[#F8FAFC] dark:text-slate-100 text-[#0F172A] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-semibold dark:text-slate-300 text-[#64748B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#F97316]" />
          Validating secure meeting invitation...
        </div>
      </div>
    );
  }

  if (errorInfo) {
    const needsAuth =
      errorInfo.code === 'AUTH_REQUIRED' || errorInfo.code === 'GUESTS_DISABLED';

    return (
      <div className="min-h-[calc(100vh-3.5rem)] dark:bg-darkBg bg-[#F8FAFC] dark:text-slate-100 text-[#0F172A] flex items-center justify-center p-6">
        <div className="hv-card w-full max-w-md p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/20 text-[#DC2626] dark:text-red-400 flex items-center justify-center mx-auto">
            {needsAuth ? <Lock className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
          </div>
          <h1 className="text-xl font-bold dark:text-white text-[#0F172A]">
            {needsAuth ? 'Sign In Required' : 'Meeting Unavailable'}
          </h1>
          <p className="text-sm dark:text-slate-400 text-[#64748B] leading-relaxed">{errorInfo.message}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {needsAuth && (
              <Link
                to="/login"
                className="hv-btn-primary text-xs"
              >
                Sign In to Continue
              </Link>
            )}
            <Link
              to="/live-interview"
              replace
              className="hv-btn-secondary text-xs"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (joinPreferences) {
    return (
      <LiveMeetingRoom
        meeting={accessData.meeting}
        meetingToken={token}
        joinPreferences={joinPreferences}
      />
    );
  }

  return (
    <PreJoinScreen
      meeting={accessData.meeting}
      role={accessData.role}
      initialDisplayName={accessData.displayNameHint || ''}
      token={token}
      onJoin={(prefs) => setJoinPreferences(prefs)}
    />
  );
};

export default MeetingAccess;
