import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Brain,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  FileText,
  Film,
  FolderKanban,
  History,
  Layers,
  Lock,
  MessageSquareText,
  Mic,
  Play,
  ShieldCheck,
  Sparkles,
  User,
  Video,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PRODUCT_FEATURES = [
  {
    id: 'ai-interviews',
    title: 'AI Interviews',
    badge: 'Automated',
    icon: Brain,
    accent: 'text-[#F97316] bg-orange-50 dark:bg-orange-500/10 border-orange-200/80 dark:border-orange-500/20',
    description:
      'Run technical and HR interviews powered by adaptive follow-ups, voice interaction, and an integrated live code editor.',
    highlights: ['Technical & HR interview tracks', 'Speech-to-text & AI voice delivery', 'Built-in coding assessment mode'],
    to: '/ai-interview',
    cta: 'Explore AI Interviews',
  },
  {
    id: 'resume-interviews',
    title: 'Resume-Based Interviews',
    badge: 'Personalized',
    icon: FileText,
    accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-500/10 border-blue-200/80 dark:border-blue-500/20',
    description:
      'Upload a candidate PDF or DOCX resume to extract skills, roles, and projects—then conduct a tailored, conversational interview.',
    highlights: ['Structured PDF & DOCX parsing', 'Project & role-specific questioning', 'Time-paced 30 or 45-min sessions'],
    to: '/resume-based-interview',
    cta: 'Open Resume Interview',
  },
  {
    id: 'live-interviews',
    title: 'Live One-on-One Rooms',
    badge: 'WebRTC Video',
    icon: Video,
    accent: 'text-[#16A34A] bg-green-50 dark:bg-green-500/10 border-green-200/80 dark:border-green-500/20',
    description:
      'Host real-time candidate interviews with pre-join camera checks, waiting rooms, screen sharing, and in-meeting chat.',
    highlights: ['Pre-join device & audio testing', 'Waiting room & host admission controls', 'Screen sharing & real-time chat'],
    to: '/live-interview',
    cta: 'Go to Live Rooms',
  },
  {
    id: 'scheduling',
    title: 'Interview Scheduling',
    badge: 'Invitations',
    icon: CalendarPlus,
    accent: 'text-[#D97706] bg-amber-50 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-500/20',
    description:
      'Coordinate multi-participant panels with timezone support, cryptographic meeting links, email invites, and calendar files.',
    highlights: ['Automated SMTP email delivery', 'Google Calendar & .ICS downloads', 'Reschedule & cancellation notices'],
    to: '/live-interview/schedule',
    cta: 'Schedule an Interview',
  },
  {
    id: 'management',
    title: 'Candidate & Session Records',
    badge: 'Workflows',
    icon: FolderKanban,
    accent: 'text-[#F97316] bg-orange-50 dark:bg-orange-500/10 border-orange-200/80 dark:border-orange-500/20',
    description:
      'Organize completed, cancelled, and recorded interviews across your hiring workflow from one centralized management hub.',
    highlights: ['Filterable candidate history logs', 'Chunked cloud video recordings', 'Role-aware access & permissions'],
    to: '/live-interview/management',
    cta: 'Open Management Hub',
  },
  {
    id: 'analytics',
    title: 'Interview Reports',
    badge: 'Evaluation',
    icon: BarChart3,
    accent: 'text-[#2563EB] bg-blue-50 dark:bg-blue-500/10 border-blue-200/80 dark:border-blue-500/20',
    description:
      'Review type-specific analytics, skill assessments, question feedback, transcripts, and printable evaluation reports.',
    highlights: ['Skill & rubric score breakdown', 'Question-level improvement notes', 'Transcript search & PDF export'],
    to: '/reports',
    cta: 'Open Interview Reports',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Select Format or Resume',
    desc: 'Pick a technical or HR AI track, upload a resume for personalized questioning, or set up a live one-on-one panel.',
    to: '/resume-based-interview',
    linkLabel: 'Upload Resume',
    icon: FileText,
    color: 'text-[#F97316] bg-orange-50 dark:bg-orange-500/10 border-orange-200/80 dark:border-orange-500/20',
  },
  {
    step: '02',
    title: 'Configure & Send Invites',
    desc: 'Define session duration, difficulty, or participant access controls—and deliver secure meeting links automatically.',
    to: '/live-interview/schedule',
    linkLabel: 'Configure Schedule',
    icon: CalendarPlus,
    color: 'text-[#2563EB] bg-blue-50 dark:bg-blue-500/10 border-blue-200/80 dark:border-blue-500/20',
  },
  {
    step: '03',
    title: 'Conduct the Interview',
    desc: 'Engage through adaptive AI conversation, voice or code responses, or crystal-clear WebRTC video with recording.',
    to: '/ai-interview',
    linkLabel: 'Launch Session',
    icon: Mic,
    color: 'text-[#16A34A] bg-green-50 dark:bg-green-500/10 border-green-200/80 dark:border-green-500/20',
  },
  {
    step: '04',
    title: 'Evaluate & Decide',
    desc: 'Inspect structured rubric feedback, question transcripts, and completion insights inside Interview Reports.',
    to: '/reports',
    linkLabel: 'Open Reports',
    icon: BarChart3,
    color: 'text-[#D97706] bg-amber-50 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-500/20',
  },
];

