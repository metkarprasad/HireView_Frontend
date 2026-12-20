import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  User,
  UserCheck,
  Printer,
  Copy,
  Check,
  Hash,
} from 'lucide-react';
import { getScoreTone, getStatusTone } from '../../utils/reportMetrics';

const ReportHeader = ({ report, onExportPdf }) => {
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(String(report.id));
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard failure quietly
    }
  };

  const formattedDate = report.date
    ? new Date(report.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Not recorded';

  const scoreTone = report.overallScore !== null ? getScoreTone(report.overallScore) : null;

  return (
    <header className="space-y-4">
      <div className="flex items-center justify-end gap-2 print:hidden">
        <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedId ? 'Copied ID' : 'Copy ID'}
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="hv-btn-primary px-3.5 py-1.5 text-xs cursor-pointer"
          >
          <Printer className="w-3.5 h-3.5" />
          Export PDF
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide border ${getStatusTone(
                  report.status
                )}`}
              >
                {report.status}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700/80">
                {report.interviewTypeLabel}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <Hash className="w-3 h-3" />
                {String(report.id).slice(-8)}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white truncate">
              {report.title}
            </h1>
          </div>

          {scoreTone && (
            <div className="flex items-center gap-3 self-start lg:self-auto px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-darkBg/60 shrink-0">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Overall Score
                </p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className={`text-2xl font-semibold tabular-nums ${scoreTone.text}`}>
                    {report.overallScore}%
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded border ${scoreTone.badge}`}
                  >
                    {scoreTone.label}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
              <User className="w-3.5 h-3.5 shrink-0" />
              Candidate
            </dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100 truncate">
              {report.candidate?.name || 'Candidate'}
            </dd>
            {report.candidate?.email && (
              <dd className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {report.candidate.email}
              </dd>
            )}
          </div>

          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              Interviewer
            </dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100 truncate">
              {report.interviewer?.name || 'HireView'}
            </dd>
            {report.interviewer?.email && (
              <dd className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {report.interviewer.email}
              </dd>
            )}
          </div>

          <div>
            <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              Date
            </dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
              {formattedDate}
            </dd>
          </div>

          <div>
            <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              Duration
            </dt>
            <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
              {report.durationLabel}
            </dd>
          </div>
        </dl>
      </div>
    </header>
  );
};

export default ReportHeader;
