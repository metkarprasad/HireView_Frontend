/**
 * Pure report data normalization and scoring helpers for HireView Individual Interview Reports.
 * Strictly derives metrics from actual stored evaluation data; never invents missing scores.
 */

export const getScoreTone = (score) => {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return {
      label: 'Not Evaluated',
      badge: 'text-[#64748B] dark:text-slate-400 bg-slate-100 dark:bg-slate-800/70 border-[#E2E8F0] dark:border-slate-700',
      text: 'text-[#64748B] dark:text-slate-300',
      bar: 'bg-slate-400',
      hex: '#64748B',
    };
  }
  const num = Number(score);
  if (num >= 80) {
    return {
      label: 'Strong',
      badge: 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/25',
      text: 'text-[#16A34A] dark:text-green-400',
      bar: 'bg-[#16A34A]',
      hex: '#16A34A',
    };
  }
  if (num >= 60) {
    return {
      label: 'Developing',
      badge: 'text-[#D97706] dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/25',
      text: 'text-[#D97706] dark:text-amber-400',
      bar: 'bg-[#D97706]',
      hex: '#D97706',
    };
  }
  return {
    label: 'Needs Attention',
    badge: 'text-[#DC2626] dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25',
    text: 'text-[#DC2626] dark:text-red-400',
    bar: 'bg-[#DC2626]',
    hex: '#DC2626',
  };
};

export const getStatusTone = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'completed') {
    return 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/25';
  }
  if (s === 'cancelled' || s === 'missed') {
    return 'text-[#DC2626] dark:text-red-400 bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25';
  }
  if (s === 'live' || s === 'started' || s === 'ongoing') {
    return 'text-[#F97316] dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/25';
  }
  if (s === 'scheduled' || s === 'upcoming') {
    return 'text-[#2563EB] dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/25';
  }
  return 'text-[#64748B] dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-[#E2E8F0] dark:border-slate-700';
};

