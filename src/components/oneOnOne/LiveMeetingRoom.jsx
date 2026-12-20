import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  Users,
  MessageSquare,
  Hand,
  Smile,
  Settings,
  PhoneOff,
  Power,
  Lock,
  Unlock,
  Copy,
  Send,
  X,
  UserCheck,
  UserX,
  Wifi,
  WifiOff,
  Clock,
  AlertTriangle,
  Loader2,
  Hourglass,
  CheckCircle2,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useLiveMeetingSession } from '../../hooks/useLiveMeetingSession';
import MediaTile from './MediaTile';
import Modal from '../Modal';

const REACTION_EMOJIS = ['👍', '👏', '❤️', '🎉', '🤔'];

const formatElapsed = (seconds) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
};

const LiveMeetingRoom = ({ meeting, meetingToken, joinPreferences }) => {
  const navigate = useNavigate();
  const toast = useToast();

  const handleToast = useCallback(
    (type, msg) => {
      if (type === 'success') toast.success(msg);
      else if (type === 'error') toast.error(msg);
      else toast.info(msg);
    },
    [toast]
  );

  const {
    roomPhase,
    phaseMessage,
    selfInfo,
    participants,
    waitingList,
    chatMessages,
    reactions,
    locked,
    startedAt,
    connectionState,
    peerStatuses,
    localStream,
    screenStream,
    remoteStreams,
    micMuted,
    camOff,
    isScreenSharing,
    handRaised,
    mediaWarning,
    activeSpeakerId,
    toggleMic,
    toggleCam,
    startScreenShare,
    stopScreenShare,
    switchMediaSettings,
    sendChatMessage,
    toggleRaiseHand,
    sendReaction,
    admitParticipant,
    rejectParticipant,
    removeParticipant,
    muteParticipant,
    toggleLock,
    leaveMeeting,
    endMeetingForAll,
  } = useLiveMeetingSession({
    interviewId: meeting.id || meeting._id,
    meetingId: meeting.meetingId,
    meetingToken,
    joinPreferences,
    onToast: handleToast,
  });

  const [activePanel, setActivePanel] = useState(null); // 'participants' | 'chat' | 'settings' | null
  const [unreadChat, setUnreadChat] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [endingMeeting, setEndingMeeting] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Settings panel local controls
  const [audioInputs, setAudioInputs] = useState([]);
  const [videoInputs, setVideoInputs] = useState([]);
  const [audioOutputs, setAudioOutputs] = useState([]);
  const [selectedAudioIn, setSelectedAudioIn] = useState(joinPreferences?.audioInputId || '');
  const [selectedVideoIn, setSelectedVideoIn] = useState(joinPreferences?.videoInputId || '');
  const [selectedAudioOut, setSelectedAudioOut] = useState(joinPreferences?.audioOutputId || '');
  const [videoQuality, setVideoQuality] = useState(joinPreferences?.videoQuality || '720p');
  const [backgroundBlur, setBackgroundBlur] = useState(Boolean(joinPreferences?.backgroundBlur));
  const [noiseSuppression, setNoiseSuppression] = useState(
    joinPreferences?.noiseSuppression !== false
  );
  const [echoCancellation, setEchoCancellation] = useState(
    joinPreferences?.echoCancellation !== false
  );

  const chatEndRef = useRef(null);
  const prevChatCountRef = useRef(0);
  const localScreenVideoRef = useRef(null);

  const isHost = Boolean(selfInfo?.isHost);

  // Elapsed meeting clock
  useEffect(() => {
    if (roomPhase !== 'joined' || !startedAt) return;
    const base = new Date(startedAt).getTime();
    const updateClock = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - base) / 1000)));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, [roomPhase, startedAt]);

  // Enumerate devices for Settings panel
  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices().then((devices) => {
      setAudioInputs(devices.filter((d) => d.kind === 'audioinput'));
      setVideoInputs(devices.filter((d) => d.kind === 'videoinput'));
      setAudioOutputs(devices.filter((d) => d.kind === 'audiooutput'));
    }).catch(() => {});
  }, []);

  // Unread chat counter & auto scroll
  useEffect(() => {
    if (chatMessages.length > prevChatCountRef.current) {
      if (activePanel !== 'chat') {
        setUnreadChat((prev) => prev + (chatMessages.length - prevChatCountRef.current));
      }
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevChatCountRef.current = chatMessages.length;
  }, [chatMessages, activePanel]);

  useEffect(() => {
    if (activePanel === 'chat') {
      setUnreadChat(0);
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activePanel]);

  // Attach local screen stream preview
  useEffect(() => {
    if (localScreenVideoRef.current) {
      localScreenVideoRef.current.srcObject = screenStream || null;
    }
  }, [screenStream]);

  const togglePanel = (panel) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const handleCopyInviteLink = async () => {
    const link = window.location.href;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Meeting link copied.');
    } catch {
      toast.error('Could not copy meeting link.');
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChatMessage(chatInput.trim());
    setChatInput('');
  };

  const remoteParticipants = participants.filter(
    (p) => p.socketId !== selfInfo?.socketId
  );

  // Determine if anyone is sharing a screen
  const remoteScreenSharer = remoteParticipants.find((p) => p.screenSharing);
  const activeScreenTile = isScreenSharing
    ? { type: 'local', stream: screenStream, name: `${selfInfo?.displayName || 'You'}'s Screen` }
    : remoteScreenSharer && remoteStreams[remoteScreenSharer.socketId]
    ? {
        type: 'remote',
        stream: remoteStreams[remoteScreenSharer.socketId],
        name: `${remoteScreenSharer.displayName}'s Screen`,
      }
    : null;

  // Connecting / Waiting / Ended / Error States
  if (roomPhase === 'connecting') {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#F97316] mx-auto" />
          <p className="text-base font-bold text-white">{phaseMessage}</p>
          <p className="text-xs text-slate-400">Setting up secure real-time media session...</p>
        </div>
      </div>
    );
  }

  if (roomPhase === 'waiting') {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-lg p-8 rounded-2xl bg-[#131926] border border-[#1f293d] text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#F97316]/15 border border-[#F97316]/30 text-[#F97316] flex items-center justify-center mx-auto">
            <Hourglass className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-mono text-[#F97316] uppercase tracking-wider">
              Waiting Room • {meeting.meetingId}
            </span>
            <h1 className="text-xl font-extrabold text-white mt-1">{meeting.title}</h1>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">{phaseMessage}</p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={toggleMic}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                micMuted ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200'
              }`}
            >
              {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {micMuted ? 'Muted' : 'Mic On'}
            </button>
            <button
              type="button"
              onClick={toggleCam}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                camOff ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200'
              }`}
            >
              {camOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              {camOff ? 'Cam Off' : 'Cam On'}
            </button>
            <button
              type="button"
              onClick={leaveMeeting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600/20 text-rose-400 border border-rose-500/30 hover:bg-rose-600/30 cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              Leave
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (
    roomPhase === 'ended' ||
    roomPhase === 'rejected' ||
    roomPhase === 'removed' ||
    roomPhase === 'error'
  ) {
    const isEnded = roomPhase === 'ended';
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md p-8 rounded-2xl bg-[#131926] border border-[#1f293d] text-center space-y-5">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border ${
              isEnded
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
            }`}
          >
            {isEnded ? <CheckCircle2 className="w-7 h-7" /> : <AlertTriangle className="w-7 h-7" />}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">
              {isEnded
                ? 'Interview Session Ended'
                : roomPhase === 'rejected'
                ? 'Join Request Declined'
                : roomPhase === 'removed'
                ? 'Removed from Meeting'
                : 'Unable to Join Meeting'}
            </h1>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">{phaseMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/live-interview', { replace: true })}
            className="w-full px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] transition-colors cursor-pointer"
          >
            Return to Live Interviews Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#090d16] text-slate-100 flex flex-col">
      {/* Top Meeting Header Bar */}
      <header className="px-4 sm:px-6 py-3 border-b border-[#1f293d] bg-[#131926] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live
          </span>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-white truncate">
              {meeting.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <span className="font-mono">{meeting.meetingId}</span>
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex items-center gap-1 text-[#F97316] hover:text-orange-400 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                Copy Link
              </button>
              {locked && (
                <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                  <Lock className="w-3 h-3" /> Locked
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 text-xs">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#090d16] border border-[#1f293d] font-mono text-slate-200">
            <Clock className="w-3.5 h-3.5 text-[#F97316]" />
            {formatElapsed(elapsedSeconds)}
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#090d16] border border-[#1f293d] text-slate-200">
            <Users className="w-3.5 h-3.5 text-[#F97316]" />
            <span>{participants.length}</span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold ${
              connectionState === 'connected'
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
            }`}
          >
            {connectionState === 'connected' ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span className="capitalize">{connectionState}</span>
          </div>
        </div>
      </header>

      {/* Media Warning or Host Waiting-Room Admission Bar */}
      {(mediaWarning || (isHost && waitingList.length > 0)) && (
        <div className="px-4 sm:px-6 pt-3 space-y-2">
          {mediaWarning && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{mediaWarning}</span>
            </div>
          )}

          {isHost && waitingList.length > 0 && (
            <div className="p-3 rounded-xl bg-[#F97316]/15 border border-[#F97316]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-orange-200 font-semibold">
                <Hourglass className="w-4 h-4 text-[#F97316]" />
                <span>
                  {waitingList[0].displayName} is waiting to join
                  {waitingList.length > 1 ? ` (+${waitingList.length - 1} more)` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => admitParticipant(waitingList[0].socketId)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Admit
                </button>
                <button
                  type="button"
                  onClick={() => rejectParticipant(waitingList[0].socketId)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-semibold cursor-pointer"
                >
                  <UserX className="w-3.5 h-3.5" />
                  Decline
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Reactions Overlay */}
      {reactions.length > 0 && (
        <div className="fixed bottom-24 left-6 z-40 flex flex-col gap-2 pointer-events-none">
          {reactions.map((r) => (
            <div
              key={r.id}
              className="px-3 py-1.5 rounded-full bg-slate-900/90 border border-white/10 text-xs text-white shadow-lg flex items-center gap-2"
            >
              <span className="text-base">{r.emoji}</span>
              <span className="font-semibold">{r.displayName}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Stage + Collapsible Side Panel */}
      <div className="flex-1 p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-h-0">
        {/* Video Area */}
        <div
          className={`${
            activePanel ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12'
          } flex flex-col gap-4 min-w-0`}
        >
          {/* Screen-Share Stage */}
          {activeScreenTile && (
            <div className="rounded-2xl overflow-hidden bg-[#131926] border border-[#F97316]/40 relative">
              <div className="px-4 py-2 bg-[#F97316]/15 border-b border-[#F97316]/25 flex items-center justify-between text-xs text-orange-200 font-semibold">
                <span className="flex items-center gap-2">
                  <MonitorUp className="w-4 h-4 text-[#F97316]" />
                  {activeScreenTile.name}
                </span>
                {isScreenSharing && (
                  <button
                    type="button"
                    onClick={stopScreenShare}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Stop Sharing
                  </button>
                )}
              </div>
              <div className="aspect-video max-h-[460px] w-full bg-black flex items-center justify-center">
                {activeScreenTile.type === 'local' ? (
                  <video
                    ref={localScreenVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <MediaTile
                    stream={activeScreenTile.stream}
                    name={activeScreenTile.name}
                    roleLabel="Screen"
                    screenSharing
                    audioOutputId={selectedAudioOut}
                  />
                )}
              </div>
            </div>
          )}

          {/* Participant Video Grid */}
          <div
            className={`grid gap-4 flex-1 ${
              activeScreenTile
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                : participants.length <= 1
                ? 'grid-cols-1 max-w-3xl w-full mx-auto'
                : participants.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {/* Local Tile */}
            <MediaTile
              stream={localStream}
              name={selfInfo?.displayName || joinPreferences?.displayName || 'You'}
              roleLabel={selfInfo?.role || 'host'}
              isLocal
              micMuted={micMuted}
              camOff={camOff}
              handRaised={handRaised}
              screenSharing={isScreenSharing}
              isSpeaking={activeSpeakerId === selfInfo?.socketId}
              backgroundBlur={backgroundBlur}
              compact={Boolean(activeScreenTile)}
            />

            {/* Remote Participant Tiles (real WebRTC streams only) */}
            {remoteParticipants.map((p) => (
              <MediaTile
                key={p.socketId}
                stream={remoteStreams[p.socketId] || null}
                name={p.displayName}
                roleLabel={p.role}
                isLocal={false}
                micMuted={p.micMuted}
                camOff={p.camOff}
                handRaised={p.handRaised}
                screenSharing={p.screenSharing}
                isSpeaking={activeSpeakerId === p.socketId}
                connectionStatus={peerStatuses[p.socketId] || 'connecting'}
                audioOutputId={selectedAudioOut}
                compact={Boolean(activeScreenTile)}
              />
            ))}
          </div>
        </div>

        {/* Side Panel: Participants / Chat / Settings */}
        {activePanel && (
          <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl bg-[#131926] border border-[#1f293d] flex flex-col max-h-[640px] min-w-0">
            <div className="px-4 py-3.5 border-b border-[#1f293d] flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white capitalize flex items-center gap-2">
                {activePanel === 'participants' && <Users className="w-4 h-4 text-[#F97316]" />}
                {activePanel === 'chat' && <MessageSquare className="w-4 h-4 text-[#F97316]" />}
                {activePanel === 'settings' && <Settings className="w-4 h-4 text-[#F97316]" />}
                {activePanel}
              </h2>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                aria-label="Close panel"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Participants Tab */}
            {activePanel === 'participants' && (
              <div className="p-4 flex-1 overflow-y-auto space-y-4">
                {isHost && (
                  <button
                    type="button"
                    onClick={toggleLock}
                    className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      locked
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                        : 'bg-[#090d16] border-[#1f293d] text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {locked ? 'Unlock Meeting' : 'Lock Meeting'}
                  </button>
                )}

                {isHost && waitingList.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Waiting Room ({waitingList.length})
                    </p>
                    {waitingList.map((w) => (
                      <div
                        key={w.socketId}
                        className="p-3 rounded-xl bg-[#090d16] border border-[#1f293d] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{w.displayName}</p>
                          <p className="text-[10px] text-slate-400 capitalize">{w.role}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => admitParticipant(w.socketId)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Admit
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectParticipant(w.socketId)}
                            className="px-2 py-1 rounded-lg bg-rose-600/20 text-rose-400 text-[11px] font-semibold cursor-pointer"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    In Meeting ({participants.length})
                  </p>
                  {participants.map((p) => {
                    const isSelf = p.socketId === selfInfo?.socketId;
                    return (
                      <div
                        key={p.socketId}
                        className="p-3 rounded-xl bg-[#090d16] border border-[#1f293d] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {p.displayName} {isSelf ? '(You)' : ''}
                          </p>
                          <p className="text-[10px] text-slate-400 capitalize">
                            {p.role} {p.handRaised ? '• Hand Raised' : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {p.micMuted ? (
                            <MicOff className="w-3.5 h-3.5 text-rose-400" />
                          ) : (
                            <Mic className="w-3.5 h-3.5 text-emerald-400" />
                          )}
                          {p.camOff ? (
                            <VideoOff className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <Video className="w-3.5 h-3.5 text-emerald-400" />
                          )}

                          {isHost && !isSelf && (
                            <>
                              {!p.micMuted && (
                                <button
                                  type="button"
                                  onClick={() => muteParticipant(p.socketId)}
                                  title="Mute participant"
                                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 cursor-pointer"
                                >
                                  Mute
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removeParticipant(p.socketId)}
                                title="Remove participant"
                                className="px-2 py-1 rounded bg-rose-600/20 hover:bg-rose-600/30 text-[10px] font-semibold text-rose-400 cursor-pointer"
                              >
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Chat Tab */}
            {activePanel === 'chat' && (
              <>
                <div className="p-4 flex-1 overflow-y-auto space-y-3">
                  {chatMessages.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">
                      No messages yet. Say hello to start the conversation.
                    </div>
                  ) : (
                    chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="p-3 rounded-xl bg-[#090d16] border border-[#1f293d] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#F97316] truncate">
                            {msg.senderName}{' '}
                            <span className="font-normal text-slate-500 capitalize">
                              ({msg.senderRole})
                            </span>
                          </span>
                          <span className="text-slate-500 shrink-0">
                            {new Date(msg.timestamp).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed break-words">
                          {msg.message}
                        </p>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSendChat}
                  className="p-3 border-t border-[#1f293d] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Send a message..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#090d16] border border-[#1f293d] text-xs text-white outline-none focus:border-[#F97316]"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    aria-label="Send message"
                    className="p-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 text-white cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}

            {/* Settings Tab */}
            {activePanel === 'settings' && (
              <div className="p-4 flex-1 overflow-y-auto space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Camera
                  </label>
                  <select
                    value={selectedVideoIn}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedVideoIn(val);
                      switchMediaSettings({ videoInputId: val });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#090d16] border border-[#1f293d] text-slate-200 outline-none"
                  >
                    {videoInputs.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Camera ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Microphone
                  </label>
                  <select
                    value={selectedAudioIn}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedAudioIn(val);
                      switchMediaSettings({ audioInputId: val });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#090d16] border border-[#1f293d] text-slate-200 outline-none"
                  >
                    {audioInputs.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Microphone ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Speaker
                  </label>
                  <select
                    value={selectedAudioOut}
                    onChange={(e) => setSelectedAudioOut(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#090d16] border border-[#1f293d] text-slate-200 outline-none"
                  >
                    {audioOutputs.length === 0 ? (
                      <option value="">Default System Speaker</option>
                    ) : (
                      audioOutputs.map((d, i) => (
                        <option key={d.deviceId || i} value={d.deviceId}>
                          {d.label || `Speaker ${i + 1}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Video Quality
                  </label>
                  <select
                    value={videoQuality}
                    onChange={(e) => {
                      const q = e.target.value;
                      setVideoQuality(q);
                      switchMediaSettings({ videoQuality: q });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#090d16] border border-[#1f293d] text-slate-200 outline-none"
                  >
                    <option value="720p">HD (720p)</option>
                    <option value="480p">Standard (480p)</option>
                    <option value="360p">Data Saver (360p)</option>
                  </select>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#1f293d]">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-slate-300">Soft Background Blur</span>
                    <input
                      type="checkbox"
                      checked={backgroundBlur}
                      onChange={(e) => setBackgroundBlur(e.target.checked)}
                      className="accent-[#F97316]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-slate-300">Echo Cancellation</span>
                    <input
                      type="checkbox"
                      checked={echoCancellation}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setEchoCancellation(val);
                        switchMediaSettings({ echoCancellation: val });
                      }}
                      className="accent-[#F97316]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-slate-300">Noise Suppression</span>
                    <input
                      type="checkbox"
                      checked={noiseSuppression}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setNoiseSuppression(val);
                        switchMediaSettings({ noiseSuppression: val });
                      }}
                      className="accent-[#F97316]"
                    />
                  </label>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Meeting Toolbar */}
      <footer className="px-4 sm:px-6 py-3.5 border-t border-[#1f293d] bg-[#131926] flex flex-wrap items-center justify-between gap-3">
        {/* Media Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleMic}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              micMuted
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100'
            }`}
          >
            {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span className="hidden sm:inline">{micMuted ? 'Unmute' : 'Mute'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCam}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              camOff
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100'
            }`}
          >
            {camOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
            <span className="hidden sm:inline">{camOff ? 'Start Video' : 'Stop Video'}</span>
          </button>

          <button
            type="button"
            onClick={isScreenSharing ? stopScreenShare : startScreenShare}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              isScreenSharing
                ? 'bg-[#F97316] hover:bg-[#EA580C] text-white'
                : 'bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100'
            }`}
          >
            {isScreenSharing ? (
              <MonitorOff className="w-4 h-4" />
            ) : (
              <MonitorUp className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {isScreenSharing ? 'Stop Share' : 'Share Screen'}
            </span>
          </button>
        </div>

        {/* Collaboration Controls */}
        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            onClick={() => togglePanel('participants')}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activePanel === 'participants'
                ? 'bg-[#F97316] text-white'
                : 'bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span className="hidden md:inline">Participants</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/10">
              {participants.length}
            </span>
            {isHost && waitingList.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => togglePanel('chat')}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activePanel === 'chat'
                ? 'bg-[#F97316] text-white'
                : 'bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="hidden md:inline">Chat</span>
            {unreadChat > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-bold">
                {unreadChat}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleRaiseHand}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              handRaised
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100'
            }`}
          >
            <Hand className="w-4 h-4" />
            <span className="hidden md:inline">{handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setReactionsOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100 cursor-pointer"
            >
              <Smile className="w-4 h-4" />
              <span className="hidden md:inline">React</span>
            </button>
            {reactionsOpen && (
              <div className="absolute bottom-12 right-0 p-2 rounded-2xl bg-[#131926] border border-[#1f293d] shadow-xl flex items-center gap-1.5 z-30">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      sendReaction(emoji);
                      setReactionsOpen(false);
                    }}
                    className="p-2 rounded-xl hover:bg-slate-800 text-lg cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => togglePanel('settings')}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activePanel === 'settings'
                ? 'bg-[#F97316] text-white'
                : 'bg-[#090d16] hover:bg-slate-800 border border-[#1f293d] text-slate-100'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span className="hidden md:inline">Settings</span>
          </button>
        </div>

        {/* Leave & Host End Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={leaveMeeting}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-500/30 transition-colors cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            Leave
          </button>

          {isHost && (
            <button
              type="button"
              onClick={() => setConfirmEndOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
            >
              <Power className="w-4 h-4" />
              End Meeting
            </button>
          )}
        </div>
      </footer>

      {/* Host End Meeting Confirmation Modal */}
      <Modal
        open={confirmEndOpen}
        onClose={() => setConfirmEndOpen(false)}
        title="End Meeting for Everyone?"
      >
        <div className="space-y-4 text-sm">
          <p className="dark:text-slate-300 text-slate-600 leading-relaxed">
            Ending the meeting will disconnect all participants, record attendance, and mark this interview as completed.
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setConfirmEndOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border dark:border-darkBorder dark:text-slate-300 border-slate-200 text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={endingMeeting}
              onClick={async () => {
                setEndingMeeting(true);
                await endMeetingForAll();
                setEndingMeeting(false);
                setConfirmEndOpen(false);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-60 cursor-pointer"
            >
              {endingMeeting ? 'Ending...' : 'End for Everyone'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default LiveMeetingRoom;
