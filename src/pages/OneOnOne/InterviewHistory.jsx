import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  History,
  Search,
  Calendar,
  Clock,
  Timer,
  UserCheck,
  Mail,
  Eye,
  FileText,
  RotateCcw,
  AlertTriangle,
  RefreshCw,
  ArchiveX,
  Brain,
  Video,
  Award,
  ChevronLeft,
  ChevronRight,
  Play,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getLiveInterviewsAPI } from '../../Redux/API\'s/Live-interview';
import InterviewTypeSelector from '../../components/InterviewTypeSelector';
import { resolveInterviewTypeParam } from '../../utils/interviewTypes';

const PAGE_SIZE = 8;

const STATUS_TABS_BY_TYPE = {
  ai: [
    { value: 'all', label: 'All' },
    { value: 'completed', label: 'Completed' },
    { value: 'started', label: 'In Progress' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'cancelled', label: 'Cancelled' },
  ],
  live: [
    { value: 'all', label: 'All' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'missed', label: 'Missed' },
  ],
  resume: [
    { value: 'all', label: 'All' },
    { value: 'completed', label: 'Completed' },
    { value: 'started', label: 'In Progress' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'cancelled', label: 'Cancelled' },
  ],
};

const STATUS_BADGE = {
  completed:
    'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/25',
  started:
    'text-[#2563EB] dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25',
  scheduled:
    'text-[#2563EB] dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25',
  cancelled:
    'text-[#DC2626] dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25',
  missed:
    'text-[#D97706] dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/25',
};

const formatDurationLabel = (item, type) => {
  if (type === 'live') {
    return item.duration ? `${item.duration} mins` : '--';
  }
  const mins = Math.round(Number(item.duration || 0.5) * 60);
  return `${mins} mins`;
};

