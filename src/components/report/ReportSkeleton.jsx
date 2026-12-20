import React from 'react';

const ReportSkeleton = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-pulse">
      <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-80 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-9 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-8 w-28 rounded-lg bg-slate-200 dark:bg-slate-800" />
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 space-y-3">
            <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-16 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard" />
        <div className="h-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard" />
      </div>
    </div>
  );
};

export default ReportSkeleton;