export const formatDurationDisplay = ({ startedAt, endedAt, durationHours, durationMinutes, durationSeconds }) => {
  if (startedAt && endedAt) {
    const diffMs = new Date(endedAt).getTime() - new Date(startedAt).getTime();
    if (diffMs > 30000 && diffMs < 12 * 3600 * 1000) {
      const mins = Math.round(diffMs / 60000);
      if (mins >= 60) {
        const hrs = Math.floor(mins / 60);
        const rem = mins % 60;
        return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
      }
      return `${mins}m`;
    }
  }
  if (typeof durationSeconds === 'number' && durationSeconds > 0) {
    const mins = Math.max(1, Math.round(durationSeconds / 60));
    return `${mins}m`;
  }
  if (typeof durationMinutes === 'number' && durationMinutes > 0) {
    return durationMinutes >= 60
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60 ? `${durationMinutes % 60}m` : ''}`.trim()
      : `${durationMinutes}m`;
  }
  if (typeof durationHours === 'number' && durationHours > 0) {
    const mins = Math.round(durationHours * 60);
    return mins >= 60 && mins % 60 !== 0
      ? `${Math.floor(mins / 60)}h ${mins % 60}m`
      : `${mins}m`;
  }
  return 'Not recorded';
};

export const formatTimestampMs = (ms) => {
  if (ms === null || ms === undefined || Number.isNaN(Number(ms))) return '00:00';
  const totalSeconds = Math.max(0, Math.floor(Number(ms) / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const toCleanTextList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((v) => String(v || '').trim()).filter(Boolean);
  }
  const str = String(value).trim();
  if (!str || str.toLowerCase() === 'none') return [];
  return [str];
};

const normalizeQuestionPercentage = (q) => {
  const rawScore = q?.feedback?.score;
  if (typeof rawScore !== 'number' && typeof q?.feedback?.percentage !== 'number') {
    return null;
  }
  if (typeof q?.feedback?.percentage === 'number' && q.feedback.percentage >= 0) {
    return Math.round(Math.max(0, Math.min(100, q.feedback.percentage)));
  }
  const maxScore = q?.feedback?.maxScore || (rawScore <= 10 && rawScore > 0 ? 10 : 100);
  return maxScore > 0 ? Math.round(Math.max(0, Math.min(100, (rawScore / maxScore) * 100))) : 0;
};

const buildSkillAssessments = (interview, questions, isHR) => {
  const skills = [];

  if (isHR) {
    const hrDimensions = [
      { key: 'communication', label: 'Communication Clarity' },
      { key: 'professionalism', label: 'Professionalism & Poise' },
      { key: 'clarity', label: 'Structured Articulation' },
      { key: 'teamwork', label: 'Collaboration & Teamwork' },
      { key: 'adaptability', label: 'Adaptability' },
      { key: 'selfAwareness', label: 'Self-Awareness' },
      { key: 'careerMotivation', label: 'Role & Career Alignment' },
    ];
    const overall = interview?.overallFeedback || {};
    hrDimensions.forEach((dim) => {
      const val = overall[dim.key];
      if (typeof val === 'number' && !Number.isNaN(val)) {
        const rounded = Math.round(Math.max(0, Math.min(100, val)));
        skills.push({
          id: dim.key,
          name: dim.label,
          category: 'Behavioral Competency',
          score: rounded,
          maxScore: 100,
          questionCount: questions.length,
          explanation: `Assessed from HR behavioral responses across ${questions.length || 1} prompt${questions.length === 1 ? '' : 's'}.`,
          strengths: toCleanTextList(overall.strengths).slice(0, 2),
          improvements: toCleanTextList(overall.weakAreas).slice(0, 2),
        });
      }
    });
    return skills;
  }

  // Group technical questions by explicit topic/skillsTested or fallback to phase
  const groupMap = new Map();
  questions.forEach((q, idx) => {
    const tags = Array.isArray(q.skillsTested) && q.skillsTested.length > 0
      ? q.skillsTested
      : [q.topic || q.phase || 'Core Fundamentals'];

    const pct = normalizeQuestionPercentage(q);
    if (pct === null) return;

    tags.forEach((rawTag) => {
      const tag = String(rawTag || '').trim();
      if (!tag) return;
      if (!groupMap.has(tag)) {
        groupMap.set(tag, {
          name: tag,
          category: q.questionType === 'coding' || q.codingRequired ? 'Applied Coding' : 'Domain Knowledge',
          scores: [],
          comments: [],
          strengths: [],
          improvements: [],
          questionIndices: [],
        });
      }
      const entry = groupMap.get(tag);
      entry.scores.push(pct);
      entry.questionIndices.push(idx + 1);
      if (q.feedback?.comments) entry.comments.push(q.feedback.comments);
      entry.strengths.push(...toCleanTextList(q.feedback?.strengths));
      entry.improvements.push(...toCleanTextList(q.feedback?.weakAreas));
    });
  });

  groupMap.forEach((entry, key) => {
    const avg = Math.round(entry.scores.reduce((s, n) => s + n, 0) / entry.scores.length);
    skills.push({
      id: `skill-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: entry.name,
      category: entry.category,
      score: avg,
      maxScore: 100,
      questionCount: entry.questionIndices.length,
      explanation: entry.comments[0] || `Evaluated across Question${entry.questionIndices.length > 1 ? 's' : ''} ${entry.questionIndices.join(', ')}.`,
      strengths: [...new Set(entry.strengths)].slice(0, 3),
      improvements: [...new Set(entry.improvements)].slice(0, 3),
    });
  });

  // Add rubric dimensions when real sub-scores exist
  const rubricKeys = [
    { key: 'technicalAccuracy', name: 'Technical Accuracy', category: 'Evaluation Rubric' },
    { key: 'correctness', name: 'Solution Correctness', category: 'Evaluation Rubric' },
    { key: 'completeness', name: 'Depth & Completeness', category: 'Evaluation Rubric' },
  ];

  rubricKeys.forEach(({ key, name, category }) => {
    const vals = questions
      .map((q) => q.feedback?.[key])
      .filter((v) => typeof v === 'number' && !Number.isNaN(v) && (v > 0 || questions.some((q) => Boolean(q.answerText))));
    if (vals.length > 0) {
      const avg = Math.round(vals.reduce((s, n) => s + n, 0) / vals.length);
      skills.push({
        id: `rubric-${key}`,
        name,
        category,
        score: avg,
        maxScore: 100,
        questionCount: vals.length,
        explanation: `Average ${name.toLowerCase()} across ${vals.length} evaluated response${vals.length === 1 ? '' : 's'}.`,
        strengths: [],
        improvements: [],
      });
    }
  });

  return skills;
};