const formatDateText = (iso) => {
  if (!iso) return '--';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '--';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatTimeText = (iso) => {
  if (!iso) return '--';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '--';
  return dt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const InterviewHistory = () => {
  const { apiUrl, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedType, setSelectedType] = useState(() =>
    resolveInterviewTypeParam(searchParams.toString(), 'ai')
  );
  const [aiAllRecords, setAiAllRecords] = useState([]);
  const [liveRecords, setLiveRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Shared filter state
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const paramType = resolveInterviewTypeParam(searchParams.toString(), '');
    if (paramType && paramType !== selectedType) {
      setSelectedType(paramType);
    }
  }, [searchParams, selectedType]);

  const handleTypeChange = (nextType) => {
    setSelectedType(nextType);
    setStatusFilter('all');
    setSearchQuery('');
    setFromDate('');
    setToDate('');
    setSortBy('newest');
    setPage(1);
    setSearchParams({ type: nextType }, { replace: true });
  };

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');

    const [aiRes, liveRes] = await Promise.allSettled([
      axios.get(`${apiUrl}/interviews/history`),
      getLiveInterviewsAPI({ sort: 'desc' }),
    ]);

    let hasFailure = false;
    let firstError = '';

    if (aiRes.status === 'fulfilled') {
      const currentUserId = user?.id || user?._id;
      const list = Array.isArray(aiRes.value.data?.interviews)
        ? aiRes.value.data.interviews
        : [];
      const owned = list.filter((item) => {
        if (!currentUserId || !item.userId) return true;
        const itemUserId =
          typeof item.userId === 'object' ? item.userId._id || item.userId.id : item.userId;
        return String(itemUserId) === String(currentUserId);
      });
      setAiAllRecords(owned);
    } else if (aiRes.reason?.response?.status !== 404) {
      hasFailure = true;
      firstError =
        aiRes.reason?.response?.data?.message || 'Unable to load AI interview history.';
    }

    if (liveRes.status === 'fulfilled') {
      const list = Array.isArray(liveRes.value.data?.interviews)
        ? liveRes.value.data.interviews
        : [];
      const historical = list.filter((item) => {
        const s = String(item.status || '').toLowerCase();
        return s === 'completed' || s === 'cancelled' || s === 'missed';
      });
      setLiveRecords(historical);
    } else if (liveRes.reason?.response?.status !== 404) {
      hasFailure = true;
      if (!firstError) {
        firstError =
          liveRes.reason?.response?.data?.message || 'Unable to load Live interview history.';
      }
    }

    if (hasFailure && firstError) {
      setError(firstError);
    }
    setLoading(false);
  }, [apiUrl, user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const aiRecords = useMemo(
    () =>
      aiAllRecords.filter(
        (item) => String(item.interviewType || '').toLowerCase() !== 'resume'
      ),
    [aiAllRecords]
  );

  const resumeRecords = useMemo(
    () =>
      aiAllRecords.filter(
        (item) => String(item.interviewType || '').toLowerCase() === 'resume'
      ),
    [aiAllRecords]
  );

  const typeCounts = useMemo(
    () => ({
      ai: aiRecords.length,
      live: liveRecords.length,
      resume: resumeRecords.length,
    }),
    [aiRecords.length, liveRecords.length, resumeRecords.length]
  );

  const activeSourceList = useMemo(() => {
    if (selectedType === 'live') return liveRecords;
    if (selectedType === 'resume') return resumeRecords;
    return aiRecords;
  }, [selectedType, aiRecords, liveRecords, resumeRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = activeSourceList.filter((item) => {
      const status = String(item.status || '').toLowerCase();
      if (statusFilter !== 'all' && status !== statusFilter) return false;

      if (q) {
        const haystack =
          selectedType === 'live'
            ? [
                item.candidateName,
                item.candidateEmail,
                item.interviewerName,
                item.title,
                item.meetingId,
              ]
            : selectedType === 'resume'
            ? [
                item.resumeData?.fileName,
                item.resumeData?.parsedProfile?.name,
                item.resumeData?.parsedProfile?.currentRole,
                item.difficulty,
                user?.username,
              ]
            : [
                item.technology,
                item.interviewType,
                item.difficulty,
                user?.username,
              ];

        const joined = haystack.filter(Boolean).join(' ').toLowerCase();
        if (!joined.includes(q)) return false;
      }

      if (fromDate || toDate) {
        const rawDate = selectedType === 'live' ? item.scheduledAt : item.createdAt;
        const dt = rawDate ? new Date(rawDate) : null;
        if (!dt || Number.isNaN(dt.getTime())) return false;
        const isoDay = dt.toISOString().slice(0, 10);
        if (fromDate && isoDay < fromDate) return false;
        if (toDate && isoDay > toDate) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'score' && selectedType !== 'live') {
        return (b.overallFeedback?.score || 0) - (a.overallFeedback?.score || 0);
      }
      const dateA = new Date(
        selectedType === 'live' ? a.scheduledAt || a.createdAt || 0 : a.createdAt || 0
      ).getTime();
      const dateB = new Date(
        selectedType === 'live' ? b.scheduledAt || b.createdAt || 0 : b.createdAt || 0
      ).getTime();
      return sortBy === 'oldest' ? dateA - dateB : dateB - dateA;
    });

    return sorted;
  }, [
    activeSourceList,
    selectedType,
    statusFilter,
    searchQuery,
    fromDate,
    toDate,
    sortBy,
    user,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, currentPage]);

  const hasFilters = Boolean(
    statusFilter !== 'all' || searchQuery || fromDate || toDate
  );

  const resetFilters = () => {
    setStatusFilter('all');
    setSearchQuery('');
    setFromDate('');
    setToDate('');
    setSortBy('newest');
    setPage(1);
  };

  const statusTabs = STATUS_TABS_BY_TYPE[selectedType] || STATUS_TABS_BY_TYPE.ai;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <header className="border-b border-[#E2E8F0] dark:border-darkBorder pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-1">
              <History className="w-3.5 h-3.5" />
              Interview Management & Insights
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Interview History
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              Select an interview type to review past sessions, statuses, and detailed records.
            </p>
          </div>

          <button
            type="button"
            onClick={loadHistory}
            className="hv-btn-secondary px-3 py-2 text-xs self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </header>

        {/* Consistent Interview-Type Selector */}
        <InterviewTypeSelector
          selectedType={selectedType}
          onChange={handleTypeChange}
          counts={typeCounts}
        />

        {/* Search, Status Tabs, Date Range & Sort */}
        <div className="hv-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  selectedType === 'live'
                    ? 'Search candidate name, email, interviewer, or title...'
                    : selectedType === 'resume'
                    ? 'Search resume filename, candidate name, or target role...'
                    : 'Search technology, track (Technical/HR), or difficulty...'
                }
                aria-label="Search interview history"
                className="hv-input pl-10 pr-4 py-2"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.value);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F97316] text-white'
                        : 'bg-[#F8FAFC] dark:bg-darkBg text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200 border border-[#E2E8F0] dark:border-darkBorder'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0] dark:border-darkBorder">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <label className="font-semibold text-[#64748B] dark:text-slate-400">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-lg border text-xs dark:bg-darkBg dark:border-darkBorder dark:text-slate-200 bg-[#F8FAFC] border-[#E2E8F0] outline-none focus:border-[#F97316]"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="font-semibold text-[#64748B] dark:text-slate-400">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-lg border text-xs dark:bg-darkBg dark:border-darkBorder dark:text-slate-200 bg-[#F8FAFC] border-[#E2E8F0] outline-none focus:border-[#F97316]"
                />
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-slate-300 border-[#E2E8F0] text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-[#64748B] dark:text-slate-400">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort interview history"
                className="px-3 py-1.5 rounded-lg border text-xs font-medium dark:bg-darkBg dark:border-darkBorder dark:text-slate-200 bg-[#F8FAFC] border-[#E2E8F0] outline-none focus:border-[#F97316]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                {selectedType !== 'live' && <option value="score">Highest Score</option>}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/10 text-[#DC2626] dark:text-red-400 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={loadHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#DC2626]/30 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-20 rounded-xl dark:bg-darkCard bg-white border dark:border-darkBorder border-[#E2E8F0]"
              />
            ))}
          </div>
        ) : paginatedRecords.length === 0 ? (
          <div className="hv-card p-12 text-center flex flex-col items-center">
            <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#64748B] flex items-center justify-center mb-3">
              <ArchiveX className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              {hasFilters
                ? 'No matching interviews found'
                : `No ${
                    selectedType === 'live'
                      ? 'Live Interview'
                      : selectedType === 'resume'
                      ? 'Resume-Based AI Interview'
                      : 'AI Interview'
                  } history yet`}
            </h2>
            <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400 max-w-md">
              {hasFilters
                ? 'Try clearing your search or date filters to see all records for this interview type.'
                : 'Completed or past sessions of this interview type will appear here automatically.'}
            </p>
          </div>
        ) : (
          <>
            <div className="hv-card overflow-hidden divide-y divide-[#E2E8F0] dark:divide-darkBorder">
              {paginatedRecords.map((item) => {
                const id = item._id || item.id;
                const statusKey = String(item.status || 'completed').toLowerCase();
                const badgeCls = STATUS_BADGE[statusKey] || STATUS_BADGE.completed;

                if (selectedType === 'live') {
                  return (
                    <article
                      key={id}
                      className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Video className="w-4 h-4 text-[#16A34A] shrink-0" />
                          <h3 className="text-sm sm:text-base font-semibold text-[#0F172A] dark:text-white truncate">
                            {item.title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${badgeCls}`}
                          >
                            {statusKey}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-[#F97316]" />
                            Candidate:{' '}
                            <strong className="text-[#0F172A] dark:text-slate-200">
                              {item.candidateName}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-[#F97316]" />
                            Interviewer: {item.interviewerName}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#F97316]" />
                            {formatDateText(item.scheduledAt)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#F97316]" />
                            {formatTimeText(item.scheduledAt)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Timer className="w-3.5 h-3.5 text-[#F97316]" />
                            {formatDurationLabel(item, 'live')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                        <Link
                          to={`/live-interview/report/${id}`}
                          className="hv-btn-primary px-3.5 py-1.5 text-xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          View Report
                        </Link>
                        <Link
                          to={`/live-interview/details/${id}`}
                          state={{ from: 'history' }}
                          className="hv-btn-secondary px-3.5 py-1.5 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </Link>
                      </div>
                    </article>
                  );
                }

                // AI Interview or Resume-Based AI Interview row
                const isResume = selectedType === 'resume';
                const isCompleted = statusKey === 'completed';
                const score = item.overallFeedback?.score;
                const candidateLabel =
                  (isResume && item.resumeData?.parsedProfile?.name) ||
                  user?.username ||
                  'Candidate';
                const displayTitle = isResume
                  ? item.resumeData?.parsedProfile?.currentRole
                    ? `Resume Interview — ${item.resumeData.parsedProfile.currentRole}`
                    : 'Resume-Based AI Interview'
                  : item.interviewType === 'HR'
                  ? 'HR AI Interview'
                  : `${item.technology || 'Technical'} AI Interview`;

                return (
                  <article
                    key={id}
                    className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {isResume ? (
                          <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                        ) : (
                          <Brain className="w-4 h-4 text-[#F97316] shrink-0" />
                        )}
                        <h3 className="text-sm sm:text-base font-semibold text-[#0F172A] dark:text-white truncate">
                          {displayTitle}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${badgeCls}`}
                        >
                          {statusKey === 'started' ? 'In Progress' : statusKey}
                        </span>
                        {isCompleted && typeof score === 'number' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-50 dark:bg-orange-500/10 text-[#F97316] border border-orange-200/80 dark:border-orange-500/20 tabular-nums">
                            <Award className="w-3 h-3" />
                            {score}%
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-[#F97316]" />
                          Candidate:{' '}
                          <strong className="text-[#0F172A] dark:text-slate-200">
                            {candidateLabel}
                          </strong>
                        </span>
                        {isResume && item.resumeData?.fileName && (
                          <span className="inline-flex items-center gap-1.5 truncate max-w-[220px]">
                            <FileText className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                            {item.resumeData.fileName}
                          </span>
                        )}
                        <span>Level: {item.difficulty || 'Intermediate'}</span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#F97316]" />
                          {formatDateText(item.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Timer className="w-3.5 h-3.5 text-[#F97316]" />
                          {formatDurationLabel(item, selectedType)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                      {isCompleted ? (
                        <Link
                          to={`/history/${id}`}
                          state={{ from: 'history', interviewType: selectedType }}
                          className="hv-btn-primary px-3.5 py-1.5 text-xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          View Report
                        </Link>
                      ) : statusKey !== 'cancelled' ? (
                        <Link
                          to={`/interview/${id}`}
                          className="hv-btn-secondary px-3.5 py-1.5 text-xs"
                        >
                          <Play className="w-3.5 h-3.5 text-[#F97316]" />
                          Continue Session
                        </Link>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
                <span>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredRecords.length)} of{' '}
                  {filteredRecords.length} records
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="hv-btn-secondary px-3 py-1.5 text-xs disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="font-semibold text-[#0F172A] dark:text-white px-2">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="hv-btn-secondary px-3 py-1.5 text-xs disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default InterviewHistory;
