import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  Calendar,
  Clock,
  UserCheck,
  ShieldCheck,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Download,
} from 'lucide-react';
import { getPublicMeetingIcsUrl } from '../../Redux/API\'s/Live-interview';

const PreJoinScreen = ({
  meeting,
  role,
  initialDisplayName = '',
  token = '',
  onJoin,
}) => {
  const [displayName, setDisplayName] = useState(initialDisplayName || '');
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [backgroundBlur, setBackgroundBlur] = useState(false);

  const [audioInputs, setAudioInputs] = useState([]);
  const [videoInputs, setVideoInputs] = useState([]);
  const [audioOutputs, setAudioOutputs] = useState([]);
  const [selectedAudioIn, setSelectedAudioIn] = useState('');
  const [selectedVideoIn, setSelectedVideoIn] = useState('');
  const [selectedAudioOut, setSelectedAudioOut] = useState('');

  const [micPermission, setMicPermission] = useState('checking'); // checking | granted | denied | unavailable
  const [camPermission, setCamPermission] = useState('checking');
  const [mediaNotice, setMediaNotice] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [testingSpeaker, setTestingSpeaker] = useState(false);

  const videoRef = useRef(null);
  const previewStreamRef = useRef(null);

  const stopPreviewTracks = useCallback(() => {
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach((track) => track.stop());
      previewStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const mics = devices.filter((d) => d.kind === 'audioinput');
      const cams = devices.filter((d) => d.kind === 'videoinput');
      const speakers = devices.filter((d) => d.kind === 'audiooutput');
      setAudioInputs(mics);
      setVideoInputs(cams);
      setAudioOutputs(speakers);

      setSelectedAudioIn((prev) => prev || mics[0]?.deviceId || '');
      setSelectedVideoIn((prev) => prev || cams[0]?.deviceId || '');
      setSelectedAudioOut((prev) => prev || speakers[0]?.deviceId || '');

      if (mics.length === 0) setMicPermission('unavailable');
      if (cams.length === 0) setCamPermission('unavailable');
    } catch {
      // ignore enumeration errors
    }
  }, []);

  const startPreview = useCallback(async () => {
    stopPreviewTracks();
    setMediaNotice('');

    if (!micEnabled && !camEnabled) {
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaNotice('Browser media devices are unavailable in this context.');
      setMicPermission('unavailable');
      setCamPermission('unavailable');
      return;
    }

    const audioConstraint = micEnabled
      ? selectedAudioIn
        ? { deviceId: { exact: selectedAudioIn }, echoCancellation: true, noiseSuppression: true }
        : { echoCancellation: true, noiseSuppression: true }
      : false;

    const videoConstraint = camEnabled
      ? selectedVideoIn
        ? { deviceId: { exact: selectedVideoIn }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 } }
      : false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audioConstraint,
        video: videoConstraint,
      });
      previewStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      if (micEnabled) {
        setMicPermission(stream.getAudioTracks().length > 0 ? 'granted' : 'unavailable');
      }
      if (camEnabled) {
        setCamPermission(stream.getVideoTracks().length > 0 ? 'granted' : 'unavailable');
      }
      await refreshDevices();
    } catch (err) {
      const isDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      if (micEnabled && camEnabled) {
        // Retry audio-only if camera failed
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraint,
            video: false,
          });
          previewStreamRef.current = audioOnly;
          setMicPermission('granted');
          setCamPermission(isDenied ? 'denied' : 'unavailable');
          setCamEnabled(false);
          setMediaNotice(
            isDenied
              ? 'Camera permission denied. Microphone preview is active.'
              : 'No camera detected. You can still join with audio.'
          );
          await refreshDevices();
          return;
        } catch {
          // fall through
        }
      }

      if (micEnabled) setMicPermission(isDenied ? 'denied' : 'unavailable');
      if (camEnabled) setCamPermission(isDenied ? 'denied' : 'unavailable');
      setMediaNotice(
        isDenied
          ? 'Camera/microphone permission was denied. Allow access in browser settings or join with devices muted.'
          : 'Camera or microphone device not found. You can still join the meeting muted.'
      );
      await refreshDevices();
    }
  }, [micEnabled, camEnabled, selectedAudioIn, selectedVideoIn, stopPreviewTracks, refreshDevices]);

  useEffect(() => {
    startPreview();
    return () => {
      stopPreviewTracks();
    };
  }, [startPreview, stopPreviewTracks]);

  // Live microphone audio level meter
  useEffect(() => {
    if (!micEnabled || !previewStreamRef.current) {
      setAudioLevel(0);
      return;
    }
    const audioTracks = previewStreamRef.current.getAudioTracks();
    if (audioTracks.length === 0) return;

    let audioCtx = null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
      const source = audioCtx.createMediaStreamSource(previewStreamRef.current);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const timer = setInterval(() => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
      }, 120);

      return () => {
        clearInterval(timer);
        audioCtx?.close().catch(() => {});
      };
    } catch {
      return undefined;
    }
  }, [micEnabled, camEnabled, selectedAudioIn, micPermission]);

  const handleTestSpeaker = async () => {
    setTestingSpeaker(true);
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      if (selectedAudioOut && typeof ctx.setSinkId === 'function') {
        await ctx.setSinkId(selectedAudioOut);
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5 chime
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.16); // E5
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
      setTimeout(() => {
        ctx.close().catch(() => {});
        setTestingSpeaker(false);
      }, 500);
    } catch {
      setTestingSpeaker(false);
    }
  };

  const handleJoinClick = (e) => {
    e.preventDefault();
    const cleanName =
      displayName.trim() ||
      (role === 'host' ? meeting?.hostName : meeting?.candidateName) ||
      'Participant';

    // Stop preview tracks cleanly before the live room acquires its session tracks
    stopPreviewTracks();

    onJoin({
      displayName: cleanName,
      micEnabled,
      camEnabled,
      audioInputId: selectedAudioIn,
      videoInputId: selectedVideoIn,
      audioOutputId: selectedAudioOut,
      backgroundBlur,
      videoQuality: '720p',
      echoCancellation: true,
      noiseSuppression: true,
    });
  };

  const formattedDate = meeting?.scheduledAt
    ? new Date(meeting.scheduledAt).toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: meeting.timezone || undefined,
      })
    : '--';

  const badgeTone = (perm, enabled) => {
    if (!enabled) return 'bg-slate-800 text-slate-300 border-slate-700';
    if (perm === 'granted') return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    if (perm === 'denied' || perm === 'unavailable')
      return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#090d16] text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/live-interview"
            onClick={stopPreviewTracks}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-[#F97316] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Live Interviews
          </Link>
          <span className="text-xs font-mono text-slate-400">
            Meeting ID: {meeting?.meetingId}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Camera & Audio Preview */}
          <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-[#131926] border border-[#1f293d] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white">Camera & Audio Preview</h2>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <span className={`px-2.5 py-0.5 rounded-full border ${badgeTone(camPermission, camEnabled)}`}>
                  Cam: {camEnabled ? camPermission : 'off'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full border ${badgeTone(micPermission, micEnabled)}`}>
                  Mic: {micEnabled ? micPermission : 'muted'}
                </span>
              </div>
            </div>

            {mediaNotice && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{mediaNotice}</span>
              </div>
            )}

            {/* Video Container */}
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#090d16] border border-[#1f293d] flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full object-cover -scale-x-100 transition-all ${
                  camEnabled && camPermission === 'granted' ? 'opacity-100' : 'opacity-0 absolute'
                } ${backgroundBlur ? 'blur-[2px]' : ''}`}
              />

              {(!camEnabled || camPermission !== 'granted') && (
                <div className="flex flex-col items-center justify-center text-center p-6">
                  <div className="w-20 h-20 rounded-full bg-[#F97316]/15 border border-[#F97316]/30 text-[#F97316] font-bold text-2xl flex items-center justify-center">
                    {(displayName || meeting?.candidateName || 'H').slice(0, 2).toUpperCase()}
                  </div>
                  <p className="mt-3 text-sm font-semibold text-white">
                    {!camEnabled ? 'Camera is turned off' : 'Camera unavailable'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    You can join with camera off and enable it anytime inside the room.
                  </p>
                </div>
              )}

              {/* Overlay Controls */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2.5 bg-slate-950/75 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setMicEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    micEnabled
                      ? 'bg-slate-800 hover:bg-slate-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                >
                  {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  {micEnabled ? 'Mute' : 'Unmute'}
                </button>

                <button
                  type="button"
                  onClick={() => setCamEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    camEnabled
                      ? 'bg-slate-800 hover:bg-slate-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                >
                  {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  {camEnabled ? 'Camera On' : 'Camera Off'}
                </button>

                <button
                  type="button"
                  onClick={() => setBackgroundBlur((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    backgroundBlur
                      ? 'bg-[#F97316] text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Soft Blur</span>
                </button>
              </div>
            </div>

            {/* Mic Audio Test Meter */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Mic className="w-3.5 h-3.5 text-[#F97316]" />
                  Microphone Input Level
                </span>
                <span>{micEnabled ? (audioLevel > 8 ? 'Audio detected' : 'Speak to test mic') : 'Muted'}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#090d16] border border-[#1f293d] overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-100"
                  style={{ width: `${micEnabled ? audioLevel : 0}%` }}
                />
              </div>
            </div>

            {/* Device Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Microphone
                </label>
                <select
                  value={selectedAudioIn}
                  onChange={(e) => setSelectedAudioIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-[#1f293d] text-xs text-slate-200 outline-none focus:border-[#F97316]"
                >
                  {audioInputs.length === 0 ? (
                    <option value="">No microphone found</option>
                  ) : (
                    audioInputs.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label || `Microphone ${idx + 1}`}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Camera
                </label>
                <select
                  value={selectedVideoIn}
                  onChange={(e) => setSelectedVideoIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#090d16] border border-[#1f293d] text-xs text-slate-200 outline-none focus:border-[#F97316]"
                >
                  {videoInputs.length === 0 ? (
                    <option value="">No camera found</option>
                  ) : (
                    videoInputs.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label || `Camera ${idx + 1}`}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Speaker
                  </label>
                  <button
                    type="button"
                    disabled={testingSpeaker}
                    onClick={handleTestSpeaker}
                    className="text-[11px] font-semibold text-[#F97316] hover:text-orange-400 cursor-pointer"
                  >
                    {testingSpeaker ? 'Playing...' : 'Test'}
                  </button>
                </div>
                <div className="relative">
                  <Volume2 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <select
                    value={selectedAudioOut}
                    onChange={(e) => setSelectedAudioOut(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-[#090d16] border border-[#1f293d] text-xs text-slate-200 outline-none focus:border-[#F97316]"
                  >
                    {audioOutputs.length === 0 ? (
                      <option value="">Default System Speaker</option>
                    ) : (
                      audioOutputs.map((d, idx) => (
                        <option key={d.deviceId || idx} value={d.deviceId}>
                          {d.label || `Speaker ${idx + 1}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Meeting Info & Join Form */}
          <form
            onSubmit={handleJoinClick}
            className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-[#131926] border border-[#1f293d] space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/30">
                Joining as {role === 'host' ? 'Host' : 'Participant'}
              </span>
              <span className="text-xs text-slate-400">
                {meeting?.interviewType} • {meeting?.duration} mins
              </span>
            </div>

            <div>
              <h1 className="text-xl font-bold text-white">{meeting?.title}</h1>
              {meeting?.description && (
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                  {meeting.description}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#090d16] border border-[#1f293d] space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#F97316]" />
                  Host
                </span>
                <span className="font-semibold text-white">{meeting?.hostName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#F97316]" />
                  Candidate
                </span>
                <span className="font-semibold text-white">{meeting?.candidateName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#F97316]" />
                  Scheduled
                </span>
                <span className="font-semibold text-white text-right">
                  {formattedDate}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F97316]" />
                  Access
                </span>
                <span className="font-semibold text-slate-200">
                  {meeting?.accessSettings?.waitingRoomEnabled
                    ? 'Waiting Room Active'
                    : 'Direct Entry'}
                </span>
              </div>
            </div>

            {meeting?.instructions && (
              <div className="p-3.5 rounded-xl bg-[#F97316]/10 border border-[#F97316]/25 text-xs text-orange-200 leading-relaxed">
                <span className="font-bold block text-orange-300 mb-1">Instructions</span>
                {meeting.instructions}
              </div>
            )}

            <div>
              <label
                htmlFor="prejoin-display-name"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2"
              >
                Your Display Name
              </label>
              <input
                id="prejoin-display-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#090d16] border border-[#1f293d] text-sm text-white outline-none focus:border-[#F97316]"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] transition-colors cursor-pointer"
            >
              Join Interview
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1f293d] text-xs">
              {meeting?.googleCalendarUrl && (
                <a
                  href={meeting.googleCalendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-400 hover:text-[#F97316] inline-flex items-center gap-1"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Google Calendar
                </a>
              )}
              {token && (
                <a
                  href={getPublicMeetingIcsUrl(meeting.meetingId, token)}
                  className="text-slate-400 hover:text-[#F97316] inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .ICS
                </a>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PreJoinScreen;