const AI_STAGES = [
  { stage: 'Stage 1', title: 'Introduction & Context', desc: 'Warm greeting and role overview before technical probing.' },
  { stage: 'Stage 2', title: 'Core Stack Exploration', desc: 'Progressive checks anchored to stated skills and tools.' },
  { stage: 'Stage 3', title: 'Project & Architecture Deep Dive', desc: 'Targeted follow-ups on real engineering decisions.' },
  { stage: 'Stage 4', title: 'Situational & Real-World Scenarios', desc: 'Debugging, ownership, and workplace collaboration assessment.' },
];

const PLATFORM_BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Consistent Rubric Evaluation',
    desc: 'Standardize technical, communication, and problem-solving assessments across every interview format.',
    tone: 'text-[#16A34A] bg-green-50 dark:bg-green-500/10',
  },
  {
    icon: Lock,
    title: 'Secure Tokenized Access',
    desc: 'Protect candidate rooms with signed invite tokens, configurable waiting rooms, and host admission controls.',
    tone: 'text-[#2563EB] bg-blue-50 dark:bg-blue-500/10',
  },
  {
    icon: Zap,
    title: 'Automated Logistics & Reminders',
    desc: 'Generate meeting links, send formatted HTML email invitations, and attach calendar events in one step.',
    tone: 'text-[#F97316] bg-orange-50 dark:bg-orange-500/10',
  },
  {
    icon: Film,
    title: 'Recordings & Searchable Transcripts',
    desc: 'Capture live interview recordings reliably with background chunk uploads and review timestamped transcripts.',
    tone: 'text-[#D97706] bg-amber-50 dark:bg-amber-500/10',
  },
];

const QUICK_ACCESS_LINKS = [
  { label: 'AI Interview Setup', to: '/ai-interview', icon: Brain, color: 'text-[#F97316]' },
  { label: 'Resume Upload & Analysis', to: '/resume-based-interview', icon: FileText, color: 'text-[#2563EB]' },
  { label: 'One-on-One Rooms', to: '/live-interview', icon: Video, color: 'text-[#16A34A]' },
  { label: 'Schedule 1:1 Meeting', to: '/live-interview/schedule', icon: CalendarPlus, color: 'text-[#D97706]' },
  { label: 'Interview History', to: '/live-interview/history', icon: History, color: 'text-[#0F172A] dark:text-slate-200' },
  { label: 'Interview Recordings', to: '/live-interview/recordings', icon: Film, color: 'text-[#F97316]' },
  { label: 'Interview Reports', to: '/reports', icon: BarChart3, color: 'text-[#2563EB]' },
  { label: '1:1 Live Reports', to: '/reports?type=live', icon: Layers, color: 'text-[#16A34A]' },
];

const GETTING_STARTED_ITEMS = [
  {
    title: 'Run an AI Practice or Screening Session',
    subtitle: 'Choose a role technology, difficulty, and voice or code mode.',
    to: '/ai-interview',
    cta: 'Start AI',
  },
  {
    title: 'Test Personalized Resume Questioning',
    subtitle: 'Upload a PDF or DOCX resume to see tailored interview stages.',
    to: '/resume-based-interview',
    cta: 'Upload',
  },
  {
    title: 'Schedule Your First Live One-on-One',
    subtitle: 'Create a meeting link, invite participants, and download an .ics file.',
    to: '/live-interview/schedule',
    cta: 'Schedule',
  },
  {
    title: 'Personalize Profile & Preferences',
    subtitle: 'Verify your account details and workspace preferences.',
    to: '/profile',
    cta: 'Profile',
  },
];

