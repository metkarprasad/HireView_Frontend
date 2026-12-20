import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  XCircle,
  Layers,
  Percent,
  AlertTriangle,
  RefreshCw,
  Eye,
  FileText,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { getLiveInterviewAnalyticsAPI } from '../../Redux/API\'s/Live-interview';

const InterviewAnalytics = () => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async (from = '', to = '') => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await getLiveInterviewAnalyticsAPI(params);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load interview analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    loadAnalytics(fromDate, toDate);
  };

  const handleReset = () => {
    setFromDate('');
    setToDate('');
    loadAnalytics('', '');
  };

  const summary = data?.summary || {
    total: 0,
    completed: 0,
    cancelled: 0,
    missed: 0,
    upcoming: 0,
    live: 0,
    completionRate: 0,
    cancellationRate: 0,
    averageDurationMinutes: 0,
  };

  const kpiCards = [
    { label: 'Total Interviews', value: summary.total, icon: Layers, tone: 'text-[#F97316] bg-orange-50 dark:bg-orange-500/10' },
    { label: 'Completed', value: summary.completed, icon: CheckCircle2, tone: 'text-[#16A34A] bg-green-50 dark:bg-green-500/10' },
    { label: 'Cancelled', value: summary.cancelled, icon: XCircle, tone: 'text-[#DC2626] bg-red-50 dark:bg-red-500/10' },
    { label: 'Upcoming', value: summary.upcoming, icon: Calendar, tone: 'text-[#2563EB] bg-blue-50 dark:bg-blue-500/10' },
    { label: 'Completion Rate', value: `${summary.completionRate}%`, icon: Percent, tone: 'text-[#16A34A] bg-green-50 dark:bg-green-500/10' },
    { label: 'Cancellation Rate', value: `${summary.cancellationRate}%`, icon: Percent, tone: 'text-[#D97706] bg-amber-50 dark:bg-amber-500/10' },
  ];

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-darkBorder pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              Interview Management
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Analytics & Reports
            </h1>
            <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
              Track completion rates, cancellations, scheduling volume, and detailed one-on-one interview records.
            </p>
          </div>

          <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-2">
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
            <button
              type="submit"
              className="hv-btn-primary px-4 py-1.5 text-xs cursor-pointer"
            >
              Apply Range
            </button>
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border dark:border-darkBorder dark:text-slate-300 border-slate-200 text-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </form>
        </header>

        {error && (
          <div className="p-4 rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-500 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={() => loadAnalytics(fromDate, toDate)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-500/30 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl dark:bg-darkCard bg-white border dark:border-darkBorder border-lightBorder"
              />
            ))}
          </div>
        ) : (
          <>
            {/* KPI Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="p-4 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider dark:text-slate-400 text-slate-500 truncate">
                        {card.label}
                      </span>
                      <span className={`p-1.5 rounded-lg ${card.tone}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="mt-2.5 text-2xl font-bold dark:text-white text-slate-900">
                      {card.value}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 p-6 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold dark:text-white text-slate-900">
                    Interview Trends Over Time
                  </h2>
                  <span className="text-xs dark:text-slate-400 text-slate-500">
                    Avg Duration: {summary.averageDurationMinutes} mins
                  </span>
                </div>

                {!data?.trends || data.trends.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-xs dark:text-slate-400 text-slate-500">
                    No interview trend data available for the selected range.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#1E293B',
                            borderRadius: '8px',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Area type="monotone" dataKey="total" stroke="#2563EB" fill="#2563EB" fillOpacity={0.14} name="Total" />
                        <Area type="monotone" dataKey="completed" stroke="#16A34A" fill="#16A34A" fillOpacity={0.14} name="Completed" />
                        <Area type="monotone" dataKey="cancelled" stroke="#DC2626" fill="#DC2626" fillOpacity={0.1} name="Cancelled" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 hv-card p-5 sm:p-6">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white mb-4">
                  Breakdown by Interview Type
                </h2>

                {!data?.typeBreakdown || data.typeBreakdown.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-xs text-[#64748B] dark:text-slate-400">
                    No category breakdown data available.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.typeBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                        <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#1E293B',
                            borderRadius: '8px',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="count" fill="#F97316" radius={[6, 6, 0, 0]} barSize={32} name="Interviews" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Detailed Records Table */}
            <section className="rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b dark:border-darkBorder border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold dark:text-white text-slate-900">
                  Detailed Interview Records ({data?.records?.length || 0})
                </h2>
              </div>

              {!data?.records || data.records.length === 0 ? (
                <div className="p-8 text-center text-xs dark:text-slate-400 text-slate-500">
                  No interview records found in the selected date range.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="dark:bg-darkBg bg-slate-50 border-b dark:border-darkBorder border-slate-200 dark:text-slate-400 text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3">Title</th>
                        <th className="px-5 py-3">Candidate</th>
                        <th className="px-5 py-3">Interviewer</th>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Duration</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-darkBorder divide-slate-100">
                      {data.records.map((rec) => (
                        <tr key={rec._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-5 py-3.5 font-semibold dark:text-white text-slate-900">
                            {rec.title}
                          </td>
                          <td className="px-5 py-3.5 dark:text-slate-300 text-slate-700">
                            {rec.candidateName}
                          </td>
                          <td className="px-5 py-3.5 dark:text-slate-300 text-slate-700">
                            {rec.interviewerName}
                          </td>
                          <td className="px-5 py-3.5 dark:text-slate-400 text-slate-500 whitespace-nowrap">
                            {rec.scheduledAt
                              ? new Date(rec.scheduledAt).toLocaleString('en-US', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })
                              : '--'}
                          </td>
                          <td className="px-5 py-3.5 dark:text-slate-400 text-slate-500">
                            {rec.duration} mins
                          </td>
                          <td className="px-5 py-3.5 capitalize font-semibold dark:text-slate-200 text-slate-800">
                            {rec.status}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Link
                                to={`/live-interview/report/${rec._id || rec.id}`}
                                className="hv-btn-primary px-2.5 py-1 text-xs"
                              >
                                <FileText className="w-3 h-3" />
                                Report
                              </Link>
                              <Link
                                to={`/live-interview/details/${rec._id || rec.id}`}
                                state={{ from: 'history' }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border dark:border-darkBorder border-slate-200 dark:text-slate-200 text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Eye className="w-3 h-3" />
                                Details
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default InterviewAnalytics;
