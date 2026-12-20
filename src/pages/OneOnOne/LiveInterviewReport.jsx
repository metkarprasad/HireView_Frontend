import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { getLiveInterviewReportAPI } from '../../Redux/API\'s/Live-interview';
import { normalizeReportData } from '../../utils/reportMetrics';
import ReportSkeleton from '../../components/report/ReportSkeleton';
import InterviewReportView from '../../components/report/InterviewReportView';

const LiveInterviewReport = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadReport = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await getLiveInterviewReportAPI(id);
        if (active) setPayload(res.data);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              'Unable to load One-on-One interview report or access denied.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadReport();
    return () => {
      active = false;
    };
  }, [id]);

  const report = useMemo(() => normalizeReportData(payload), [payload]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg">
        <ReportSkeleton />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg px-4 py-16 flex items-center justify-center">
        <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-8 text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Report Unavailable
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {error || 'Live interview record not found.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/live-interview/history')}
            className="hv-btn-primary px-4 py-2 text-xs cursor-pointer"
          >
            Back to Interview History
          </button>
        </div>
      </div>
    );
  }

  return <InterviewReportView report={report} />;
};

export default LiveInterviewReport;