const Main = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const scrollToFeatures = () => {
    const target = document.getElementById('features-showcase');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg text-[#0F172A] dark:text-slate-100">
      {/* 1. Hero Section */}
      <section className="border-b border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-500/10 border border-orange-200/80 dark:border-orange-500/20 text-xs font-semibold text-[#F97316] dark:text-orange-400">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
                {user?.username
                  ? `Welcome back, ${user.username}`
                  : 'Welcome to HireView Workspace'}
              </div>

              <div className="space-y-3.5">
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight leading-[1.15] text-[#0F172A] dark:text-white">
                  Intelligent interviews, built for modern hiring teams.
                </h1>
                <p className="text-sm sm:text-base leading-relaxed text-[#64748B] dark:text-slate-400 max-w-xl">
                  HireView unifies adaptive AI interviews, resume-aware questioning, live one-on-one video rooms, and structured evaluation reports in a single enterprise platform.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/ai-interview')}
                  className="hv-btn-primary px-5 py-2.5 text-sm cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Start an Interview
                </button>
                <button
                  type="button"
                  onClick={scrollToFeatures}
                  className="hv-btn-secondary px-5 py-2.5 text-sm cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#F97316]" />
                  Explore Features
                </button>
                <Link
                  to="/live-interview/schedule"
                  className="inline-flex items-center gap-1.5 px-2 py-2 text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                >
                  Schedule 1:1
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] dark:border-darkBorder grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                    <Brain className="w-3.5 h-3.5 text-[#F97316]" />
                    AI Interviews
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                    Voice, text & code
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
                    Resume AI
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                    Tailored deep dives
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-[#16A34A]" />
                    Live 1:1 Rooms
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">
                    WebRTC & recordings
                  </p>
                </div>
              </div>
            </div>

            {/* Hero Product Visual Composition */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg p-4 sm:p-5 shadow-xs space-y-3.5">
                {/* Visual Top Window Chrome */}
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-darkBorder">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                    <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                      HireView Interview Suite
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-green-50 dark:bg-green-500/10 text-[#16A34A] dark:text-green-400 border border-green-200 dark:border-green-500/25">
                    End-to-End Flow
                  </span>
                </div>

                {/* Schematic Layer 1: Resume & Role Input */}
                <div className="rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/20 text-[#2563EB] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                        Candidate Profile & Track Context
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                        PDF / DOCX resume extraction or curated tech stack
                      </p>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder text-[#64748B]">
                      Skills
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder text-[#64748B]">
                      Projects
                    </span>
                  </div>
                </div>

                {/* Schematic Layer 2: Multi-Modal Session */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-white">
                        <Brain className="w-3.5 h-3.5 text-[#F97316]" />
                        Conversational AI
                      </span>
                      <Mic className="w-3.5 h-3.5 text-[#64748B]" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 rounded-full bg-orange-100 dark:bg-orange-500/20 w-full overflow-hidden">
                        <div className="h-full w-3/4 bg-[#F97316] rounded-full" />
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                        Progressive intro → technical → scenario flow
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-white">
                        <Video className="w-3.5 h-3.5 text-[#16A34A]" />
                        Live 1:1 Studio
                      </span>
                      <Code2 className="w-3.5 h-3.5 text-[#64748B]" />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-green-50 dark:bg-green-500/10 text-[#16A34A] border border-green-200 dark:border-green-500/25">
                        Waiting Room
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 dark:bg-blue-500/10 text-[#2563EB] border border-blue-200 dark:border-blue-500/25">
                        Screen Share
                      </span>
                    </div>
                  </div>
                </div>

                {/* Schematic Layer 3: Structured Output */}
                <div className="rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-500/10 text-[#F97316] flex items-center justify-center shrink-0">
                      <MessageSquareText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                        Structured Evaluation & Recordings
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                        Skill rubrics, transcripts, and exportable PDF reports
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/reports"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                  >
                    Open Reports
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Product Features Showcase */}
      <section
        id="features-showcase"
        aria-label="Product Features"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
              Platform Capabilities
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Complete interview infrastructure in one workspace
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 max-w-md">
            Navigate directly to any module to configure sessions, invite participants, or inspect detailed evaluation reports.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PRODUCT_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.id}
                className="group hv-card p-6 flex flex-col justify-between hover:border-[#F97316]/50 dark:hover:border-orange-500/40 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${feature.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder text-[#64748B] dark:text-slate-400">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-[#64748B] dark:text-slate-400">
                    {feature.description}
                  </p>

                  <ul className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-darkBorder space-y-2">
                    {feature.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-xs text-[#0F172A] dark:text-slate-300"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E2E8F0] dark:border-darkBorder">
                  <Link
                    to={feature.to}
                    className="inline-flex items-center justify-between w-full text-xs font-semibold text-[#F97316] dark:text-orange-400 hover:text-[#EA580C]"
                  >
                    <span>{feature.cta}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. How HireView Works */}
      <section
        aria-label="How HireView Works"
        className="border-y border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              How HireView Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
              From candidate setup to final scorecard in four steps
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              Every interview track follows a predictable, structured workflow designed for clarity and speed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg/70 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center ${item.color}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="font-mono text-xs font-bold text-[#64748B] dark:text-slate-500">
                        {item.step}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                      {item.desc}
                    </p>
                  </div>

                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline"
                  >
                    {item.linkLabel}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. AI-Powered Recruitment & Why Choose HireView */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* AI-Powered Recruitment Stages */}
          <div className="lg:col-span-6 hv-card p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                <Sparkles className="w-3.5 h-3.5" />
                AI-Powered Recruitment
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
                Structured, human-like interview progression
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                Instead of firing disconnected questions, HireView guides candidates through four natural interview stages tailored to their resume and responses.
              </p>
            </div>

            <div className="space-y-2.5">
              {AI_STAGES.map((stage) => (
                <div
                  key={stage.stage}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg/60 flex items-start gap-3"
                >
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-orange-50 dark:bg-orange-500/10 text-[#F97316] border border-orange-200/80 dark:border-orange-500/20 shrink-0 mt-0.5">
                    {stage.stage}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-white">
                      {stage.title}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      {stage.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link to="/resume-based-interview" className="hv-btn-primary px-4 py-2 text-xs">
                Try Resume-Based AI
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/ai-interview" className="hv-btn-secondary px-4 py-2 text-xs">
                Configure Tech / HR Track
              </Link>
            </div>
          </div>

          {/* Why Choose HireView */}
          <div className="lg:col-span-6 hv-card p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
                Why Choose HireView
              </p>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
                Built for reliability, transparency, and speed
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                Every workflow—from calendar delivery to WebRTC media controls and post-interview scorecards—is engineered for production hiring teams.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {PLATFORM_BENEFITS.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.title}
                    className="p-4 rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg/60 space-y-2.5"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${benefit.tone}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-white">
                      {benefit.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                      {benefit.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#E2E8F0] dark:border-darkBorder flex items-center justify-between text-xs">
              <span className="text-[#64748B] dark:text-slate-400">
                Manage records, recordings & 1:1 trends
              </span>
              <Link
                to="/live-interview/management"
                className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                Open Interview Management
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Getting Started & Quick Access */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Getting Started */}
          <div className="lg:col-span-5 hv-card p-6 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                Getting Started
              </p>
              <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white mt-1">
                Recommended first actions
              </h2>
            </div>

            <div className="divide-y divide-[#E2E8F0] dark:divide-darkBorder">
              {GETTING_STARTED_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                  <Link
                    to={item.to}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg text-[#0F172A] dark:text-slate-200 hover:border-[#F97316]/60 hover:text-[#F97316] transition-colors shrink-0"
                  >
                    {item.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Access Modules */}
          <div className="lg:col-span-7 hv-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  Quick Access
                </p>
                <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white mt-1">
                  Jump directly to any HireView module
                </h2>
              </div>
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#F97316] transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                Account
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_ACCESS_LINKS.map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <Link
                    key={shortcut.to}
                    to={shortcut.to}
                    className="group p-3.5 rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg/60 hover:bg-white dark:hover:bg-darkCard hover:border-[#F97316]/50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-white dark:bg-darkCard border border-[#E2E8F0] dark:border-darkBorder flex items-center justify-center shrink-0">
                        <Icon className={`w-4 h-4 ${shortcut.color}`} />
                      </span>
                      <span className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-slate-200 truncate">
                        {shortcut.label}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#64748B] group-hover:text-[#F97316] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Workspace Footer */}
      <footer className="border-t border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#F97316] text-white flex items-center justify-center text-[11px] font-bold">
                HV
              </span>
              <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
                HireView
              </span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              AI-powered interviews, live video conferencing, and structured candidate evaluation.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#64748B] dark:text-slate-400"
          >
            <Link to="/ai-interview" className="hover:text-[#F97316] transition-colors">
              AI Interviews
            </Link>
            <Link to="/resume-based-interview" className="hover:text-[#F97316] transition-colors">
              Resume Interview
            </Link>
            <Link to="/live-interview" className="hover:text-[#F97316] transition-colors">
              One-on-One
            </Link>
            <Link to="/live-interview/management" className="hover:text-[#F97316] transition-colors">
              Management
            </Link>
            <Link to="/reports" className="hover:text-[#F97316] transition-colors">
              Interview Reports
            </Link>
            <Link to="/profile" className="hover:text-[#F97316] transition-colors">
              Profile
            </Link>
          </nav>

          <p className="text-[11px] text-[#64748B] dark:text-slate-500">
            © {new Date().getFullYear()} HireView Platform
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Main;
