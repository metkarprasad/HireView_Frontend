import React from 'react';
import {
  Calendar,
  Clock,
  Timer,
  UserCheck,
  Mail,
  Link2,
  Copy,
  Eye,
  Pencil,
  Video,
  XCircle,
  Send,
} from 'lucide-react';

const STATUS_BADGE = {
  upcoming: {
    label: 'Upcoming',
    cls: 'text-[#2563EB] dark:text-blue-400 bg-[#2563EB]/10 border-[#2563EB]/20',
  },
  live: {
    label: 'Live',
    cls: 'text-[#16A34A] dark:text-emerald-400 bg-[#16A34A]/10 border-[#16A34A]/20',
  },
  completed: {
    label: 'Completed',
    cls: 'text-[#64748B] dark:text-slate-300 bg-slate-500/10 border-slate-500/20',
  },
  cancelled: {
    label: 'Cancelled',
    cls: 'text-[#DC2626] dark:text-red-400 bg-[#DC2626]/10 border-[#DC2626]/20',
  },
};

const INVITE_BADGE = {
  sent: {
    label: 'Invite Sent',
    cls: 'text-[#16A34A] dark:text-emerald-400 bg-[#16A34A]/10 border-[#16A34A]/20',
  },
  pending: {
    label: 'Invite Pending',
    cls: 'text-[#D97706] dark:text-amber-400 bg-[#D97706]/10 border-[#D97706]/20',
  },
  partial: {
    label: 'Partial Invite',
    cls: 'text-[#D97706] dark:text-amber-400 bg-[#D97706]/10 border-[#D97706]/20',
  },
  failed: {
    label: 'Invite Failed',
    cls: 'text-[#DC2626] dark:text-red-400 bg-[#DC2626]/10 border-[#DC2626]/20',
  },
};

const formatDateTime = (isoOrDate, timezone) => {
  if (!isoOrDate) return { date: 'Not scheduled', time: '--' };
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return { date: String(isoOrDate), time: '--' };
  const optsDate = { month: 'short', day: 'numeric', year: 'numeric', ...(timezone ? { timeZone: timezone } : {}) };
  const optsTime = { hour: 'numeric', minute: '2-digit', hour12: true, ...(timezone ? { timeZone: timezone } : {}) };
  try {
    return {
      date: d.toLocaleDateString('en-US', optsDate),
      time: d.toLocaleTimeString('en-US', optsTime),
    };
  } catch {
    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
    };
  }
};

const LiveInterviewCard = ({
  interview,
  onViewDetails,
  onEditSchedule,
  onCopyLink,
  onSendInvitation,
  sendingInviteId,
  onJoin,
  onCancel,
}) => {
  const statusKey = (interview.status || 'upcoming').toLowerCase();
  const badge = STATUS_BADGE[statusKey] || STATUS_BADGE.upcoming;
  const inviteKey = (interview.invitationStatus || 'pending').toLowerCase();
  const inviteBadge = INVITE_BADGE[inviteKey] || INVITE_BADGE.pending;
  const { date, time } = formatDateTime(interview.scheduledAt || interview.date, interview.timezone);
  const isJoinable = statusKey === 'upcoming' || statusKey === 'live';
  const isEditable = statusKey === 'upcoming';
  const isSendingThis = sendingInviteId === (interview._id || interview.id);
  const meetingLink =
    interview.meetingLink ||
    (interview.meetingId ? `${window.location.origin}/meeting/${interview.meetingId}` : '');

  return (
    <article className="hv-card p-5 hover:border-[#F97316]/40 transition-colors flex flex-col justify-between gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold dark:text-white text-[#0F172A] truncate">
            {interview.title || interview.topic || 'One-on-One Interview'}
          </h3>
          <p className="text-xs font-semibold dark:text-slate-200 text-[#0F172A] mt-1 truncate">
            {interview.candidateName || 'Candidate'}
          </p>
          {interview.candidateEmail && (
            <p className="text-xs dark:text-slate-400 text-[#64748B] flex items-center gap-1.5 mt-0.5 truncate">
              <Mail className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
              <span className="truncate">{interview.candidateEmail}</span>
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${badge.cls}`}
          >
            {statusKey === 'live' && (
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            )}
            {badge.label}
          </span>

          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${inviteBadge.cls}`}
          >
            {inviteBadge.label}
          </span>
        </div>
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-2 gap-y-2 gap-x-3 pt-3 border-t dark:border-darkBorder/70 border-[#E2E8F0] text-xs dark:text-slate-400 text-[#64748B]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Calendar className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
          <span className="truncate">{date}</span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <Clock className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
          <span className="truncate">{time}</span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <Timer className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
          <span className="truncate">
            {interview.duration ? `${interview.duration} mins` : '--'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <UserCheck className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
          <span className="truncate">{interview.interviewerName || 'Assigned Host'}</span>
        </div>
      </div>

      {/* Meeting Link */}
      {meetingLink && (
        <div className="px-3 py-2 rounded-lg dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
            <span className="truncate font-mono text-[11px] dark:text-slate-300 text-[#0F172A]">
              {meetingLink}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopyLink(meetingLink)}
            title="Copy Meeting Link"
            aria-label="Copy Meeting Link"
            className="p-1 rounded-md dark:text-slate-400 text-[#64748B] hover:text-[#F97316] hover:bg-orange-500/10 transition-colors shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t dark:border-darkBorder/70 border-[#E2E8F0]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onViewDetails(interview)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-slate-300 dark:hover:bg-slate-800 border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Details
          </button>

          {isEditable && (
            <button
              type="button"
              onClick={() => onEditSchedule(interview)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-slate-300 dark:hover:bg-slate-800 border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          )}

          {isEditable && onSendInvitation && (
            <button
              type="button"
              disabled={isSendingThis}
              onClick={() => onSendInvitation(interview)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-orange-400 dark:hover:bg-slate-800 border-orange-200 text-[#F97316] hover:bg-orange-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {isSendingThis
                ? 'Sending...'
                : inviteKey === 'sent'
                ? 'Resend'
                : 'Send Invite'}
            </button>
          )}

          {isEditable && (
            <button
              type="button"
              onClick={() => onCancel(interview)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/10 transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!isJoinable}
          onClick={() => onJoin(interview)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            isJoinable
              ? 'bg-[#F97316] hover:bg-[#EA580C] text-white cursor-pointer'
              : 'dark:bg-slate-800 dark:text-slate-500 bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          Join Meeting
        </button>
      </div>
    </article>
  );
};

export default LiveInterviewCard;
