export const INTERVIEW_TYPE_IDS = ['ai', 'live', 'resume'];

export const resolveInterviewTypeParam = (search, fallback = 'ai') => {
  const params = new URLSearchParams(search || '');
  const raw = String(params.get('type') || '').toLowerCase();
  if (INTERVIEW_TYPE_IDS.includes(raw)) return raw;
  return INTERVIEW_TYPE_IDS.includes(fallback) ? fallback : 'ai';
};
