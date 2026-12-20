import React from 'react';
import { Brain, Video, FileText } from 'lucide-react';

const INTERVIEW_TYPE_OPTIONS = [
  {
    id: 'ai',
    label: 'AI Interview',
    shortLabel: 'AI Interview',
    description: 'Technical & HR automated tracks',
    icon: Brain,
  },
  {
    id: 'live',
    label: 'Live Interview',
    shortLabel: 'Live Interview',
    description: 'Scheduled One-on-One video rooms',
    icon: Video,
  },
  {
    id: 'resume',
    label: 'Resume-Based AI Interview',
    shortLabel: 'Resume-Based AI',
    description: 'Personalized resume evaluation',
    icon: FileText,
  },
];

const InterviewTypeSelector = ({
  selectedType = 'ai',
  onChange,
  counts = null,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Interview type filter"
      className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-1.5 rounded-xl border border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard shadow-xs"
    >
      {INTERVIEW_TYPE_OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = selectedType === option.id;
        const count = counts && typeof counts[option.id] === 'number' ? counts[option.id] : null;

        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-left transition-all cursor-pointer border ${
              active
                ? 'bg-orange-50/90 dark:bg-orange-500/15 border-[#F97316]/50 dark:border-orange-500/40 shadow-xs'
                : 'bg-transparent border-transparent hover:bg-[#F8FAFC] dark:hover:bg-darkBg/60'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  active
                    ? 'bg-[#F97316] text-white'
                    : 'bg-[#F8FAFC] dark:bg-darkBg border border-[#E2E8F0] dark:border-darkBorder text-[#64748B] dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xs sm:text-[13px] font-semibold truncate ${
                    active
                      ? 'text-[#0F172A] dark:text-white'
                      : 'text-[#0F172A] dark:text-slate-300'
                  }`}
                >
                  {option.label}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                  {option.description}
                </p>
              </div>
            </div>

            {count !== null && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${
                  active
                    ? 'bg-[#F97316]/15 text-[#F97316] dark:text-orange-300'
                    : 'bg-[#F8FAFC] dark:bg-darkBg text-[#64748B] dark:text-slate-400 border border-[#E2E8F0] dark:border-darkBorder'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default InterviewTypeSelector;
