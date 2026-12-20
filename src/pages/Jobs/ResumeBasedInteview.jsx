import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
  UploadCloud,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Play,
  Briefcase,
  Code2,
  GraduationCap,
  Award,
  SlidersHorizontal,
  Volume2,
  ArrowRight,
  Clock,
  Layers,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ttsService } from '../../services/ttsService';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = /\.(pdf|docx)$/i;
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const SESSION_DURATIONS = [
  {
    value: 0.5,
    label: '30 Minutes',
    subtitle: 'Focused adaptive interview',
    allocation: '5m Intro · 8m Intermediate · 10m Deep Dive · 5m Situational · 2m Closing',
  },
  {
    value: 0.75,
    label: '45 Minutes',
    subtitle: 'Comprehensive deep-dive session',
    allocation: '7m Intro · 11m Intermediate · 17m Deep Dive · 7m Situational · 3m Closing',
  },
];

const formatBytes = (bytes) => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const ResumeBasedInterview = () => {
  const { apiUrl } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Step 1: Upload & Analysis state
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analyzedResume, setAnalyzedResume] = useState(null);

  // Step 2: Duration-only Interview Configuration
  const [duration, setDuration] = useState(0.5);
  const [starting, setStarting] = useState(false);

  // Interviewer Persona Config (reusing existing ttsService pattern)
  const [voices, setVoices] = useState([]);
  const [interviewerConfig, setInterviewerConfig] = useState({
    avatar: 'professional_male',
    voiceURI: '',
    region: 'Default',
    style: 'Professional',
    speed: 1.0,
  });

  // Recent Resume-Based Sessions
  const [recentSessions, setRecentSessions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await axios.get(`${apiUrl}/interviews/history`);
      const list = Array.isArray(res.data?.interviews) ? res.data.interviews : [];
      setRecentSessions(list.filter((item) => item.interviewType === 'Resume'));
    } catch {
      setRecentSessions([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const loadVoices = () => {
      if (window.speechSynthesis) {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
        if (availableVoices.length > 0) {
          setInterviewerConfig((prev) => {
            if (prev.voiceURI) return prev;
            const preferred = availableVoices.find((v) => v.lang.includes('en')) || availableVoices[0];
            return { ...prev, voiceURI: preferred.voiceURI, region: preferred.lang };
          });
        }
      }
    };
    loadVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const validateAndSelectFile = (file) => {
    setFileError('');
    if (!file) return;

    const validExt = ALLOWED_EXT.test(file.name || '');
    const validMime = ALLOWED_MIMES.has(String(file.type || '').toLowerCase());
    if (!validExt && !validMime) {
      setFileError('Invalid file format. Please upload a PDF or DOCX resume.');
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setFileError('File exceeds the maximum allowed size of 5 MB.');
      return;
    }

    if (file.size === 0) {
      setFileError('The selected file is empty.');
      return;
    }

    setSelectedFile(file);
    setAnalyzedResume(null);
    setUploadProgress(0);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) validateAndSelectFile(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setAnalyzedResume(null);
    setFileError('');
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAnalyzeResume = async () => {
    if (!selectedFile) {
      setFileError('Please select a PDF or DOCX resume first.');
      return;
    }

    setAnalyzing(true);
    setFileError('');
    setUploadProgress(15);

    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);

      const res = await axios.post(`${apiUrl}/interviews/resume/analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            const pct = Math.min(85, Math.round((evt.loaded / evt.total) * 85));
            setUploadProgress(pct);
          }
        },
      });

      setUploadProgress(100);
      const resumeObj = res.data?.resume;
      if (!resumeObj) {
        throw new Error('Unexpected response from resume analyzer.');
      }

      setAnalyzedResume(resumeObj);
      toast.success('Resume analyzed! Select your session duration to begin.');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        'Failed to process resume. Please verify the file and try again.';
      setFileError(message);
      setUploadProgress(0);
      toast.error(message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStartInterview = async () => {
    if (!analyzedResume?._id) {
      toast.error('Please upload and analyze your resume before starting.');
      return;
    }

    setStarting(true);
    try {
      const profile = analyzedResume.parsedProfile || {};
      const res = await axios.post(`${apiUrl}/interviews/start`, {
        interviewType: 'Resume',
        resumeId: analyzedResume._id,
        difficulty: analyzedResume.recommendedDifficulty || 'Intermediate',
        experience: typeof profile.experienceYears === 'number' ? profile.experienceYears : 0,
        duration,
        focusAreas: analyzedResume.recommendedFocusAreas || [],
        isScheduled: false,
        interviewerConfig,
      });

      const { interviewId } = res.data;
      toast.success('Adaptive resume interview ready. Entering session...');
      navigate(`/live-interview/${interviewId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to start resume-based interview.');
    } finally {
      setStarting(false);
    }
  };

  const profile = analyzedResume?.parsedProfile || null;
  const verifiedCompanies = (profile?.companyResearch || []).filter(
    (c) => c.confidence && c.confidence !== 'unavailable'
  );
  const selectedDurationPlan =
    SESSION_DURATIONS.find((d) => d.value === duration) || SESSION_DURATIONS[0];

  return (
    <div className="min-h-[calc(100vh-4rem)] dark:bg-darkBg bg-lightBg transition-colors duration-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Page Header */}
        <header className="border-b border-slate-200 dark:border-slate-800 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Resume-Based AI Interview
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Upload your resume for deep profile analysis and an adaptive, conversational interview progressing naturally from fundamentals to project deep dives and situational scenarios.
          </p>
        </header>

        {/* Workflow Progress Indicator */}
        <ol className="grid grid-cols-3 gap-3 text-xs">
          {[
            { num: 1, title: 'Upload Resume', done: Boolean(selectedFile) || Boolean(analyzedResume), active: !analyzedResume },
            { num: 2, title: 'AI Profile & Context', done: Boolean(analyzedResume), active: Boolean(analyzing) },
            { num: 3, title: 'Select Duration & Start', done: false, active: Boolean(analyzedResume) },
          ].map((step) => (
            <li
              key={step.num}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 ${
                step.done
                  ? 'border-green-200 dark:border-green-500/30 bg-green-50/70 dark:bg-green-500/5 text-[#16A34A] dark:text-green-400'
                  : step.active
                  ? 'border-[#F97316] bg-orange-50/70 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400'
                  : 'border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard text-[#64748B] dark:text-slate-400'
              }`}
            >
              <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[11px] font-semibold shrink-0">
                {step.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.num}
              </span>
              <span className="font-medium truncate">{step.title}</span>
            </li>
          ))}
        </ol>

        {/* Step 1: Resume Upload Card */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                1. Upload Candidate Resume
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Supported formats: PDF and DOCX up to 5 MB.
              </p>
            </div>
            {analyzedResume && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                Analysis complete
              </span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
            className="hidden"
          />

          {!selectedFile ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-[#F97316] bg-orange-50/60 dark:bg-orange-500/10'
                  : 'border-[#CBD5E1] dark:border-slate-700 hover:border-[#F97316] bg-[#F8FAFC] dark:bg-darkBg/50'
              }`}
            >
              <div className="w-10 h-10 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-darkCard flex items-center justify-center mx-auto mb-3 text-[#F97316]">
                <UploadCloud className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Drag and drop your resume here, or click to browse
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                PDF or DOCX • Max file size 5 MB
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-darkBg/60 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-orange-50 dark:bg-orange-500/10 border border-orange-200/80 dark:border-orange-500/20 text-[#F97316] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatBytes(selectedFile.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-darkCard disabled:opacity-50 cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={handleRemoveFile}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
                    aria-label="Remove selected file"
                  >
                    <X className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>

              {(analyzing || uploadProgress > 0) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {analyzing
                        ? uploadProgress < 85
                          ? 'Uploading resume...'
                          : 'Analyzing resume profile & researching career context...'
                        : 'Ready'}
                    </span>
                    <span className="tabular-nums font-medium">{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#F97316] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {!analyzedResume && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={handleAnalyzeResume}
                    className="hv-btn-primary px-4 py-2 text-xs sm:text-sm cursor-pointer"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing Resume...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Analyze Resume with AI
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {fileError && (
            <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{fileError}</span>
            </div>
          )}
        </section>

        {/* Step 2: Deep Extracted Resume Profile */}
        {profile && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  2. Analyzed Candidate Profile & Context
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  The AI interviewer calibrates stage depth automatically using this profile.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {profile.candidateName && (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                    {profile.candidateName}
                  </span>
                )}
                {typeof profile.experienceYears === 'number' && (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400 border border-orange-200 dark:border-orange-500/20">
                    {profile.experienceYears} yrs experience • {analyzedResume.recommendedDifficulty}
                  </span>
                )}
              </div>
            </div>

            {profile.summary && (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {profile.summary}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(profile.skills?.length > 0 || profile.languagesAndFrameworks?.length > 0) && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-[#F97316]" />
                    Technical Stack
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(
                      new Set([
                        ...(profile.languagesAndFrameworks || []),
                        ...(profile.skills || []),
                        ...(profile.databases || []),
                        ...(profile.tools || []),
                      ])
                    )
                      .slice(0, 18)
                      .map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-darkBg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                        >
                          {skill}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {profile.projects?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#F97316]" />
                    Projects ({profile.projects.length})
                  </h3>
                  <div className="space-y-2">
                    {profile.projects.slice(0, 3).map((proj, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-darkBg/50 text-xs space-y-1"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {proj.name}
                        </div>
                        {(proj.candidateContribution || proj.summary) && (
                          <p className="text-slate-600 dark:text-slate-400 line-clamp-2">
                            {proj.candidateContribution || proj.summary}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {profile.roles?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-[#F97316]" />
                    Employment History
                  </h3>
                  <div className="space-y-2">
                    {profile.roles.slice(0, 3).map((role, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-darkBg/50 text-xs"
                      >
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {role.title} {role.company ? `• ${role.company}` : ''}
                        </p>
                        {role.duration && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {role.duration}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(profile.education?.length > 0 || profile.certifications?.length > 0) && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#F97316]" />
                    Education & Certifications
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {profile.education?.map((edu, idx) => (
                      <li key={`edu-${idx}`}>• {edu}</li>
                    ))}
                    {profile.certifications?.map((cert, idx) => (
                      <li key={`cert-${idx}`} className="flex items-center gap-1.5">
                        <Award className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>{cert}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {verifiedCompanies.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#F97316]" />
                  Researched Public Company Context
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {verifiedCompanies.map((comp, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-darkBg/50 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {comp.companyName}
                        </span>
                        {comp.industry && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {comp.industry}
                          </span>
                        )}
                      </div>
                      {comp.productsSummary && (
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                          {comp.productsSummary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Step 3: Duration-Only Interview Configuration */}
        {analyzedResume && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard p-5 sm:p-6 space-y-6">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#F97316]" />
                3. Session Duration & Launch
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Select your session duration. The AI dynamically paces questions across introduction, intermediate, deep-dive, and situational stages.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SESSION_DURATIONS.map((opt) => {
                const selected = duration === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDuration(opt.value)}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer space-y-1.5 ${
                      selected
                        ? 'border-[#F97316] bg-orange-50/70 dark:bg-orange-500/10'
                        : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-darkBg hover:border-[#F97316]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#F97316]" />
                        {opt.label}
                      </span>
                      {selected && (
                        <CheckCircle2 className="w-4 h-4 text-[#F97316] dark:text-orange-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{opt.subtitle}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      {opt.allocation}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-darkBg/50 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">Adaptive Flow ({selectedDurationPlan.label}):</strong>{' '}
              The interviewer begins with a natural introduction, explores your hands-on stack and company experience, dives deep into your listed projects, evaluates real-world workplace judgement, and wraps up within the time limit.
            </div>

            {/* AI Interviewer Persona */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  AI Interviewer Voice & Persona
                </span>
                <button
                  type="button"
                  onClick={() =>
                    ttsService.speak(
                      `Hello, I have reviewed your resume and will conduct your ${interviewerConfig.style.toLowerCase()} interview today.`,
                      {
                        voiceURI: interviewerConfig.voiceURI,
                        speed: interviewerConfig.speed,
                      }
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F97316] dark:text-orange-400 hover:underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Preview Voice
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <select
                  aria-label="Avatar"
                  value={interviewerConfig.avatar}
                  onChange={(e) =>
                    setInterviewerConfig({ ...interviewerConfig, avatar: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-darkBg text-slate-700 dark:text-slate-200 outline-none"
                >
                  <option value="professional_male">Professional Male</option>
                  <option value="professional_female">Professional Female</option>
                </select>

                <select
                  aria-label="Voice"
                  value={interviewerConfig.voiceURI}
                  onChange={(e) => {
                    const v = voices.find((item) => item.voiceURI === e.target.value);
                    setInterviewerConfig({
                      ...interviewerConfig,
                      voiceURI: e.target.value,
                      region: v?.lang || 'Default',
                    });
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-darkBg text-slate-700 dark:text-slate-200 outline-none"
                >
                  {voices.length === 0 ? (
                    <option value="">Default System Voice</option>
                  ) : (
                    voices.map((v, i) => (
                      <option key={i} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))
                  )}
                </select>

                <select
                  aria-label="Speaking Style"
                  value={interviewerConfig.style}
                  onChange={(e) =>
                    setInterviewerConfig({ ...interviewerConfig, style: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-darkBg text-slate-700 dark:text-slate-200 outline-none"
                >
                  <option value="Professional">Professional</option>
                  <option value="Friendly">Friendly</option>
                  <option value="Conversational">Conversational</option>
                  <option value="Strict/Technical">Strict / Technical</option>
                </select>

                <select
                  aria-label="Speaking Speed"
                  value={interviewerConfig.speed}
                  onChange={(e) =>
                    setInterviewerConfig({
                      ...interviewerConfig,
                      speed: parseFloat(e.target.value),
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-darkBg text-slate-700 dark:text-slate-200 outline-none"
                >
                  <option value={0.8}>Slow (0.8x)</option>
                  <option value={1.0}>Normal (1.0x)</option>
                  <option value={1.2}>Fast (1.2x)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={starting}
                onClick={handleStartInterview}
                className="hv-btn-primary px-5 py-2.5 text-sm cursor-pointer"
              >
                {starting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Preparing Interview...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    Start {selectedDurationPlan.label} Interview
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* Recent Resume-Based Sessions */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-darkCard overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Resume-Based Sessions
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {recentSessions.length} session{recentSessions.length === 1 ? '' : 's'}
            </span>
          </div>

          {loadingHistory ? (
            <div className="p-5 space-y-2 animate-pulse">
              <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : recentSessions.length === 0 ? (
            <p className="p-6 text-xs text-center text-slate-500 dark:text-slate-400">
              Your completed and active resume-based interviews will appear here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentSessions.slice(0, 6).map((session) => {
                const isCompleted = session.status === 'completed';
                return (
                  <div
                    key={session._id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {session.resumeData?.fileName || session.technology || 'Resume Interview'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
                        <span>{Math.round((session.duration || 0.5) * 60)} min</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(session.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        {isCompleted && session.overallFeedback?.score !== undefined && (
                          <>
                            <span>•</span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              Score: {Math.round(session.overallFeedback.score)}%
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isCompleted ? (
                        <Link
                          to={`/history/${session._id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] dark:text-orange-400 hover:underline"
                        >
                          View Report
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <Link
                          to={`/live-interview/${session._id}`}
                          className="hv-btn-primary px-3 py-1.5 text-xs"
                        >
                          Resume Session
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ResumeBasedInterview;
