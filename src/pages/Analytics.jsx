import axios from "axios";
// import { Award, BarChart, Brain, Cpu, HelpCircle, LineChart, TrendingUp } from "lucide-react";
import { useEffect,useState } from "react";
import { useNavigate, Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Award,
  Brain,
  Cpu,
  HelpCircle,
  TrendingUp,
  History,
  Calendar,
  ChevronRight
} from "lucide-react";
// import { Bar, CartesianGrid, Cell, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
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
  YAxis
} from "recharts";

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { apiUrl, user } = useAuth();
  
      const toast = useToast();
      const navigate = useNavigate();
    


    useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
console.log("[dahboard data fetch]")
    try {
      setLoading(true);
      const [analyticsRes, historyRes] = await Promise.all([
        axios.get(`${apiUrl}/interviews/analytics/dashboard`),
        axios.get(`${apiUrl}/interviews/history`)
      ]);

      setAnalytics(analyticsRes.data.summary);
      setHistory(historyRes.data.interviews);
      setError('');
    } catch (err) {
      setError('Could not retrieve dashboard metrics. Please check your backend connections.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const pieData = analytics?.difficultyDistribution ? Object.keys(analytics.difficultyDistribution)
    .filter(key => analytics.difficultyDistribution[key] > 0)
    .map(key => ({
      name: key,
      value: analytics.difficultyDistribution[key]
    })) : [];


const currentUserId = user?.id || user?._id;
     const completedSessions = history.filter((i) => {
    const isStatusMatch = i.status === 'completed';
    if (!isStatusMatch) return false;
    if (!currentUserId || !i.userId) return isStatusMatch;
    const itemUserId = typeof i.userId === 'object' ? (i.userId._id || i.userId.id) : i.userId;
    return String(itemUserId) === String(currentUserId);
  });
const getScoreColor = (score) => {
    if (score >= 80) return 'text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (score >= 60) return 'text-amber-500 dark:text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-red-500 dark:text-red-400 bg-red-500/10 border-red-500/20';
  };


  
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse dark:bg-darkBg transition-colors duration-300">
        <div className="h-10 bg-slate-300 dark:bg-slate-800 rounded-lg w-1/3"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-32 bg-slate-300 dark:bg-slate-800 rounded-2xl"></div>
          <div className="h-32 bg-slate-300 dark:bg-slate-800 rounded-2xl"></div>
          <div className="h-32 bg-slate-300 dark:bg-slate-800 rounded-2xl"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-64 bg-slate-300 dark:bg-slate-800 rounded-2xl"></div>
          <div className="h-64 bg-slate-300 dark:bg-slate-800 rounded-2xl"></div>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-10">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Interviews Card */}
        <div className="p-6 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder relative overflow-hidden group">
          <div className="flex justify-between items-center relative z-10">
            <div>
              <p className="text-xs font-semibold dark:text-slate-400 text-slate-500 uppercase tracking-wider">
                Total Attempts
              </p>
              <h3 className="text-4xl font-extrabold mt-2 dark:text-white text-slate-900">
                {analytics?.totalCompleted || 0}
              </h3>
            </div>

            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-500">
              <Brain className="w-6 h-6" />
            </div>
          </div>

          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-transparent translate-x-full group-hover:translate-x-0 transition-transform duration-500"></div>
        </div>

        {/* Average Score Card */}
        <div className="p-6 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder relative overflow-hidden group">
          <div className="flex justify-between items-center relative z-10">
            <div>
              <p className="text-xs font-semibold dark:text-slate-400 text-slate-500 uppercase tracking-wider">
                Avg. Platform Score
              </p>
              <h3 className="text-4xl font-extrabold mt-2 dark:text-white text-slate-900">
                {analytics?.averageScore || 0}%
              </h3>
            </div>

            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-500">
              <Award className="w-6 h-6" />
            </div>
          </div>

          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-transparent translate-x-full group-hover:translate-x-0 transition-transform duration-500"></div>
        </div>

        {/* Tech Proficiency Summary */}
        <div className="p-6 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder relative overflow-hidden group">
          <div className="flex justify-between items-center relative z-10">
            <div>
              <p className="text-xs font-semibold dark:text-slate-400 text-slate-500 uppercase tracking-wider">
                Active Frameworks
              </p>
              <h3 className="text-4xl font-extrabold mt-2 dark:text-white text-slate-900">
                {analytics?.techScores?.length || 0}
              </h3>
            </div>

            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-500">
              <Cpu className="w-6 h-6" />
            </div>
          </div>

          <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent translate-x-full group-hover:translate-x-0 transition-transform duration-500"></div>
        </div>
      </div>

       {analytics?.scoreHistory?.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 ">
          {/* Progress Timeline Chart */}
          <div className="p-6 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder">
            <h3 className="text-lg font-bold dark:text-white text-slate-900 mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              Evaluation History Trend
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.scoreHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f293d" vertical={false} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#131926',
                      borderColor: '#1f293d',
                      borderRadius: '8px',
                      color: '#f8fafc'
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#6366f1"
                    strokeWidth={3}
                    dot={{ fill: '#6366f1', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tech Breakdown Chart */}
          <div className="p-6 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder">
            <h3 className="text-lg font-bold dark:text-white text-slate-900 mb-6 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-500" />
              Proficiency by Technology
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.techScores}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f293d" vertical={false} />
                  <XAxis dataKey="technology" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#131926',
                      borderColor: '#1f293d',
                      borderRadius: '8px',
                      color: '#f8fafc'
                    }}
                  />
                  <Bar dataKey="score" fill="#10b981" radius={[6, 6, 0, 0]}>
                    {analytics.techScores.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#10b981' : '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}


       <div className="p-6 rounded-2xl border dark:border-darkBorder dark:bg-darkCard bg-white border-lightBorder mt-10">
        <h3 className="text-lg font-bold dark:text-white text-slate-900 mb-6 flex items-center gap-2">
          <History className="w-5 h-5 text-indigo-500" />
          Attempt Logs & Analytics Reports
        </h3>

        {completedSessions.length === 0 ? (
          <div className="text-center py-12 border border-dashed dark:border-darkBorder border-slate-200 rounded-xl">
            <HelpCircle className="w-12 h-12 text-slate-400 mx-auto mb-4 animate-bounce" />
            <p className="text-sm font-semibold dark:text-slate-200 text-slate-800">No attempts logged yet</p>
            <p className="text-xs dark:text-slate-400 text-slate-500 mt-1 max-w-xs mx-auto">
              Configure and run an interview session above to generate performance metrics.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y dark:divide-darkBorder divide-slate-100">
              <thead>
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider dark:text-slate-400 text-slate-500">
                    Technology
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider dark:text-slate-400 text-slate-500">
                    Difficulty
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider dark:text-slate-400 text-slate-500">
                    Attempt Date
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider dark:text-slate-400 text-slate-500">
                    AI Score
                  </th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider dark:text-slate-400 text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-darkBorder divide-slate-100">
                {completedSessions.map((interview) => (
                  <tr key={interview._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-all">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold dark:text-white text-slate-900">
                      {interview.interviewType === 'HR' ? (
                        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> HR Interview</span>
                      ) : (
                        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> {interview.technology}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm dark:text-slate-300 text-slate-700">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full dark:bg-slate-800 bg-slate-100 border dark:border-slate-700 border-slate-200">
                        {interview.difficulty}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm dark:text-slate-400 text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(interview.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${getScoreColor(interview.overallFeedback?.score || 0)}`}>
                        {interview.overallFeedback?.score || 0}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <Link
                        to={`/history/${interview._id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-500 hover:text-indigo-400 transition-colors"
                      >
                        Review Report
                        <ChevronRight className="w-4 h-4" />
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
  );
};

export default Analytics;
