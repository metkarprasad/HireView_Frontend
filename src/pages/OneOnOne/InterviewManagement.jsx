import React from 'react';
import { Link } from 'react-router-dom';
import { History, BarChart3, Film, ArrowRight, CalendarPlus } from 'lucide-react';

const MANAGEMENT_SECTIONS = [
  {
    title: 'Interview History',
    description:
      'Review completed, in-progress, cancelled, and missed sessions across AI, Live, and Resume-Based interviews.',
    to: '/live-interview/history',
    icon: History,
    actionLabel: 'Open History',
  },
  {
    title: 'Interview Recordings',
    description:
      'Browse, play, and download authorized video recordings filtered by interview type.',
    to: '/live-interview/recordings',
    icon: Film,
    actionLabel: 'Open Recordings',
  },
  {
    title: 'Interview Reports',
    description:
      'Explore performance analytics, skill assessments, and individual evaluation reports for every interview type.',
    to: '/reports?type=live',
    icon: BarChart3,
    actionLabel: 'Open Reports',
  },
];

const InterviewManagement = () => {
  return (
    <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Interview Management
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Access historical interview logs, session recordings, and evaluation reports with analytics.
            </p>
          </div>

          <Link
            to="/live-interview/schedule"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors self-start sm:self-auto shrink-0"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-[#F97316]" />
            Schedule Interview
          </Link>
        </header>

        <section aria-label="Interview management modules" className="grid grid-cols-1 gap-3">
          {MANAGEMENT_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <Link
                key={section.to}
                to={section.to}
                className="group hv-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#F97316]/50 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-lg border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg flex items-center justify-center text-[#0F172A] dark:text-slate-300 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h2 className="text-sm sm:text-base font-semibold text-[#0F172A] dark:text-white group-hover:text-[#F97316] dark:group-hover:text-orange-400 transition-colors">
                      {section.title}
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed max-w-2xl">
                      {section.description}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F97316] dark:text-orange-400 shrink-0 pl-14 sm:pl-0">
                  {section.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            );
          })}
        </section>
      </div>
    </div>
  );
};

export default InterviewManagement;
