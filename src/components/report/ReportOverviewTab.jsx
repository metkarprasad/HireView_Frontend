import React from 'react';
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
import {
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Compass,
  Users,
  MessageSquare,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { getScoreTone } from '../../utils/reportMetrics';

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  const tone = getScoreTone(item?.score);

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 shadow-lg text-xs space-y-1">
      <div className="font-semibold text-slate-900 dark:text-white">
        {label} {item?.topic ? `— ${item.topic}` : ''}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-500 dark:text-slate-400">Overall Score</span>
        <span className={`font-semibold tabular-nums ${tone.text}`}>{item?.score}%</span>
      </div>
      {typeof item?.technicalAccuracy === 'number' && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Technical Accuracy</span>
          <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
            {item.technicalAccuracy}%
          </span>
        </div>
      )}
      {typeof item?.correctness === 'number' && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Correctness</span>
          <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">
            {item.correctness}%
          </span>
        </div>
      )}
    </div>
  );
};

const ReportOverviewTab = ({ report, onSelectQuestionTab, onSelectSkillsTab }) => {
  const { metrics, questionChartData, feedback, skills, kind, attendance, instructions, summaryText } = report;

  return (
    <div className="space-y-6">
      {/* Performance Overview KPI Row */}
      <section aria-label="Performance Overview">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric) => {
            const tone = metric.scoreValue !== null ? getScoreTone(metric.scoreValue) : null;
            return (
              <div
                key={metric.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-4 sm:p-5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {metric.label}
                  </span>
                  {tone && (
                    <span className={`w-2 h-2 rounded-full shrink-0 ${tone.bar}`} title={tone.label} />
                  )}
                </div>
                <div className="mt-2.5">
                  <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                    {metric.value}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {metric.sublabel}
                  </p>
                </div>
                {metric.scoreValue !== null && (
                  <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                      style={{ width: `${Math.max(0, Math.min(100, metric.scoreValue))}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Interview Charts & Skill Snapshot */}
      {kind === 'ai' && (questionChartData.length > 0 || skills.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {questionChartData.length > 0 && (
            <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Score by Question
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Question-level evaluation breakdown across the session
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSelectQuestionTab}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#F97316] dark:text-orange-400 hover:underline print:hidden cursor-pointer"
                >
                  Inspect questions
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={questionChartData} barSize={32}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#94a3b8' }}
                      axisLine={false}
                      tickLine={false}
                      width={32}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                      {questionChartData.map((entry, idx) => (
                        <Cell key={idx} fill={getScoreTone(entry.score).hex} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {skills.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Competency Snapshot
                  </h2>
                  <button
                    type="button"
                    onClick={onSelectSkillsTab}
                    className="text-xs font-medium text-[#F97316] dark:text-orange-400 hover:underline print:hidden cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                <div className="space-y-3.5">
                  {skills.slice(0, 5).map((skill) => {
                    const tone = getScoreTone(skill.score);
                    return (
                      <div key={skill.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                            {skill.name}
                          </span>
                          <span className={`font-semibold tabular-nums shrink-0 ${tone.text}`}>
                            {skill.score}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${tone.bar}`}
                            style={{ width: `${Math.max(0, Math.min(100, skill.score))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                Showing top {Math.min(5, skills.length)} of {skills.length} evaluated competencies.
              </p>
            </div>
          )}
        </section>
      )}

      {/* Structured AI / Interviewer Feedback */}
      {kind === 'ai' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard divide-y divide-slate-100 dark:divide-slate-800">
          <div className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Evaluation Summary & Observations
            </h2>
            {feedback.overallSummary && (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {feedback.overallSummary}
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-3">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Key Strengths
                </h3>
                {feedback.strengths.length > 0 ? (
                  <ul className="space-y-2.5">
                    {feedback.strengths.map((item, idx) => (
                      <li key={idx} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No strengths recorded for this session.
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5 mb-3">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Areas for Improvement
                </h3>
                {feedback.weakAreas.length > 0 ? (
                  <ul className="space-y-2.5">
                    {feedback.weakAreas.map((item, idx) => (
                      <li key={idx} className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No improvement areas flagged.
                  </p>
                )}
              </div>
            </div>
          </div>

          {(feedback.studyTopics.length > 0 || feedback.learningPath.length > 0 || feedback.noteContent) && (
            <div className="p-5 sm:p-6 space-y-5">
              {feedback.noteContent && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                    <FileText className="w-3.5 h-3.5" />
                    Session Notes
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {feedback.noteContent}
                  </p>
                </div>
              )}

              {feedback.studyTopics.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    Recommended Focus Areas
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {feedback.studyTopics.map((topic, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {feedback.learningPath.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-3">
                    <Compass className="w-3.5 h-3.5" />
                    Follow-Up Learning Path
                  </h3>
                  <div className="space-y-3 border-l border-slate-200 dark:border-slate-800 pl-4 ml-1">
                    {feedback.learningPath.map((step, idx) => (
                      <div key={idx}>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {idx + 1}. {step.step}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {feedback.resumeEvaluation && (
            <div className="p-5 sm:p-6 space-y-5">
              {feedback.resumeEvaluation.resumeAuthenticity && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Resume Consistency & Authenticity
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {feedback.resumeEvaluation.resumeAuthenticity}
                  </p>
                </div>
              )}

              {feedback.resumeEvaluation.stageAssessments && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                    Stage & Capability Assessment
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      { key: 'basicKnowledge', label: 'Introduction & Fundamentals' },
                      { key: 'intermediateKnowledge', label: 'Intermediate Experience' },
                      { key: 'advancedKnowledge', label: 'Advanced Technical Depth' },
                      { key: 'projectOwnership', label: 'Project Ownership' },
                      { key: 'situationalJudgement', label: 'Situational Judgement' },
                      { key: 'communication', label: 'Communication' },
                    ]
                      .filter((dim) => typeof feedback.resumeEvaluation.stageAssessments[dim.key] === 'number')
                      .map((dim) => {
                        const val = feedback.resumeEvaluation.stageAssessments[dim.key];
                        const tone = getScoreTone(val);
                        return (
                          <div
                            key={dim.key}
                            className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-darkBg/40 space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-700 dark:text-slate-300">{dim.label}</span>
                              <span className={`font-semibold tabular-nums ${tone.text}`}>{val}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                              <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${val}%` }} />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {feedback.resumeEvaluation.knowledgeBreakdown && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {[
                    { key: 'strong', title: 'Strongly Demonstrated', dot: 'bg-emerald-500' },
                    { key: 'partial', title: 'Partially Demonstrated', dot: 'bg-amber-500' },
                    { key: 'gaps', title: 'Knowledge Gaps', dot: 'bg-rose-500' },
                    { key: 'unverifiedClaims', title: 'Not Covered / Unverified Claims', dot: 'bg-slate-400' },
                  ]
                    .filter((b) => (feedback.resumeEvaluation.knowledgeBreakdown[b.key] || []).length > 0)
                    .map((bucket) => (
                      <div
                        key={bucket.key}
                        className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${bucket.dot}`} />
                          {bucket.title}
                        </div>
                        <ul className="space-y-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                          {feedback.resumeEvaluation.knowledgeBreakdown[bucket.key].map((item, i) => (
                            <li key={i}>• {item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Live One-on-One Session Details & Attendance */}
      {kind === 'live' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-500" />
                Participant Attendance Log
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {attendance.length} record{attendance.length === 1 ? '' : 's'}
              </span>
            </div>

            {attendance.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                No participant join/leave attendance logs recorded for this session.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {attendance.map((p, idx) => (
                  <div key={p._id || idx} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-white truncate">
                        {p.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {p.email || p.role}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium capitalize">
                        {p.role}
                      </span>
                      {p.joinedAt && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          Joined {new Date(p.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-slate-500" />
              Session Context & Instructions
            </h2>
            <div className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <div>
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Description
                </span>
                <p>{summaryText || 'No session description provided.'}</p>
              </div>
              {instructions && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Interviewer Instructions
                  </span>
                  <p className="whitespace-pre-wrap">{instructions}</p>
                </div>
              )}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                Automated AI numerical scores are not generated for live human-led sessions unless an evaluation rubric is submitted.
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default ReportOverviewTab;
