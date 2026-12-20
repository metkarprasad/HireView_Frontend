import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Copy,
  Share2,
  Calendar,
  Download,
  Mail,
  Send,
  ExternalLink,
  ArrowLeft,
  Link2,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  sendLiveInterviewInvitationsAPI,
  addAndInviteParticipantAPI,
  downloadLiveInterviewIcsAPI,
} from '../../Redux/API\'s/Live-interview';

const INVITE_STATUS_META = {
  sent: {
    label: 'Invitations Sent',
    bannerCls: 'bg-[#16A34A]/10 border-[#16A34A]/25 text-[#16A34A] dark:text-emerald-400',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Invitation Pending (Send Later)',
    bannerCls: 'bg-[#D97706]/10 border-[#D97706]/25 text-[#D97706] dark:text-amber-400',
    icon: Clock,
  },
  partial: {
    label: 'Partial Delivery (Some Failed)',
    bannerCls: 'bg-[#D97706]/10 border-[#D97706]/25 text-[#D97706] dark:text-amber-400',
    icon: AlertTriangle,
  },
  failed: {
    label: 'Invitation Delivery Failed',
    bannerCls: 'bg-[#DC2626]/10 border-[#DC2626]/25 text-[#DC2626] dark:text-red-400',
    icon: AlertTriangle,
  },
};

