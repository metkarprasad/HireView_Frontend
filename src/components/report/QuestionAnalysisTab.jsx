import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Code2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Lightbulb,
  FileQuestion,
} from 'lucide-react';
import { getScoreTone } from '../../utils/reportMetrics';

const QuestionAnalysisTab = ({ report }) => {
  const questions = useMemo(() => report.questions || [], [report.questions]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filterMode, setFilterMode] = useState('all');

  const filteredQuestions = useMemo(() => {
    if (filterMode === 'attention') {
      return questions.filter((q) => !q.isAnswered || q.percentage < 70);
    }
    if (filterMode === 'strong') {
      return questions.filter((q) => q.isEvaluated && q.percentage >= 80);
    }
    return questions;
  }, [questions, filterMode]);

  const activeQuestion =
    questions[selectedIndex] || filteredQuestions[0] || null;

  if (!questions || questions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-10 text-center space-y-2">
        <FileQuestion className="w-8 h-8 text-slate-400 mx-auto" />
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          No Question Breakdown Available
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {report.kind === 'live'
            ? 'Live one-on-one interviews use conversational flow rather than structured AI question prompts.'
            : 'No prompts or evaluated responses were logged during this interview session.'}
        </p>
      </div>
    );
  }

  const tone = activeQuestion ? getScoreTone(activeQuestion.isEvaluated ? activeQuestion.percentage : null) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Question Navigator */}
      <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard overflow-hidden print:hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Questions ({questions.length})
            </h2>
          </div>

          <div className="flex gap-1 bg-slate-100 dark:bg-darkBg p-1 rounded-lg text-[11px] font-medium">
            {[
              { id: 'all', label: 'All' },
              { id: 'strong', label: 'Strong (80%+)' },
              { id: 'attention', label: 'Review (<70%)' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`flex-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                  filterMode === f.id
                    ? 'bg-white dark:bg-darkCard text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
          {filteredQuestions.length === 0 ? (
            <p className="p-6 text-xs text-center text-slate-500 dark:text-slate-400">
              No questions match this filter.
            </p>
          ) : (
            filteredQuestions.map((q) => {
              const isSelected = activeQuestion?.index === q.index;
              const qTone = getScoreTone(q.isEvaluated ? q.percentage : null);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedIndex(q.index)}
                  className={`w-full p-4 text-left transition-colors flex items-start justify-between gap-3 border-l-2 cursor-pointer ${
                    isSelected
                      ? 'border-l-[#F97316] bg-orange-50/60 dark:bg-orange-500/10'
                      : 'border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        Q{String(q.number).padStart(2, '0')}
                      </span>
                      <span>•</span>
                      <span className="truncate capitalize">{q.topic}</span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                      {q.questionText}
                    </p>
                  </div>

                  <span
                    className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded border shrink-0 ${qTone.badge}`}
                  >
                    {q.isEvaluated ? `${q.percentage}%` : '—'}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Selected Question Inspection Panel */}
      {activeQuestion && (
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard divide-y divide-slate-100 dark:divide-slate-800">
          {/* Question Header & Quick Stepper */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  Question {activeQuestion.number} of {questions.length}
                </span>
                <span className="text-slate-500 dark:text-slate-400 capitalize">
                  {activeQuestion.topic}
                </span>
                {activeQuestion.codingRequired && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                    <Code2 className="w-3 h-3" />
                    Coding
                  </span>
                )}
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                {activeQuestion.questionText}
              </h3>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
              <div className={`px-3 py-1.5 rounded-lg border text-right ${tone.badge}`}>
                <div className="text-sm font-semibold tabular-nums">
                  {activeQuestion.score}/{activeQuestion.maxScore}
                </div>
                <div className="text-[10px] font-medium uppercase tracking-wide">
                  {activeQuestion.percentage}% • {tone.label}
                </div>
              </div>
            </div>
          </div>

          {/* Sub-score Breakdown Bars if present */}
          {activeQuestion.subScores.length > 0 && (
            <div className="px-5 sm:px-6 py-4 bg-slate-50/50 dark:bg-darkBg/40 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {activeQuestion.subScores.map((sub) => {
                const subTone = getScoreTone(sub.value);
                return (
                  <div key={sub.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">{sub.label}</span>
                      <span className={`font-semibold tabular-nums ${subTone.text}`}>{sub.value}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${subTone.bar}`}
                        style={{ width: `${Math.max(0, Math.min(100, sub.value))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Candidate Response + Code Submissions */}
          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Candidate Response
              </h4>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-darkBg/70 p-4 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {activeQuestion.answerText || 'No response was recorded for this question.'}
              </div>
            </div>

            {activeQuestion.codeSubmissions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" />
                  Submitted Code
                </h4>
                {activeQuestion.codeSubmissions.map((sub, i) => (
                  <div key={sub._id || i} className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800/80 text-[11px] font-mono text-slate-600 dark:text-slate-300 flex justify-between">
                      <span>{sub.language}</span>
                      {sub.createdAt && (
                        <span>{new Date(sub.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      )}
                    </div>
                    <pre className="p-4 text-xs font-mono overflow-x-auto bg-slate-950 text-slate-100 leading-relaxed">
                      {sub.code}
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {/* AI / Interviewer Feedback */}
            {activeQuestion.comments && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Evaluator Comments
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeQuestion.comments}
                </p>
              </div>
            )}

            {/* Strengths & Missing Points */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Response Strengths
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeQuestion.strengths.length > 0
                    ? activeQuestion.strengths.join(' ')
                    : 'No specific strengths recorded for this prompt.'}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Missing Points & Gaps
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeQuestion.weakAreas.length > 0
                    ? activeQuestion.weakAreas.join(' ')
                    : 'No critical omissions noted.'}
                </p>
              </div>
            </div>

            {(activeQuestion.improvements || activeQuestion.expectedAnswer) && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-darkBg/40 p-4 space-y-1.5">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-indigo-500" />
                  Improvement Guidance & Reference Solution
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {activeQuestion.improvements || activeQuestion.expectedAnswer}
                </p>
              </div>
            )}
          </div>

          {/* Previous / Next Question Footer */}
          <div className="px-5 sm:px-6 py-3.5 flex items-center justify-between text-xs print:hidden">
            <button
              type="button"
              disabled={selectedIndex <= 0}
              onClick={() => setSelectedIndex((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {selectedIndex + 1} / {questions.length}
            </span>
            <button
              type="button"
              disabled={selectedIndex >= questions.length - 1}
              onClick={() => setSelectedIndex((prev) => Math.min(questions.length - 1, prev + 1))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionAnalysisTab;
