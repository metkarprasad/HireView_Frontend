import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AIInterviewer from '../components/AIInterviewer';
import CandidateFeed from '../components/CandidateFeed';
import CodeEditor from '../components/CodeEditor';
import { Play, Square, FastForward, Power, Video, Volume2, Loader2, AlertTriangle } from 'lucide-react';
import { ttsService } from '../services/ttsService';
import { sttService } from '../services/sttService';
import { useInterviewRecorder } from '../features/recording/hooks/useInterviewRecorder';
import RecordingStatus from '../features/recording/components/RecordingStatus';

const LiveInterview = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket, joinInterview, startInterview, enabled } = useSocket();
  const { token, apiUrl } = useAuth();
  const toast = useToast();

  // Phase 2 & 3: Browser Video Recording Hook with Supabase Storage Upload Queue
  const {
    status: recordingStatus,
    durationSeconds: recordingDuration,
    chunkCount,
    totalSizeBytes,
    uploadStats,
    error: recordingError,
    mediaStream,
    startRecording,
    stopRecording,
  } = useInterviewRecorder({
    attemptOrInterviewId: id,
    onError: (err) => toast.error(err),
  });

  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [interviewState, setInterviewState] = useState('idle'); // idle | started | completed
  const [attemptId, setAttemptId] = useState(null);
  const [showConfirmEnd, setShowConfirmEnd] = useState(false);
  const [codingRequired, setCodingRequired] = useState(false);
  const [codingMetadata, setCodingMetadata] = useState(null);
  const [endsAt, setEndsAt] = useState(null);
  const [interviewerConfig, setInterviewerConfig] = useState(null);
  const [timeRemainingDisplay, setTimeRemainingDisplay] = useState('');

  const candidateFeedRef = useRef(null);
  const completingRef = useRef(false);
  const redirectTimeoutRef = useRef(null);
  const stopRecordingRef = useRef(stopRecording);

  useEffect(() => {
    stopRecordingRef.current = stopRecording;
  }, [stopRecording]);

  const cleanupActiveResources = useCallback(() => {
    if (redirectTimeoutRef.current) {
      clearTimeout(redirectTimeoutRef.current);
      redirectTimeoutRef.current = null;
    }
    setIsListening(false);
    ttsService.cancel();
    sttService.stop();
    candidateFeedRef.current?.stopMedia?.();
  }, []);

  const applyQuestionPayload = useCallback((question) => {
    if (typeof question === 'object' && question !== null) {
      setCurrentQuestion(question.questionText || '');
      const isCoding = Boolean(question.codingRequired || question.questionType === 'coding');
      setCodingRequired(isCoding);
      if (isCoding) {
        setCodingMetadata({
          language: question.language || 'javascript',
          starterCode: question.starterCode || '',
        });
      } else {
        setCodingMetadata(null);
      }
    } else {
      setCurrentQuestion(question || '');
      setCodingRequired(false);
      setCodingMetadata(null);
    }
  }, []);

  // Verify interview status before opening camera or joining active session
  const verifySessionStatus = useCallback(async ({ silent = false } = {}) => {
    if (!id || !apiUrl) return;
    if (!silent) {
      setCheckingSession(true);
    }
    try {
      const res = await axios.get(`${apiUrl}/interviews/${id}`);
      const interview = res.data?.interview;
      if (!interview) {
        setSessionError('Interview session not found.');
        setCheckingSession(false);
        return;
      }

      if (interview.status === 'completed') {
        completingRef.current = true;
        setInterviewState('completed');
        cleanupActiveResources();
        try {
          await stopRecordingRef.current?.();
        } catch {
          // Ignore recorder stop issues when already completed
        }
        navigate(`/history/${id}`, { replace: true });
        return;
      }

      if (interview.status === 'cancelled' || interview.status === 'missed') {
        cleanupActiveResources();
        setSessionError(`This interview session was ${interview.status} and is no longer active.`);
        setCheckingSession(false);
        return;
      }

      setAttemptId(interview._id || id);
      if (interview.endsAt) setEndsAt(new Date(interview.endsAt));
      if (interview.interviewerConfig) setInterviewerConfig(interview.interviewerConfig);

      const questionsList = Array.isArray(interview.questions) ? interview.questions : [];
      const hasProgress = questionsList.length > 1 || Boolean(questionsList[0]?.answerText);

      if (interview.status === 'started' && hasProgress) {
        const activeQuestion =
          questionsList.find((q) => !q.answerText) || questionsList[questionsList.length - 1];
        if (activeQuestion) {
          applyQuestionPayload(activeQuestion);
        }
        setInterviewState('started');
      }

      setSessionError('');
      setCheckingSession(false);
    } catch (err) {
      setSessionError(
        err.response?.data?.message || 'Unable to load this interview session.'
      );
      setCheckingSession(false);
    }
  }, [id, apiUrl, navigate, cleanupActiveResources, applyQuestionPayload]);

  useEffect(() => {
    completingRef.current = false;
    setCheckingSession(true);
    setSessionError('');
    setInterviewState('idle');
    setCurrentQuestion('');
    setTranscript('');
    verifySessionStatus();

    const handlePageShow = (event) => {
      if (event.persisted) {
        verifySessionStatus({ silent: true });
      }
    };
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      cleanupActiveResources();
    };
  }, [id, verifySessionStatus, cleanupActiveResources]);

  // Join interview room only after verifying session is active (not completed/cancelled)
  useEffect(() => {
    if (
      enabled &&
      socket &&
      token &&
      id &&
      !checkingSession &&
      !sessionError &&
      interviewState !== 'completed'
    ) {
      joinInterview(id);
    }
  }, [enabled, socket, token, id, checkingSession, sessionError, interviewState, joinInterview]);

  // Listen for AI questions and interview completion
  useEffect(() => {
    if (!socket) return;
    
    const handleAttemptCreated = (attempt) => {
      if (attempt?.id) setAttemptId(attempt.id);
      if (attempt?.endsAt) setEndsAt(new Date(attempt.endsAt));
      if (attempt?.interviewerConfig) setInterviewerConfig(attempt.interviewerConfig);
    };

    const handleQuestion = (question) => {
      applyQuestionPayload(question);
      setInterviewState('started');
      setIsListening(false); // Stop listening when a new question arrives
    };
    
    const handleCompleted = async () => {
      if (completingRef.current) return;
      completingRef.current = true;
      setInterviewState('completed');
      cleanupActiveResources();
      toast.success('Interview completed! Finalizing recording and redirecting to report...');
      try {
        await stopRecordingRef.current?.();
      } catch (recErr) {
        console.warn('Error finalizing recording on complete:', recErr);
      }
      redirectTimeoutRef.current = setTimeout(() => {
        navigate(`/history/${id}`, { replace: true });
      }, 1200);
    };

    const handleUnavailable = (payload) => {
      cleanupActiveResources();
      setSessionError(payload?.message || 'This interview session is no longer active.');
    };

    socket.on('attemptCreated', handleAttemptCreated);
    socket.on('question', handleQuestion);
    socket.on('interviewCompleted', handleCompleted);
    socket.on('interviewUnavailable', handleUnavailable);
    
    return () => {
      socket.off('attemptCreated', handleAttemptCreated);
      socket.off('question', handleQuestion);
      socket.off('interviewCompleted', handleCompleted);
      socket.off('interviewUnavailable', handleUnavailable);
    };
  }, [socket, navigate, id, toast, cleanupActiveResources, applyQuestionPayload]);

  // Timer logic
  useEffect(() => {
    if (!endsAt || interviewState === 'completed') return;

    const interval = setInterval(() => {
      const now = new Date();
      const diffMs = endsAt.getTime() - now.getTime();

      if (diffMs <= 0) {
        clearInterval(interval);
        setTimeRemainingDisplay('00:00');
        if (interviewState === 'started') {
          toast.warning('Interview time is up! Generating final report...');
          setIsListening(false);
          // If time is up, trigger a submit with what they have (or a skip) to force completion
          if (socket && attemptId) {
             socket.emit('submitAnswer', { interviewId: id, attemptId, answer: transcript || '[Time limit reached]' });
          }
        }
        return;
      }

      const totalSeconds = Math.floor(diffMs / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      setTimeRemainingDisplay(
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [endsAt, interviewState, transcript, socket, id, attemptId]);

  // Emit transcript to backend when updated (while listening)
  useEffect(() => {
    if (!socket || !isListening) return;
    if (transcript) {
      // In a real scenario, this might trigger live AI evaluation or just log it.
      // We will wait for them to click "Stop Listening" to trigger next step.
    }
  }, [socket, transcript, id, isListening]);

  const handleStartInterview = async () => {
    setInterviewState('started');
    startInterview(id);
    toast.info('Starting interview...');
    // Phase 2: Start local browser recording and Phase 1 backend lifecycle
    await startRecording();
  };

  const handleStopListening = () => {
    setIsListening(false);
    toast.success('Response recorded.');
  };

  const handleNextQuestion = () => {
    if (!transcript.trim() && !codingRequired) {
      toast.warning("Please provide an answer before moving to the next question.");
      return;
    }
    // Submit answer to socket to get the next question
    if (socket && attemptId) {
      socket.emit('submitAnswer', { interviewId: id, attemptId, answer: transcript });
      setTranscript(''); // reset for next question
      toast.info('Generating next question...');
    }
  };

  const handleCodeSubmit = (code) => {
    if (!code.trim()) {
      toast.warning("Please write some code before submitting.");
      return;
    }
    if (socket && attemptId) {
      socket.emit('submitAnswer', { interviewId: id, attemptId, answer: code });
      toast.info('Evaluating code and generating next question...');
    }
  };

  const handleSkipQuestion = () => {
    if (socket && attemptId) {
      socket.emit('skipQuestion', { interviewId: id, attemptId });
      setTranscript(''); // reset for next question
      toast.info('Skipping question... Generating new one.');
    }
  };

  const handleRepeatQuestion = () => {
    if (currentQuestion) {
      ttsService.speak(currentQuestion);
    }
  };

  const handleEndInterview = () => {
    setShowConfirmEnd(true);
  };

  const confirmEndInterview = async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    setShowConfirmEnd(false);
    setInterviewState('completed');
    toast.info('Ending interview session and finalizing report...');
    cleanupActiveResources();
    try {
      const completePromise = axios.post(`${apiUrl}/interviews/${id}/complete`).catch((apiErr) => {
        if (socket && socket.connected) {
          socket.emit('endInterview', { interviewId: id, attemptId });
        }
        throw apiErr;
      });
      const recorderPromise = Promise.resolve(stopRecordingRef.current?.()).catch((recErr) => {
        console.warn('Error finalizing recording on end:', recErr);
      });
      await Promise.allSettled([recorderPromise, completePromise]);
    } catch (err) {
      console.warn('Error completing interview on end:', err.message);
    } finally {
      navigate(`/history/${id}`, { replace: true });
    }
  };

  const toggleCamera = () => {
    if (candidateFeedRef.current) {
      candidateFeedRef.current.toggleCamera();
    }
  };

  // Determine Avatar State
  let avatarState = 'idle';
  if (interviewState === 'started') {
    if (isListening) {
      avatarState = 'thinking'; // Listening to candidate
    } else {
      avatarState = 'speaking';
    }
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#0B0F17] flex flex-col items-center justify-center p-6 text-slate-200">
        <Loader2 className="w-9 h-9 animate-spin text-[#F97316] mb-3" />
        <p className="text-sm font-medium text-slate-300">Verifying interview session...</p>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="min-h-screen bg-[#0B0F17] flex items-center justify-center p-6 text-slate-100">
        <div className="max-w-md w-full rounded-xl border border-slate-800 bg-[#111827] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-[#DC2626] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-white">Interview Unavailable</h2>
          <p className="text-sm text-slate-400 leading-relaxed">{sessionError}</p>
          <button
            type="button"
            onClick={() => navigate('/ai-interview', { replace: true })}
            className="w-full hv-btn-primary px-5 py-2.5 text-sm cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-between p-4 md:p-8">
      {/* Header */}
      <div className="w-full max-w-6xl flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
            Live Session
          </h1>
          <RecordingStatus
            status={recordingStatus}
            durationSeconds={recordingDuration}
            chunkCount={chunkCount}
            totalSizeBytes={totalSizeBytes}
            uploadStats={uploadStats}
            error={recordingError}
          />
        </div>
        
        {timeRemainingDisplay && (
          <div className={`px-4 py-2 rounded-lg font-mono text-lg font-bold shadow-inner ${timeRemainingDisplay.startsWith('0') && parseInt(timeRemainingDisplay.split(':')[1]) < 60 && parseInt(timeRemainingDisplay.split(':')[0]) < 5 ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
            ⏱ {timeRemainingDisplay}
          </div>
        )}

        <button 
          onClick={handleEndInterview}
          className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20"
        >
          <Power className="w-4 h-4" />
          End Interview
        </button>
      </div>

      {/* Main Video Grids */}
      <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 mb-8">
        <div className="w-full h-full min-h-[400px]">
          <AIInterviewer question={currentQuestion} avatarState={avatarState} interviewerConfig={interviewerConfig || {}} />
        </div>
        <div className="w-full h-full min-h-[400px] flex flex-col gap-4">
          
          {codingRequired ? (
            <CodeEditor 
              language={codingMetadata?.language}
              starterCode={codingMetadata?.starterCode}
              onSubmit={handleCodeSubmit}
            />
          ) : (
            <>
              <div className="flex-1 relative rounded-2xl overflow-hidden shadow-lg border border-slate-700 bg-slate-900">
                <CandidateFeed 
                  ref={candidateFeedRef}
                  interviewId={id} 
                  stream={mediaStream}
                  onTranscript={setTranscript} 
                  isListening={isListening}
                  setIsListening={setIsListening}
                />
              </div>
              
              {/* Transcript Box */}
              <div className="h-32 bg-slate-900 rounded-xl border border-slate-700 p-4 overflow-y-auto">
                <h3 className="text-xs uppercase tracking-widest text-slate-500 font-bold mb-2">Live Transcript</h3>
                <p className="text-slate-300 text-sm">{transcript || <span className="text-slate-600 italic">Waiting for speech...</span>}</p>
              </div>
            </>
          )}

        </div>
      </div>

      {/* Control Bar */}
      <div className="w-full max-w-2xl bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-700 p-4 shadow-2xl flex flex-wrap items-center justify-center gap-4">
        
        {interviewState === 'idle' && (
          <button 
            onClick={handleStartInterview}
            className="flex items-center gap-2 bg-[#F97316] hover:bg-[#EA580C] text-white px-6 py-2.5 rounded-lg font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Start AI Interview
          </button>
        )}

        {interviewState === 'started' && (
          <>
            <button 
              onClick={() => setIsListening(!isListening)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold transition-colors cursor-pointer ${isListening ? 'bg-[#DC2626] hover:bg-red-700 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white'}`}
            >
              {isListening ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              {isListening ? 'Stop Listening' : 'Start Answering'}
            </button>

            <button 
              onClick={handleNextQuestion}
              disabled={isListening}
              className="flex items-center gap-2 bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              Next Question
              <FastForward className="w-4 h-4 fill-current" />
            </button>

            <div className="w-px h-8 bg-slate-700 mx-2"></div>

            <button 
              onClick={handleRepeatQuestion}
              className="p-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors tooltip"
              title="Repeat Question"
            >
              <Volume2 className="w-5 h-5" />
            </button>

            <button 
              onClick={handleSkipQuestion}
              disabled={isListening}
              className="p-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-slate-300 transition-colors tooltip"
              title="Skip Question"
            >
              <FastForward className="w-5 h-5" />
            </button>

            <button 
              onClick={toggleCamera}
              className="p-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors tooltip"
              title="Toggle Camera"
            >
              <Video className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirmEnd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-2">End Interview?</h3>
            <p className="text-slate-400 mb-6">Are you sure you want to end this interview? Your progress so far will be saved, but you won't be able to resume this session.</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowConfirmEnd(false)}
                className="px-4 py-2 text-slate-300 hover:bg-slate-800 rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
              <button 
                onClick={confirmEndInterview}
                className="px-4 py-2 bg-red-500 hover:bg-red-400 text-white rounded-lg transition-colors font-medium shadow-lg shadow-red-500/20"
              >
                End Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveInterview;
