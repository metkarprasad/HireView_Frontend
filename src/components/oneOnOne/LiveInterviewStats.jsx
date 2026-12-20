import React from 'react';
import { Calendar, Radio, CheckCircle2, XCircle, Layers } from 'lucide-react';

const STAT_ITEMS = [
  {
    key: 'total',
    label: 'Total Scheduled',
    icon: Layers,
    tone: 'bg-orange-500/10 text-[#F97316] dark:text-orange-400',
  },
  {
    key: 'upcoming',
    label: 'Upcoming Interviews',
    icon: Calendar,
    tone: 'bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400',
  },
  {
    key: 'live',
    label: 'Live Interviews',
    icon: Radio,
    tone: 'bg-[#16A34A]/10 text-[#16A34A] dark:text-emerald-400',
  },
  {
    key: 'completed',
    label: 'Completed Interviews',
    icon: CheckCircle2,
    tone: 'bg-slate-500/10 text-[#64748B] dark:text-slate-300',
  },
  {
    key: 'cancelled',
    label: 'Cancelled Interviews',
    icon: XCircle,
    tone: 'bg-[#DC2626]/10 text-[#DC2626] dark:text-red-400',
  },
];

const LiveInterviewStats = ({ counts }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {STAT_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.key}
            className="hv-card p-4 sm:p-5 flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider dark:text-slate-400 text-[#64748B] truncate">
                {item.label}
              </p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight dark:text-white text-[#0F172A]">
                {counts[item.key] ?? 0}
              </p>
            </div>
            <div className={`p-2.5 rounded-lg shrink-0 ${item.tone}`}>
              <Icon className="w-4 h-4" />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LiveInterviewStats;
