import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { normalizeReportData } from '../utils/reportMetrics';
import ReportSkeleton from '../components/report/ReportSkeleton';
import InterviewReportView from '../components/report/InterviewReportView';

const HistoryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { apiUrl } = useAuth();

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchReport = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await axios.get(`${apiUrl}/interviews/${id}/report`);
        if (active) {
          setPayload(res.data);
        }
      } catch (err) {
        if (active) {
          const msg =
            err.response?.status === 404
              ? 'Interview report not found or you do not have permission to view it.'
              : err.response?.data?.message || 'Could not retrieve interview analytics report.';
          setError(msg);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchReport();
    return () => {
      active = false;
    };
  }, [id, apiUrl]);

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
          <div className="w-11 h-11 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Report Unavailable
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {error || 'Session details could not be loaded.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/reports')}
            className="hv-btn-primary px-4 py-2 text-xs cursor-pointer"
          >
            Back to Interview Reports
          </button>
        </div>
      </div>
    );
  }

  return <InterviewReportView report={report} />;
};

export default HistoryDetail;
