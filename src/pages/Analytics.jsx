import axios from 'axios';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Award,
  Brain,
  Cpu,
  HelpCircle,
  TrendingUp,
  History,
  Calendar,
  ChevronRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const BAR_PALETTE = ['#F97316', '#2563EB', '#16A34A', '#D97706'];

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { apiUrl, user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, historyRes] = await Promise.all([
        axios.get(`${apiUrl}/interviews/analytics/dashboard`),
        axios.get(`${apiUrl}/interviews/history`),
      ]);

      setAnalytics(analyticsRes.data.summary);
      setHistory(historyRes.data.interviews || []);
      setError('');
    } catch (err) {
      setError('Could not retrieve dashboard metrics. Please check your backend connections.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const currentUserId = user?.id || user?._id;
  const completedSessions = history.filter((i) => {
    const isStatusMatch = i.status === 'completed';
    if (!isStatusMatch) return false;
    if (!currentUserId || !i.userId) return isStatusMatch;
    const itemUserId = typeof i.userId === 'object' ? i.userId._id || i.userId.id : i.userId;
    return String(itemUserId) === String(currentUserId);
  });

  const getScoreColor = (score) => {
    if (score >= 80) {
      return 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/25';
    }
    if (score >= 60) {
      return 'text-[#D97706] dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/25';
    }
    return 'text-[#DC2626] dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25';
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="h-28 bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder rounded-xl" />
          <div className="h-28 bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder rounded-xl" />
          <div className="h-28 bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder rounded-xl" />
          <div className="h-64 bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="pb-5 border-b border-[#E2E8F0] dark:border-darkBorder">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
            AI Performance Analytics
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
            Track evaluation score progression, topic proficiency, and completed interview reports.
          </p>
        </header>

        {error && (
          <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-500/25 bg-red-50 dark:bg-red-500/10 text-[#DC2626] dark:text-red-400 text-xs">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="hv-card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                Total Attempts
              </p>
              <h3 className="text-2xl font-semibold mt-1.5 text-[#0F172A] dark:text-white tabular-nums">
                {analytics?.totalCompleted || 0}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-orange-50 dark:bg-orange-500/10 border border-orange-200/80 dark:border-orange-500/20 flex items-center justify-center text-[#F97316]">
              <Brain className="w-5 h-5" />
            </div>
          </div>

          <div className="hv-card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                Average Score
              </p>
              <h3 className="text-2xl font-semibold mt-1.5 text-[#0F172A] dark:text-white tabular-nums">
                {analytics?.averageScore || 0}%
              </h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-50 dark:bg-green-500/10 border border-green-200/80 dark:border-green-500/20 flex items-center justify-center text-[#16A34A]">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="hv-card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                Active Tracks
              </p>
              <h3 className="text-2xl font-semibold mt-1.5 text-[#0F172A] dark:text-white tabular-nums">
                {analytics?.techScores?.length || 0}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/20 flex items-center justify-center text-[#2563EB]">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
        </div>

        {analytics?.scoreHistory?.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="hv-card p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#F97316]" />
                Evaluation Score Trend
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.scoreHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                    <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} width={32} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#F97316"
                      strokeWidth={2.5}
                      dot={{ fill: '#F97316', strokeWidth: 2, r: 3.5 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="hv-card p-5 sm:p-6">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white mb-4 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#2563EB]" />
                Proficiency by Technology
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.techScores} barSize={28}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                    <XAxis dataKey="technology" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} width={32} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="score" radius={[5, 5, 0, 0]}>
                      {analytics.techScores.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={BAR_PALETTE[index % BAR_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        <div className="hv-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-darkBorder flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-[#F97316]" />
              Attempt Logs & Analytics Reports
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">
              {completedSessions.length} completed
            </span>
          </div>

          {completedSessions.length === 0 ? (
            <div className="text-center py-12 px-4">
              <HelpCircle className="w-8 h-8 text-[#64748B] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-200">
                No attempts logged yet
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 max-w-xs mx-auto">
                Configure and complete an AI interview session to view performance reports.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] dark:divide-darkBorder">
                <thead className="bg-[#F8FAFC] dark:bg-darkBg/60">
                  <tr>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Track / Technology
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Difficulty
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Attempt Date
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Score
                    </th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-darkBorder">
                  {completedSessions.map((interview) => (
                    <tr
                      key={interview._id}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs sm:text-sm font-medium text-[#0F172A] dark:text-white">
                        {interview.interviewType === 'HR'
                          ? 'HR Interview'
                          : interview.technology || 'Resume Interview'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-[#64748B] dark:text-slate-300">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                          {interview.difficulty}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-[#64748B] dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(interview.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border tabular-nums ${getScoreColor(
                            interview.overallFeedback?.score || 0
                          )}`}
                        >
                          {interview.overallFeedback?.score || 0}%
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-right text-xs">
                        <Link
                          to={`/history/${interview._id}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors"
                        >
                          Review Report
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
