import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Brain,
  Award,
  BookOpen,
  Calendar,
  ChevronRight,
  TrendingUp,
  Cpu,
  HelpCircle,
  FileText,
  AlertTriangle,
  Play,
  History,
  Timer,
  UserCircle,
  Volume2,
  Shuffle
} from 'lucide-react';
import { ttsService } from '../services/ttsService';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie
} from 'recharts';

const TECHNOLOGIES = [
  { id: 'React', name: 'React.js', color: 'from-cyan-500 to-blue-500', desc: 'Hooks, Virtual DOM, RSCs, Lifecycle' },
  { id: 'Node.js', name: 'Node.js', color: 'from-green-500 to-emerald-600', desc: 'Event Loop, EventEmitters, Streams, Libuv' },
  { id: 'JavaScript', name: 'JavaScript', color: 'from-yellow-400 to-amber-500', desc: 'Closures, Prototypes, Event Loop, ES6+' },
  { id: 'HTML', name: 'HTML', color: 'from-orange-500 to-amber-500', desc: 'Semantic HTML5, DOM, Forms, Accessibility, SEO' },
  { id: 'CSS', name: 'CSS', color: 'from-blue-500 to-indigo-500', desc: 'Flexbox, Grid, Responsive Design, Animations, CSS3' },
  { id: 'Python', name: 'Python', color: 'from-blue-600 to-indigo-500', desc: 'Decorators, OOP, Data Structures, Flask' },
  { id: 'Java', name: 'Java', color: 'from-red-500 to-orange-500', desc: 'Multithreading, JVM, OOP, Spring Boot' },
  { id: 'SQL', name: 'SQL Database', color: 'from-purple-500 to-pink-500', desc: 'Joins, Indexes, Query Optimizations, ACID' },
  { id: 'DevOps', name: 'DevOps', color: 'from-teal-500 to-cyan-500', desc: 'CI/CD, Docker, Kubernetes, AWS Cloud' }
];

const DIFFICULTIES = [
  { id: 'Beginner', label: 'Beginner', level: 'Lvl 1', desc: 'Core syntax, fundamental mechanics & basic operations' },
  { id: 'Intermediate', label: 'Intermediate', level: 'Lvl 2', desc: 'Standard usage patterns, frameworks & system features' },
  { id: 'Advanced', label: 'Advanced', level: 'Lvl 3', desc: 'Internal architectures, performance tuning & edge cases' }
];