export const normalizeReportData = (payload) => {
  if (!payload || !payload.interview) return null;

  const kind = payload.kind === 'live' ? 'live' : 'ai';
  const interview = payload.interview;

  if (kind === 'live') {
    const attendance = Array.isArray(payload.attendance) ? payload.attendance : [];
    const chatMessages = Array.isArray(payload.chatMessages) ? payload.chatMessages : [];

    return {
      kind: 'live',
      id: interview._id || interview.id,
      meetingId: interview.meetingId || '',
      title: interview.title || 'One-on-One Live Interview',
      interviewTypeLabel: `Live • ${interview.interviewType || 'One-on-One'}`,
      status: interview.status || 'completed',
      date: interview.scheduledAt || interview.startedAt || interview.createdAt,
      durationLabel: formatDurationDisplay({
        startedAt: interview.startedAt,
        endedAt: interview.endedAt,
        durationMinutes: interview.duration,
      }),
      candidate: {
        name: interview.candidate?.name || interview.candidateName || 'Candidate',
        email: interview.candidate?.email || interview.candidateEmail || '',
      },
      interviewer: {
        name: interview.host?.name || interview.interviewerName || 'Host Interviewer',
        email: interview.host?.email || interview.interviewerEmail || '',
      },
      summaryText: interview.description || '',
      instructions: interview.instructions || '',
      overallScore: null,
      metrics: [
        {
          id: 'status',
          label: 'Session Status',
          value: String(interview.status || 'completed').replace(/^./, (c) => c.toUpperCase()),
          sublabel: interview.meetingId ? `Room ${interview.meetingId}` : 'One-on-One Session',
          scoreValue: null,
        },
        {
          id: 'duration',
          label: 'Duration',
          value: formatDurationDisplay({
            startedAt: interview.startedAt,
            endedAt: interview.endedAt,
            durationMinutes: interview.duration,
          }),
          sublabel: interview.duration ? `Scheduled ${interview.duration}m` : 'Session window',
          scoreValue: null,
        },
        {
          id: 'attendance',
          label: 'Participants Attended',
          value: String(attendance.length),
          sublabel: `${(interview.participants?.length || 0) + 1} invited`,
          scoreValue: null,
        },
        {
          id: 'messages',
          label: 'Chat Messages',
          value: String(chatMessages.length),
          sublabel: 'Session transcript log',
          scoreValue: null,
        },
      ],
      skills: [],
      questionChartData: [],
      questions: [],
      feedback: {
        overallSummary: interview.description || '',
        strengths: [],
        weakAreas: [],
        studyTopics: [],
        learningPath: [],
        recommendation: null,
        noteContent: '',
        review: null,
      },
      attendance,
      chatMessages,
      recording: payload.recording || null,
      storageConfigured: Boolean(payload.storageConfigured),
      transcript: null,
      events: [],
    };
  }

  // AI / Technical / HR Interview Report normalization
  const questions = Array.isArray(interview.questions) ? interview.questions : [];
  const analytics = payload.analytics || null;
  const attempt = payload.attempt || null;
  const codeSubmissions = Array.isArray(payload.codeSubmissions) ? payload.codeSubmissions : [];
  const events = Array.isArray(payload.events) ? payload.events : [];
  const isHR = interview.interviewType === 'HR';
  const isResume = interview.interviewType === 'Resume';

  const evaluatedQuestions = questions
    .map((q, index) => {
      const pct = normalizeQuestionPercentage(q);
      const rawScore = q.feedback?.score ?? 0;
      const maxScore = q.feedback?.maxScore ?? (rawScore <= 10 && rawScore > 0 ? 10 : 100);
      const boundedScore = Math.max(0, Math.min(rawScore, maxScore));
      const matchingCodes = codeSubmissions.filter((c) => c.questionIndex === index);

      const subScores = [];
      if (typeof q.feedback?.technicalAccuracy === 'number' && !isHR) {
        subScores.push({ label: 'Technical Accuracy', value: Math.round(q.feedback.technicalAccuracy) });
      }
      if (typeof q.feedback?.correctness === 'number' && !isHR) {
        subScores.push({ label: 'Correctness', value: Math.round(q.feedback.correctness) });
      }
      if (typeof q.feedback?.completeness === 'number' && !isHR) {
        subScores.push({ label: 'Completeness', value: Math.round(q.feedback.completeness) });
      }

      return {
        id: q._id || `q-${index}`,
        index,
        number: index + 1,
        questionText: q.questionText || '',
        answerText: q.answerText || '',
        expectedAnswer: q.expectedAnswer || '',
        topic: q.topic || q.phase || (isHR ? 'Behavioral' : interview.technology || 'Technical'),
        difficulty: q.difficulty || interview.difficulty || 'Medium',
        questionType: q.questionType || 'conceptual',
        codingRequired: Boolean(q.codingRequired),
        language: q.language || '',
        starterCode: q.starterCode || '',
        skillsTested: Array.isArray(q.skillsTested) ? q.skillsTested : [],
        score: boundedScore,
        maxScore,
        percentage: pct !== null ? pct : 0,
        isEvaluated: pct !== null,
        isAnswered: Boolean(q.answerText && q.answerText.trim().length > 0),
        comments: q.feedback?.comments || '',
        strengths: toCleanTextList(q.feedback?.strengths),
        weakAreas: toCleanTextList(q.feedback?.weakAreas),
        improvements: q.feedback?.improvements || '',
        subScores,
        codeSubmissions: matchingCodes,
      };
    });

  const answeredCount = evaluatedQuestions.filter((q) => q.isAnswered).length;
  const scoredList = evaluatedQuestions.filter((q) => q.isEvaluated);
  const avgQuestionScore =
    scoredList.length > 0
      ? Math.round(scoredList.reduce((sum, q) => sum + q.percentage, 0) / scoredList.length)
      : null;

  const overallScore =
    typeof interview.overallFeedback?.score === 'number'
      ? Math.round(interview.overallFeedback.score)
      : typeof analytics?.overallScore === 'number'
        ? Math.round(analytics.overallScore)
        : avgQuestionScore;

  const avgTechnical = (() => {
    if (isHR) return null;
    if (typeof analytics?.technicalScore === 'number') return Math.round(analytics.technicalScore);
    const vals = evaluatedQuestions
      .map((q) => q.subScores.find((s) => s.label === 'Technical Accuracy')?.value)
      .filter((v) => typeof v === 'number');
    return vals.length > 0 ? Math.round(vals.reduce((s, n) => s + n, 0) / vals.length) : null;
  })();

  const communicationScore =
    typeof analytics?.communicationScore === 'number'
      ? Math.round(analytics.communicationScore)
      : typeof interview.overallFeedback?.communication === 'number'
        ? Math.round(interview.overallFeedback.communication)
        : null;

  const problemSolvingScore = (() => {
    if (typeof analytics?.problemSolvingScore === 'number') return Math.round(analytics.problemSolvingScore);
    if (isHR) return null;
    const vals = evaluatedQuestions
      .map((q) => q.subScores.find((s) => s.label === 'Completeness')?.value)
      .filter((v) => typeof v === 'number' && v > 0);
    return vals.length > 0 ? Math.round(vals.reduce((s, n) => s + n, 0) / vals.length) : null;
  })();

  const confidenceScore =
    typeof analytics?.confidenceScore === 'number' ? Math.round(analytics.confidenceScore) : null;

  const metrics = [];
  if (overallScore !== null) {
    metrics.push({
      id: 'overall',
      label: 'Overall Score',
      value: `${overallScore}%`,
      sublabel: `${getScoreTone(overallScore).label} benchmark`,
      scoreValue: overallScore,
    });
  }
  if (avgTechnical !== null) {
    metrics.push({
      id: 'technical',
      label: 'Technical Skills',
      value: `${avgTechnical}%`,
      sublabel: `${interview.technology || 'Technical'} accuracy`,
      scoreValue: avgTechnical,
    });
  }
  if (communicationScore !== null) {
    metrics.push({
      id: 'communication',
      label: 'Communication',
      value: `${communicationScore}%`,
      sublabel: isHR ? 'Clarity & delivery' : 'Evaluated clarity',
      scoreValue: communicationScore,
    });
  }
  if (problemSolvingScore !== null) {
    metrics.push({
      id: 'problemSolving',
      label: 'Problem Solving',
      value: `${problemSolvingScore}%`,
      sublabel: 'Solution depth & edge cases',
      scoreValue: problemSolvingScore,
    });
  }
  if (confidenceScore !== null) {
    metrics.push({
      id: 'confidence',
      label: 'Confidence',
      value: `${confidenceScore}%`,
      sublabel: 'Measured voice/delivery confidence',
      scoreValue: confidenceScore,
    });
  }
  metrics.push({
    id: 'completion',
    label: 'Completion',
    value: `${answeredCount}/${evaluatedQuestions.length}`,
    sublabel:
      evaluatedQuestions.length > 0
        ? `${Math.round((answeredCount / evaluatedQuestions.length) * 100)}% questions answered`
        : 'Session logged',
    scoreValue: null,
  });

  const questionChartData = evaluatedQuestions.map((q) => ({
    name: `Q${q.number}`,
    topic: q.topic,
    score: q.percentage,
    technicalAccuracy: q.subScores.find((s) => s.label === 'Technical Accuracy')?.value ?? null,
    correctness: q.subScores.find((s) => s.label === 'Correctness')?.value ?? null,
  }));

  const skills = buildSkillAssessments(interview, questions, isHR);

  return {
    kind: 'ai',
    id: interview._id,
    title: isHR
      ? 'HR Behavioral Evaluation'
      : isResume
      ? `Resume-Based Evaluation${interview.resumeData?.fileName ? ` — ${interview.resumeData.fileName}` : ''}`
      : `${interview.technology || 'Technical'} Interview Evaluation`,
    interviewTypeLabel: `AI • ${isResume ? 'Resume-Based' : interview.interviewType || 'Technical'} (${interview.difficulty || 'Standard'})`,
    status: interview.status || 'completed',
    date: attempt?.startedAt || interview.startedAt || interview.createdAt,
    durationLabel: formatDurationDisplay({
      startedAt: attempt?.startedAt || interview.startedAt,
      endedAt: attempt?.endedAt || interview.endsAt,
      durationHours: attempt?.durationHours || interview.duration,
      durationSeconds: payload.recording?.durationSeconds,
    }),
    candidate: payload.candidate || {
      name: 'Candidate',
      email: '',
      profileImage: '',
    },
    interviewer: {
      name: `HireView AI (${interview.interviewerConfig?.style || 'Professional'})`,
      email: isHR ? 'Behavioral Assessment Engine' : `${interview.technology || 'Technical'} Assessment Engine`,
    },
    overallScore,
    metrics,
    skills,
    questionChartData,
    questions: evaluatedQuestions,
    feedback: {
      overallSummary: payload.review?.feedback || '',
      strengths: toCleanTextList(interview.overallFeedback?.strengths || analytics?.strengths),
      weakAreas: toCleanTextList(interview.overallFeedback?.weakAreas || analytics?.weaknesses),
      studyTopics: toCleanTextList(interview.overallFeedback?.studyTopics || analytics?.improvementSuggestions),
      learningPath: Array.isArray(interview.overallFeedback?.learningPath)
        ? interview.overallFeedback.learningPath
        : [],
      recommendation: null, // Not stored by evaluation backend; never fabricated
      noteContent: payload.note?.content || '',
      review: payload.review || null,
      resumeEvaluation: isResume ? interview.overallFeedback?.resumeEvaluation || null : null,
    },
    attendance: [],
    chatMessages: [],
    recording: payload.recording || null,
    storageConfigured: Boolean(payload.storageConfigured),
    transcript: payload.transcript || null,
    events,
  };
};
