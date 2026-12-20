import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { ChevronDown, ChevronRight, CheckCircle2, AlertCircle, Layers } from 'lucide-react';
import { getScoreTone } from '../../utils/reportMetrics';

const SkillTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  const tone = getScoreTone(item?.score);

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 shadow-lg text-xs space-y-1">
      <div className="font-semibold text-slate-900 dark:text-white">{item?.name}</div>
      <div className="text-[11px] text-slate-500 dark:text-slate-400">{item?.category}</div>
      <div className="flex items-center justify-between gap-4 pt-1">
        <span className="text-slate-500 dark:text-slate-400">Score</span>
        <span className={`font-semibold tabular-nums ${tone.text}`}>
          {item?.score}/{item?.maxScore || 100} ({tone.label})
        </span>
      </div>
    </div>
  );
};

const SkillAssessmentTab = ({ report }) => {
  const { skills, feedback } = report;
  const [expandedId, setExpandedId] = useState(skills[0]?.id || null);

  if (!skills || skills.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-10 text-center space-y-2">
        <Layers className="w-8 h-8 text-slate-400 mx-auto" />
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Detailed Skill Breakdown Unavailable
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Skill-level scoring appears once structured evaluation rubrics or graded technical/behavioral responses are recorded for this session.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compact Horizontal Score Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Skill & Rubric Comparison
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hover over bars to inspect category performance against the 100-point scale
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={skills}
              layout="vertical"
              margin={{ top: 4, right: 20, bottom: 4, left: 10 }}
              barSize={18}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={150}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<SkillTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
              <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                {skills.map((skill) => (
                  <Cell key={skill.id} fill={getScoreTone(skill.score).hex} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Expandable Skill Assessment Matrix */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard divide-y divide-slate-100 dark:divide-slate-800">
        <div className="px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Competency Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select a skill category to view evaluation rationale and actionable feedback
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {skills.length} assessed
          </span>
        </div>

        {skills.map((skill) => {
          const isOpen = expandedId === skill.id;
          const tone = getScoreTone(skill.score);
          const pct = Math.max(0, Math.min(100, Math.round((skill.score / (skill.maxScore || 100)) * 100)));

          return (
            <div key={skill.id} className="transition-colors">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : skill.id)}
                className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {skill.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {skill.category}
                      {skill.questionCount > 0 ? ` • ${skill.questionCount} prompt${skill.questionCount > 1 ? 's' : ''}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 sm:w-80 shrink-0 pl-7 sm:pl-0">
                  <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                      {skill.score}/{skill.maxScore}
                    </span>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${tone.badge}`}>
                      {tone.label}
                    </span>
                  </div>
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 pl-12 space-y-4 bg-slate-50/50 dark:bg-darkBg/40 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  {skill.explanation && (
                    <div>
                      <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                        Evaluation Rationale
                      </span>
                      <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                        {skill.explanation}
                      </p>
                    </div>
                  )}

                  {(skill.strengths.length > 0 || skill.improvements.length > 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {skill.strengths.length > 0 && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-3.5 space-y-1.5">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Observed Strengths
                          </span>
                          <ul className="space-y-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                            {skill.strengths.map((s, i) => (
                              <li key={i}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {skill.improvements.length > 0 && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-3.5 space-y-1.5">
                          <span className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Areas Requiring Improvement
                          </span>
                          <ul className="space-y-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                            {skill.improvements.map((w, i) => (
                              <li key={i}>• {w}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {feedback.review && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900 dark:text-white">Participant Feedback Review</span>
            <span className="font-semibold tabular-nums text-amber-600 dark:text-amber-400">
              Rating: {feedback.review.rating}/5
            </span>
          </div>
          {feedback.review.feedback && (
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{feedback.review.feedback}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default SkillAssessmentTab;
