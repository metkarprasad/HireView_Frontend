import React, { useState, useMemo } from 'react';
import { BarChart3, Layers, FileText, Video } from 'lucide-react';
import ReportHeader from './ReportHeader';
import ReportOverviewTab from './ReportOverviewTab';
import SkillAssessmentTab from './SkillAssessmentTab';
import QuestionAnalysisTab from './QuestionAnalysisTab';
import RecordingTranscriptTab from './RecordingTranscriptTab';

const InterviewReportView = ({ report }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = useMemo(() => {
    const base = [
      { id: 'overview', label: 'Overview', icon: BarChart3 },
    ];
    if (report.kind === 'ai') {
      base.push(
        {
          id: 'skills',
          label: 'Detailed Analysis',
          count: report.skills?.length || 0,
          icon: Layers,
        },
        {
          id: 'questions',
          label: 'Questions',
          count: report.questions?.length || 0,
          icon: FileText,
        }
      );
    }
    base.push({
      id: 'recording',
      label: report.kind === 'live' ? 'Recording & Chat Log' : 'Recording & Transcript',
      icon: Video,
    });
    return base;
  }, [report]);

  const handleExportPdf = () => {
    window.print();
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg py-6 sm:py-8 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        <ReportHeader
          report={report}
          onExportPdf={handleExportPdf}
        />

        {/* Sub-navigation Tabs */}
        <nav
          aria-label="Report sections"
          className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto print:hidden"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#F97316] text-[#F97316] dark:border-orange-400 dark:text-orange-400'
                    : 'border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded-full tabular-nums ${
                      isActive
                        ? 'bg-orange-50 text-[#F97316] dark:bg-orange-500/15 dark:text-orange-300'
                        : 'bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Tab View (all key views stay printable cleanly) */}
        <div className="space-y-6">
          {activeTab === 'overview' && (
            <ReportOverviewTab
              report={report}
              onSelectSkillsTab={() => setActiveTab('skills')}
              onSelectQuestionTab={() => setActiveTab('questions')}
            />
          )}

          {activeTab === 'skills' && report.kind === 'ai' && (
            <SkillAssessmentTab report={report} />
          )}

          {activeTab === 'questions' && report.kind === 'ai' && (
            <QuestionAnalysisTab report={report} />
          )}

          {activeTab === 'recording' && (
            <RecordingTranscriptTab report={report} />
          )}
        </div>
      </div>
    </div>
  );
};

export default InterviewReportView;
