import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Film,
  Search,
  Play,
  Download,
  Calendar,
  Clock,
  UserCheck,
  HardDrive,
  AlertTriangle,
  RefreshCw,
  VideoOff,
  Brain,
  Video,
  FileText,
} from 'lucide-react';
import { getUserRecordingsAPI } from '../../Redux/API\'s/Live-interview';
import Modal from '../../components/Modal';
import InterviewTypeSelector from '../../components/InterviewTypeSelector';
import { resolveInterviewTypeParam } from '../../utils/interviewTypes';

const formatDuration = (secs) => {
  if (!secs && secs !== 0) return '--';
  const mins = Math.floor(secs / 60);
  const rem = Math.round(secs % 60);
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const resolveRecordingCategory = (rec) => {
  if (rec.interviewCategory === 'live' || rec.interviewCategory === 'resume' || rec.interviewCategory === 'ai') {
    return rec.interviewCategory;
  }
  if (rec.interviewKind === 'one-on-one') return 'live';
  if (String(rec.aiInterviewType || '').toLowerCase() === 'resume') return 'resume';
  return 'ai';
};

const InterviewRecordings = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedType, setSelectedType] = useState(() =>
    resolveInterviewTypeParam(searchParams.toString(), 'ai')
  );

  const [recordings, setRecordings] = useState([]);
  const [storageConfigured, setStorageConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [playingRec, setPlayingRec] = useState(null);

  useEffect(() => {
    const paramType = resolveInterviewTypeParam(searchParams.toString(), '');
    if (paramType && paramType !== selectedType) {
      setSelectedType(paramType);
    }
  }, [searchParams, selectedType]);

  const handleTypeChange = (nextType) => {
    setSelectedType(nextType);
    setSearchQuery('');
    setStatusFilter('all');
    setSearchParams({ type: nextType }, { replace: true });
  };

  const loadRecordings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getUserRecordingsAPI();
      setRecordings(Array.isArray(res.data?.recordings) ? res.data.recordings : []);
      setStorageConfigured(Boolean(res.data?.storageConfigured));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load accessible recordings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecordings();
  }, [loadRecordings]);

  const typeCounts = useMemo(() => {
    const counts = { ai: 0, live: 0, resume: 0 };
    recordings.forEach((rec) => {
      const cat = resolveRecordingCategory(rec);
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [recordings]);

  const filteredRecordings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = recordings.filter((rec) => {
      if (resolveRecordingCategory(rec) !== selectedType) return false;
      const st = String(rec.status || '').toLowerCase();
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;

      const haystack = [
        rec.title,
        rec.candidateName,
        rec.interviewerName,
        rec.meetingId,
        rec.technology,
        rec.resumeFileName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'duration') {
        return (b.durationSeconds || 0) - (a.durationSeconds || 0);
      }
      const dtA = new Date(a.scheduledAt || a.startedAt || a.createdAt || 0).getTime();
      const dtB = new Date(b.scheduledAt || b.startedAt || b.createdAt || 0).getTime();
      return sortBy === 'oldest' ? dtA - dtB : dtB - dtA;
    });
    return sorted;
  }, [recordings, selectedType, searchQuery, statusFilter, sortBy]);

  const emptyMeta = useMemo(() => {
    if (selectedType === 'live') {
      return {
        title: 'No Live Interview Recordings Available',
        ctaLabel: 'Open Live Interviews',
        ctaTo: '/live-interview',
      };
    }
    if (selectedType === 'resume') {
      return {
        title: 'No Resume-Based Interview Recordings Available',
        ctaLabel: 'Start Resume Interview',
        ctaTo: '/resume-based-interview',
      };
    }
    return {
      title: 'No AI Interview Recordings Available',
      ctaLabel: 'Start AI Interview',
      ctaTo: '/ai-interview',
    };
  }, [selectedType]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <header className="border-b border-[#E2E8F0] dark:border-darkBorder pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-1">
              <Film className="w-3.5 h-3.5" />
              Interview Management & Insights
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Interview Recordings
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              Browse, play, and download authorized recordings filtered by interview type.
            </p>
          </div>

          <button
            type="button"
            onClick={loadRecordings}
            className="hv-btn-secondary px-3 py-2 text-xs self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </header>

        {/* Consistent Interview-Type Selector */}
        <InterviewTypeSelector
          selectedType={selectedType}
          onChange={handleTypeChange}
          counts={typeCounts}
        />

        {/* Search, Status & Sort Controls */}
        <div className="hv-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                selectedType === 'live'
                  ? 'Search recordings by title, candidate, interviewer, or meeting ID...'
                  : selectedType === 'resume'
                  ? 'Search recordings by title or resume filename...'
                  : 'Search recordings by title or technology...'
              }
              className="hv-input pl-10 pr-4 py-2"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter recordings by status"
              className="hv-input !w-auto px-3 py-2 text-xs font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="uploading">Uploading</option>
              <option value="recording">Recording</option>
              <option value="failed">Failed</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort recordings"
              className="hv-input !w-auto px-3 py-2 text-xs font-semibold"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="duration">Longest Duration</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/10 text-[#DC2626] dark:text-red-400 flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </span>
            <button
              type="button"
              onClick={loadRecordings}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#DC2626]/30 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 rounded-xl dark:bg-darkCard bg-white border dark:border-darkBorder border-[#E2E8F0]"
              />
            ))}
          </div>
        ) : filteredRecordings.length === 0 ? (
          <div className="hv-card p-12 text-center flex flex-col items-center">
            <div className="w-11 h-11 rounded-xl bg-orange-50 dark:bg-orange-500/10 text-[#F97316] flex items-center justify-center mb-3">
              <VideoOff className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              {emptyMeta.title}
            </h2>
            <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400 max-w-md leading-relaxed">
              {searchQuery || statusFilter !== 'all'
                ? 'No recordings match your current search or filter for this interview type.'
                : 'Authorized recordings for this interview type will appear here once captured and uploaded.'}
            </p>
            {!searchQuery && statusFilter === 'all' && (
              <Link
                to={emptyMeta.ctaTo}
                className="mt-4 hv-btn-secondary px-4 py-2 text-xs"
              >
                {emptyMeta.ctaLabel}
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredRecordings.map((rec) => {
              const dt = rec.scheduledAt || rec.startedAt;
              const TypeIcon =
                selectedType === 'live' ? Video : selectedType === 'resume' ? FileText : Brain;
              const typeColor =
                selectedType === 'live'
                  ? 'text-[#16A34A]'
                  : selectedType === 'resume'
                  ? 'text-[#2563EB]'
                  : 'text-[#F97316]';

              return (
                <article
                  key={rec.id}
                  className="hv-card p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <TypeIcon className={`w-4 h-4 shrink-0 ${typeColor}`} />
                        <h3 className="text-sm sm:text-base font-semibold text-[#0F172A] dark:text-white truncate">
                          {rec.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 truncate">
                        {selectedType === 'live'
                          ? `Candidate: ${rec.candidateName}`
                          : selectedType === 'resume' && rec.resumeFileName
                          ? `Resume: ${rec.resumeFileName}`
                          : `Candidate: ${rec.candidateName}`}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border dark:border-darkBorder dark:bg-darkBg dark:text-slate-300 bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B] shrink-0">
                      {rec.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs text-[#64748B] dark:text-slate-400 pt-3 border-t border-[#E2E8F0] dark:border-darkBorder">
                    <span className="flex items-center gap-1.5 truncate">
                      <UserCheck className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                      {rec.interviewerName}
                    </span>
                    <span className="flex items-center gap-1.5 truncate">
                      <Calendar className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                      {dt ? new Date(dt).toLocaleDateString('en-US', { dateStyle: 'medium' }) : '--'}
                    </span>
                    <span className="flex items-center gap-1.5 truncate">
                      <Clock className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                      {formatDuration(rec.durationSeconds)}
                    </span>
                    <span className="flex items-center gap-1.5 truncate">
                      <HardDrive className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                      {formatBytes(rec.totalSizeBytes)} ({rec.uploadedChunks}/{rec.totalChunks})
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] dark:border-darkBorder">
                    <button
                      type="button"
                      disabled={!rec.playable}
                      onClick={() => setPlayingRec(rec)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        rec.playable
                          ? 'bg-[#F97316] hover:bg-[#EA580C] text-white cursor-pointer'
                          : 'bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      {rec.playable
                        ? 'Play Recording'
                        : storageConfigured
                        ? 'Unavailable'
                        : 'Storage Offline'}
                    </button>

                    {rec.downloadable && rec.downloadUrl && (
                      <a
                        href={rec.downloadUrl}
                        download
                        className="hv-btn-secondary px-3.5 py-2 text-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Recording Playback Modal */}
      <Modal
        open={Boolean(playingRec)}
        onClose={() => setPlayingRec(null)}
        title={playingRec?.title || 'Recording Playback'}
        maxWidth="max-w-3xl"
      >
        {playingRec?.playbackUrl ? (
          <div className="space-y-3">
            <video
              src={playingRec.playbackUrl}
              controls
              autoPlay
              className="w-full rounded-xl bg-black aspect-video"
            />
            <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
              <span>Candidate: {playingRec.candidateName}</span>
              <span>Duration: {formatDuration(playingRec.durationSeconds)}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Playback URL is not available for this recording.
          </p>
        )}
      </Modal>
    </div>
  );
};

export default InterviewRecordings;
