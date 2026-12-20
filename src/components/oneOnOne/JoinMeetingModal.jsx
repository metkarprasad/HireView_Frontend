import React, { useState, useEffect } from 'react';
import { Video, Link2, ArrowRight } from 'lucide-react';
import Modal from '../Modal';

const JoinMeetingModal = ({ open, onClose, initialMeetingId = '', onJoinSubmit }) => {
  const [meetingInput, setMeetingInput] = useState(initialMeetingId);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setMeetingInput(initialMeetingId || '');
    setValidationError('');
  }, [initialMeetingId, open]);

  const extractMeetingTarget = (rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) return '';
    try {
      const url = new URL(trimmed);
      return `${url.pathname}${url.search}`;
    } catch {
      return trimmed;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const target = extractMeetingTarget(meetingInput);
    if (!target || target.length < 3) {
      setValidationError('Please enter a valid Meeting ID or invitation link.');
      return;
    }
    setValidationError('');
    onJoinSubmit(target);
  };

  return (
    <Modal open={open} onClose={onClose} title="Join Live Interview">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs dark:text-slate-400 text-slate-500 leading-relaxed">
          Enter the Meeting ID or paste the full invitation link shared by your interviewer.
        </p>

        <div>
          <label
            htmlFor="meeting-id-input"
            className="block text-xs font-semibold uppercase tracking-wider dark:text-slate-300 text-slate-700 mb-2"
          >
            Meeting ID or Invitation Link
          </label>
          <div className="relative">
            <Link2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="meeting-id-input"
              type="text"
              value={meetingInput}
              onChange={(e) => {
                setMeetingInput(e.target.value);
                if (validationError) setValidationError('');
              }}
              placeholder="e.g. hv-meet-84920 or https://..."
              autoFocus
              className="hv-input pl-10 pr-4 py-2.5"
            />
          </div>
          {validationError && (
            <p className="mt-1.5 text-xs text-[#DC2626] font-medium">{validationError}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="hv-btn-secondary px-4 py-2 text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!meetingInput.trim()}
            className="hv-btn-primary px-5 py-2 text-xs cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            Continue
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default JoinMeetingModal;