const AIInterview = () => {
  const { apiUrl, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Selected config for starting new interview
  const [interviewType, setInterviewType] = useState('Technical');
  const [selectedTech, setSelectedTech] = useState('React');
  const [selectedDiff, setSelectedDiff] = useState('Intermediate');
  const [experience, setExperience] = useState(2);
  const [startLoading, setStartLoading] = useState(false);
  const [duration, setDuration] = useState(1.0);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');

  // Interviewer Config State
  const [voices, setVoices] = useState([]);
  const [interviewerConfig, setInterviewerConfig] = useState({
    avatar: 'professional_male',
    voiceURI: '',
    region: 'Default',
    style: 'Professional',
    speed: 1.0
  });

  // Load Voices
  useEffect(() => {
    const loadVoices = () => {
      if (window.speechSynthesis) {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
        if (availableVoices.length > 0 && !interviewerConfig.voiceURI) {
          // Default to first english voice or just first voice
          const defaultVoice = availableVoices.find(v => v.lang.includes('en')) || availableVoices[0];
          setInterviewerConfig(prev => ({ ...prev, voiceURI: defaultVoice.voiceURI, region: defaultVoice.lang }));
        }
      }
    };
    loadVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Dashboard Stats & History
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');



  

  const handleStartInterview = async () => {
    if (isScheduled && !scheduledAt) {
      toast.error('Please specify a date and time for the scheduled interview.');
      return;
    }

    if (isScheduled && new Date(scheduledAt) <= new Date()) {
      toast.error('Please select a date and time in the future.');
      return;
    }

    setStartLoading(true);
    try {
      const res = await axios.post(`${apiUrl}/interviews/start`, {
        interviewType: interviewType,
        technology: interviewType === 'Technical' ? selectedTech : undefined,
        difficulty: selectedDiff,
        experience: experience,
        duration: duration,
        isScheduled: isScheduled,
        scheduledAt: isScheduled ? scheduledAt : undefined,
        interviewerConfig: interviewerConfig
      });

      if (isScheduled) {
        toast.success('Interview scheduled successfully! Confirmation email has been sent.');
        setIsScheduled(false);
        setScheduledAt('');
        setDuration(1.0);
        // Refresh history to show scheduled interview
        fetchDashboardData();
      } else {
        const { interviewId } = res.data;
        navigate(`/live-interview/${interviewId}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start/schedule interview session');
    } finally {
      setStartLoading(false);
    }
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

  // Formatting difficulty distribution for Pie Chart
  

  const currentUserId = user?.id || user?._id;

  const upcomingSessions = history.filter((i) => {
    const isStatusMatch = i.status === 'scheduled' || i.status === 'started';
    if (!isStatusMatch) return false;
    if (!currentUserId || !i.userId) return isStatusMatch;
    const itemUserId = typeof i.userId === 'object' ? (i.userId._id || i.userId.id) : i.userId;
    return String(itemUserId) === String(currentUserId);
  });

 

  const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b'];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 bg-[#F8FAFC] dark:bg-darkBg min-h-[calc(100vh-3.5rem)]">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#E2E8F0] dark:border-darkBorder pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
            AI Interview Setup
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Configure a technical or HR AI interview session tailored to your role and difficulty tier.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg flex items-start gap-2.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-[#D97706] dark:text-amber-400 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Start Interview Wizard Section */}
      <div className="hv-card p-6 sm:p-7">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-white mb-5 flex items-center gap-2">
          <Brain className="w-4 h-4 text-[#F97316]" />
          Configure New AI Interview
        </h2>

        {/* Interview Type Selector */}
        <div className="mb-6">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-2.5">
            1. Select Interview Type
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setInterviewType('Technical')}
              className={`p-3.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                interviewType === 'Technical'
                  ? 'border-[#F97316] bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400'
                  : 'border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkBg text-[#0F172A] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
              }`}
            >
              Technical Interview
            </button>
            <button
              type="button"
              onClick={() => setInterviewType('HR')}
              className={`p-3.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                interviewType === 'HR'
                  ? 'border-[#F97316] bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400'
                  : 'border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkBg text-[#0F172A] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
              }`}
            >
              HR Interview
            </button>
          </div>
        </div>

        {/* Tech Grid (Only for Technical) */}
        <div className="space-y-6">
          {interviewType === 'Technical' && (
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-2.5">
                2. Choose Technology Profile
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2.5">
                {TECHNOLOGIES.map((tech) => (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => setSelectedTech(tech.id)}
                    className={`p-2.5 rounded-lg border flex flex-col items-center text-center transition-colors cursor-pointer ${
                      selectedTech === tech.id
                        ? 'border-[#F97316] bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400'
                        : 'border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkBg text-[#0F172A] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="text-xs font-semibold">{tech.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Difficulty Cards */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-2.5">
              {interviewType === 'Technical' ? '3' : '2'}. Select Experience Tier
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setSelectedDiff(diff.id)}
                  className={`p-4 rounded-lg border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                    selectedDiff === diff.id
                      ? 'border-[#F97316] bg-orange-50/70 dark:bg-orange-500/10'
                      : 'border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkBg hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-white">{diff.label}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold ${
                        selectedDiff === diff.id
                          ? 'bg-orange-100 dark:bg-orange-500/20 text-[#F97316] dark:text-orange-400'
                          : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#64748B] dark:text-slate-400 border border-[#E2E8F0] dark:border-slate-700'
                      }`}
                    >
                      {diff.level}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                    {diff.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-5 border-t border-[#E2E8F0] dark:border-darkBorder">
            {/* Experience Input */}
            <div className="md:col-span-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-2">
                {interviewType === 'Technical' ? '4' : '3'}. Candidate Experience (Years)
              </span>
              <div className="flex items-center gap-4 bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder p-4 rounded-lg">
                <div className="flex-grow space-y-1">
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="1"
                    value={experience}
                    onChange={(e) => setExperience(parseInt(e.target.value))}
                    className="w-full accent-[#F97316] cursor-pointer h-2 bg-slate-200 dark:bg-darkBorder rounded-lg appearance-none"
                  />
                  <div className="flex justify-between text-[10px] text-[#64748B] font-medium font-mono">
                    <span>0 (Fresher)</span>
                    <span>10 yrs</span>
                    <span>20+ yrs</span>
                  </div>
                </div>
                <div className="text-center bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder px-4 py-2 rounded-lg shrink-0">
                  <span className="block text-base font-semibold text-[#F97316] font-mono tabular-nums">{experience}</span>
                  <span className="block text-[10px] text-[#64748B] font-semibold uppercase tracking-wider">Years</span>
                </div>
              </div>
            </div>

            {/* Duration Input */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-2">
                {interviewType === 'Technical' ? '5' : '4'}. Interview Duration
              </span>
              <div className="flex items-center gap-4 bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder p-4 rounded-lg">
                <div className="flex-grow space-y-1">
                  <input
                    type="range"
                    min="0.5"
                    max="4.0"
                    step="0.5"
                    value={duration}
                    onChange={(e) => setDuration(parseFloat(e.target.value))}
                    className="w-full accent-[#F97316] cursor-pointer h-2 bg-slate-200 dark:bg-darkBorder rounded-lg appearance-none"
                  />
                  <div className="flex justify-between text-[10px] text-[#64748B] font-medium font-mono">
                    <span>0.5 hr</span>
                    <span>2.0 hr</span>
                    <span>4.0 hr</span>
                  </div>
                </div>
                <div className="text-center bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder px-4 py-2 rounded-lg shrink-0">
                  <span className="block text-base font-semibold text-[#F97316] font-mono tabular-nums">{duration}</span>
                  <span className="block text-[10px] text-[#64748B] font-semibold uppercase tracking-wider">Hours</span>
                </div>
              </div>
            </div>

            {/* Schedule Input */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-2">
                {interviewType === 'Technical' ? '6' : '5'}. Schedule Options
              </span>
              <div className="bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder p-4 rounded-lg space-y-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="schedule-toggle"
                    checked={isScheduled}
                    onChange={(e) => setIsScheduled(e.target.checked)}
                    className="w-4 h-4 accent-[#F97316] rounded border-[#E2E8F0] cursor-pointer"
                  />
                  <label htmlFor="schedule-toggle" className="text-xs font-semibold text-[#0F172A] dark:text-slate-200 cursor-pointer select-none">
                    Schedule for a future date/time
                  </label>
                </div>

                {isScheduled && (
                  <div className="relative">
                    <input
                      type="datetime-local"
                      value={scheduledAt}
                      min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="hv-input px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E2E8F0] dark:border-darkBorder">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 mb-3 flex items-center gap-2">
              <UserCircle className="w-4 h-4 text-[#F97316]" />
              {interviewType === 'Technical' ? '7' : '6'}. Custom AI Interviewer
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder p-4 rounded-lg">

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Avatar</label>
                <select
                  value={interviewerConfig.avatar}
                  onChange={(e) => setInterviewerConfig({ ...interviewerConfig, avatar: e.target.value })}
                  className="hv-input p-2 text-xs"
                >
                  <option value="professional_male">Professional Male</option>
                  <option value="professional_female">Professional Female</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Voice / Accent</label>
                <select
                  value={interviewerConfig.voiceURI}
                  onChange={(e) => {
                    const selectedVoice = voices.find(v => v.voiceURI === e.target.value);
                    setInterviewerConfig({ ...interviewerConfig, voiceURI: e.target.value, region: selectedVoice?.lang || 'Default' });
                  }}
                  className="hv-input p-2 text-xs"
                >
                  {voices.map((v, i) => (
                    <option key={i} value={v.voiceURI}>{v.name} ({v.lang})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Speaking Style</label>
                <select
                  value={interviewerConfig.style}
                  onChange={(e) => setInterviewerConfig({ ...interviewerConfig, style: e.target.value })}
                  className="hv-input p-2 text-xs"
                >
                  <option value="Professional">Professional</option>
                  <option value="Friendly">Friendly</option>
                  <option value="Conversational">Conversational</option>
                  <option value="Strict/Technical">Strict / Technical</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Speaking Speed</label>
                <select
                  value={interviewerConfig.speed}
                  onChange={(e) => setInterviewerConfig({ ...interviewerConfig, speed: parseFloat(e.target.value) })}
                  className="hv-input p-2 text-xs"
                >
                  <option value={0.8}>Slow (0.8x)</option>
                  <option value={1.0}>Normal (1.0x)</option>
                  <option value={1.2}>Fast (1.2x)</option>
                </select>
              </div>

              <div className="md:col-span-2 lg:col-span-4 flex flex-wrap gap-2.5 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    ttsService.speak(`Hello, I will be your ${interviewerConfig.style.toLowerCase()} interviewer today.`, {
                      voiceURI: interviewerConfig.voiceURI,
                      speed: interviewerConfig.speed
                    });
                  }}
                  className="hv-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#F97316]" /> Preview Voice
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (voices.length > 0) {
                      const randomVoice = voices[Math.floor(Math.random() * voices.length)];
                      const styles = ['Professional', 'Friendly', 'Conversational', 'Strict/Technical'];
                      const randomStyle = styles[Math.floor(Math.random() * styles.length)];
                      const avatars = ['professional_male', 'professional_female'];
                      const randomAvatar = avatars[Math.floor(Math.random() * avatars.length)];
                      setInterviewerConfig({
                        avatar: randomAvatar,
                        voiceURI: randomVoice.voiceURI,
                        region: randomVoice.lang,
                        style: randomStyle,
                        speed: 1.0
                      });
                      toast.info(`Randomized: ${randomStyle} ${randomAvatar.split('_')[1]}`);
                    }
                  }}
                  className="hv-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Randomize
                </button>
              </div>

            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[#E2E8F0] dark:border-darkBorder mt-5">
            <button
              type="button"
              onClick={handleStartInterview}
              disabled={startLoading}
              className="hv-btn-primary px-5 py-2.5 text-sm cursor-pointer"
            >
              {startLoading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                <>
                  {isScheduled ? 'Schedule AI Interview' : 'Start AI Interview Session'}
                  {isScheduled ? (
                    <Calendar className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Upcoming & Ongoing Sessions */}
      {upcomingSessions.length > 0 && (
        <div className="hv-card p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#F97316]" />
            Upcoming & Active Sessions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingSessions.map((session) => (
              <div key={session._id} className="p-4 rounded-lg border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg flex flex-col justify-between space-y-3 hover:border-[#F97316]/40 transition-colors">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {session.interviewType === 'HR' ? 'HR Interview' : `${session.technology} Interview`}
                    </h4>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      Difficulty: <span className="font-medium text-[#0F172A] dark:text-slate-200">{session.difficulty}</span>
                    </p>
                  </div>
                  <span className={`text-[11px] px-2 py-0.5 rounded-md font-semibold uppercase tracking-wide border ${
                    session.status === 'started'
                      ? 'text-[#F97316] bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/25'
                      : 'text-[#2563EB] bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25'
                  }`}>
                    {session.status}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-[#64748B] dark:text-slate-400">
                  {session.isScheduled && session.scheduledAt && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        Scheduled: {new Date(session.scheduledAt).toLocaleString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          hour12: true,
                        })}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Timer className="w-3.5 h-3.5" />
                    <span>Duration: {session.duration || 1.0} hours</span>
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-[#E2E8F0] dark:border-darkBorder">
                  <button
                    type="button"
                    onClick={() => navigate(`/interview/${session._id}`)}
                    className="hv-btn-primary px-3.5 py-1.5 text-xs cursor-pointer"
                  >
                    {session.status === 'started' ? 'Resume Interview' : 'Start Session'}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AIInterview;
