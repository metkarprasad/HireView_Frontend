import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Video,
  CalendarPlus,
  LogIn,
  Radio,
  Calendar,
  AlertTriangle,
  RefreshCw,
  CalendarX2,
  ArrowRight,
  Clock,
  FolderKanban,
} from 'lucide-react';
import { getLiveInterviewsAPI } from '../Redux/API\'s/Live-interview';
import JoinMeetingModal from '../components/oneOnOne/JoinMeetingModal';

const normalizeActiveStatus = (rawStatus) => {
  const s = String(rawStatus || '').toLowerCase();
  if (s === 'started' || s === 'ongoing' || s === 'live') return 'live';
  if (s === 'scheduled' || s === 'upcoming') return 'upcoming';
  return s;
};

const formatDateLabel = (iso) => {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatTimeLabel = (iso) => {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const OneononeInterview = () => {
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joinOpen, setJoinOpen] = useState(false);

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getLiveInterviewsAPI({ sort: 'asc' });
      const rawList = Array.isArray(res.data?.interviews)
        ? res.data.interviews
        : Array.isArray(res.data)
        ? res.data
        : [];
      setInterviews(
        rawList.map((item) => ({
          ...item,
          status: normalizeActiveStatus(item.status),
        }))
      );
    } catch (err) {
      if (err.response?.status === 404) {
        setInterviews([]);
      } else {
        setError(
          err.response?.data?.message ||
            'Unable to load interviews. Please check your connection and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const liveInterviews = useMemo(
    () => interviews.filter((i) => i.status === 'live'),
    [interviews]
  );

  const upcomingInterviews = useMemo(
    () => interviews.filter((i) => i.status === 'upcoming'),
    [interviews]
  );

  const handleJoinInterview = (interview) => {
    if (interview?.meetingLink) {
      try {
        const parsed = new URL(interview.meetingLink);
        navigate(`${parsed.pathname}${parsed.search}`);
        return;
      } catch {
        // fallback below
      }
    }
    const code = interview?.meetingId || interview?._id || '';
    if (code) {
      navigate(`/meeting/${code}`);
      return;
    }
    setJoinOpen(true);
  };

  const handleJoinSubmit = (meetingCodeOrUrl) => {
    setJoinOpen(false);
    try {
      const parsed = new URL(meetingCodeOrUrl);
      navigate(`${parsed.pathname}${parsed.search}`);
    } catch {
      navigate(`/meeting/${encodeURIComponent(meetingCodeOrUrl)}`);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header & Primary Actions */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              One-on-One Interview
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Join an active session, schedule a new interview, or review upcoming meetings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#F97316]" />
              Join Interview
            </button>

            <button
              type="button"
              onClick={() => navigate('/live-interview/schedule')}
              className="hv-btn-primary px-4 py-2 text-xs sm:text-sm cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              Schedule Interview
            </button>
          </div>
        </header>

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={loadInterviews}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-500/30 hover:bg-rose-500/15 transition-colors self-start sm:self-center cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-24 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-slate-800" />
            <div className="h-44 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-slate-800" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Live Interviews Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-500" />
                  <span>Live Interviews</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 tabular-nums">
                    {liveInterviews.length}
                  </span>
                </h2>
              </div>

              {liveInterviews.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard/50 text-xs sm:text-sm text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span>No interviews are currently in progress.</span>
                  <button
                    type="button"
                    onClick={() => setJoinOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline self-start sm:self-auto cursor-pointer"
                  >
                    Join with a Meeting ID
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-green-200 dark:border-green-500/30 bg-white dark:bg-darkCard divide-y divide-[#E2E8F0] dark:divide-darkBorder overflow-hidden">
                  {liveInterviews.map((item) => {
                    const id = item._id || item.id;
                    const startLabel = item.startedAt || item.scheduledAt;
                    return (
                      <div
                        key={id}
                        className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400 border border-orange-200 dark:border-orange-500/25">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
                              Live
                            </span>
                            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {item.candidateName || item.title}
                            </span>
                            {item.title && item.candidateName && (
                              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                • {item.title}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {formatTimeLabel(startLabel)}
                            </span>
                            <span>•</span>
                            <span>{item.duration} mins</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            to={`/live-interview/details/${id}`}
                            className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleJoinInterview(item)}
                            className="hv-btn-primary px-4 py-2 text-xs cursor-pointer"
                          >
                            <Video className="w-3.5 h-3.5" />
                            Join Interview
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Upcoming Interviews — Compact Notification-Style Rows */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#2563EB]" />
                  <span>Upcoming Interviews</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-300 tabular-nums">
                    {upcomingInterviews.length}
                  </span>
                </h2>
              </div>

              {upcomingInterviews.length === 0 ? (
                <div className="hv-card p-8 text-center space-y-2.5">
                  <CalendarX2 className="w-7 h-7 text-[#64748B] mx-auto" />
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    No upcoming interviews scheduled
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-sm mx-auto">
                    Schedule a one-on-one session to generate a meeting link and invite participants.
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('/live-interview/schedule')}
                      className="hv-btn-primary px-4 py-2 text-xs cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Schedule Interview
                    </button>
                  </div>
                </div>
              ) : (
                <div className="hv-card divide-y divide-[#E2E8F0] dark:divide-darkBorder overflow-hidden">
                  {upcomingInterviews.map((item) => {
                    const id = item._id || item.id;
                    const typeLabel = item.interviewType
                      ? `${item.interviewType} Interview`
                      : 'One-on-One Interview';
                    return (
                      <div
                        key={id}
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/live-interview/details/${id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/live-interview/details/${id}`);
                          }
                        }}
                        className="px-4 py-3.5 sm:px-5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors cursor-pointer group focus:outline-none focus:bg-[#F8FAFC] dark:focus:bg-slate-800/50"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">
                            {item.candidateName || item.title || 'Candidate'}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                            {typeLabel} · {formatTimeLabel(item.scheduledAt)}
                          </p>
                          <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-500">
                            {formatDateLabel(item.scheduledAt)}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide bg-blue-50 dark:bg-blue-500/10 text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-500/20">
                            Upcoming
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F97316] dark:text-orange-400 group-hover:underline">
                            View Details
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Single Entry Point to Interview Management */}
            <section className="pt-2 border-t border-[#E2E8F0] dark:border-darkBorder">
              <Link
                to="/live-interview/management"
                className="group hv-card px-5 py-4 flex items-center justify-between gap-4 hover:border-[#F97316]/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg flex items-center justify-center text-[#0F172A] dark:text-slate-300 shrink-0">
                    <FolderKanban className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      Interview Management
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                      History, recordings, analytics & reports
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F97316] dark:text-orange-400 shrink-0">
                  Interview Management
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            </section>
          </div>
        )}
      </div>

      <JoinMeetingModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoinSubmit={handleJoinSubmit}
      />
    </div>
  );
};

export default OneononeInterview;
