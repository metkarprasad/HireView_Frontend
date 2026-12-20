import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../context/SocketContext';
import {
  Mic,
  MicOff,
  Send,
  Timer,
  AlertTriangle,
  ChevronRight,
  Sparkles,
  HelpCircle
} from 'lucide-react';

const TIMER_SECONDS = 180; // 3 minutes per question

const Interview = () => {
  const { socket, joinInterview, startInterview, submitAnswer, enabled } = useSocket();
  const { token } = useAuth(); // ensure token available for socket auth
  const { id } = useParams();
  const navigate = useNavigate();
  const { apiUrl } = useAuth();
  const toast = useToast();

  // Active Session State
  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [answerText, setAnswerText] = useState('');
  const [attempt, setAttempt] = useState(null);

  // Speech Recognition States
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  // Loaders & Error handlers
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Timer Ref
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const timerRef = useRef(null);

  // Initialize Speech Recognition
  useEffect(() => {
    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            setAnswerText((prev) => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + finalTranscript);
          }
        };

        recognition.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      }
    } catch (err) {
      console.warn('Speech recognition is not supported or failed to initialize:', err);
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors during unmount
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleAttempt = (attemptData) => {
      setAttempt(attemptData);
    };
    const handleQuestion = (question) => {
      const nextText = typeof question === 'object' ? (question?.questionText || '') : (question || '');
      if (nextText) setCurrentQuestion(nextText);
      setQuestionIndex((prev) => prev + 1);
    };
    const handleFeedback = (feedback) => {
      toast.info(feedback?.message || 'Feedback received');
    };
    const handleCompleted = () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
      setIsListening(false);
      navigate(`/history/${id}`, { replace: true });
    };
    const handleUnavailable = (payload) => {
      if (timerRef.current) clearInterval(timerRef.current);
      setError(payload?.message || 'This interview session is no longer active.');
      setLoading(false);
    };
    socket.on('attemptCreated', handleAttempt);
    socket.on('question', handleQuestion);
    socket.on('feedback', handleFeedback);
    socket.on('interviewCompleted', handleCompleted);
    socket.on('interviewUnavailable', handleUnavailable);
    return () => {
      socket.off('attemptCreated', handleAttempt);
      socket.off('question', handleQuestion);
      socket.off('feedback', handleFeedback);
      socket.off('interviewCompleted', handleCompleted);
      socket.off('interviewUnavailable', handleUnavailable);
    };
  }, [socket, id, navigate, toast]);

  // Fetch / Resume Session on mount (and on bfcache pageshow)
  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${apiUrl}/interviews/${id}`);
        if (!active) return;
        const data = res.data.interview;

        if (!data) {
          setError('Interview session not found.');
          setLoading(false);
          return;
        }

        if (data.status === 'completed') {
          if (timerRef.current) clearInterval(timerRef.current);
          navigate(`/history/${id}`, { replace: true });
          return;
        }

        if (data.status === 'cancelled' || data.status === 'missed') {
          if (timerRef.current) clearInterval(timerRef.current);
          setError(`This interview session was ${data.status} and is no longer active.`);
          setLoading(false);
          return;
        }

        setSession(data);
        setTotalQuestions(data.questionLimit || 5);

        // Find currently unanswered question
        const questionsList = data.questions || [];
        const unansweredIdx = questionsList.findIndex((q) => !q.answerText);

        if (unansweredIdx !== -1) {
          setCurrentQuestion(questionsList[unansweredIdx].questionText);
          setQuestionIndex(unansweredIdx);
        } else if (questionsList.length > 0) {
          // If all answered in DB but status not updated, we handle as fallback
          setCurrentQuestion(questionsList[questionsList.length - 1].questionText);
          setQuestionIndex(questionsList.length - 1);
        }

        setError('');
        setLoading(false);

        if (enabled && socket && id) {
          joinInterview(id);
          startInterview(id);
        }
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load active interview session.');
        console.error(err);
        setLoading(false);
      }
    };

    loadSession();

    const handlePageShow = (event) => {
      if (event.persisted) {
        loadSession();
      }
    };
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      active = false;
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [id, apiUrl, navigate, enabled, socket, joinInterview, startInterview]);

  // Handle Question Timer Countdowns
  useEffect(() => {
    if (loading || submitting || error) return;

    setTimeLeft(TIMER_SECONDS);
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          // Auto submit answer when timer runs out
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [questionIndex, loading, submitting, error]);

  const handleAutoSubmit = () => {
    // Submit whatever the candidate has written so far (or a placeholder if empty)
    const finalAnswer = answerText.trim() || "(No response recorded - Time Expired)";
    submitAnswerRequest(finalAnswer);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast.warning('Speech Recognition is not supported by your current browser. Please type your response.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!answerText.trim()) {
      toast.error('Please enter a response before submitting.');
      return;
    }
    submitAnswerRequest(answerText.trim());
  };

  const submitAnswerRequest = async (answer) => {
    // Stop recording if listening
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      if (socket && enabled) {
        submitAnswer(id, attempt?.id, answer);
      } else {
        const res = await axios.post(`${apiUrl}/interviews/submit`, {
          interviewId: id,
          answerText: answer,
        });
        if (res.data.status === 'completed') {
          navigate(`/history/${id}`, { replace: true });
          return;
        }
        if (res.data.nextQuestion) {
          setCurrentQuestion(res.data.nextQuestion?.questionText || res.data.nextQuestion);
          setQuestionIndex((prev) => prev + 1);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit response');
    } finally {
      setAnswerText('');
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressPercentage = ((questionIndex) / totalQuestions) * 100;

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex flex-col justify-center items-center bg-[#F8FAFC] dark:bg-darkBg px-4">
        <div className="relative w-10 h-10 mb-3">
          <div className="absolute inset-0 border-[3px] border-orange-500/20 rounded-full"></div>
          <div className="absolute inset-0 border-[3px] border-t-[#F97316] rounded-full animate-spin"></div>
        </div>
        <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Preparing interview session...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full hv-card p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-red-50 dark:bg-red-500/10 text-[#DC2626] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">Session Unavailable</h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/', { replace: true })}
            className="hv-btn-primary px-5 py-2 text-xs sm:text-sm cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header Dashboard Context */}
        <div className="hv-card flex justify-between items-center px-5 py-4">
          <div>
            <h1 className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-white">
              {session?.technology || session?.interviewType} Interview
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 font-medium mt-0.5">
              Difficulty: <span className="text-[#F97316] font-semibold">{session?.difficulty}</span>
            </p>
          </div>

          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-sm font-semibold tabular-nums ${
            timeLeft < 30 
              ? 'text-[#DC2626] bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/25'
              : 'text-[#0F172A] dark:text-slate-200 bg-[#F8FAFC] dark:bg-darkBg border-[#E2E8F0] dark:border-darkBorder'
          }`}>
            <Timer className="w-4 h-4 text-[#F97316]" />
            {formatTime(timeLeft)}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#64748B] dark:text-slate-400">
            <span>Progress: {Math.round(progressPercentage)}%</span>
            <span className="tabular-nums">Question {questionIndex + 1} of {totalQuestions}</span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-darkBorder h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#F97316] h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
        </div>

        {/* Question Panel */}
        <div className="hv-card p-6 sm:p-7 min-h-[12rem] flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-orange-50 dark:bg-orange-500/10 border border-orange-200/80 dark:border-orange-500/25 text-[#F97316] text-xs font-semibold flex items-center justify-center">
                Q
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                Interview Prompt
              </span>
            </div>
            
            {submitting ? (
              <div className="space-y-3 animate-pulse py-3">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
              </div>
            ) : (
              <p className="text-base sm:text-lg font-medium text-[#0F172A] dark:text-slate-100 leading-relaxed">
                {currentQuestion}
              </p>
            )}
          </div>
        </div>

        {/* Input Panel */}
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div className="hv-card focus-within:border-[#F97316] transition-colors overflow-hidden">
            
            {submitting ? (
              <div className="h-48 flex flex-col justify-center items-center gap-3">
                <div className="relative w-8 h-8">
                  <div className="absolute inset-0 border-2 border-orange-500/20 rounded-full"></div>
                  <div className="absolute inset-0 border-2 border-t-[#F97316] rounded-full animate-spin"></div>
                </div>
                <p className="text-xs text-[#F97316] font-semibold">Evaluating answer...</p>
              </div>
            ) : (
              <>
                <textarea
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Type your structured explanation here... Be specific and outline relevant trade-offs or implementation details."
                  rows={8}
                  className="w-full p-5 outline-none bg-transparent text-[#0F172A] dark:text-white text-sm resize-none placeholder-[#64748B] dark:placeholder-slate-500 leading-relaxed"
                />

                {/* Speech indicator bar */}
                {isListening && (
                  <div className="px-5 py-2 bg-orange-50 dark:bg-orange-500/10 flex items-center gap-2 border-t border-b border-orange-200/70 dark:border-darkBorder text-[#F97316] text-xs font-medium">
                    <span className="w-2 h-2 bg-[#F97316] rounded-full animate-pulse"></span>
                    Microphone active. Speak clearly to dictate your response...
                  </div>
                )}

                {/* Toolbar */}
                <div className="px-5 py-3.5 bg-[#F8FAFC] dark:bg-darkBg/60 border-t border-[#E2E8F0] dark:border-darkBorder flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleListening}
                      className={`px-3.5 py-2 rounded-lg border transition-colors flex items-center gap-2 text-xs font-semibold cursor-pointer ${
                        isListening
                          ? 'bg-[#DC2626] text-white border-[#DC2626]'
                          : 'border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard text-[#0F172A] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                      title={isListening ? 'Stop Recording' : 'Start Speech to Text'}
                    >
                      {isListening ? (
                        <>
                          <MicOff className="w-3.5 h-3.5" />
                          Stop Dictation
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5 text-[#F97316]" />
                          Dictate Response
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={!answerText.trim() || submitting}
                    className="hv-btn-primary px-4 py-2 text-xs sm:text-sm cursor-pointer"
                  >
                    Submit Answer
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </form>

      </div>
    </div>
  );
};

export default Interview;
