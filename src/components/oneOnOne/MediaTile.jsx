import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, Video, VideoOff, Hand, MonitorUp, Wifi } from 'lucide-react';

const MediaTile = ({
  stream,
  name,
  roleLabel,
  isLocal = false,
  micMuted = false,
  camOff = false,
  handRaised = false,
  screenSharing = false,
  isSpeaking = false,
  connectionStatus = 'connected',
  backgroundBlur = false,
  audioOutputId = '',
  compact = false,
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.srcObject !== (stream || null)) {
      el.srcObject = stream || null;
    }
    if (!isLocal && audioOutputId && typeof el.setSinkId === 'function') {
      el.setSinkId(audioOutputId).catch(() => {});
    }
  }, [stream, isLocal, audioOutputId]);

  const hasLiveVideo =
    Boolean(stream) &&
    stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled) &&
    (!camOff || screenSharing);

  const initials = String(name || 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-[#131926] border transition-all flex items-center justify-center ${
        isSpeaking
          ? 'border-emerald-400 ring-2 ring-emerald-400/30'
          : 'border-[#1f293d]'
      } ${compact ? 'min-h-[170px] sm:min-h-[200px]' : 'min-h-[260px] sm:min-h-[340px]'}`}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className={`w-full h-full object-cover ${
          isLocal && !screenSharing ? '-scale-x-100' : ''
        } ${hasLiveVideo ? 'opacity-100' : 'opacity-0 absolute pointer-events-none'} ${
          isLocal && backgroundBlur && !screenSharing ? 'blur-[2px]' : ''
        }`}
      />

      {!hasLiveVideo && (
        <div className="flex flex-col items-center justify-center text-center p-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#F97316]/15 border border-[#F97316]/30 text-[#F97316] font-bold text-xl sm:text-2xl flex items-center justify-center">
            {initials || 'P'}
          </div>
          <p className="mt-2.5 text-xs text-slate-400 font-medium">
            {camOff ? 'Camera is off' : 'Connecting video...'}
          </p>
        </div>
      )}

      {/* Top Badges */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5">
          {handRaised && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[11px] font-bold shadow-sm">
              <Hand className="w-3.5 h-3.5" />
              Hand Raised
            </span>
          )}
          {screenSharing && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F97316]/90 text-white text-[11px] font-semibold">
              <MonitorUp className="w-3 h-3" />
              Sharing Screen
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!isLocal && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg backdrop-blur-md text-[10px] font-semibold border ${
                connectionStatus === 'connected'
                  ? 'bg-slate-950/70 border-white/10 text-emerald-400'
                  : connectionStatus === 'reconnecting'
                  ? 'bg-amber-500/20 border-amber-500/30 text-amber-300'
                  : 'bg-slate-950/70 border-white/10 text-slate-300'
              }`}
            >
              <Wifi className="w-3 h-3" />
              {connectionStatus === 'connected' ? 'Live' : connectionStatus}
            </span>
          )}
          <span
            className={`p-1.5 rounded-lg backdrop-blur-md border ${
              camOff
                ? 'bg-slate-950/70 border-white/10 text-slate-400'
                : 'bg-slate-950/70 border-white/10 text-emerald-400'
            }`}
          >
            {camOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
          </span>
        </div>
      </div>

      {/* Bottom Name & Mic Label */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/10 text-white min-w-0">
          {micMuted ? (
            <MicOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          ) : (
            <Mic className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-semibold truncate">
            {name} {isLocal ? '(You)' : ''}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 capitalize shrink-0">
            {roleLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

export default MediaTile;
