const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (email) => EMAIL_REGEX.test(String(email || '').trim());

export const validateScheduleForm = ({
  title,
  hostName,
  hostEmail,
  candidateName,
  candidateEmail,
  date,
  startTime,
  duration,
  participants = [],
}) => {
  const errors = {};

  if (!String(title || '').trim() || String(title).trim().length < 3) {
    errors.title = 'Meeting title must be at least 3 characters.';
  }

  if (!String(hostName || '').trim()) {
    errors.hostName = 'Host name is required.';
  }

  if (!isValidEmail(hostEmail)) {
    errors.hostEmail = 'Enter a valid host email address.';
  }

  if (!String(candidateName || '').trim()) {
    errors.candidateName = 'Candidate name is required.';
  }

  if (!isValidEmail(candidateEmail)) {
    errors.candidateEmail = 'Enter a valid candidate email address.';
  }

  if (!date) {
    errors.date = 'Interview date is required.';
  }

  if (!startTime) {
    errors.startTime = 'Start time is required.';
  }

  if (date && startTime) {
    const startDate = new Date(`${date}T${startTime}`);
    if (Number.isNaN(startDate.getTime())) {
      errors.startTime = 'Invalid date or time.';
    } else if (startDate.getTime() <= Date.now()) {
      errors.startTime = 'Interview must be scheduled for a future date and time.';
    }
  }

  const numericDuration = Number(duration);
  if (!Number.isFinite(numericDuration) || numericDuration < 15 || numericDuration > 480) {
    errors.duration = 'Duration must be between 15 and 480 minutes.';
  }

  participants.forEach((p, idx) => {
    if (String(p.email || '').trim() && !isValidEmail(p.email)) {
      errors[`participant_${idx}`] = `Participant #${idx + 1} email is invalid.`;
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

const FormRequired = (value, type, required = true) => {
  if (type === 'date') {
    if (!value) {
      return { type, error: Boolean(required), message: 'Date and time is required.' };
    }
    const selected = new Date(value).getTime();
    if (Number.isNaN(selected) || selected <= Date.now()) {
      return { type, error: true, message: 'Please select a future date and time.' };
    }
    return { type, error: false, message: 'Valid date and time.' };
  }

  if (type === 'topic' || type === 'title') {
    if (!String(value || '').trim()) {
      return { type, error: Boolean(required), message: 'Interview title is required.' };
    }
    if (String(value).trim().length < 3) {
      return { type, error: true, message: 'Title must be at least 3 characters.' };
    }
    return { type, error: false, message: 'Valid title.' };
  }

  return { type, error: false, message: '' };
};

export default FormRequired;
