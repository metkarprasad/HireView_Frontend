import React, { useRef, useState, useMemo } from 'react';
import {
  VideoOff,
  Download,
  Search,
  Clock,
  FileText,
  MessageSquare,
  Play,
} from 'lucide-react';
import { formatTimestampMs, formatDurationDisplay } from '../../utils/reportMetrics';

const RecordingTranscriptTab = ({ report }) => {
  const mediaRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTimestampMs, setActiveTimestampMs] = useState(null);

  const { recording, storageConfigured, transcript, chatMessages, questions, events } = report;

  const segments = useMemo(() => {
    const raw = transcript?.segments || [];
    if (!searchQuery.trim()) return raw;
    const q = searchQuery.toLowerCase();
    return raw.filter((seg) => String(seg.text || '').toLowerCase().includes(q));
  }, [transcript, searchQuery]);

  const filteredMessages = useMemo(() => {
    const raw = chatMessages || [];
    if (!searchQuery.trim()) return raw;
    const q = searchQuery.toLowerCase();
    return raw.filter(
      (m) =>
        String(m.message || '').toLowerCase().includes(q) ||
        String(m.senderName || '').toLowerCase().includes(q)
    );
  }, [chatMessages, searchQuery]);

  // Correlate question events with relative recording timestamp when available
  const questionSeekMarkers = useMemo(() => {
    if (!events?.length || !recording?.startedAt) return [];
    const baseMs = new Date(recording.startedAt).getTime();
    return events
      .filter((e) => e.type === 'questionAsked' || e.type === 'answer' || e.type === 'answerReceived')
      .map((e, idx) => {
        const offsetMs = Math.max(0, new Date(e.timestamp).getTime() - baseMs);
        return {
          id: e._id || idx,
          label: e.details?.questionIndex !== undefined ? `Q${e.details.questionIndex + 1}` : `Event ${idx + 1}`,
          offsetMs,
        };
      });
  }, [events, recording]);

  const handleSeekTo = (ms) => {
    setActiveTimestampMs(ms);
    if (mediaRef.current && recording?.playable) {
      mediaRef.current.currentTime = Math.max(0, ms / 1000);
      mediaRef.current.play().catch(() => {});
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Media Player & Recording Metadata */}
      <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Session Recording
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {recording
                ? `${recording.status} • ${formatDurationDisplay({ durationSeconds: recording.durationSeconds })}`
                : 'No recording captured'}
            </p>
          </div>

          {recording?.downloadable && recording.downloadUrl && (
            <a
              href={recording.downloadUrl}
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </a>
          )}
        </div>

        <div className="p-5 space-y-4">
          {recording?.playable && recording.playbackUrl ? (
            <video
              ref={mediaRef}
              src={recording.playbackUrl}
              controls
              className="w-full rounded-lg bg-slate-950 aspect-video"
            />
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-darkBg/50 p-8 text-center space-y-2">
              <VideoOff className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {recording
                  ? 'Playback Stream Unavailable'
                  : 'No Recording Available'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                {recording && !storageConfigured
                  ? 'Recording metadata exists, but cloud object storage (Supabase) is not configured for signed media playback.'
                  : recording
                    ? `Recording status is "${recording.status}" with ${recording.uploadedChunks || 0}/${recording.totalChunks || 0} chunks uploaded.`
                    : 'Video/audio capture was not recorded or saved for this interview.'}
              </p>
            </div>
          )}

          {questionSeekMarkers.length > 0 && (
            <div className="space-y-2 pt-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Jump to Section
              </span>
              <div className="flex flex-wrap gap-1.5">
                {questionSeekMarkers.map((marker) => (
                  <button
                    key={marker.id}
                    type="button"
                    disabled={!recording?.playable}
                    onClick={() => handleSeekTo(marker.offsetMs)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    {marker.label} ({formatTimestampMs(marker.offsetMs)})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transcript / Meeting Chat Log */}
      <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              {report.kind === 'live' ? (
                <>
                  <MessageSquare className="w-4 h-4 text-slate-500" />
                  Meeting Chat Log
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 text-slate-500" />
                  Interview Transcript
                </>
              )}
            </h2>
          </div>

          {(segments.length > 0 || (chatMessages && chatMessages.length > 0)) && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter transcript..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-darkBg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#F97316]"
              />
            </div>
          )}
        </div>

        <div className="p-5 max-h-[460px] overflow-y-auto space-y-3">
          {report.kind === 'live' ? (
            filteredMessages.length > 0 ? (
              filteredMessages.map((msg, idx) => (
                <div
                  key={msg._id || idx}
                  className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-darkBg/40 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {msg.senderName}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{msg.message}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                No chat messages or transcript recorded for this live session.
              </p>
            )
          ) : segments.length > 0 ? (
            segments.map((seg, idx) => {
              const isSelected = activeTimestampMs === seg.start;
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border text-xs transition-colors flex items-start gap-3 ${
                    isSelected
                      ? 'border-orange-300 dark:border-[#F97316]/40 bg-orange-50/40 dark:bg-[#F97316]/10'
                      : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-darkBg/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSeekTo(seg.start || 0)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-semibold bg-white dark:bg-darkCard border border-slate-200 dark:border-slate-700 text-[#F97316] dark:text-orange-400 shrink-0 cursor-pointer"
                    title={recording?.playable ? 'Jump to timestamp' : 'Timestamp'}
                  >
                    <Clock className="w-3 h-3" />
                    {formatTimestampMs(seg.start)}
                  </button>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {seg.text}
                  </p>
                </div>
              );
            })
          ) : transcript?.fullText ? (
            <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {transcript.fullText}
            </div>
          ) : questions.some((q) => q.isAnswered) ? (
            <div className="space-y-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Full audio timestamp segments were not captured; displaying logged Q&A response record.
              </p>
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-darkBg/40 text-xs space-y-1.5"
                >
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Q{q.number}: {q.questionText}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {q.answerText || '(No answer recorded)'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
              No transcript data available for this interview.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecordingTranscriptTab;
