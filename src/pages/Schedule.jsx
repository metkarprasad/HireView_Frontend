import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  Shield,
  Plus,
  Trash2,
  Send,
  Save,
  AlertCircle,
  Loader2,
  Globe,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateScheduleForm } from '../utils/FormRequired';
import {
  handleScheduleLiverInterviewAPI,
  getLiveInterviewByIdAPI,
  updateLiveInterviewAPI,
} from '../Redux/API\'s/Live-interview';
import MeetingConfirmationCard from '../components/oneOnOne/MeetingConfirmationCard';

const DURATION_PRESETS = [15, 30, 45, 60, 90];
const INTERVIEW_TYPES = [
  'Technical',
  'System Design',
  'Behavioral',
  'HR',
  'Panel',
  'Screening',
];
const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
  'Australia/Sydney',
];

const getLocalDateAndTime = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date(Date.now() + 60 * 60 * 1000);
  if (Number.isNaN(d.getTime())) return { date: '', time: '10:00' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

const createIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `hv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const Schedule = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const isEditMode = Boolean(editId);

  const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const defaultSlot = getLocalDateAndTime();

  const [loadingExisting, setLoadingExisting] = useState(Boolean(editId));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [createdInterview, setCreatedInterview] = useState(null);
  const [useCustomDuration, setUseCustomDuration] = useState(false);

  const idempotencyKeyRef = useRef(createIdempotencyKey());

  const [form, setForm] = useState({
    title: '',
    description: '',
    interviewType: 'Technical',
    date: defaultSlot.date,
    startTime: defaultSlot.time,
    duration: 45,
    timezone: TIMEZONES.includes(detectedTz) ? detectedTz : 'UTC',
    hostName: user?.username || '',
    hostEmail: user?.email || '',
    candidateName: '',
    candidateEmail: '',
    participants: [],
    instructions: '',
    accessSettings: {
      autoGenerateLink: true,
      waitingRoomEnabled: true,
      allowJoinBeforeHost: false,
      requireHostAuth: true,
      allowGuests: true,
      accessLevel: 'invite_only',
    },
  });

  // Populate host info once auth user loads (in create mode)
  useEffect(() => {
    if (!isEditMode && user) {
      setForm((prev) => ({
        ...prev,
        hostName: prev.hostName || user.username || '',
        hostEmail: prev.hostEmail || user.email || '',
      }));
    }
  }, [user, isEditMode]);

  // Load existing interview if editing/rescheduling
  useEffect(() => {
    if (!editId) return;
    let active = true;
    const loadExisting = async () => {
      setLoadingExisting(true);
      setFormError('');
      try {
        const res = await getLiveInterviewByIdAPI(editId);
        const item = res.data?.interview;
        if (!item || !active) return;

        const slot = getLocalDateAndTime(item.scheduledAt);
        const extraParticipants = (item.participants || []).filter(
          (p) =>
            p.email !== item.candidateEmail &&
            p.email !== item.interviewerEmail
        );
        const presetMatch = DURATION_PRESETS.includes(Number(item.duration));
        setUseCustomDuration(!presetMatch);

        setForm({
          title: item.title || '',
          description: item.description || '',
          interviewType: item.interviewType || 'Technical',
          date: slot.date,
          startTime: slot.time,
          duration: Number(item.duration) || 45,
          timezone: item.timezone || detectedTz,
          hostName: item.interviewerName || item.host?.name || user?.username || '',
          hostEmail: item.interviewerEmail || item.host?.email || user?.email || '',
          candidateName: item.candidateName || item.candidate?.name || '',
          candidateEmail: item.candidateEmail || item.candidate?.email || '',
          participants: extraParticipants.map((p) => ({
            name: p.name || '',
            email: p.email || '',
            role: p.role || 'guest',
          })),
          instructions: item.instructions || '',
          accessSettings: {
            autoGenerateLink: item.accessSettings?.autoGenerateLink !== false,
            waitingRoomEnabled: item.accessSettings?.waitingRoomEnabled !== false,
            allowJoinBeforeHost: Boolean(item.accessSettings?.allowJoinBeforeHost),
            requireHostAuth: item.accessSettings?.requireHostAuth !== false,
            allowGuests: item.accessSettings?.allowGuests !== false,
            accessLevel: item.accessSettings?.accessLevel || 'invite_only',
          },
        });
      } catch (err) {
        if (active) {
          setFormError(err.response?.data?.message || 'Unable to load interview for editing.');
        }
      } finally {
        if (active) setLoadingExisting(false);
      }
    };
    loadExisting();
    return () => {
      active = false;
    };
  }, [editId, detectedTz, user]);

  const computedEndTime = (() => {
    if (!form.date || !form.startTime || !form.duration) return '--';
    const start = new Date(`${form.date}T${form.startTime}`);
    if (Number.isNaN(start.getTime())) return '--';
    const end = new Date(start.getTime() + Number(form.duration) * 60000);
    return end.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  })();

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const updateSetting = (key, value) => {
    setForm((prev) => ({
      ...prev,
      accessSettings: { ...prev.accessSettings, [key]: value },
    }));
  };

  const addParticipantRow = () => {
    setForm((prev) => ({
      ...prev,
      participants: [...prev.participants, { name: '', email: '', role: 'guest' }],
    }));
  };

  const updateParticipantRow = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      participants: prev.participants.map((item, idx) =>
        idx === index ? { ...item, [key]: value } : item
      ),
    }));
  };

  const removeParticipantRow = (index) => {
    setForm((prev) => ({
      ...prev,
      participants: prev.participants.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async ({ sendInvitations }) => {
    if (submitting) return;
    setFormError('');

    const { isValid, errors } = validateScheduleForm(form);
    setFieldErrors(errors);
    if (!isValid) {
      setFormError(Object.values(errors)[0] || 'Please fix the highlighted form errors.');
      return;
    }

    const scheduledIso = new Date(`${form.date}T${form.startTime}`).toISOString();
    const cleanParticipants = form.participants
      .filter((p) => String(p.email || '').trim())
      .map((p) => ({
        name: String(p.name || '').trim(),
        email: String(p.email || '').trim().toLowerCase(),
        role: p.role || 'guest',
      }));

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      interviewType: form.interviewType,
      scheduledAt: scheduledIso,
      duration: Number(form.duration),
      timezone: form.timezone,
      hostName: form.hostName.trim(),
      hostEmail: form.hostEmail.trim().toLowerCase(),
      candidateName: form.candidateName.trim(),
      candidateEmail: form.candidateEmail.trim().toLowerCase(),
      participants: cleanParticipants,
      instructions: form.instructions.trim(),
      accessSettings: form.accessSettings,
      ...(isEditMode
        ? { notifyParticipants: sendInvitations }
        : { sendInvitations, idempotencyKey: idempotencyKeyRef.current }),
    };

    setSubmitting(true);
    try {
      const response = isEditMode
        ? await updateLiveInterviewAPI(editId, payload)
        : await handleScheduleLiverInterviewAPI(payload);

      const savedInterview = response.data?.interview;
      if (savedInterview) {
        setCreatedInterview(savedInterview);
        if (response.data?.deliverySummary?.failedInRun > 0) {
          toast.error(response.data?.message || 'Meeting saved, but email delivery failed.');
        } else {
          toast.success(response.data?.message || 'Interview scheduled successfully!');
        }
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Failed to schedule interview. Please check your inputs and try again.';
      setFormError(msg);
      if (err.response?.data?.errors) {
        setFieldErrors(err.response.data.errors);
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingExisting) {
    return (
      <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg flex items-center justify-center p-8">
        <div className="flex items-center gap-3 text-sm font-semibold dark:text-slate-300 text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#F97316]" />
          Loading interview schedule...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] dark:bg-darkBg bg-[#F8FAFC] transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <header className="border-b dark:border-darkBorder border-[#E2E8F0] pb-5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight dark:text-white text-[#0F172A]">
            {createdInterview
              ? 'Interview Confirmation'
              : isEditMode
              ? 'Edit & Reschedule Interview'
              : 'Schedule One-on-One Interview'}
          </h1>
          <p className="mt-1.5 text-sm dark:text-slate-400 text-slate-500">
            {createdInterview
              ? 'Review your generated meeting link, calendar options, and participant invitation statuses.'
              : 'Configure meeting details, participants, access controls, and send invitations automatically or later.'}
          </p>
        </header>

        {createdInterview ? (
          <MeetingConfirmationCard interview={createdInterview} isEditMode={isEditMode} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit({ sendInvitations: true });
            }}
            className="space-y-6"
          >
            {formError && (
              <div className="p-4 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/25 text-[#DC2626] dark:text-red-400 text-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* Section 1: Meeting Information */}
            <section className="hv-card p-6 space-y-5">
              <h2 className="text-base font-bold dark:text-white text-[#0F172A] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#F97316]" />
                Meeting Information
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Meeting Title *
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="e.g., Senior Frontend Architecture Round"
                    className={`hv-input ${
                      fieldErrors.title
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : ''
                    }`}
                  />
                  {fieldErrors.title && (
                    <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.title}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Interview Type
                  </label>
                  <select
                    value={form.interviewType}
                    onChange={(e) => updateField('interviewType', e.target.value)}
                    className="hv-input"
                  >
                    {INTERVIEW_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Timezone
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                    <select
                      value={form.timezone}
                      onChange={(e) => updateField('timezone', e.target.value)}
                      className="hv-input pl-10"
                    >
                      {!TIMEZONES.includes(form.timezone) && (
                        <option value={form.timezone}>{form.timezone}</option>
                      )}
                      {TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Interview Date *
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => updateField('date', e.target.value)}
                    className={`hv-input ${
                      fieldErrors.date
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : ''
                    }`}
                  />
                  {fieldErrors.date && (
                    <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.date}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A]">
                      Start Time *
                    </label>
                    <span className="text-[11px] dark:text-slate-400 text-[#64748B] flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#F97316]" />
                      Ends: {computedEndTime}
                    </span>
                  </div>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => updateField('startTime', e.target.value)}
                    className={`hv-input ${
                      fieldErrors.startTime || fieldErrors.scheduledAt
                        ? 'border-[#DC2626] focus:border-[#DC2626]'
                        : ''
                    }`}
                  />
                  {(fieldErrors.startTime || fieldErrors.scheduledAt) && (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {fieldErrors.startTime || fieldErrors.scheduledAt}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Duration (Minutes) *
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {DURATION_PRESETS.map((mins) => {
                      const active = !useCustomDuration && Number(form.duration) === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            setUseCustomDuration(false);
                            updateField('duration', mins);
                          }}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#F97316] border-[#F97316] text-white'
                              : 'dark:bg-darkBg dark:border-darkBorder dark:text-slate-300 bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#F97316]/50'
                          }`}
                        >
                          {mins} min
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setUseCustomDuration(true)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        useCustomDuration
                          ? 'bg-[#F97316] border-[#F97316] text-white'
                          : 'dark:bg-darkBg dark:border-darkBorder dark:text-slate-300 bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#F97316]/50'
                      }`}
                    >
                      Custom
                    </button>

                    {useCustomDuration && (
                      <input
                        type="number"
                        min={15}
                        max={480}
                        value={form.duration}
                        onChange={(e) => updateField('duration', e.target.value)}
                        className="w-28 hv-input py-2 text-xs font-semibold"
                      />
                    )}
                  </div>
                  {fieldErrors.duration && (
                    <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.duration}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Meeting Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="Agenda, evaluation scope, or role overview..."
                    className="hv-input resize-y"
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Host & Participants */}
            <section className="hv-card p-6 space-y-5">
              <h2 className="text-base font-bold dark:text-white text-[#0F172A] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#F97316]" />
                Host & Participants
              </h2>

              {/* Host Info */}
              <div className="p-4 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#F97316]" />
                  Host / Interviewer
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold dark:text-slate-400 text-[#64748B] mb-1">
                      Host Name *
                    </label>
                    <input
                      type="text"
                      value={form.hostName}
                      onChange={(e) => updateField('hostName', e.target.value)}
                      className={`hv-input py-2 ${
                        fieldErrors.hostName ? 'border-[#DC2626]' : ''
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold dark:text-slate-400 text-[#64748B] mb-1">
                      Host Email *
                    </label>
                    <input
                      type="email"
                      value={form.hostEmail}
                      onChange={(e) => updateField('hostEmail', e.target.value)}
                      className={`hv-input py-2 ${
                        fieldErrors.hostEmail ? 'border-[#DC2626]' : ''
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Primary Candidate */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Candidate Name *
                  </label>
                  <input
                    type="text"
                    value={form.candidateName}
                    onChange={(e) => updateField('candidateName', e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className={`hv-input ${
                      fieldErrors.candidateName ? 'border-[#DC2626]' : ''
                    }`}
                  />
                  {fieldErrors.candidateName && (
                    <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.candidateName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                    Candidate Email *
                  </label>
                  <input
                    type="email"
                    value={form.candidateEmail}
                    onChange={(e) => updateField('candidateEmail', e.target.value)}
                    placeholder="candidate@example.com"
                    className={`hv-input ${
                      fieldErrors.candidateEmail ? 'border-[#DC2626]' : ''
                    }`}
                  />
                  {fieldErrors.candidateEmail && (
                    <p className="mt-1 text-xs text-[#DC2626]">{fieldErrors.candidateEmail}</p>
                  )}
                </div>
              </div>

              {/* Additional Participants */}
              <div className="space-y-3 pt-2 border-t dark:border-darkBorder border-[#E2E8F0]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider dark:text-slate-300 text-[#0F172A]">
                      Additional Participants
                    </p>
                    <p className="text-[11px] dark:text-slate-400 text-[#64748B]">
                      Invite co-interviewers, panelists, or guest observers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addParticipantRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border dark:border-darkBorder dark:text-orange-400 dark:hover:bg-slate-800 border-orange-200 text-[#F97316] hover:bg-orange-50 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Participant
                  </button>
                </div>

                {form.participants.map((p, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0]"
                  >
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => updateParticipantRow(idx, 'name', e.target.value)}
                      placeholder="Name"
                      className="sm:col-span-4 px-3 py-2 rounded-lg border text-xs outline-none dark:bg-darkCard dark:border-darkBorder dark:text-white bg-white border-[#E2E8F0]"
                    />
                    <input
                      type="email"
                      value={p.email}
                      onChange={(e) => updateParticipantRow(idx, 'email', e.target.value)}
                      placeholder="participant@example.com"
                      className={`sm:col-span-4 px-3 py-2 rounded-lg border text-xs outline-none dark:bg-darkCard dark:text-white bg-white ${
                        fieldErrors[`participant_${idx}`]
                          ? 'border-[#DC2626]'
                          : 'dark:border-darkBorder border-[#E2E8F0]'
                      }`}
                    />
                    <select
                      value={p.role}
                      onChange={(e) => updateParticipantRow(idx, 'role', e.target.value)}
                      className="sm:col-span-3 px-3 py-2 rounded-lg border text-xs outline-none dark:bg-darkCard dark:border-darkBorder dark:text-white bg-white border-[#E2E8F0]"
                    >
                      <option value="interviewer">Interviewer</option>
                      <option value="candidate">Candidate</option>
                      <option value="guest">Guest</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeParticipantRow(idx)}
                      aria-label="Remove participant"
                      className="sm:col-span-1 p-2 rounded-lg text-[#DC2626] hover:bg-[#DC2626]/10 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 3: Meeting Settings & Instructions */}
            <section className="hv-card p-6 space-y-5">
              <h2 className="text-base font-bold dark:text-white text-[#0F172A] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#F97316]" />
                Meeting Access & Security Settings
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                {[
                  {
                    key: 'autoGenerateLink',
                    label: 'Generate meeting link automatically',
                    desc: 'Creates a unique Meeting ID and cryptographic invite token',
                  },
                  {
                    key: 'waitingRoomEnabled',
                    label: 'Enable waiting room',
                    desc: 'Host admits participants before entering the live room',
                  },
                  {
                    key: 'allowJoinBeforeHost',
                    label: 'Allow participants to join before host',
                    desc: 'Participants can enter the room prior to host arrival',
                  },
                  {
                    key: 'requireHostAuth',
                    label: 'Require host authentication',
                    desc: 'Host must be signed in to manage the meeting',
                  },
                  {
                    key: 'allowGuests',
                    label: 'Allow guest participants',
                    desc: 'Invited candidates/guests can join using their secure link',
                  },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="p-3.5 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] flex items-start gap-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(form.accessSettings[opt.key])}
                      onChange={(e) => updateSetting(opt.key, e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#F97316] rounded cursor-pointer"
                    />
                    <div>
                      <span className="font-bold dark:text-white text-[#0F172A] block">
                        {opt.label}
                      </span>
                      <span className="text-[11px] dark:text-slate-400 text-[#64748B]">
                        {opt.desc}
                      </span>
                    </div>
                  </label>
                ))}

                <div className="p-3.5 rounded-xl dark:bg-darkBg bg-[#F8FAFC] border dark:border-darkBorder border-[#E2E8F0] space-y-1.5">
                  <label className="font-bold dark:text-white text-[#0F172A] block">
                    Meeting Access Permission
                  </label>
                  <select
                    value={form.accessSettings.accessLevel}
                    onChange={(e) => updateSetting('accessLevel', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border text-xs outline-none dark:bg-darkCard dark:border-darkBorder dark:text-white bg-white border-[#E2E8F0]"
                  >
                    <option value="invite_only">Invite Link Token Required</option>
                    <option value="authenticated_only">Signed-In HireView Users Only</option>
                    <option value="anyone_with_link">Anyone with Meeting ID / Link</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-[#0F172A] mb-2">
                  Interview Instructions (Included in Email & Calendar)
                </label>
                <textarea
                  rows={3}
                  value={form.instructions}
                  onChange={(e) => updateField('instructions', e.target.value)}
                  placeholder="e.g., Please join 10 minutes early to verify camera and microphone permissions."
                  className="hv-input resize-y"
                />
              </div>
            </section>

            {/* Footer Submit Options */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <Link
                to="/live-interview"
                className="hv-btn-secondary text-xs text-center"
              >
                Cancel
              </Link>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit({ sendInvitations: false })}
                  className="hv-btn-secondary text-xs disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-[#F97316]" />
                  {isEditMode ? 'Save Changes Only' : 'Save Without Sending (Send Later)'}
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="hv-btn-primary text-xs px-6 py-2.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {submitting
                    ? 'Saving...'
                    : isEditMode
                    ? 'Save & Notify Participants'
                    : 'Schedule & Send Invitations'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Schedule;
