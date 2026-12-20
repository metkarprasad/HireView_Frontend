import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Timer,
  UserCheck,
  Mail,
  Link2,
  Copy,
  Video,
  Download,
  Send,
  Users,
} from 'lucide-react';
import Modal from '../Modal';
import { downloadLiveInterviewIcsAPI } from '../../Redux/API\'s/Live-interview';
import { useToast } from '../../context/ToastContext';

const InterviewDetailsModal = ({
  interview,
  open,
  onClose,
  onCopyLink,
  onSendInvitation,
  sendingInvite,
  onJoin,
}) => {
  const toast = useToast();
  const [downloadingIcs, setDownloadingIcs] = useState(false);

  if (!interview) return null;

  const statusKey = (interview.status || 'upcoming').toLowerCase();
  const isJoinable = statusKey === 'upcoming' || statusKey === 'live';
  const isEditable = statusKey === 'upcoming';
  const scheduledDate = interview.scheduledAt ? new Date(interview.scheduledAt) : null;
  const meetingLink =
    interview.meetingLink ||
    (interview.meetingId ? `${window.location.origin}/meeting/${interview.meetingId}` : '');

  const handleDownloadIcs = async () => {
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
      toast.success('Calendar (.ics) downloaded.');
    } catch {
      toast.error('Failed to download .ics file.');
    } finally {
      setDownloadingIcs(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={interview.title || interview.topic || 'Interview Details'}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4 text-xs">
        {interview.description && (
          <p className="text-sm dark:text-slate-300 text-slate-600 leading-relaxed">
            {interview.description}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl dark:bg-darkBg bg-slate-50 border dark:border-darkBorder border-slate-200">
            <span className="dark:text-slate-400 text-slate-500 block">Candidate</span>
            <span className="font-bold dark:text-white text-slate-900 mt-0.5 block">
              {interview.candidateName || 'Not specified'}
            </span>
            {interview.candidateEmail && (
              <span className="dark:text-slate-400 text-[#64748B] flex items-center gap-1 mt-1 truncate">
                <Mail className="w-3 h-3 text-[#F97316] shrink-0" />
                {interview.candidateEmail}
              </span>
            )}
          </div>

          <div className="p-3 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0]">
            <span className="dark:text-slate-400 text-[#64748B] block">Host / Interviewer</span>
            <span className="font-bold dark:text-white text-[#0F172A] mt-0.5 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#F97316]" />
              {interview.interviewerName || 'Assigned Host'}
            </span>
            {interview.interviewerEmail && (
              <span className="dark:text-slate-400 text-[#64748B] block mt-1 truncate">
                {interview.interviewerEmail}
              </span>
            )}
          </div>

          <div className="p-3 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0]">
            <span className="dark:text-slate-400 text-[#64748B] flex items-center gap-1">
              <Calendar className="w-3 h-3 text-[#F97316]" /> Date & Time
            </span>
            <span className="font-bold dark:text-white text-[#0F172A] mt-0.5 block">
              {scheduledDate && !Number.isNaN(scheduledDate.getTime())
                ? scheduledDate.toLocaleString('en-US', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    timeZone: interview.timezone || undefined,
                  })
                : 'Not scheduled'}{' '}
              ({interview.timezone || 'UTC'})
            </span>
          </div>

          <div className="p-3 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0]">
            <span className="dark:text-slate-400 text-[#64748B] flex items-center gap-1">
              <Timer className="w-3 h-3 text-[#F97316]" /> Duration & Status
            </span>
            <span className="font-bold dark:text-white text-[#0F172A] mt-0.5 flex items-center gap-2">
              <Clock className="w-3 h-3 text-[#F97316]" />
              {interview.duration ? `${interview.duration} mins` : '--'} •{' '}
              <span className="capitalize">{statusKey}</span>
            </span>
          </div>
        </div>

        {/* Participant Delivery Statuses */}
        {Array.isArray(interview.participants) && interview.participants.length > 0 && (
          <div className="p-3 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] space-y-2">
            <span className="font-bold dark:text-slate-200 text-[#0F172A] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#F97316]" />
              Participants & Invitation Status
            </span>
            <div className="space-y-1.5">
              {interview.participants.map((p) => (
                <div
                  key={p.email}
                  className="flex items-center justify-between gap-2 py-1 border-b last:border-b-0 dark:border-darkBorder/60 border-[#E2E8F0]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold dark:text-white text-[#0F172A]">
                      {p.name}
                    </span>{' '}
                    <span className="dark:text-slate-400 text-[#64748B]">
                      ({p.role}) — {p.email}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      p.invitationStatus === 'sent'
                        ? 'bg-[#16A34A]/10 text-[#16A34A]'
                        : p.invitationStatus === 'failed'
                        ? 'bg-[#DC2626]/10 text-[#DC2626]'
                        : 'bg-[#D97706]/10 text-[#D97706]'
                    }`}
                  >
                    {p.invitationStatus || 'pending'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {interview.instructions && (
          <div className="p-3 rounded-xl dark:bg-darkBg bg-slate-50 border dark:border-darkBorder border-slate-200">
            <span className="font-bold dark:text-slate-200 text-slate-800 block mb-1">
              Instructions
            </span>
            <p className="dark:text-slate-400 text-slate-600 leading-relaxed">
              {interview.instructions}
            </p>
          </div>
        )}

        {meetingLink && (
          <div className="p-3 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Link2 className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
              <span className="truncate font-mono text-[11px] dark:text-slate-300 text-[#0F172A]">
                {meetingLink}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onCopyLink(meetingLink)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[#F97316] hover:bg-orange-500/10 shrink-0 cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              Copy
            </button>
          </div>
        )}

        {/* Calendar & Invite Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t dark:border-darkBorder border-[#E2E8F0]">
          <div className="flex flex-wrap items-center gap-2">
            {interview.googleCalendarUrl && (
              <a
                href={interview.googleCalendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-slate-200 dark:hover:bg-slate-800 border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50"
              >
                <Calendar className="w-3.5 h-3.5 text-[#F97316]" />
                Google Calendar
              </a>
            )}
            <button
              type="button"
              disabled={downloadingIcs}
              onClick={handleDownloadIcs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-slate-200 dark:hover:bg-slate-800 border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#F97316]" />
              {downloadingIcs ? 'Saving...' : '.ICS'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isEditable && onSendInvitation && (
              <button
                type="button"
                disabled={sendingInvite}
                onClick={() => onSendInvitation(interview)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-orange-400 border-orange-200 text-[#F97316] hover:bg-orange-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingInvite
                  ? 'Sending...'
                  : interview.invitationStatus === 'sent'
                  ? 'Resend Invite'
                  : 'Send Invite'}
              </button>
            )}
            {isJoinable && (
              <button
                type="button"
                onClick={() => onJoin(interview)}
                className="hv-btn-primary text-xs"
              >
                <Video className="w-3.5 h-3.5" />
                Join Meeting
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default InterviewDetailsModal;
