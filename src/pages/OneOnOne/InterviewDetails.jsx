import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Timer,
  User,
  UserCheck,
  Mail,
  Link2,
  Copy,
  Video,
  Download,
  Send,
  Pencil,
  Ban,
  FileText,
  Users,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import {
  getLiveInterviewByIdAPI,
  cancelLiveInterviewAPI,
  endLiveInterviewAPI,
  sendLiveInterviewInvitationsAPI,
  downloadLiveInterviewIcsAPI,
} from '../../Redux/API\'s/Live-interview';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';

const STATUS_STYLE = {
  upcoming: 'text-[#2563EB] dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25',
  live: 'text-[#F97316] dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/25',
  completed: 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/25',
  cancelled: 'text-[#DC2626] dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25',
  missed: 'text-[#D97706] dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/25',
};

const normalizeStatus = (raw) => {
  const s = String(raw || 'upcoming').toLowerCase();
  if (s === 'scheduled') return 'upcoming';
  if (s === 'started' || s === 'ongoing') return 'live';
  return s;
};

const InterviewDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);
  const [downloadingIcs, setDownloadingIcs] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [endingLive, setEndingLive] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getLiveInterviewByIdAPI(id);
      setInterview(res.data?.interview || null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load interview details or you do not have access.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const statusKey = normalizeStatus(interview?.status);
  const isHistorical = statusKey === 'completed' || statusKey === 'cancelled' || statusKey === 'missed';

  const meetingLink =
    interview?.meetingLink ||
    (interview?.meetingId ? `${window.location.origin}/meeting/${interview.meetingId}` : '');

  const handleCopyLink = async () => {
    if (!meetingLink) return;
    try {
      await navigator.clipboard.writeText(meetingLink);
      toast.success('Meeting link copied to clipboard.');
    } catch {
      toast.error('Could not copy link automatically.');
    }
  };

  const handleJoin = () => {
    if (meetingLink) {
      try {
        const parsed = new URL(meetingLink);
        navigate(`${parsed.pathname}${parsed.search}`);
        return;
      } catch {
        // fallback below
      }
    }
    if (interview?.meetingId) {
      navigate(`/meeting/${interview.meetingId}`);
    }
  };

  const handleSendInvitation = async () => {
    if (!interview) return;
    setSendingInvite(true);
    try {
      const res = await sendLiveInterviewInvitationsAPI(interview._id || interview.id, {
        mode: 'resend',
      });
      if (res.data?.interview) setInterview(res.data.interview);
      const failedCount = res.data?.deliverySummary?.failedInRun ?? 0;
      if (res.data?.success && failedCount === 0) {
        toast.success(res.data?.message || 'Invitations sent.');
      } else {
        toast.error(res.data?.message || 'Some invitations failed to send.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send invitation.');
    } finally {
      setSendingInvite(false);
    }
  };

  const handleDownloadIcs = async () => {
    if (!interview) return;
    setDownloadingIcs(true);
    try {
      const res = await downloadLiveInterviewIcsAPI(interview._id || interview.id);
      const blob = new Blob([res.data], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hireview-interview-${interview.meetingId}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Calendar invite (.ics) downloaded.');
    } catch {
      toast.error('Failed to download calendar invite.');
    } finally {
      setDownloadingIcs(false);
    }
  };

  const handleCancelInterview = async () => {
    if (!interview) return;
    setCancelling(true);
    try {
      await cancelLiveInterviewAPI(interview._id || interview.id);
      toast.success('Interview cancelled and moved to Interview History.');
      setCancelOpen(false);
      loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel interview.');
    } finally {
      setCancelling(false);
    }
  };

  const handleEndLiveInterview = async () => {
    if (!interview || endingLive) return;
    setEndingLive(true);
    try {
      await endLiveInterviewAPI(interview._id || interview.id);
      toast.success('Interview marked as completed.');
      loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to end interview.');
    } finally {
      setEndingLive(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-pulse">
          <div className="h-5 w-64 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-36 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-slate-800" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-44 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-slate-800" />
            <div className="h-44 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-slate-800" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !interview) {
    return (
      <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg px-4 py-8">
        <div className="max-w-5xl mx-auto">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-10 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Interview Not Found
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {error || 'This interview record could not be loaded.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const scheduledDate = interview.scheduledAt ? new Date(interview.scheduledAt) : null;
  const validDate = scheduledDate && !Number.isNaN(scheduledDate.getTime());
  const isJoinable = statusKey === 'upcoming' || statusKey === 'live';
  const isEditable = statusKey === 'upcoming';

  return (
    <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header & Primary Status Actions */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide border ${
                    STATUS_STYLE[statusKey] || STATUS_STYLE.upcoming
                  }`}
                >
                  {statusKey}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {interview.interviewType || 'Technical'}
                </span>
                {interview.meetingId && (
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    ID: {interview.meetingId}
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                {interview.title || 'One-on-One Interview'}
              </h1>
              {interview.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                  {interview.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isJoinable && (
                <button
                  type="button"
                  onClick={handleJoin}
                  className="hv-btn-primary px-4 py-2 text-xs cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  Join Interview
                </button>
              )}

              {statusKey === 'live' && (
                <button
                  type="button"
                  disabled={endingLive}
                  onClick={handleEndLiveInterview}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {endingLive ? 'Ending...' : 'End Interview'}
                </button>
              )}

              {isEditable && (
                <button
                  type="button"
                  onClick={() => navigate(`/live-interview/schedule?edit=${interview._id || interview.id}`)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Schedule
                </button>
              )}

              {isHistorical && (
                <Link
                  to={`/live-interview/report/${interview._id || interview.id}`}
                  className="hv-btn-primary px-4 py-2 text-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View Report
                </Link>
              )}
            </div>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                Date
              </dt>
              <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                {validDate
                  ? scheduledDate.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : '--'}
              </dd>
            </div>

            <div>
              <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                Time
              </dt>
              <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                {validDate
                  ? scheduledDate.toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true,
                    })
                  : '--'}{' '}
                <span className="text-slate-500 dark:text-slate-400">
                  ({interview.timezone || 'UTC'})
                </span>
              </dd>
            </div>

            <div>
              <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <Timer className="w-3.5 h-3.5" />
                Duration
              </dt>
              <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                {interview.duration} minutes
              </dd>
            </div>

            <div>
              <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Invitation Status
              </dt>
              <dd className="mt-1 font-medium capitalize text-slate-900 dark:text-slate-100">
                {interview.invitationStatus || 'pending'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Candidate & Interviewer Details */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              Candidate Details
            </h2>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {interview.candidateName || 'Not specified'}
            </p>
            {interview.candidateEmail && (
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                {interview.candidateEmail}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" />
              Interviewer / Host
            </h2>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {interview.interviewerName || 'Assigned Host'}
            </p>
            {interview.interviewerEmail && (
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                {interview.interviewerEmail}
              </p>
            )}
          </div>
        </section>

        {/* Meeting Access & Actions */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Link2 className="w-4 h-4 text-indigo-500" />
                Meeting Access & Invitations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Share the meeting link, download a calendar invite, or resend participant emails.
              </p>
            </div>

            {isJoinable && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendInvitation}
                  disabled={sendingInvite}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingInvite
                    ? 'Sending...'
                    : interview.invitationStatus === 'sent'
                    ? 'Resend Invites'
                    : 'Send Invites'}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  disabled={downloadingIcs}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingIcs ? 'Exporting...' : '.ics Calendar'}
                </button>

                {interview.googleCalendarUrl && (
                  <a
                    href={interview.googleCalendarUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Google Calendar
                  </a>
                )}
              </div>
            )}
          </div>

          {meetingLink && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-darkBg">
              <span className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate">
                {meetingLink}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-darkCard border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 self-start sm:self-auto cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
            </div>
          )}

          {interview.instructions && (
            <div className="pt-2 space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Interview Instructions
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {interview.instructions}
              </p>
            </div>
          )}

          {interview.participants?.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Participants ({interview.participants.length})
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-100 dark:border-slate-800">
                {interview.participants.map((p, idx) => (
                  <div
                    key={p._id || idx}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {p.name || p.email}
                      </span>
                      {p.name && (
                        <span className="text-slate-500 dark:text-slate-400 ml-2">
                          {p.email}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="capitalize text-slate-500 dark:text-slate-400">
                        {p.role}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          p.invitationStatus === 'sent'
                            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : p.invitationStatus === 'failed'
                            ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {p.invitationStatus || 'pending'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isJoinable && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Cancel Interview
              </button>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel Live Interview"
      >
        <div className="space-y-4 text-sm">
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Are you sure you want to cancel{' '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {interview.title || 'this interview'}
            </span>
            ? Participants will be notified and it will move to Interview History.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Keep Scheduled
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelInterview}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
            >
              {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default InterviewDetails;
