import React from 'react';
import { Search, Calendar, UserCheck, Users, ArrowUpDown, RotateCcw } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const LiveInterviewToolbar = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  dateFilter,
  onDateChange,
  interviewerFilter,
  onInterviewerChange,
  candidateFilter,
  onCandidateChange,
  sortOrder,
  onSortOrderChange,
  interviewers = [],
  candidates = [],
  hasActiveFilters,
  onResetFilters,
}) => {
  return (
    <div className="hv-card p-4 sm:p-5 space-y-4">
      {/* Top Row: Search + Status Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, candidate name, email, interviewer, or meeting ID..."
            aria-label="Search live interviews"
            className="hv-input pl-10 pr-4"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {STATUS_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onStatusChange(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F97316] text-white'
                    : 'dark:bg-darkBg dark:text-slate-400 dark:hover:text-slate-200 bg-slate-100 text-[#64748B] hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Row: Date, Interviewer, Candidate, Sort */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t dark:border-darkBorder/70 border-[#E2E8F0]">
        {/* Date Filter */}
        <div className="relative">
          <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => onDateChange(e.target.value)}
            aria-label="Filter by date"
            className="w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-medium outline-none dark:bg-darkBg dark:border-darkBorder dark:text-slate-200 bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] focus:border-[#F97316]"
          />
        </div>

        {/* Interviewer Filter */}
        <div className="relative">
          <UserCheck className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
          <select
            value={interviewerFilter}
            onChange={(e) => onInterviewerChange(e.target.value)}
            aria-label="Filter by interviewer"
            className="w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-medium outline-none dark:bg-darkBg dark:border-darkBorder dark:text-slate-200 bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] focus:border-[#F97316]"
          >
            <option value="all">All Interviewers</option>
            {interviewers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {/* Candidate Filter */}
        <div className="relative">
          <Users className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
          <select
            value={candidateFilter}
            onChange={(e) => onCandidateChange(e.target.value)}
            aria-label="Filter by candidate"
            className="w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-medium outline-none dark:bg-darkBg dark:border-darkBorder dark:text-slate-200 bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] focus:border-[#F97316]"
          >
            <option value="all">All Candidates</option>
            {candidates.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {/* Sort + Reset */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <ArrowUpDown className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
            <select
              value={sortOrder}
              onChange={(e) => onSortOrderChange(e.target.value)}
              aria-label="Sort by upcoming date"
              className="w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-medium outline-none dark:bg-darkBg dark:border-darkBorder dark:text-slate-200 bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] focus:border-[#F97316]"
            >
              <option value="asc">Upcoming: Earliest First</option>
              <option value="desc">Upcoming: Latest First</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              title="Reset filters"
              aria-label="Reset filters"
              className="p-2 rounded-xl border dark:border-darkBorder dark:bg-darkBg dark:text-slate-300 dark:hover:bg-slate-800 bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveInterviewToolbar;
