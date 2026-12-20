import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Video, History, Film, BarChart3 } from 'lucide-react';

const NAV_GROUPS = [
  {
    groupLabel: 'One-on-One Interviews',
    items: [
      { label: 'Overview', to: '/live-interview', icon: Video },
    ],
  },
  {
    groupLabel: 'Interview Management',
    items: [
      { label: 'Interview History', to: '/live-interview/history', icon: History },
      { label: 'Interview Recordings', to: '/live-interview/recordings', icon: Film },
      { label: 'Interview Reports', to: '/reports?type=live', icon: BarChart3 },
    ],
  },
];

const OneOnOneNav = () => {
  const location = useLocation();

  return (
    <div className="hv-card p-2.5 sm:p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      {NAV_GROUPS.map((group) => (
        <div
          key={group.groupLabel}
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider dark:text-slate-500 text-[#64748B] px-2">
            {group.groupLabel}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#F97316] text-white'
                      : 'dark:bg-darkBg dark:text-slate-300 dark:hover:bg-slate-800 bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100 border dark:border-darkBorder border-[#E2E8F0]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default OneOnOneNav;
