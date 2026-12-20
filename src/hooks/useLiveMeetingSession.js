import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import API_URL from '../env.config';
import { getIceServersAPI, endLiveInterviewAPI } from '../Redux/API\'s/Live-interview';

const getSocketBaseUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return String(import.meta.env.VITE_SOCKET_URL).trim().replace(/\/+$/, '');
  }
  const api = String(API_URL || 'http://localhost:5635/api').trim();
  return api.replace(/\/api\/?$/, '');
};

const QUALITY_CONSTRAINTS = {
  '720p': { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
  '480p': { width: { ideal: 854 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
  '360p': { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20 } },
};

export function useLiveMeetingSession({
  interviewId,
  meetingId,
  meetingToken,
  joinPreferences,
  onToast,
}) {
  const [roomPhase, setRoomPhase] = useState('connecting'); // connecting | waiting | joined | ended | rejected | removed | error
  const [phaseMessage, setPhaseMessage] = useState('Connecting to live interview room...');
  const [selfInfo, setSelfInfo] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [waitingList, setWaitingList] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [locked, setLocked] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [connectionState, setConnectionState] = useState('connecting'); // connecting | connected | reconnecting | disconnected
  const [peerStatuses, setPeerStatuses] = useState({});
  const [remoteStreams, setRemoteStreams] = useState({});
  const [localStream, setLocalStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [micMuted, setMicMuted] = useState(!joinPreferences?.micEnabled);
  const [camOff, setCamOff] = useState(!joinPreferences?.camEnabled);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [mediaWarning, setMediaWarning] = useState('');
  const [activeSpeakerId, setActiveSpeakerId] = useState(null);

  const socketRef = useRef(null);
  const peerConnectionsRef = useRef(new Map()); // socketId -> RTCPeerConnection
  const pendingIceRef = useRef(new Map()); // socketId -> RTCIceCandidateInit[]
  const iceServersRef = useRef([{ urls: ['stun:stun.l.google.com:19302'] }]);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const micMutedRef = useRef(!joinPreferences?.micEnabled);
  const camOffRef = useRef(!joinPreferences?.camEnabled);
  const selfSocketIdRef = useRef(null);
  const mediaPrefsRef = useRef({
    audioInputId: joinPreferences?.audioInputId || '',
    videoInputId: joinPreferences?.videoInputId || '',
    videoQuality: joinPreferences?.videoQuality || '720p',
    echoCancellation: joinPreferences?.echoCancellation !== false,
    noiseSuppression: joinPreferences?.noiseSuppression !== false,
  });

  const stopAllMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
      setIsScreenSharing(false);
    }
  }, []);

  const closePeer = useCallback((remoteSocketId) => {
    const pc = peerConnectionsRef.current.get(remoteSocketId);
    if (pc) {
      try {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.oniceconnectionstatechange = null;
        pc.close();
      } catch {
        // ignore close error
      }
      peerConnectionsRef.current.delete(remoteSocketId);
    }
    pendingIceRef.current.delete(remoteSocketId);
    setRemoteStreams((prev) => {
      if (!prev[remoteSocketId]) return prev;
      const next = { ...prev };
      delete next[remoteSocketId];
      return next;
    });
    setPeerStatuses((prev) => {
      if (!prev[remoteSocketId]) return prev;
      const next = { ...prev };
      delete next[remoteSocketId];
      return next;
    });
  }, []);

  const closeAllPeers = useCallback(() => {
    for (const id of Array.from(peerConnectionsRef.current.keys())) {
      closePeer(id);
    }
  }, [closePeer]);

  const attachLocalTracksToPeer = useCallback((pc) => {
    const audioTrack = localStreamRef.current?.getAudioTracks?.()[0] || null;
    const screenVideoTrack = screenStreamRef.current?.getVideoTracks?.()[0] || null;
    const camVideoTrack = localStreamRef.current?.getVideoTracks?.()[0] || null;
    const activeVideoTrack = screenVideoTrack || camVideoTrack;

    const senders = pc.getSenders();
    const audioSender = senders.find((s) => s.track?.kind === 'audio');
    const videoSender = senders.find((s) => s.track?.kind === 'video');

    if (audioTrack && !audioSender) {
      pc.addTrack(audioTrack, localStreamRef.current);
    }
    if (activeVideoTrack && !videoSender) {
      const ownerStream = screenVideoTrack ? screenStreamRef.current : localStreamRef.current;
      pc.addTrack(activeVideoTrack, ownerStream);
    }
  }, []);

  const renegotiatePeer = useCallback(async (remoteSocketId, pc) => {
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socketRef.current?.emit('webrtc:offer', {
        targetSocketId: remoteSocketId,
        sdp: pc.localDescription,
      });
    } catch (err) {
      console.warn('[WebRTC] Renegotiation failed:', err.message);
    }
  }, []);

  const createPeerConnection = useCallback(
    (remoteSocketId) => {
      if (peerConnectionsRef.current.has(remoteSocketId)) {
        return peerConnectionsRef.current.get(remoteSocketId);
      }

      const pc = new RTCPeerConnection({ iceServers: iceServersRef.current });
      peerConnectionsRef.current.set(remoteSocketId, pc);
      setPeerStatuses((prev) => ({ ...prev, [remoteSocketId]: 'connecting' }));

      attachLocalTracksToPeer(pc);

      pc.onicecandidate = (event) => {
        if (event.candidate && socketRef.current) {
          socketRef.current.emit('webrtc:ice-candidate', {
            targetSocketId: remoteSocketId,
            candidate: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        setRemoteStreams((prev) => {
          const existing = prev[remoteSocketId];
          if (event.streams && event.streams[0]) {
            // Force a new MediaStream reference if track set updated
            const stream = existing || new MediaStream();
            event.streams[0].getTracks().forEach((track) => {
              if (!stream.getTracks().some((t) => t.id === track.id)) {
                stream.addTrack(track);
              }
            });
            return { ...prev, [remoteSocketId]: new MediaStream(stream.getTracks()) };
          }
          const stream = existing ? new MediaStream(existing.getTracks()) : new MediaStream();
          if (!stream.getTracks().some((t) => t.id === event.track.id)) {
            stream.addTrack(event.track);
          }
          return { ...prev, [remoteSocketId]: stream };
        });
      };

      pc.oniceconnectionstatechange = async () => {
        const state = pc.iceConnectionState;
        if (state === 'connected' || state === 'completed') {
          setPeerStatuses((prev) => ({ ...prev, [remoteSocketId]: 'connected' }));
        } else if (state === 'disconnected') {
          setPeerStatuses((prev) => ({ ...prev, [remoteSocketId]: 'reconnecting' }));
        } else if (state === 'failed') {
          setPeerStatuses((prev) => ({ ...prev, [remoteSocketId]: 'reconnecting' }));
          try {
            const offer = await pc.createOffer({ iceRestart: true });
            await pc.setLocalDescription(offer);
            socketRef.current?.emit('webrtc:offer', {
              targetSocketId: remoteSocketId,
              sdp: pc.localDescription,
            });
          } catch {
            setPeerStatuses((prev) => ({ ...prev, [remoteSocketId]: 'failed' }));
          }
        }
      };

      return pc;
    },
    [attachLocalTracksToPeer]
  );

  const flushPendingIce = useCallback(async (remoteSocketId, pc) => {
    const queue = pendingIceRef.current.get(remoteSocketId) || [];
    pendingIceRef.current.delete(remoteSocketId);
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn('[WebRTC] Failed buffered ICE candidate:', err.message);
      }
    }
  }, []);

  const syncTrackToAllPeers = useCallback(
    async (kind, newTrack, ownerStream) => {
      for (const [remoteSocketId, pc] of peerConnectionsRef.current.entries()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === kind);
        if (sender) {
          await sender.replaceTrack(newTrack);
        } else if (newTrack && ownerStream) {
          pc.addTrack(newTrack, ownerStream);
          await renegotiatePeer(remoteSocketId, pc);
        }
      }
    },
    [renegotiatePeer]
  );

  const acquireInitialMedia = useCallback(async () => {
    const wantAudio = Boolean(joinPreferences?.micEnabled);
    const wantVideo = Boolean(joinPreferences?.camEnabled);

    if (!wantAudio && !wantVideo) {
      micMutedRef.current = true;
      camOffRef.current = true;
      setMicMuted(true);
      setCamOff(true);
      return null;
    }

    const prefs = mediaPrefsRef.current;
    const audioConstraint = wantAudio
      ? {
          ...(prefs.audioInputId ? { deviceId: { exact: prefs.audioInputId } } : {}),
          echoCancellation: prefs.echoCancellation,
          noiseSuppression: prefs.noiseSuppression,
        }
      : false;
    const videoConstraint = wantVideo
      ? {
          ...(prefs.videoInputId ? { deviceId: { exact: prefs.videoInputId } } : {}),
          ...(QUALITY_CONSTRAINTS[prefs.videoQuality] || QUALITY_CONSTRAINTS['720p']),
        }
      : false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audioConstraint,
        video: videoConstraint,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      micMutedRef.current = !wantAudio || stream.getAudioTracks().length === 0;
      camOffRef.current = !wantVideo || stream.getVideoTracks().length === 0;
      setMicMuted(micMutedRef.current);
      setCamOff(camOffRef.current);
      return stream;
    } catch (err) {
      // Fallback: try audio-only if camera failed while audio was requested
      if (wantAudio && wantVideo) {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint, video: false });
          localStreamRef.current = audioOnly;
          setLocalStream(audioOnly);
          micMutedRef.current = false;
          camOffRef.current = true;
          setMicMuted(false);
          setCamOff(true);
          setMediaWarning('Camera could not be accessed; joined with microphone only.');
          return audioOnly;
        } catch {
          // ignore
        }
      }
      micMutedRef.current = true;
      camOffRef.current = true;
      setMicMuted(true);
      setCamOff(true);
      setMediaWarning(
        err?.name === 'NotAllowedError'
          ? 'Media permissions denied. You joined with microphone and camera off.'
          : 'Camera/microphone unavailable. You joined with media disabled.'
      );
      return null;
    }
  }, [joinPreferences]);

  // Main mount lifecycle: ICE config -> initial media -> Socket.IO connection
  useEffect(() => {
    let disposed = false;

    const init = async () => {
      try {
        const iceRes = await getIceServersAPI();
        if (Array.isArray(iceRes.data?.iceServers) && iceRes.data.iceServers.length > 0) {
          iceServersRef.current = iceRes.data.iceServers;
        }
      } catch {
        // Fallback STUN already configured
      }

      await acquireInitialMedia();
      if (disposed) {
        stopAllMedia();
        return;
      }

      const authToken = localStorage.getItem('token') || '';
      const socket = io(`${getSocketBaseUrl()}/live-meeting`, {
        auth: {
          meetingId,
          meetingToken: meetingToken || '',
          authToken,
          displayName: joinPreferences?.displayName || 'Participant',
        },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        setConnectionState('connected');
        socket.emit('meeting:join-request', {
          displayName: joinPreferences?.displayName || 'Participant',
          micMuted: micMutedRef.current,
          camOff: camOffRef.current,
        });
      });

      socket.on('disconnect', () => {
        setConnectionState('reconnecting');
      });

      socket.on('connect_error', (err) => {
        setConnectionState('disconnected');
        setRoomPhase('error');
        setPhaseMessage(err?.message || 'Unable to connect to the live meeting server.');
      });

      socket.on('meeting:waiting-room', (data) => {
        setRoomPhase('waiting');
        setPhaseMessage(data?.message || 'Waiting for the host to admit you...');
      });

      socket.on('meeting:admitted', () => {
        onToast?.('success', 'You have been admitted to the meeting.');
      });

      socket.on('meeting:joined', (data) => {
        selfSocketIdRef.current = data.self?.socketId || socket.id;
        setSelfInfo(data.self);
        setParticipants(data.participants || []);
        setWaitingList(data.waitingList || []);
        setChatMessages(data.chatHistory || []);
        setLocked(Boolean(data.locked));
        setStartedAt(data.startedAt || new Date().toISOString());
        setRoomPhase('joined');
      });

      socket.on('meeting:participant-joined', async ({ participant }) => {
        if (!participant || participant.socketId === selfSocketIdRef.current) return;
        setParticipants((prev) => {
          const exists = prev.some((p) => p.socketId === participant.socketId);
          return exists ? prev : [...prev, participant];
        });
        onToast?.('info', `${participant.displayName} joined the interview.`);

        // Existing peers initiate WebRTC offer to the newcomer to avoid offer glare
        const pc = createPeerConnection(participant.socketId);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('webrtc:offer', {
            targetSocketId: participant.socketId,
            sdp: pc.localDescription,
          });
        } catch (err) {
          console.error('[WebRTC] Failed creating offer:', err.message);
        }
      });

      socket.on('meeting:participant-updated', ({ socketId, updates }) => {
        if (!socketId || !updates) return;
        setParticipants((prev) =>
          prev.map((p) => (p.socketId === socketId ? { ...p, ...updates } : p))
        );
      });

      socket.on('meeting:participant-left', ({ socketId }) => {
        if (!socketId) return;
        setParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
        closePeer(socketId);
      });

      socket.on('meeting:waiting-list-updated', ({ waitingList: nextList }) => {
        setWaitingList(nextList || []);
      });

      socket.on('meeting:lock-changed', ({ locked: nextLocked }) => {
        setLocked(Boolean(nextLocked));
        onToast?.('info', nextLocked ? 'Meeting locked by host.' : 'Meeting unlocked by host.');
      });

      socket.on('meeting:force-mute', () => {
        if (localStreamRef.current) {
          localStreamRef.current.getAudioTracks().forEach((t) => {
            t.enabled = false;
          });
        }
        micMutedRef.current = true;
        setMicMuted(true);
        setParticipants((prev) =>
          prev.map((p) =>
            p.socketId === selfSocketIdRef.current ? { ...p, micMuted: true } : p
          )
        );
        onToast?.('info', 'Your microphone was muted by the host.');
      });

      socket.on('meeting:chat-message', (msg) => {
        setChatMessages((prev) => [...prev, msg]);
      });

      socket.on('meeting:reaction', (reaction) => {
        setReactions((prev) => [...prev, reaction]);
        setTimeout(() => {
          setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
        }, 3500);
      });

      socket.on('meeting:rejected', (data) => {
        setRoomPhase('rejected');
        setPhaseMessage(data?.message || 'The host declined your join request.');
        closeAllPeers();
        stopAllMedia();
      });

      socket.on('meeting:removed', (data) => {
        setRoomPhase('removed');
        setPhaseMessage(data?.message || 'You were removed from the meeting by the host.');
        closeAllPeers();
        stopAllMedia();
      });

      socket.on('meeting:ended', (data) => {
        setRoomPhase('ended');
        setPhaseMessage(data?.message || 'The host ended the interview for everyone.');
        closeAllPeers();
        stopAllMedia();
        socket.disconnect();
      });

      socket.on('meeting:error', (data) => {
        if (data?.code === 'MEETING_LOCKED' || data?.code === 'MEETING_UNAVAILABLE') {
          setRoomPhase('error');
          setPhaseMessage(data.message);
        } else {
          onToast?.('error', data?.message || 'Meeting error occurred.');
        }
      });

      // WebRTC Signaling handlers
      socket.on('webrtc:offer', async ({ fromSocketId, sdp }) => {
        if (!fromSocketId || !sdp) return;
        const pc = createPeerConnection(fromSocketId);
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          await flushPendingIce(fromSocketId, pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('webrtc:answer', {
            targetSocketId: fromSocketId,
            sdp: pc.localDescription,
          });
        } catch (err) {
          console.error('[WebRTC] Offer handling failed:', err.message);
        }
      });

      socket.on('webrtc:answer', async ({ fromSocketId, sdp }) => {
        if (!fromSocketId || !sdp) return;
        const pc = peerConnectionsRef.current.get(fromSocketId);
        if (!pc) return;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          await flushPendingIce(fromSocketId, pc);
        } catch (err) {
          console.error('[WebRTC] Answer handling failed:', err.message);
        }
      });

      socket.on('webrtc:ice-candidate', async ({ fromSocketId, candidate }) => {
        if (!fromSocketId || !candidate) return;
        const pc = peerConnectionsRef.current.get(fromSocketId);
        if (pc && pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (err) {
            console.warn('[WebRTC] Failed adding ICE candidate:', err.message);
          }
        } else {
          const list = pendingIceRef.current.get(fromSocketId) || [];
          list.push(candidate);
          pendingIceRef.current.set(fromSocketId, list);
        }
      });
    };

    init();

    return () => {
      disposed = true;
      if (socketRef.current) {
        socketRef.current.emit('meeting:leave');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      closeAllPeers();
      stopAllMedia();
    };
  }, [
    meetingId,
    meetingToken,
    joinPreferences,
    acquireInitialMedia,
    createPeerConnection,
    flushPendingIce,
    closePeer,
    closeAllPeers,
    stopAllMedia,
    onToast,
  ]);

  // Active speaker level detection across local + remote streams
  useEffect(() => {
    if (roomPhase !== 'joined') return;
    let audioCtx = null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    } catch {
      return;
    }

    const analysers = [];
    const registerStream = (id, stream) => {
      if (!stream || stream.getAudioTracks().length === 0) return;
      try {
        const src = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        analysers.push({ id, analyser, data: new Uint8Array(analyser.frequencyBinCount) });
      } catch {
        // ignore audio analysis error
      }
    };

    if (!micMuted && localStream) {
      registerStream(selfSocketIdRef.current || 'self', localStream);
    }
    Object.entries(remoteStreams).forEach(([sockId, stream]) => {
      registerStream(sockId, stream);
    });

    const interval = setInterval(() => {
      let loudestId = null;
      let maxLevel = 18; // noise floor threshold
      for (const item of analysers) {
        item.analyser.getByteFrequencyData(item.data);
        const avg = item.data.reduce((a, b) => a + b, 0) / item.data.length;
        if (avg > maxLevel) {
          maxLevel = avg;
          loudestId = item.id;
        }
      }
      setActiveSpeakerId(loudestId);
    }, 300);

    return () => {
      clearInterval(interval);
      audioCtx?.close().catch(() => {});
    };
  }, [roomPhase, localStream, remoteStreams, micMuted]);

  const toggleMic = useCallback(async () => {
    const nextMuted = !micMutedRef.current;

    if (!nextMuted) {
      const existingTrack = localStreamRef.current?.getAudioTracks?.()[0];
      if (existingTrack && existingTrack.readyState === 'live') {
        existingTrack.enabled = true;
      } else {
        try {
          const prefs = mediaPrefsRef.current;
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              ...(prefs.audioInputId ? { deviceId: { exact: prefs.audioInputId } } : {}),
              echoCancellation: prefs.echoCancellation,
              noiseSuppression: prefs.noiseSuppression,
            },
            video: false,
          });
          const newTrack = audioStream.getAudioTracks()[0];
          const combined = localStreamRef.current
            ? new MediaStream([...localStreamRef.current.getTracks(), newTrack])
            : new MediaStream([newTrack]);
          localStreamRef.current = combined;
          setLocalStream(combined);
          await syncTrackToAllPeers('audio', newTrack, combined);
        } catch {
          onToast?.('error', 'Microphone access denied or unavailable.');
          return;
        }
      }
    } else if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
    }

    micMutedRef.current = nextMuted;
    setMicMuted(nextMuted);
    setParticipants((prev) =>
      prev.map((p) =>
        p.socketId === selfSocketIdRef.current ? { ...p, micMuted: nextMuted } : p
      )
    );
    socketRef.current?.emit('meeting:media-state', { micMuted: nextMuted });
  }, [syncTrackToAllPeers, onToast]);

  const toggleCam = useCallback(async () => {
    const nextOff = !camOffRef.current;

    if (!nextOff) {
      const existingTrack = localStreamRef.current?.getVideoTracks?.()[0];
      if (existingTrack && existingTrack.readyState === 'live') {
        existingTrack.enabled = true;
      } else {
        try {
          const prefs = mediaPrefsRef.current;
          const videoStream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              ...(prefs.videoInputId ? { deviceId: { exact: prefs.videoInputId } } : {}),
              ...(QUALITY_CONSTRAINTS[prefs.videoQuality] || QUALITY_CONSTRAINTS['720p']),
            },
          });
          const newTrack = videoStream.getVideoTracks()[0];
          const combined = localStreamRef.current
            ? new MediaStream([...localStreamRef.current.getTracks(), newTrack])
            : new MediaStream([newTrack]);
          localStreamRef.current = combined;
          setLocalStream(combined);
          if (!screenStreamRef.current) {
            await syncTrackToAllPeers('video', newTrack, combined);
          }
        } catch {
          onToast?.('error', 'Camera access denied or unavailable.');
          return;
        }
      }
    } else if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = false;
      });
    }

    camOffRef.current = nextOff;
    setCamOff(nextOff);
    setParticipants((prev) =>
      prev.map((p) =>
        p.socketId === selfSocketIdRef.current ? { ...p, camOff: nextOff } : p
      )
    );
    socketRef.current?.emit('meeting:media-state', { camOff: nextOff });
  }, [syncTrackToAllPeers, onToast]);

  const stopScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    setScreenStream(null);
    setIsScreenSharing(false);

    const camTrack = localStreamRef.current?.getVideoTracks?.()[0] || null;
    await syncTrackToAllPeers('video', camTrack, localStreamRef.current);

    setParticipants((prev) =>
      prev.map((p) =>
        p.socketId === selfSocketIdRef.current ? { ...p, screenSharing: false } : p
      )
    );
    socketRef.current?.emit('meeting:media-state', { screenSharing: false });
  }, [syncTrackToAllPeers]);

  const startScreenShare = useCallback(async () => {
    if (screenStreamRef.current) return;
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });
      const screenTrack = displayStream.getVideoTracks()[0];
      screenStreamRef.current = displayStream;
      setScreenStream(displayStream);
      setIsScreenSharing(true);

      await syncTrackToAllPeers('video', screenTrack, displayStream);

      setParticipants((prev) =>
        prev.map((p) =>
          p.socketId === selfSocketIdRef.current ? { ...p, screenSharing: true } : p
        )
      );
      socketRef.current?.emit('meeting:media-state', { screenSharing: true });

      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err) {
      if (err?.name !== 'AbortError' && err?.name !== 'NotAllowedError') {
        onToast?.('error', 'Unable to start screen sharing.');
      }
    }
  }, [syncTrackToAllPeers, stopScreenShare, onToast]);

  const switchMediaSettings = useCallback(
    async (nextPrefs) => {
      mediaPrefsRef.current = { ...mediaPrefsRef.current, ...nextPrefs };

      if (!micMutedRef.current) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              ...(mediaPrefsRef.current.audioInputId
                ? { deviceId: { exact: mediaPrefsRef.current.audioInputId } }
                : {}),
              echoCancellation: mediaPrefsRef.current.echoCancellation,
              noiseSuppression: mediaPrefsRef.current.noiseSuppression,
            },
            video: false,
          });
          const newAudio = audioStream.getAudioTracks()[0];
          const oldAudio = localStreamRef.current?.getAudioTracks?.() || [];
          oldAudio.forEach((t) => t.stop());
          const videoTracks = localStreamRef.current?.getVideoTracks?.() || [];
          const nextStream = new MediaStream([...videoTracks, newAudio]);
          localStreamRef.current = nextStream;
          setLocalStream(nextStream);
          await syncTrackToAllPeers('audio', newAudio, nextStream);
        } catch {
          onToast?.('error', 'Could not switch microphone device.');
        }
      }

      if (!camOffRef.current && !screenStreamRef.current) {
        try {
          const videoStream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              ...(mediaPrefsRef.current.videoInputId
                ? { deviceId: { exact: mediaPrefsRef.current.videoInputId } }
                : {}),
              ...(QUALITY_CONSTRAINTS[mediaPrefsRef.current.videoQuality] ||
                QUALITY_CONSTRAINTS['720p']),
            },
          });
          const newVideo = videoStream.getVideoTracks()[0];
          const oldVideo = localStreamRef.current?.getVideoTracks?.() || [];
          oldVideo.forEach((t) => t.stop());
          const audioTracks = localStreamRef.current?.getAudioTracks?.() || [];
          const nextStream = new MediaStream([...audioTracks, newVideo]);
          localStreamRef.current = nextStream;
          setLocalStream(nextStream);
          await syncTrackToAllPeers('video', newVideo, nextStream);
        } catch {
          onToast?.('error', 'Could not switch camera device.');
        }
      }
    },
    [syncTrackToAllPeers, onToast]
  );

  const sendChatMessage = useCallback((message) => {
    socketRef.current?.emit('meeting:chat-send', { message });
  }, []);

  const toggleRaiseHand = useCallback(() => {
    setHandRaised((prev) => {
      const next = !prev;
      socketRef.current?.emit('meeting:raise-hand', { raised: next });
      return next;
    });
  }, []);

  const sendReaction = useCallback((emoji) => {
    socketRef.current?.emit('meeting:reaction', { emoji });
  }, []);

  const admitParticipant = useCallback((targetSocketId) => {
    socketRef.current?.emit('meeting:admit-participant', { targetSocketId });
  }, []);

  const rejectParticipant = useCallback((targetSocketId) => {
    socketRef.current?.emit('meeting:reject-participant', { targetSocketId });
  }, []);

  const removeParticipant = useCallback((targetSocketId) => {
    socketRef.current?.emit('meeting:remove-participant', { targetSocketId });
  }, []);

  const muteParticipant = useCallback((targetSocketId) => {
    socketRef.current?.emit('meeting:mute-participant', { targetSocketId });
  }, []);

  const toggleLock = useCallback(() => {
    socketRef.current?.emit('meeting:toggle-lock', { locked: !locked });
  }, [locked]);

  const leaveMeeting = useCallback(() => {
    socketRef.current?.emit('meeting:leave');
    socketRef.current?.disconnect();
    closeAllPeers();
    stopAllMedia();
    setRoomPhase('ended');
    setPhaseMessage('You left the live interview.');
  }, [closeAllPeers, stopAllMedia]);

  const endMeetingForAll = useCallback(async () => {
    const socket = socketRef.current;
    let socketEnded = false;
    let socketErrorMsg = '';

    if (socket?.connected) {
      socketEnded = await new Promise((resolve) => {
        const timeout = setTimeout(() => resolve(false), 2500);
        try {
          socket.emit('meeting:end', (ack) => {
            clearTimeout(timeout);
            if (ack?.ok) {
              resolve(true);
            } else {
              socketErrorMsg = ack?.message || '';
              resolve(false);
            }
          });
        } catch {
          clearTimeout(timeout);
          resolve(false);
        }
      });
    }

    let apiEnded = false;
    let apiErrorMsg = '';
    const targetId = interviewId || meetingId;
    if (targetId && localStorage.getItem('token')) {
      try {
        await endLiveInterviewAPI(targetId);
        apiEnded = true;
      } catch (err) {
        apiErrorMsg = err.response?.data?.message || err.message || '';
      }
    }

    if (socketEnded || apiEnded) {
      closeAllPeers();
      stopAllMedia();
      socketRef.current?.disconnect();
      setRoomPhase('ended');
      setPhaseMessage('The host ended the interview for everyone.');
      return true;
    }

    onToast?.('error', apiErrorMsg || socketErrorMsg || 'Unable to end the interview right now.');
    return false;
  }, [interviewId, meetingId, closeAllPeers, stopAllMedia, onToast]);

  return {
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
  };
}