const MeetingConfirmationCard = ({ interview: initialInterview, isEditMode = false }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [interview, setInterview] = useState(initialInterview);
  const [sending, setSending] = useState(false);
  const [downloadingIcs, setDownloadingIcs] = useState(false);
  const [extraName, setExtraName] = useState('');
  const [extraEmail, setExtraEmail] = useState('');
  const [extraRole, setExtraRole] = useState('guest');
  const [addingParticipant, setAddingParticipant] = useState(false);

  const statusMeta =
    INVITE_STATUS_META[interview.invitationStatus] || INVITE_STATUS_META.pending;
  const StatusIcon = statusMeta.icon;

  const formattedDate = new Date(interview.scheduledAt).toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: interview.timezone || undefined,
  });

  const shareText = [
    `You are invited to a HireView Live Interview: ${interview.title}`,
    `Date & Time: ${formattedDate} (${interview.timezone || 'UTC'})`,
    `Duration: ${interview.duration} minutes`,
    `Host: ${interview.interviewerName}`,
    `Meeting ID: ${interview.meetingId}`,
    `Join Link: ${interview.meetingLink}`,
    ...(interview.instructions ? [`Instructions: ${interview.instructions}`] : []),
  ].join('\n');

  const handleCopy = async (text, successMsg) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(successMsg);
    } catch {
      toast.error('Unable to access clipboard. Please copy manually.');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `HireView Interview: ${interview.title}`,
          text: shareText,
          url: interview.meetingLink,
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    handleCopy(shareText, 'Formatted invitation copied for sharing.');
  };

  const handleSendOrResend = async () => {
    setSending(true);
    try {
      const res = await sendLiveInterviewInvitationsAPI(interview._id, {
        mode: 'resend',
      });
      if (res.data?.interview) {
        setInterview(res.data.interview);
      }
      const failedCount = res.data?.deliverySummary?.failedInRun ?? 0;
      if (res.data?.success && failedCount === 0) {
        toast.success(res.data?.message || 'Invitations sent!');
      } else {
        toast.error(
          res.data?.message || 'Some invitations failed to deliver. Check delivery statuses below.'
        );
      }
    } catch (err) {
      if (err.response?.data?.interview) {
        setInterview(err.response.data.interview);
      }
      toast.error(
        err.response?.data?.message || 'Email delivery failed. Meeting link remains ready to copy.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleAddParticipant = async (e) => {
    e.preventDefault();
    if (!extraEmail.trim()) return;
    setAddingParticipant(true);
    try {
      const res = await addAndInviteParticipantAPI(interview._id, {
        name: extraName.trim(),
        email: extraEmail.trim(),
        role: extraRole,
        sendEmail: true,
      });
      if (res.data?.interview) {
        setInterview(res.data.interview);
      }
      const failedCount = res.data?.deliverySummary?.failedInRun ?? 0;
      if (res.data?.success && failedCount === 0) {
        toast.success(res.data?.message || `Invitation sent to ${extraEmail.trim()}.`);
        setExtraName('');
        setExtraEmail('');
      } else {
        toast.error(res.data?.message || 'Participant added, but email failed.');
      }
    } catch (err) {
      if (err.response?.data?.interview) {
        setInterview(err.response.data.interview);
      }
      toast.error(err.response?.data?.message || 'Could not add or invite participant.');
    } finally {
      setAddingParticipant(false);
    }
  };

  const handleDownloadIcs = async () => {
    setDownloadingIcs(true);
    try {
      const res = await downloadLiveInterviewIcsAPI(interview._id);
      const blob = new Blob([res.data], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hireview-interview-${interview.meetingId}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Calendar (.ics) file downloaded.');
    } catch {
      toast.error('Could not download .ics file.');
    } finally {
      setDownloadingIcs(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${statusMeta.bannerCls}`}>
        <div className="flex items-start gap-3">
          <StatusIcon className="w-6 h-6 shrink-0 mt-0.5" />
          <div>
            <p className="text-base font-bold">
              {isEditMode ? 'Interview Schedule Updated' : 'Meeting Created'} — {statusMeta.label}
            </p>
            <p className="text-xs opacity-90 mt-1">
              {interview.invitationStatus === 'sent'
                ? 'All participants received the meeting link and calendar invitation.'
                : interview.invitationStatus === 'pending'
                ? 'The meeting is saved in MongoDB. You can share the link manually or send email invitations now.'
                : interview.invitationMeta?.lastError ||
                  'One or more emails failed to deliver. Check SMTP settings or share the meeting link directly.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={sending}
          onClick={handleSendOrResend}
          className="hv-btn-primary text-xs disabled:opacity-50 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          {sending
            ? 'Sending...'
            : interview.invitationStatus === 'sent'
            ? 'Resend Invitations'
            : 'Send Invitations Now'}
        </button>
      </div>

      {/* Main Confirmation Card */}
      <div className="hv-card p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b dark:border-darkBorder border-[#E2E8F0] pb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
              Meeting ID: {interview.meetingId}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold dark:text-white text-[#0F172A] mt-1">
              {interview.title}
            </h2>
            <p className="text-sm dark:text-slate-400 text-[#64748B] mt-1">
              {formattedDate} • {interview.duration} minutes ({interview.timezone})
            </p>
          </div>

          <a
            href={interview.meetingLink}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#16A34A] hover:bg-green-700 transition-colors shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Meeting Link
          </a>
        </div>

        {/* Option B: Copy Meeting Link */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A]">
            Secure Meeting Invitation Link
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#F97316] shrink-0" />
              <span className="text-xs font-mono dark:text-slate-200 text-[#0F172A] truncate">
                {interview.meetingLink}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(interview.meetingLink, 'Meeting link copied to clipboard.')}
              className="hv-btn-primary text-xs shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Meeting Link
            </button>
          </div>
        </div>

        {/* Calendar Integration & Share Options */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          {/* Option C: Share Invitation */}
          <div className="p-4 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider dark:text-slate-300 text-[#0F172A]">
                Share Formatted Invitation
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(shareText, 'Invitation message copied.')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-slate-200 dark:hover:bg-slate-800 bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-slate-100 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copy Text
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F97316] hover:bg-[#EA580C] text-white cursor-pointer"
                >
                  <Share2 className="w-3 h-3" />
                  Share
                </button>
              </div>
            </div>
            <pre className="text-[11px] whitespace-pre-wrap font-sans dark:text-slate-300 text-[#64748B] leading-relaxed">
              {shareText}
            </pre>
          </div>

          {/* Add to Calendar + Recipient Statuses */}
          <div className="space-y-4">
            <div className="p-4 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider dark:text-slate-300 text-[#0F172A]">
                Add to Calendar
              </h3>
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={interview.googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:bg-darkCard dark:text-slate-200 dark:hover:bg-slate-800 bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-slate-100 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#F97316]" />
                  Google Calendar
                </a>
                <button
                  type="button"
                  disabled={downloadingIcs}
                  onClick={handleDownloadIcs}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:bg-darkCard dark:text-slate-200 dark:hover:bg-slate-800 bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#F97316]" />
                  {downloadingIcs ? 'Downloading...' : 'Download .ICS'}
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#F97316]" />
                Participant Invitation Status
              </h3>
              <div className="space-y-2">
                {(interview.participants || []).map((p) => (
                  <div
                    key={p.email}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b last:border-b-0 dark:border-darkBorder/60 border-[#E2E8F0]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold dark:text-white text-[#0F172A] truncate">
                        {p.name} <span className="font-normal opacity-70 capitalize">({p.role})</span>
                      </p>
                      <p className="text-[11px] dark:text-slate-400 text-[#64748B] truncate">
                        {p.email}
                      </p>
                      {p.invitationStatus === 'failed' && p.lastError && (
                        <p className="text-[10px] text-[#DC2626] mt-0.5">{p.lastError}</p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        p.invitationStatus === 'sent'
                          ? 'bg-[#16A34A]/10 text-[#16A34A]'
                          : p.invitationStatus === 'failed'
                          ? 'bg-[#DC2626]/10 text-[#DC2626]'
                          : 'bg-[#D97706]/10 text-[#D97706]'
                      }`}
                    >
                      {p.invitationStatus}
                    </span>
                  </div>
                ))}
              </div>

              {/* Add & Invite Additional Participant */}
              <form onSubmit={handleAddParticipant} className="pt-3 border-t dark:border-darkBorder border-[#E2E8F0] space-y-2">
                <p className="text-[11px] font-semibold dark:text-slate-300 text-[#0F172A]">
                  Invite Another Participant
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={extraName}
                    onChange={(e) => setExtraName(e.target.value)}
                    placeholder="Name"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border text-xs outline-none dark:bg-darkCard dark:border-darkBorder dark:text-white bg-white border-[#E2E8F0]"
                  />
                  <input
                    type="email"
                    required
                    value={extraEmail}
                    onChange={(e) => setExtraEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border text-xs outline-none dark:bg-darkCard dark:border-darkBorder dark:text-white bg-white border-[#E2E8F0]"
                  />
                  <select
                    value={extraRole}
                    onChange={(e) => setExtraRole(e.target.value)}
                    className="sm:col-span-2 px-2 py-1.5 rounded-lg border text-xs outline-none dark:bg-darkCard dark:border-darkBorder dark:text-white bg-white border-[#E2E8F0]"
                  >
                    <option value="guest">Guest</option>
                    <option value="interviewer">Interviewer</option>
                    <option value="candidate">Candidate</option>
                  </select>
                  <button
                    type="submit"
                    disabled={addingParticipant || !extraEmail.trim()}
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 cursor-pointer"
                  >
                    {addingParticipant ? '...' : 'Invite'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Footer Nav */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t dark:border-darkBorder border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => navigate('/live-interview')}
            className="hv-btn-secondary text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Interviews Dashboard
          </button>

          <button
            type="button"
            onClick={() => navigate(`/live-interview/schedule?edit=${interview._id}`)}
            className="px-4 py-2.5 rounded-lg text-xs font-semibold text-[#F97316] hover:bg-orange-500/10 transition-colors cursor-pointer"
          >
            Edit / Reschedule
          </button>
        </div>
      </div>
    </div>
  );
};

export default MeetingConfirmationCard;
