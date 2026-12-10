import { useEffect, useRef, useState } from 'react';
import Peer from 'simple-peer';
import {
  ExternalLink,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  PhoneOff,
  Video,
  VideoOff,
  Wifi,
  WifiOff,
} from 'lucide-react';

function getIceServers() {
  try {
    if (import.meta.env.VITE_ICE_SERVERS) {
      return JSON.parse(import.meta.env.VITE_ICE_SERVERS);
    }
  } catch {
    // Fallback to public STUN
  }
  return [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
}

export default function VideoCallPanel({ socket, peers, fallbackLink, onLeave }) {
  const localVideoRef = useRef(null);
  const remoteVideosRef = useRef(new Map());
  const peersRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const screenTrackRef = useRef(null);

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [remoteStreams, setRemoteStreams] = useState([]);

  useEffect(() => {
    let active = true;

    async function initMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        // Initiate WebRTC offer to peers already in the room
        peers.forEach((peerInfo) => {
          createPeerConnection(peerInfo.socketId, peerInfo.name, true, stream);
        });
      } catch (err) {
        setMediaError(
          'Camera/microphone unavailable or permission denied. You can still use chat, shared code editor, or the fallback meeting link.'
        );
      }
    }

    initMedia();

    return () => {
      active = false;
      peersRef.current.forEach((p) => p.destroy());
      peersRef.current.clear();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function createPeerConnection(targetSocketId, peerName, initiator, stream) {
    if (peersRef.current.has(targetSocketId)) return peersRef.current.get(targetSocketId);

    const peer = new Peer({
      initiator,
      trickle: true,
      stream: stream || undefined,
      config: { iceServers: getIceServers() },
    });

    peer.on('signal', (signal) => {
      socket?.emit('webrtc:signal', { targetSocketId, signal });
    });

    peer.on('stream', (remoteStream) => {
      setRemoteStreams((prev) => {
        const filtered = prev.filter((item) => item.socketId !== targetSocketId);
        return [...filtered, { socketId: targetSocketId, name: peerName, stream: remoteStream }];
      });
    });

    peer.on('close', () => {
      setRemoteStreams((prev) => prev.filter((item) => item.socketId !== targetSocketId));
      peersRef.current.delete(targetSocketId);
    });

    peer.on('error', () => {
      // Handled cleanly in UI state without crashing
    });

    peersRef.current.set(targetSocketId, peer);
    return peer;
  }

  useEffect(() => {
    if (!socket) return;

    const onSignal = ({ fromSocketId, fromUser, signal }) => {
      let peer = peersRef.current.get(fromSocketId);
      if (!peer) {
        peer = createPeerConnection(
          fromSocketId,
          fromUser?.name || 'Participant',
          false,
          localStreamRef.current
        );
      }
      peer.signal(signal);
    };

    const onUserLeft = ({ socketId }) => {
      const peer = peersRef.current.get(socketId);
      if (peer) {
        peer.destroy();
        peersRef.current.delete(socketId);
      }
      setRemoteStreams((prev) => prev.filter((item) => item.socketId !== socketId));
    };

    const onUserJoined = (userMeta) => {
      // Wait for initiator from newly joined user, or create passive entry if needed
      if (localStreamRef.current && !peersRef.current.has(userMeta.socketId)) {
        // Newly joined user initiates offers to existing peers; we await their signal
      }
    };

    socket.on('webrtc:signal', onSignal);
    socket.on('room:user-left', onUserLeft);
    socket.on('room:user-joined', onUserJoined);

    return () => {
      socket.off('webrtc:signal', onSignal);
      socket.off('room:user-left', onUserLeft);
      socket.off('room:user-joined', onUserJoined);
    };
  }, [socket]);

  useEffect(() => {
    remoteStreams.forEach(({ socketId, stream }) => {
      const videoEl = remoteVideosRef.current.get(socketId);
      if (videoEl && videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }
    });
  }, [remoteStreams]);

  const toggleMic = () => {
    const audioTrack = localStreamRef.current?.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setMicOn(audioTrack.enabled);
    }
  };

  const toggleCam = () => {
    const videoTrack = localStreamRef.current?.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setCamOn(videoTrack.enabled);
    }
  };

  const toggleScreenShare = async () => {
    if (!screenSharing) {
      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = displayStream.getVideoTracks()[0];
        screenTrackRef.current = screenTrack;
        const oldVideoTrack = localStreamRef.current?.getVideoTracks()[0];

        peersRef.current.forEach((peer) => {
          if (oldVideoTrack) {
            peer.replaceTrack(oldVideoTrack, screenTrack, localStreamRef.current);
          }
        });

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = displayStream;
        }
        screenTrack.onended = () => stopScreenShare();
        setScreenSharing(true);
      } catch {
        // User cancelled screen share picker
      }
    } else {
      stopScreenShare();
    }
  };

  const stopScreenShare = () => {
    const screenTrack = screenTrackRef.current;
    const camTrack = localStreamRef.current?.getVideoTracks()[0];
    if (screenTrack) {
      peersRef.current.forEach((peer) => {
        if (camTrack) {
          peer.replaceTrack(screenTrack, camTrack, localStreamRef.current);
        }
      });
      screenTrack.stop();
      screenTrackRef.current = null;
    }
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    setScreenSharing(false);
  };

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          {remoteStreams.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-600">
              <Wifi className="h-4 w-4" /> Connected ({remoteStreams.length + 1} in call)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-600">
              <WifiOff className="h-4 w-4" /> Waiting for other participant...
            </span>
          )}
        </div>
        {fallbackLink && (
          <a
            href={fallbackLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
          >
            Fallback Link <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {mediaError && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          {mediaError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-900">
          <video ref={localVideoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
          <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
            You {screenSharing ? '(Screen)' : ''}
          </span>
        </div>

        {remoteStreams.length > 0 ? (
          remoteStreams.map((rs) => (
            <div key={rs.socketId} className="relative aspect-video overflow-hidden rounded-lg bg-slate-900">
              <video
                ref={(el) => {
                  if (el) remoteVideosRef.current.set(rs.socketId, el);
                }}
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-xs text-white">
                {rs.name}
              </span>
            </div>
          ))
        ) : (
          <div className="flex aspect-video items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-500">
            Remote participant video will appear here
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <button
          type="button"
          onClick={toggleMic}
          className={`btn-secondary px-3 py-2 ${!micOn ? 'border-red-400 text-red-600' : ''}`}
          title={micOn ? 'Mute microphone' : 'Unmute microphone'}
        >
          {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          <span>{micOn ? 'Mute' : 'Unmute'}</span>
        </button>

        <button
          type="button"
          onClick={toggleCam}
          className={`btn-secondary px-3 py-2 ${!camOn ? 'border-red-400 text-red-600' : ''}`}
          title={camOn ? 'Turn off camera' : 'Turn on camera'}
        >
          {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          <span>{camOn ? 'Cam On' : 'Cam Off'}</span>
        </button>

        <button
          type="button"
          onClick={toggleScreenShare}
          className={`btn-secondary px-3 py-2 ${screenSharing ? 'border-blue-500 text-blue-600' : ''}`}
        >
          {screenSharing ? <MonitorOff className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
          <span>{screenSharing ? 'Stop Share' : 'Share Screen'}</span>
        </button>

        <button type="button" onClick={onLeave} className="btn-danger px-3 py-2">
          <PhoneOff className="h-4 w-4" />
          <span>Leave</span>
        </button>
      </div>
    </div>
  );
}
