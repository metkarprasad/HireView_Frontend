import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  Award,
  BarChart3,
  Brain,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Eye,
  FileText,
  HelpCircle,
  Layers,
  Percent,
  RefreshCw,
  RotateCcw,
  Search,
  TrendingUp,
  Video,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import {
  getLiveInterviewAnalyticsAPI,
  getLiveInterviewsAPI,
} from '../Redux/API\'s/Live-interview';
import InterviewTypeSelector from '../components/InterviewTypeSelector';
import { resolveInterviewTypeParam } from '../utils/interviewTypes';

const BAR_PALETTE = ['#F97316', '#2563EB', '#16A34A', '#D97706'];

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0F172A',
  borderColor: '#1E293B',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

const getScoreBadgeClass = (score) => {
  if (score >= 80) {
    return 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/25';
  }
  if (score >= 60) {
    return 'text-[#D97706] dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/25';
  }
  return 'text-[#DC2626] dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25';
};

const getLiveStatusBadge = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'completed') {
    return 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/25';
  }
  if (s === 'cancelled' || s === 'missed') {
    return 'text-[#DC2626] dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25';
  }
  return 'text-[#2563EB] dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25';
};

const formatDateShort = (iso) => {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const computeAiOrResumeMetrics = (sessions, mode) => {
  const completed = sessions
    .filter((i) => i.status === 'completed')
    .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

  const totalCompleted = completed.length;
  const averageScore =
    totalCompleted > 0
      ? Math.round(
          completed.reduce((sum, item) => sum + (item.overallFeedback?.score || 0), 0) /
            totalCompleted
        )
      : 0;

  const scoreHistory = completed.map((item) => ({
    date: item.createdAt
      ? new Date(item.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : 'Recent',
    score: item.overallFeedback?.score || 0,
  }));

  const groupMap = {};
  completed.forEach((item) => {
    if (mode === 'resume') {
      const qs = Array.isArray(item.questions) ? item.questions : [];
      if (qs.length > 0) {
        qs.forEach((q) => {
          const topic = String(q.topic || q.phase || 'General').trim();
          const qScore = q.feedback?.score;
          if (typeof qScore === 'number') {
            if (!groupMap[topic]) groupMap[topic] = { sum: 0, count: 0 };
            groupMap[topic].sum += qScore;
            groupMap[topic].count += 1;
          }
        });
      }
      if (qs.length === 0 || Object.keys(groupMap).length === 0) {
        const key = item.difficulty || 'Resume';
        if (!groupMap[key]) groupMap[key] = { sum: 0, count: 0 };
        groupMap[key].sum += item.overallFeedback?.score || 0;
        groupMap[key].count += 1;
      }
    } else {
      const key =
        item.interviewType === 'HR' ? 'HR Interview' : item.technology || 'Technical';
      if (!groupMap[key]) groupMap[key] = { sum: 0, count: 0 };
      groupMap[key].sum += item.overallFeedback?.score || 0;
      groupMap[key].count += 1;
    }
  });

  const topicScores = Object.keys(groupMap)
    .map((label) => ({
      label,
      score: Math.round(groupMap[label].sum / groupMap[label].count),
      count: groupMap[label].count,
    }))
    .slice(0, 8);

  const highestScore =
    totalCompleted > 0
      ? Math.max(...completed.map((item) => item.overallFeedback?.score || 0))
      : 0;

  return {
    completed: [...completed].reverse(),
    totalCompleted,
    averageScore,
    highestScore,
    topicCount: topicScores.length,
    scoreHistory,
    topicScores,
    completionRate:
      sessions.length > 0 ? Math.round((totalCompleted / sessions.length) * 100) : 0,
  };
};

const InterviewReports = ({ defaultType = 'ai' }) => {
  const { apiUrl, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedType, setSelectedType] = useState(() =>
    resolveInterviewTypeParam(searchParams.toString(), defaultType)
  );

  const [aiHistory, setAiHistory] = useState([]);
  const [liveData, setLiveData] = useState(null);
  const [liveList, setLiveList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Live date range filter + table search
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const paramType = resolveInterviewTypeParam(searchParams.toString(), '');
    if (paramType && paramType !== selectedType) {
      setSelectedType(paramType);
    }
  }, [searchParams, selectedType]);

  const handleTypeChange = (nextType) => {
    setSelectedType(nextType);
    setSearchQuery('');
    setSearchParams({ type: nextType }, { replace: true });
  };

  const loadAllData = useCallback(
    async (liveFrom = '', liveTo = '') => {
      setLoading(true);
      setError('');

      const liveParams = {};
      if (liveFrom) liveParams.from = liveFrom;
      if (liveTo) liveParams.to = liveTo;

      const [histRes, liveAnalyticsRes, liveInterviewsRes] = await Promise.allSettled([
        axios.get(`${apiUrl}/interviews/history`),
        getLiveInterviewAnalyticsAPI(liveParams),
        getLiveInterviewsAPI({ sort: 'desc' }),
      ]);

      let errMessage = '';

      if (histRes.status === 'fulfilled') {
        const currentUserId = user?.id || user?._id;
        const list = Array.isArray(histRes.value.data?.interviews)
          ? histRes.value.data.interviews
          : [];
        const owned = list.filter((item) => {
          if (!currentUserId || !item.userId) return true;
          const itemUserId =
            typeof item.userId === 'object' ? item.userId._id || item.userId.id : item.userId;
          return String(itemUserId) === String(currentUserId);
        });
        setAiHistory(owned);
      } else if (histRes.reason?.response?.status !== 404) {
        errMessage =
          histRes.reason?.response?.data?.message || 'Unable to load interview report data.';
      }

      if (liveAnalyticsRes.status === 'fulfilled') {
        setLiveData(liveAnalyticsRes.value.data || null);
      } else if (liveAnalyticsRes.reason?.response?.status !== 404 && !errMessage) {
        errMessage =
          liveAnalyticsRes.reason?.response?.data?.message ||
          'Unable to load Live interview analytics.';
      }

      if (liveInterviewsRes.status === 'fulfilled') {
        const list = Array.isArray(liveInterviewsRes.value.data?.interviews)
          ? liveInterviewsRes.value.data.interviews
          : [];
        setLiveList(list);
      }

      if (errMessage) setError(errMessage);
      setLoading(false);
    },
    [apiUrl, user]
  );

  useEffect(() => {
    loadAllData('', '');
  }, [loadAllData]);

  const aiSessions = useMemo(
    () =>
      aiHistory.filter(
        (item) => String(item.interviewType || '').toLowerCase() !== 'resume'
      ),
    [aiHistory]
  );

  const resumeSessions = useMemo(
    () =>
      aiHistory.filter(
        (item) => String(item.interviewType || '').toLowerCase() === 'resume'
      ),
    [aiHistory]
  );

  const aiMetrics = useMemo(() => computeAiOrResumeMetrics(aiSessions, 'ai'), [aiSessions]);
  const resumeMetrics = useMemo(
    () => computeAiOrResumeMetrics(resumeSessions, 'resume'),
    [resumeSessions]
  );

  const liveSummary = liveData?.summary || {
    total: liveList.length,
    completed: liveList.filter((i) => i.status === 'completed').length,
    cancelled: liveList.filter((i) => i.status === 'cancelled').length,
    upcoming: liveList.filter((i) => i.status === 'upcoming' || i.status === 'scheduled').length,
    completionRate: 0,
    cancellationRate: 0,
    averageDurationMinutes: 0,
  };

  const liveReportRecords = useMemo(() => {
    const source = Array.isArray(liveData?.records) ? liveData.records : liveList;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter((rec) =>
      [rec.title, rec.candidateName, rec.interviewerName, rec.interviewType, rec.status]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [liveData, liveList, searchQuery]);

  const filteredAiOrResumeReports = useMemo(() => {
    const source =
      selectedType === 'resume' ? resumeMetrics.completed : aiMetrics.completed;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter((item) =>
      [
        item.technology,
        item.interviewType,
        item.difficulty,
        item.resumeData?.fileName,
        item.resumeData?.parsedProfile?.name,
        item.resumeData?.parsedProfile?.currentRole,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [selectedType, resumeMetrics.completed, aiMetrics.completed, searchQuery]);

  const typeCounts = useMemo(
    () => ({
      ai: aiMetrics.totalCompleted,
      live: liveSummary.total || 0,
      resume: resumeMetrics.totalCompleted,
    }),
    [aiMetrics.totalCompleted, liveSummary.total, resumeMetrics.totalCompleted]
  );

  const handleApplyLiveDateFilter = (e) => {
    e.preventDefault();
    loadAllData(fromDate, toDate);
  };

  const handleResetLiveDateFilter = () => {
    setFromDate('');
    setToDate('');
    loadAllData('', '');
  };

  const activeAiMetrics = selectedType === 'resume' ? resumeMetrics : aiMetrics;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <header className="border-b border-[#E2E8F0] dark:border-darkBorder pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-1">
              <BarChart3 className="w-3.5 h-3.5" />
              Interview Management & Insights
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Interview Reports
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              View performance analytics, skill assessments, and individual evaluation reports by interview type.
            </p>
          </div>

          {selectedType === 'live' ? (
            <form onSubmit={handleApplyLiveDateFilter} className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="From date"
                className="hv-input !w-auto px-3 py-1.5 text-xs"
              />
              <span className="text-xs text-[#64748B]">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                aria-label="To date"
                className="hv-input !w-auto px-3 py-1.5 text-xs"
              />
              <button type="submit" className="hv-btn-primary px-3.5 py-1.5 text-xs cursor-pointer">
                Apply Range
              </button>
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={handleResetLiveDateFilter}
                  className="hv-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </form>
          ) : (
            <button
              type="button"
              onClick={() => loadAllData(fromDate, toDate)}
              className="hv-btn-secondary px-3 py-2 text-xs self-start lg:self-auto cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          )}
        </header>

        {/* Consistent Interview-Type Selector */}
        <InterviewTypeSelector
          selectedType={selectedType}
          onChange={handleTypeChange}
          counts={typeCounts}
        />

        {error && (
          <div className="p-4 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/10 text-[#DC2626] dark:text-red-400 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={() => loadAllData(fromDate, toDate)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#DC2626]/30 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-24 rounded-xl bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="h-64 rounded-xl bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder" />
              <div className="h-64 rounded-xl bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder" />
            </div>
          </div>
        ) : selectedType === 'live' ? (
          /* ================= LIVE INTERVIEW REPORTS & ANALYTICS ================= */
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total 1:1', value: liveSummary.total, icon: Layers, tone: 'text-[#F97316] bg-orange-50 dark:bg-orange-500/10' },
                { label: 'Completed', value: liveSummary.completed, icon: CheckCircle2, tone: 'text-[#16A34A] bg-green-50 dark:bg-green-500/10' },
                { label: 'Cancelled', value: liveSummary.cancelled, icon: XCircle, tone: 'text-[#DC2626] bg-red-50 dark:bg-red-500/10' },
                { label: 'Upcoming', value: liveSummary.upcoming, icon: Calendar, tone: 'text-[#2563EB] bg-blue-50 dark:bg-blue-500/10' },
                { label: 'Completion Rate', value: `${liveSummary.completionRate}%`, icon: Percent, tone: 'text-[#16A34A] bg-green-50 dark:bg-green-500/10' },
                { label: 'Cancellation Rate', value: `${liveSummary.cancellationRate}%`, icon: Percent, tone: 'text-[#D97706] bg-amber-50 dark:bg-amber-500/10' },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="hv-card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 truncate">
                        {card.label}
                      </span>
                      <span className={`p-1.5 rounded-lg ${card.tone}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold text-[#0F172A] dark:text-white tabular-nums">
                      {card.value}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 hv-card p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#2563EB]" />
                    Live Interview Volume Over Time
                  </h2>
                  <span className="text-xs text-[#64748B] dark:text-slate-400">
                    Avg Duration: {liveSummary.averageDurationMinutes || 0} mins
                  </span>
                </div>

                {!liveData?.trends || liveData.trends.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-xs text-[#64748B] dark:text-slate-400">
                    No Live interview trend data available for the selected range.
                  </div>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={liveData.trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                        <Area type="monotone" dataKey="total" stroke="#2563EB" fill="#2563EB" fillOpacity={0.14} name="Total" />
                        <Area type="monotone" dataKey="completed" stroke="#16A34A" fill="#16A34A" fillOpacity={0.14} name="Completed" />
                        <Area type="monotone" dataKey="cancelled" stroke="#DC2626" fill="#DC2626" fillOpacity={0.1} name="Cancelled" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 hv-card p-5 sm:p-6">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white mb-4 flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#F97316]" />
                  Breakdown by Meeting Category
                </h2>

                {!liveData?.typeBreakdown || liveData.typeBreakdown.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-xs text-[#64748B] dark:text-slate-400">
                    No category breakdown data available.
                  </div>
                ) : (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={liveData.typeBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                        <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                        <Bar dataKey="count" fill="#F97316" radius={[6, 6, 0, 0]} barSize={30} name="Interviews" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            <div className="hv-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-darkBorder flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Individual Live Interview Reports ({liveReportRecords.length})
                </h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by title or candidate..."
                    className="hv-input pl-8 pr-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {liveReportRecords.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <Video className="w-7 h-7 text-[#64748B]/60 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    No Live interview reports found
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
                    Scheduled or completed one-on-one interviews will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] dark:divide-darkBorder text-xs">
                    <thead className="bg-[#F8FAFC] dark:bg-darkBg/60">
                      <tr>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Interview
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Candidate
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Date
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Status
                        </th>
                        <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-darkBorder">
                      {liveReportRecords.map((rec) => {
                        const id = rec._id || rec.id;
                        return (
                          <tr
                            key={id}
                            className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="px-5 py-3.5 font-medium text-[#0F172A] dark:text-white">
                              {rec.title}
                            </td>
                            <td className="px-5 py-3.5 text-[#64748B] dark:text-slate-300">
                              {rec.candidateName}
                            </td>
                            <td className="px-5 py-3.5 text-[#64748B] dark:text-slate-400">
                              {formatDateShort(rec.scheduledAt)}
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase border ${getLiveStatusBadge(
                                  rec.status
                                )}`}
                              >
                                {rec.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-3">
                                <Link
                                  to={`/live-interview/report/${id}`}
                                  className="inline-flex items-center gap-1 font-semibold text-[#F97316] hover:text-[#EA580C]"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  Open Report
                                </Link>
                                <Link
                                  to={`/live-interview/details/${id}`}
                                  className="inline-flex items-center gap-1 font-medium text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Details
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ================= AI INTERVIEW or RESUME-BASED INTERVIEW REPORTS ================= */
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="hv-card p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    {selectedType === 'resume' ? 'Completed Resume Sessions' : 'Completed AI Sessions'}
                  </p>
                  <p className="text-2xl font-semibold mt-1 text-[#0F172A] dark:text-white tabular-nums">
                    {activeAiMetrics.totalCompleted}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-orange-50 dark:bg-orange-500/10 border border-orange-200/80 dark:border-orange-500/20 flex items-center justify-center text-[#F97316]">
                  {selectedType === 'resume' ? (
                    <FileText className="w-5 h-5" />
                  ) : (
                    <Brain className="w-5 h-5" />
                  )}
                </div>
              </div>

              <div className="hv-card p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Average Score
                  </p>
                  <p className="text-2xl font-semibold mt-1 text-[#0F172A] dark:text-white tabular-nums">
                    {activeAiMetrics.averageScore}%
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-50 dark:bg-green-500/10 border border-green-200/80 dark:border-green-500/20 flex items-center justify-center text-[#16A34A]">
                  <Award className="w-5 h-5" />
                </div>
              </div>

              <div className="hv-card p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Best Score
                  </p>
                  <p className="text-2xl font-semibold mt-1 text-[#0F172A] dark:text-white tabular-nums">
                    {activeAiMetrics.highestScore}%
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/20 flex items-center justify-center text-[#2563EB]">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>

              <div className="hv-card p-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    {selectedType === 'resume' ? 'Skills Assessed' : 'Active Topics'}
                  </p>
                  <p className="text-2xl font-semibold mt-1 text-[#0F172A] dark:text-white tabular-nums">
                    {activeAiMetrics.topicCount}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 flex items-center justify-center text-[#D97706]">
                  <Cpu className="w-5 h-5" />
                </div>
              </div>
            </div>

            {activeAiMetrics.scoreHistory.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="hv-card p-5 sm:p-6">
                  <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#F97316]" />
                    {selectedType === 'resume'
                      ? 'Resume Interview Score Progression'
                      : 'AI Interview Score Trend'}
                  </h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={activeAiMetrics.scoreHistory} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="hvReportOrangeGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#F97316" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                        <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                        <Area
                          type="monotone"
                          dataKey="score"
                          name="Score (%)"
                          stroke="#F97316"
                          strokeWidth={2.5}
                          fill="url(#hvReportOrangeGrad)"
                          dot={{ fill: '#F97316', r: 3.5 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="hv-card p-5 sm:p-6">
                  <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white mb-4 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-[#2563EB]" />
                    {selectedType === 'resume'
                      ? 'Performance by Topic / Skill Area'
                      : 'Proficiency by Technology'}
                  </h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activeAiMetrics.topicScores} barSize={28} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                        <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                        <Bar dataKey="score" name="Avg Score (%)" radius={[5, 5, 0, 0]}>
                          {activeAiMetrics.topicScores.map((entry, idx) => (
                            <Cell key={entry.label || idx} fill={BAR_PALETTE[idx % BAR_PALETTE.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            <div className="hv-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-darkBorder flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  {selectedType === 'resume'
                    ? `Resume-Based Interview Reports (${filteredAiOrResumeReports.length})`
                    : `AI Interview Reports (${filteredAiOrResumeReports.length})`}
                </h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      selectedType === 'resume'
                        ? 'Filter by resume filename or candidate...'
                        : 'Filter by technology or difficulty...'
                    }
                    className="hv-input pl-8 pr-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {filteredAiOrResumeReports.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <HelpCircle className="w-8 h-8 text-[#64748B] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200">
                    {selectedType === 'resume'
                      ? 'No Resume-Based Interview reports yet'
                      : 'No AI Interview reports yet'}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 max-w-xs mx-auto">
                    {selectedType === 'resume'
                      ? 'Upload a resume and complete a Resume-Based AI Interview to generate evaluation reports.'
                      : 'Complete an AI interview session to unlock analytics and detailed scorecards.'}
                  </p>
                  <Link
                    to={selectedType === 'resume' ? '/resume-based-interview' : '/ai-interview'}
                    className="mt-4 inline-flex items-center gap-1.5 hv-btn-primary px-4 py-2 text-xs"
                  >
                    {selectedType === 'resume' ? 'Start Resume Interview' : 'Start AI Interview'}
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-[#E2E8F0] dark:divide-darkBorder">
                    <thead className="bg-[#F8FAFC] dark:bg-darkBg/60">
                      <tr>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          {selectedType === 'resume' ? 'Resume / Role' : 'Track / Technology'}
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Difficulty
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Date
                        </th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Score
                        </th>
                        <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          Report
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-darkBorder">
                      {filteredAiOrResumeReports.map((interview) => {
                        const score = interview.overallFeedback?.score || 0;
                        const label =
                          selectedType === 'resume'
                            ? interview.resumeData?.fileName ||
                              interview.resumeData?.parsedProfile?.currentRole ||
                              'Resume Interview'
                            : interview.interviewType === 'HR'
                            ? 'HR Interview'
                            : interview.technology || 'Technical Interview';

                        return (
                          <tr
                            key={interview._id}
                            className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="px-5 py-3.5 text-xs sm:text-sm font-medium text-[#0F172A] dark:text-white">
                              <div>{label}</div>
                              {selectedType === 'resume' &&
                                interview.resumeData?.parsedProfile?.name && (
                                  <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                                    {interview.resumeData.parsedProfile.name}
                                  </span>
                                )}
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap text-xs text-[#64748B] dark:text-slate-300">
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                                {interview.difficulty}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap text-xs text-[#64748B] dark:text-slate-400">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatDateShort(interview.createdAt)}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap text-xs">
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border tabular-nums ${getScoreBadgeClass(
                                  score
                                )}`}
                              >
                                {score}%
                              </span>
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap text-right text-xs">
                              <Link
                                to={`/history/${interview._id}`}
                                state={{ from: 'reports', interviewType: selectedType }}
                                className="inline-flex items-center gap-1 font-semibold text-[#F97316] hover:text-[#EA580C]"
                              >
                                Open Report
                                <ChevronRight className="w-3.5 h-3.5" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewReports;
