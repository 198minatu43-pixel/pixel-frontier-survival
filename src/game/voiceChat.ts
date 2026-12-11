import { User } from 'firebase/auth';
import { VoicePeerBadge, VoiceSettings } from './voxel/types3d';

export type VoiceConnectionStatus = 'idle' | 'connecting' | 'connected' | 'degraded' | 'error';
export type VoicePermissionState = 'granted' | 'denied' | 'prompt' | 'unknown' | 'unsupported';
export type VoiceTransportMode = 'none' | 'signaling' | 'p2p' | 'ws-relay' | 'mixed';

interface AndroidVoiceBridge {
  getPermissionState?: () => string;
  requestMicPermission?: () => void;
  openAppSettings?: () => void;
}

declare global {
  interface Window {
    AndroidVoiceBridge?: AndroidVoiceBridge;
  }
}

export interface VoicePeerInfo {
  uid: string;
  name: string;
  micEnabled: boolean;
  speakerEnabled: boolean;
  speaking: boolean;
  mutedByMe: boolean;
  blocked: boolean;
  connectionState: string;
  iceConnectionState: string;
  transport: 'p2p' | 'ws-relay' | 'connecting';
  hasRemoteTrack: boolean;
}

export interface VoiceDiagnostics {
  androidBridgePresent: boolean;
  permissionState: VoicePermissionState;
  secureContext: boolean;
  mediaDevicesSupported: boolean;
  inputDeviceCount: number;
  outputDeviceCount: number;
  localTrackState: 'none' | 'capturing' | 'live' | 'muted' | 'ended' | 'error';
  wsState: 'closed' | 'connecting' | 'open';
  hasTurnServer: boolean;
  transportMode: VoiceTransportMode;
  audioPlaybackBlocked: boolean;
  relayActive: boolean;
  txBytes: number;
  rxBytes: number;
  txPackets: number;
  rxPackets: number;
  outgoingAudioActive: boolean;
  incomingAudioActive: boolean;
  audioContextState: string;
  networkQuality: 'good' | 'fair' | 'poor' | 'offline';
}

export interface VoiceSnapshot {
  status: VoiceConnectionStatus;
  error: string | null;
  micPermissionError: string | null;
  rttMs: number | null;
  localSpeaking: boolean;
  micLevel: number;
  pttActive: boolean;
  audioPlaybackBlocked: boolean;
  peers: VoicePeerInfo[];
  peerBadges: Record<string, VoicePeerBadge>;
  diagnostics: VoiceDiagnostics;
}

export interface VoiceEnvironmentReport {
  androidBridgePresent: boolean;
  permissionState: VoicePermissionState;
  secureContext: boolean;
  mediaDevicesSupported: boolean;
  inputDeviceCount: number;
  outputDeviceCount: number;
}

interface RemotePeerRuntime {
  uid: string;
  name: string;
  micEnabled: boolean;
  speakerEnabled: boolean;
  speaking: boolean;
  pc: RTCPeerConnection | null;
  makingOffer: boolean;
  ignoreOffer: boolean;
  hasOfferedTrack: boolean;
  iceRestartAttempts: number;
  relayFallback: boolean;
  relayTimer: number | null;
  relaySpeakingTimer: number | null;
  audioEl: HTMLAudioElement | null;
  remoteStream: MediaStream | null;
  gainNode: GainNode | null;
  remoteSource: MediaStreamAudioSourceNode | null;
  remoteAnalyser: AnalyserNode | null;
  remoteData: Uint8Array<ArrayBuffer> | null;
  p2pSpeaking: boolean;
  nextRelayPlayTime: number;
  txBytes: number;
  rxBytes: number;
  txPackets: number;
  rxPackets: number;
}

export interface AudioOutputDeviceInfo {
  deviceId: string;
  label: string;
}

let sharedPlaybackCtx: AudioContext | null = null;
const activeVoiceClients = new Set<VoiceChatClient>();

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext || w.webkitAudioContext || null;
}

function getOrCreatePlaybackCtx(): AudioContext | null {
  const Ctx = getAudioContextClass();
  if (!Ctx) return null;
  if (!sharedPlaybackCtx || sharedPlaybackCtx.state === 'closed') {
    sharedPlaybackCtx = new Ctx();
  }
  return sharedPlaybackCtx;
}

function ensureVoiceAudioSink(): HTMLDivElement | null {
  if (typeof document === 'undefined' || !document.body) return null;
  let container = document.getElementById('voice-audio-sink') as HTMLDivElement | null;
  if (!container) {
    container = document.createElement('div');
    container.id = 'voice-audio-sink';
    container.setAttribute('aria-hidden', 'true');
    container.style.position = 'fixed';
    container.style.width = '0';
    container.style.height = '0';
    container.style.overflow = 'hidden';
    container.style.opacity = '0';
    container.style.pointerEvents = 'none';
    document.body.appendChild(container);
  }
  return container;
}

export async function unlockVoiceAudio(): Promise<boolean> {
  let unlocked = true;
  const ctx = getOrCreatePlaybackCtx();
  if (ctx && ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      unlocked = false;
    }
  }
  for (const client of activeVoiceClients) {
    const ok = await client.unlockAudioPlayback();
    if (!ok) unlocked = false;
  }
  return unlocked;
}

export function isAndroidVoiceBridgeAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.AndroidVoiceBridge);
}

export function openAndroidVoiceAppSettings(): boolean {
  if (typeof window !== 'undefined' && window.AndroidVoiceBridge?.openAppSettings) {
    try {
      window.AndroidVoiceBridge.openAppSettings();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function inspectVoiceEnvironment(): Promise<VoiceEnvironmentReport> {
  const androidBridgePresent = isAndroidVoiceBridgeAvailable();
  const secureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
  const mediaDevicesSupported =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

  let permissionState: VoicePermissionState = mediaDevicesSupported ? 'unknown' : 'unsupported';

  if (androidBridgePresent && window.AndroidVoiceBridge?.getPermissionState) {
    try {
      const nativeState = window.AndroidVoiceBridge.getPermissionState();
      if (nativeState === 'granted' || nativeState === 'denied' || nativeState === 'prompt') {
        permissionState = nativeState;
      }
    } catch {
      // Fallback to browser permissions API
    }
  }

  if (
    permissionState === 'unknown' &&
    typeof navigator !== 'undefined' &&
    navigator.permissions?.query
  ) {
    try {
      const status = await navigator.permissions.query({
        name: 'microphone' as PermissionName,
      });
      if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
        permissionState = status.state;
      }
    } catch {
      // Permissions query for microphone not supported on this engine
    }
  }

  let inputDeviceCount = 0;
  let outputDeviceCount = 0;
  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      inputDeviceCount = devices.filter((d) => d.kind === 'audioinput').length;
      outputDeviceCount = devices.filter((d) => d.kind === 'audiooutput').length;
    } catch {
      // Ignore enumerate failure
    }
  }

  return {
    androidBridgePresent,
    permissionState,
    secureContext,
    mediaDevicesSupported,
    inputDeviceCount,
    outputDeviceCount,
  };
}

export async function requestVoiceMicrophonePermission(): Promise<{
  granted: boolean;
  error: string | null;
}> {
  if (typeof window !== 'undefined' && window.AndroidVoiceBridge?.requestMicPermission) {
    try {
      window.AndroidVoiceBridge.requestMicPermission();
    } catch {
      // Ignore native bridge error and still try getUserMedia
    }
  }

  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      granted: false,
      error: 'Microphone capture is unavailable in this browser or requires HTTPS.',
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
    stream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // Ignore stop error
      }
    });
    return { granted: true, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    const name = err instanceof Error ? err.name.toLowerCase() : '';
    if (msg.includes('denied') || name.includes('notallowed') || name.includes('permissiondenied')) {
      return {
        granted: false,
        error: isAndroidVoiceBridgeAvailable()
          ? 'Microphone permission denied in Android App Settings. Tap Open App Settings or allow Microphone when prompted.'
          : 'Microphone permission blocked. Allow Microphone access in your browser site settings (lock icon near URL).',
      };
    }
    if (name.includes('notfound') || msg.includes('requested device not found')) {
      return {
        granted: false,
        error: 'No microphone hardware was detected on this device.',
      };
    }
    return {
      granted: false,
      error: err instanceof Error ? `Microphone error: ${err.message}` : 'Could not open microphone.',
    };
  }
}

export async function listAudioOutputDevices(): Promise<AudioOutputDeviceInfo[]> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return [];
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === 'audiooutput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Speaker ${idx + 1}`,
      }));
  } catch {
    return [];
  }
}

export interface MicTesterController {
  start: (
    onLevel: (level: number) => void,
    loopback: boolean,
    onError: (msg: string | null) => void
  ) => Promise<void>;
  setLoopback: (loopback: boolean) => void;
  stop: () => void;
}

export function createVoiceMicTester(): MicTesterController {
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  let loopbackAudio: HTMLAudioElement | null = null;
  let stopped = false;

  const stop = () => {
    stopped = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (loopbackAudio) {
      try {
        loopbackAudio.pause();
        loopbackAudio.srcObject = null;
      } catch {
        // Ignore audio element cleanup errors
      }
      loopbackAudio = null;
    }
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      stream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };

  const setLoopback = (loopback: boolean) => {
    if (!loopbackAudio) return;
    loopbackAudio.muted = !loopback;
    if (loopback) {
      loopbackAudio.play().catch(() => {});
    }
  };

  const start = async (
    onLevel: (level: number) => void,
    loopback: boolean,
    onError: (msg: string | null) => void
  ) => {
    stop();
    stopped = false;
    onError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onError('Microphone capture is not supported in this browser or requires HTTPS.');
      return;
    }

    try {
      const captured = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      if (stopped) {
        captured.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = captured;

      const Ctx = getAudioContextClass();
      if (!Ctx) {
        onError('Web Audio API is unavailable.');
        stop();
        return;
      }
      audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {});
      }
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      loopbackAudio = document.createElement('audio');
      loopbackAudio.autoplay = true;
      loopbackAudio.setAttribute('playsinline', 'true');
      loopbackAudio.srcObject = stream;
      loopbackAudio.muted = !loopback;
      if (loopback) {
        loopbackAudio.play().catch(() => {});
      }

      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        if (stopped) return;
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        onLevel(Math.min(1, rms * 3.8));
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch (err) {
      stop();
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const name = err instanceof Error ? err.name.toLowerCase() : '';
      if (msg.includes('denied') || name.includes('notallowed')) {
        onError(
          isAndroidVoiceBridgeAvailable()
            ? 'Microphone permission denied. Grant Microphone in Android App Settings and retry.'
            : 'Microphone permission denied. Enable Microphone in your browser site settings.'
        );
      } else {
        onError('Could not access microphone device.');
      }
    }
  };

  return { start, setLoopback, stop };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function int16ToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  let binary = '';
  const chunk = 0x4000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + chunk)));
  }
  return btoa(binary);
}

function base64ToInt16(b64: string): Int16Array {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const usableLen = len - (len % 2);
  return new Int16Array(bytes.buffer, 0, usableLen / 2);
}

function downsampleTo16kInt16(input: Float32Array, inputRate: number): {
  pcm: Int16Array;
  rms: number;
} {
  const targetRate = 16000;
  const ratio = Math.max(1, inputRate / targetRate);
  const outLen = Math.max(1, Math.floor(input.length / ratio));
  const pcm = new Int16Array(outLen);
  let sumSq = 0;

  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let acc = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      acc += input[j];
      count++;
    }
    const sample = clamp(count > 0 ? acc / count : input[start] || 0, -1, 1);
    sumSq += sample * sample;
    pcm[i] = sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767);
  }

  return { pcm, rms: Math.sqrt(sumSq / outLen) };
}

export class VoiceChatClient {
  private onChange: (snap: VoiceSnapshot) => void;
  private status: VoiceConnectionStatus = 'idle';
  private error: string | null = null;
  private micPermissionError: string | null = null;
  private rttMs: number | null = null;

  private ws: WebSocket | null = null;
  private localUid = '';
  private roomCode = '';
  private playerName = 'Traveler';
  private user: User | null = null;

  private settings: VoiceSettings;
  private pttActive = false;
  private hasTurnServer = false;
  private iceServers: RTCIceServer[] = [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
        'stun:stun3.l.google.com:19302',
      ],
    },
  ];

  private peers = new Map<string, RemotePeerRuntime>();
  private mutedPeers = new Set<string>();
  private blockedPeers = new Set<string>();

  private localStream: MediaStream | null = null;
  private capturingMic = false;
  private vadCtx: AudioContext | null = null;
  private vadAnalyser: AnalyserNode | null = null;
  private vadData: Uint8Array<ArrayBuffer> | null = null;
  private vadTimer: number | null = null;
  private relaySourceNode: MediaStreamAudioSourceNode | null = null;
  private relayProcessorNode: ScriptProcessorNode | null = null;
  private relayMuteGain: GainNode | null = null;
  private relaySeq = 0;

  private pingTimer: number | null = null;
  private statsTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private localSpeaking = false;
  private micLevel = 0;
  private audioPlaybackBlocked = false;
  private txRelayBytes = 0;
  private rxRelayBytes = 0;
  private txRelayPackets = 0;
  private rxRelayPackets = 0;
  private lastRelayRxAt = 0;
  private envReport: VoiceEnvironmentReport = {
    androidBridgePresent: isAndroidVoiceBridgeAvailable(),
    permissionState: 'unknown',
    secureContext: typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false,
    mediaDevicesSupported:
      typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia),
    inputDeviceCount: 0,
    outputDeviceCount: 0,
  };
  private disposed = false;

  private onAndroidPermEvent = () => {
    void this.refreshEnvironment();
    if (this.shouldTransmitMic() && !this.localStream) {
      void this.syncMicPipeline();
    }
  };

  constructor(initialSettings: VoiceSettings, onChange: (snap: VoiceSnapshot) => void) {
    this.settings = { ...initialSettings };
    this.onChange = onChange;
    activeVoiceClients.add(this);
    if (typeof window !== 'undefined') {
      window.addEventListener('androidVoicePermissionResult', this.onAndroidPermEvent);
    }
    void this.refreshEnvironment();
  }

  public async refreshEnvironment() {
    if (this.disposed) return;
    this.envReport = await inspectVoiceEnvironment();
    this.emitSnapshot();
  }

  public async unlockAudioPlayback(): Promise<boolean> {
    if (this.disposed) return false;
    const ctx = getOrCreatePlaybackCtx();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore resume rejection
      }
    }
    if (this.vadCtx && this.vadCtx.state === 'suspended') {
      try {
        await this.vadCtx.resume();
      } catch {
        // Ignore VAD context resume rejection
      }
    }

    let anyBlocked = Boolean(ctx && ctx.state === 'suspended');
    for (const peer of this.peers.values()) {
      if (peer.remoteStream && ctx && ctx.state === 'running' && !peer.remoteAnalyser) {
        this.attachRemoteSpeakingAnalyser(peer, peer.remoteStream);
      }
      if (!peer.audioEl) continue;
      this.refreshPeerAudio(peer.uid);
      if (peer.audioEl.paused && peer.remoteStream) {
        try {
          await peer.audioEl.play();
        } catch {
          anyBlocked = true;
        }
      }
    }

    if (this.audioPlaybackBlocked !== anyBlocked) {
      this.audioPlaybackBlocked = anyBlocked;
      this.emitSnapshot();
    }
    return !anyBlocked;
  }

  public async retryMicAndConnection() {
    if (this.disposed) return;
    this.micPermissionError = null;
    this.error = null;
    await this.refreshEnvironment();
    if (this.user && this.roomCode && this.settings.enabled) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        await this.connect(this.user, this.roomCode, this.playerName, this.settings);
        return;
      }
    }
    await this.syncMicPipeline();
    for (const peer of this.peers.values()) {
      if (
        peer.pc &&
        (peer.pc.iceConnectionState === 'failed' || peer.pc.iceConnectionState === 'disconnected')
      ) {
        try {
          peer.pc.restartIce?.();
        } catch {
          // Ignore restartIce failure
        }
        void this.negotiateOffer(peer);
      }
    }
    await this.unlockAudioPlayback();
    this.emitSnapshot();
  }

  public async connect(
    user: User,
    roomCode: string,
    playerName: string,
    settings: VoiceSettings
  ) {
    if (this.disposed) return;
    this.disconnectInternal(false);

    this.user = user;
    this.localUid = user.uid;
    this.roomCode = roomCode;
    this.playerName = playerName;
    this.settings = { ...settings };
    this.status = 'connecting';
    this.error = null;
    this.reconnectAttempt = 0;
    this.emitSnapshot();
    void this.refreshEnvironment();

    if (!user.emailVerified) {
      this.status = 'error';
      this.error = 'Verified Google account required for voice chat.';
      this.emitSnapshot();
      return;
    }

    await this.openSignalingSocket();
  }

  private async openSignalingSocket() {
    if (this.disposed || !this.user || !this.roomCode || !this.settings.enabled) return;

    let idToken = '';
    try {
      idToken = await this.user.getIdToken();
    } catch {
      if (this.disposed) return;
      this.status = 'error';
      this.error = 'Could not authenticate voice session.';
      this.emitSnapshot();
      return;
    }

    try {
      const res = await fetch('/api/voice/ice-servers', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const body = (await res.json()) as {
          iceServers?: RTCIceServer[];
          hasTurn?: boolean;
        };
        if (Array.isArray(body.iceServers) && body.iceServers.length > 0) {
          this.iceServers = body.iceServers;
        }
        this.hasTurnServer = Boolean(body.hasTurn);
      }
    } catch {
      // Keep default Google STUN servers if endpoint is temporarily unreachable
    }

    if (this.disposed) return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/voice`);
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws || this.disposed) return;
      this.reconnectAttempt = 0;
      this.sendWs({
        type: 'voice:join',
        token: idToken,
        roomCode: this.roomCode,
        name: this.playerName,
        micEnabled: this.shouldTransmitMic(),
        speakerEnabled: this.settings.speakerEnabled && !this.settings.muteAll,
      });
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws || this.disposed) return;
      try {
        const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        void this.handleWsMessage(msg);
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.stopPingTimer();
      this.clearAllPeers();
      if (!this.disposed && this.settings.enabled && ev.code !== 1000 && ev.code !== 4001) {
        this.status = 'connecting';
        this.error = ev.reason || 'Reconnecting voice signaling...';
        this.emitSnapshot();
        this.scheduleReconnect();
      } else if (!this.disposed && this.status !== 'idle') {
        this.status = ev.code === 1000 ? 'idle' : 'error';
        if (ev.code !== 1000 && !this.error) {
          this.error = ev.reason || 'Voice connection closed.';
        }
        this.emitSnapshot();
      }
    };

    ws.onerror = () => {
      if (this.ws !== ws || this.disposed) return;
      this.error = 'Voice server connection error.';
      this.status = 'degraded';
      this.emitSnapshot();
    };
  }

  private scheduleReconnect() {
    if (this.disposed || this.reconnectTimer !== null || !this.settings.enabled) return;
    const delayMs = Math.min(8000, 1500 * Math.pow(1.6, this.reconnectAttempt));
    this.reconnectAttempt++;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.disposed && this.settings.enabled && !this.ws) {
        void this.openSignalingSocket();
      }
    }, delayMs);
  }

  private shouldTransmitMic(): boolean {
    if (!this.settings.enabled || !this.settings.micEnabled) return false;
    if (this.settings.pushToTalk) return this.pttActive;
    return true;
  }

  public updateSettings(next: VoiceSettings) {
    this.settings = { ...next };
    if (!this.settings.enabled) {
      this.stopMicrophone();
      this.disconnectInternal(true);
      return;
    }

    void this.syncMicPipeline();
    this.refreshAllRemoteAudio();
    this.sendLocalState();
    this.emitSnapshot();
  }

  public setPushToTalkActive(active: boolean) {
    if (this.pttActive === active) return;
    this.pttActive = active;
    void this.syncMicPipeline();
    this.sendLocalState();
    this.emitSnapshot();
  }

  public togglePeerMute(uid: string) {
    if (this.mutedPeers.has(uid)) this.mutedPeers.delete(uid);
    else this.mutedPeers.add(uid);
    this.refreshPeerAudio(uid);
    this.emitSnapshot();
  }

  public togglePeerBlock(uid: string) {
    if (this.blockedPeers.has(uid)) this.blockedPeers.delete(uid);
    else this.blockedPeers.add(uid);
    this.refreshPeerAudio(uid);
    this.emitSnapshot();
  }

  private isPeerP2PConnected(peer: RemotePeerRuntime): boolean {
    const ice = peer.pc?.iceConnectionState || 'new';
    const conn = peer.pc?.connectionState || 'new';
    return (
      (ice === 'connected' || ice === 'completed' || conn === 'connected') && !peer.relayFallback
    );
  }

  private shouldUseRelayForTx(): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    for (const peer of this.peers.values()) {
      if (peer.relayFallback || !this.isPeerP2PConnected(peer)) {
        return true;
      }
    }
    return false;
  }

  public getSnapshot(): VoiceSnapshot {
    const peerBadges: Record<string, VoicePeerBadge> = {};
    const peersList: VoicePeerInfo[] = [];

    let p2pCount = 0;
    let relayCount = 0;
    let p2pTxBytes = 0;
    let p2pRxBytes = 0;
    let p2pTxPackets = 0;
    let p2pRxPackets = 0;
    let anyRemoteTrack = false;

    for (const peer of this.peers.values()) {
      const mutedByMe = this.mutedPeers.has(peer.uid);
      const blocked = this.blockedPeers.has(peer.uid);
      const effectiveSpeaking = peer.speaking || peer.p2pSpeaking;
      let badge: VoicePeerBadge = 'none';
      if (mutedByMe || blocked || (!peer.micEnabled && !effectiveSpeaking)) badge = 'muted';
      else if (effectiveSpeaking) badge = 'speaking';
      peerBadges[peer.uid] = badge;

      const p2pReady = this.isPeerP2PConnected(peer);
      if (p2pReady) p2pCount++;
      else if (peer.relayFallback) relayCount++;

      p2pTxBytes += peer.txBytes;
      p2pRxBytes += peer.rxBytes;
      p2pTxPackets += peer.txPackets;
      p2pRxPackets += peer.rxPackets;
      if (peer.remoteStream) anyRemoteTrack = true;

      peersList.push({
        uid: peer.uid,
        name: peer.name,
        micEnabled: peer.micEnabled,
        speakerEnabled: peer.speakerEnabled,
        speaking: effectiveSpeaking && !mutedByMe && !blocked,
        mutedByMe,
        blocked,
        connectionState: peer.pc?.connectionState || 'new',
        iceConnectionState: peer.pc?.iceConnectionState || 'new',
        transport: p2pReady ? 'p2p' : peer.relayFallback ? 'ws-relay' : 'connecting',
        hasRemoteTrack: Boolean(peer.remoteStream),
      });
    }

    const wsOpen = this.ws?.readyState === WebSocket.OPEN;
    let transportMode: VoiceTransportMode = 'none';
    if (p2pCount > 0 && relayCount > 0) transportMode = 'mixed';
    else if (p2pCount > 0) transportMode = 'p2p';
    else if (relayCount > 0) transportMode = 'ws-relay';
    else if (wsOpen) transportMode = 'signaling';

    let localTrackState: VoiceDiagnostics['localTrackState'] = 'none';
    if (this.micPermissionError) {
      localTrackState = 'error';
    } else if (this.capturingMic) {
      localTrackState = 'capturing';
    } else if (!this.shouldTransmitMic()) {
      localTrackState = 'muted';
    } else if (this.localStream) {
      const track = this.localStream.getAudioTracks()[0];
      localTrackState = !track
        ? 'none'
        : track.readyState === 'ended'
          ? 'ended'
          : track.enabled
            ? 'live'
            : 'muted';
    }

    const wsState: VoiceDiagnostics['wsState'] = !this.ws
      ? 'closed'
      : this.ws.readyState === WebSocket.OPEN
        ? 'open'
        : 'connecting';

    const txBytes = p2pTxBytes + this.txRelayBytes;
    const rxBytes = p2pRxBytes + this.rxRelayBytes;
    const txPackets = p2pTxPackets + this.txRelayPackets;
    const rxPackets = p2pRxPackets + this.rxRelayPackets;
    const outgoingAudioActive =
      localTrackState === 'live' && wsOpen && (txPackets > 0 || this.vadCtx?.state === 'running');
    const incomingAudioActive =
      this.settings.enabled &&
      this.settings.speakerEnabled &&
      !this.settings.muteAll &&
      (anyRemoteTrack || Date.now() - this.lastRelayRxAt < 2500);
    const audioContextState = sharedPlaybackCtx?.state || this.vadCtx?.state || 'uninitialized';

    let networkQuality: VoiceDiagnostics['networkQuality'] = 'offline';
    if (wsOpen) {
      if ((this.rttMs !== null && this.rttMs > 280) || this.status === 'error') {
        networkQuality = 'poor';
      } else if (relayCount > 0 || (this.rttMs !== null && this.rttMs > 140)) {
        networkQuality = 'fair';
      } else {
        networkQuality = 'good';
      }
    }

    return {
      status: this.status,
      error: this.error,
      micPermissionError: this.micPermissionError,
      rttMs: this.rttMs,
      localSpeaking: this.localSpeaking,
      micLevel: this.micLevel,
      pttActive: this.pttActive,
      audioPlaybackBlocked: this.audioPlaybackBlocked,
      peers: peersList,
      peerBadges,
      diagnostics: {
        androidBridgePresent: this.envReport.androidBridgePresent,
        permissionState: this.envReport.permissionState,
        secureContext: this.envReport.secureContext,
        mediaDevicesSupported: this.envReport.mediaDevicesSupported,
        inputDeviceCount: this.envReport.inputDeviceCount,
        outputDeviceCount: this.envReport.outputDeviceCount,
        localTrackState,
        wsState,
        hasTurnServer: this.hasTurnServer,
        transportMode,
        audioPlaybackBlocked: this.audioPlaybackBlocked,
        relayActive: relayCount > 0,
        txBytes,
        rxBytes,
        txPackets,
        rxPackets,
        outgoingAudioActive,
        incomingAudioActive,
        audioContextState,
        networkQuality,
      },
    };
  }

  public dispose() {
    this.disposed = true;
    activeVoiceClients.delete(this);
    if (typeof window !== 'undefined') {
      window.removeEventListener('androidVoicePermissionResult', this.onAndroidPermEvent);
    }
    this.disconnectInternal(false);
  }

  private disconnectInternal(emit = true) {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopPingTimer();
    this.stopStatsTimer();
    this.stopMicrophone();
    this.clearAllPeers();

    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      try {
        ws.close(1000, 'Client disconnect');
      } catch {
        // Ignore WS close failure
      }
    }

    this.status = 'idle';
    this.rttMs = null;
    this.localSpeaking = false;
    this.micLevel = 0;
    this.audioPlaybackBlocked = false;
    this.txRelayBytes = 0;
    this.rxRelayBytes = 0;
    this.txRelayPackets = 0;
    this.rxRelayPackets = 0;
    if (emit) this.emitSnapshot();
  }

  private emitSnapshot() {
    if (this.disposed) return;
    this.onChange(this.getSnapshot());
  }

  private sendWs(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private sendLocalState() {
    const tx = this.shouldTransmitMic();
    this.sendWs({
      type: 'voice:state',
      micEnabled: tx && Boolean(this.localStream),
      speakerEnabled: this.settings.speakerEnabled && !this.settings.muteAll,
      speaking: tx && Boolean(this.localStream) && this.localSpeaking,
    });
  }

  private startPingTimer() {
    this.stopPingTimer();
    this.sendWs({ type: 'voice:ping', ts: Date.now() });
    this.pingTimer = window.setInterval(() => {
      this.sendWs({ type: 'voice:ping', ts: Date.now() });
    }, 6000);
    this.startStatsTimer();
  }

  private stopPingTimer() {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private startStatsTimer() {
    this.stopStatsTimer();
    this.statsTimer = window.setInterval(() => {
      void this.pollPeerStats();
    }, 1500);
  }

  private stopStatsTimer() {
    if (this.statsTimer !== null) {
      window.clearInterval(this.statsTimer);
      this.statsTimer = null;
    }
  }

  private async pollPeerStats() {
    if (this.disposed || this.peers.size === 0) return;
    let changed = false;
    for (const peer of this.peers.values()) {
      if (!peer.pc) continue;
      try {
        const stats = await peer.pc.getStats();
        let outBytes = 0;
        let outPkts = 0;
        let inBytes = 0;
        let inPkts = 0;
        stats.forEach((report) => {
          const rec = report as unknown as Record<string, unknown>;
          const kind = rec.kind || rec.mediaType;
          if (rec.type === 'outbound-rtp' && kind === 'audio') {
            outBytes += Number(rec.bytesSent || 0);
            outPkts += Number(rec.packetsSent || 0);
          } else if (rec.type === 'inbound-rtp' && kind === 'audio') {
            inBytes += Number(rec.bytesReceived || 0);
            inPkts += Number(rec.packetsReceived || 0);
          }
        });
        if (
          outBytes !== peer.txBytes ||
          inBytes !== peer.rxBytes ||
          outPkts !== peer.txPackets ||
          inPkts !== peer.rxPackets
        ) {
          peer.txBytes = outBytes;
          peer.rxBytes = inBytes;
          peer.txPackets = outPkts;
          peer.rxPackets = inPkts;
          changed = true;
        }
      } catch {
        // Ignore transient getStats error on closing peer
      }
    }
    this.updateStatusTruthfully();
    if (changed) this.emitSnapshot();
  }

  private async syncMicPipeline() {
    if (this.disposed) return;
    if (!this.shouldTransmitMic()) {
      this.stopMicrophone();
      return;
    }

    if (this.localStream) {
      const activeTrack = this.localStream.getAudioTracks()[0];
      if (activeTrack && activeTrack.readyState === 'live') {
        activeTrack.enabled = true;
        this.attachLocalStreamToPeers();
        this.sendLocalState();
        this.emitSnapshot();
        return;
      }
      this.stopMicrophone();
    }

    if (this.capturingMic) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.micPermissionError =
        'Microphone capture is unavailable on this browser or requires HTTPS.';
      this.updateStatusTruthfully();
      this.emitSnapshot();
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.AndroidVoiceBridge?.getPermissionState &&
      window.AndroidVoiceBridge.getPermissionState() !== 'granted'
    ) {
      try {
        window.AndroidVoiceBridge.requestMicPermission?.();
      } catch {
        // Continue to getUserMedia
      }
    }

    this.capturingMic = true;
    this.micPermissionError = null;
    this.emitSnapshot();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      if (this.disposed || !this.shouldTransmitMic()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.onended = () => {
          if (!this.disposed) {
            this.stopMicrophone();
            this.emitSnapshot();
          }
        };
      }

      this.localStream = stream;
      void this.refreshEnvironment();
      this.attachLocalStreamToPeers();
      this.startVadAndRelayCapture(stream);
      this.updateStatusTruthfully();
      this.sendLocalState();
      this.emitSnapshot();
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const name = err instanceof Error ? err.name.toLowerCase() : '';
      if (msg.includes('denied') || name.includes('notallowed') || name.includes('permission')) {
        this.micPermissionError = isAndroidVoiceBridgeAvailable()
          ? 'Microphone permission denied. Grant Microphone in Android App Settings and tap Retry.'
          : 'Microphone permission blocked. Allow Microphone in your browser site settings.';
      } else if (name.includes('notfound')) {
        this.micPermissionError = 'No microphone device found.';
      } else {
        this.micPermissionError = 'Could not open microphone. Close other apps using mic and retry.';
      }
      this.stopMicrophone();
      this.updateStatusTruthfully();
      void this.refreshEnvironment();
      this.emitSnapshot();
    } finally {
      this.capturingMic = false;
    }
  }

  private stopMicrophone() {
    if (this.vadTimer !== null) {
      window.clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    if (this.relayProcessorNode) {
      try {
        this.relayProcessorNode.disconnect();
        this.relayProcessorNode.onaudioprocess = null;
      } catch {
        // Ignore disconnect failure
      }
      this.relayProcessorNode = null;
    }
    if (this.relaySourceNode) {
      try {
        this.relaySourceNode.disconnect();
      } catch {
        // Ignore disconnect failure
      }
      this.relaySourceNode = null;
    }
    if (this.relayMuteGain) {
      try {
        this.relayMuteGain.disconnect();
      } catch {
        // Ignore disconnect failure
      }
      this.relayMuteGain = null;
    }
    this.vadAnalyser = null;
    this.vadData = null;
    if (this.vadCtx) {
      this.vadCtx.close().catch(() => {});
      this.vadCtx = null;
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      this.localStream = null;
    }
    for (const peer of this.peers.values()) {
      if (!peer.pc) continue;
      for (const sender of peer.pc.getSenders()) {
        if (sender.track && sender.track.kind === 'audio') {
          sender.replaceTrack(null).catch(() => {});
        }
      }
    }
    if (this.localSpeaking || this.micLevel > 0) {
      this.localSpeaking = false;
      this.micLevel = 0;
    }
    this.sendLocalState();
  }

  private startVadAndRelayCapture(stream: MediaStream) {
    try {
      const Ctx = getAudioContextClass();
      if (!Ctx) return;
      const ctx = new Ctx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      // Zero-gain relay capture pipeline (only transmits packets when P2P ICE is unavailable)
      const processor = ctx.createScriptProcessor(2048, 1, 1);
      const muteGain = ctx.createGain();
      muteGain.gain.value = 0;
      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(ctx.destination);

      processor.onaudioprocess = (ev) => {
        if (this.disposed || !this.shouldTransmitMic() || !this.shouldUseRelayForTx()) {
          return;
        }
        const channel = ev.inputBuffer.getChannelData(0);
        const { pcm, rms } = downsampleTo16kInt16(channel, ctx.sampleRate);
        const sens = clamp(this.settings.micSensitivity, 0.05, 0.95);
        const gate = 0.008 + (1 - sens) * 0.045;
        if (rms < gate && !this.localSpeaking) {
          return;
        }
        const b64 = int16ToBase64(pcm);
        this.txRelayPackets += 1;
        this.txRelayBytes += pcm.byteLength;
        this.sendWs({
          type: 'voice:audio',
          sampleRate: 16000,
          data: b64,
          seq: this.relaySeq++,
        });
      };

      this.vadCtx = ctx;
      this.vadAnalyser = analyser;
      this.vadData = new Uint8Array(analyser.fftSize);
      this.relaySourceNode = source;
      this.relayProcessorNode = processor;
      this.relayMuteGain = muteGain;

      this.vadTimer = window.setInterval(() => {
        if (!this.vadAnalyser || !this.vadData || this.disposed) return;
        this.vadAnalyser.getByteTimeDomainData(this.vadData);
        let sumSq = 0;
        for (let i = 0; i < this.vadData.length; i++) {
          const norm = (this.vadData[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / this.vadData.length);
        const level = Math.min(1, rms * 3.8);
        this.micLevel = level;

        const sens = clamp(this.settings.micSensitivity, 0.05, 0.95);
        const threshold = 0.014 + (1 - sens) * 0.14;
        const speakingNow = this.shouldTransmitMic() && rms >= threshold;
        if (speakingNow !== this.localSpeaking) {
          this.localSpeaking = speakingNow;
          this.sendLocalState();
        }

        // Sample P2P remote speaking analysers so HUD badges reflect real audio even without WS state packets
        for (const peer of this.peers.values()) {
          if (peer.remoteAnalyser && peer.remoteData) {
            peer.remoteAnalyser.getByteTimeDomainData(peer.remoteData);
            let rSum = 0;
            for (let i = 0; i < peer.remoteData.length; i++) {
              const rn = (peer.remoteData[i] - 128) / 128;
              rSum += rn * rn;
            }
            const rRms = Math.sqrt(rSum / peer.remoteData.length);
            peer.p2pSpeaking = rRms >= 0.018;
          } else {
            peer.p2pSpeaking = false;
          }
        }
        this.emitSnapshot();
      }, 110);
    } catch {
      // VAD / relay optional if AudioContext unavailable
    }
  }

  private getAudioTransceiver(pc: RTCPeerConnection): RTCRtpTransceiver | undefined {
    const list = pc.getTransceivers?.() || [];
    return list.find(
      (t) => t.sender?.track?.kind === 'audio' || t.receiver?.track?.kind === 'audio'
    );
  }

  private attachLocalStreamToPeers() {
    if (!this.localStream) return;
    const audioTrack = this.localStream.getAudioTracks()[0];
    if (!audioTrack) return;

    for (const peer of this.peers.values()) {
      if (!peer.pc) continue;
      let transceiver = this.getAudioTransceiver(peer.pc);
      if (!transceiver && this.localUid < peer.uid) {
        try {
          transceiver = peer.pc.addTransceiver('audio', { direction: 'sendrecv' });
        } catch {
          transceiver = undefined;
        }
      }

      if (transceiver) {
        try {
          transceiver.direction = 'sendrecv';
        } catch {
          // Ignore immutable direction error
        }
        peer.hasOfferedTrack = true;
        void transceiver.sender
          .replaceTrack(audioTrack)
          .then(() => {
            if (
              peer.pc &&
              peer.pc.signalingState === 'stable' &&
              transceiver &&
              transceiver.currentDirection !== 'sendrecv'
            ) {
              void this.negotiateOffer(peer);
            }
          })
          .catch(() => {});
      } else {
        const sender = peer.pc.getSenders().find((s) => s.track === null || s.track?.kind === 'audio');
        peer.hasOfferedTrack = true;
        if (sender) {
          void sender.replaceTrack(audioTrack).catch(() => {});
        } else {
          peer.pc.addTrack(audioTrack, this.localStream);
        }
      }
    }
  }

  private updateStatusTruthfully() {
    if (this.disposed) return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.status = this.error ? 'error' : 'connecting';
      return;
    }
    if (this.shouldTransmitMic() && this.micPermissionError) {
      this.status = 'degraded';
      return;
    }
    if (this.peers.size > 0) {
      let anyPathAlive = false;
      for (const peer of this.peers.values()) {
        if (this.isPeerP2PConnected(peer) || peer.relayFallback) {
          anyPathAlive = true;
          break;
        }
      }
      if (!anyPathAlive && this.audioPlaybackBlocked) {
        this.status = 'degraded';
        return;
      }
    }
    this.status = 'connected';
  }

  private async handleWsMessage(msg: Record<string, unknown>) {
    const type = typeof msg.type === 'string' ? msg.type : '';
    if (type === 'voice:joined') {
      this.error = null;
      if (typeof msg.uid === 'string') {
        this.localUid = msg.uid;
      }
      const list = Array.isArray(msg.peers) ? msg.peers : [];
      for (const raw of list) {
        if (raw && typeof raw === 'object') {
          this.ensurePeer(raw as Record<string, unknown>, true);
        }
      }
      this.startPingTimer();
      await this.syncMicPipeline();
      this.updateStatusTruthfully();
      this.emitSnapshot();
      return;
    }

    if (type === 'voice:peer-joined') {
      const raw = msg.peer;
      if (raw && typeof raw === 'object') {
        this.ensurePeer(raw as Record<string, unknown>, true);
        this.emitSnapshot();
      }
      return;
    }

    if (type === 'voice:peer-left') {
      const uid = typeof msg.uid === 'string' ? msg.uid : '';
      if (uid) {
        this.removePeer(uid);
        this.emitSnapshot();
      }
      return;
    }

    if (type === 'voice:state') {
      const uid = typeof msg.uid === 'string' ? msg.uid : '';
      const peer = uid ? this.peers.get(uid) : undefined;
      if (peer) {
        peer.micEnabled = Boolean(msg.micEnabled);
        peer.speakerEnabled = msg.speakerEnabled !== false;
        peer.speaking = peer.micEnabled && Boolean(msg.speaking);
        this.emitSnapshot();
      }
      return;
    }

    if (type === 'voice:signal') {
      const fromUid = typeof msg.fromUid === 'string' ? msg.fromUid : '';
      const signal = msg.signal as
        | { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
        | undefined;
      if (!fromUid || !signal) return;
      const peer =
        this.peers.get(fromUid) ||
        this.ensurePeer(
          { uid: fromUid, name: 'Friend', micEnabled: false, speakerEnabled: true, speaking: false },
          false
        );
      await this.handlePeerSignal(peer, signal);
      return;
    }

    if (type === 'voice:audio') {
      const fromUid = typeof msg.fromUid === 'string' ? msg.fromUid : '';
      const data = typeof msg.data === 'string' ? msg.data : '';
      const sampleRate = typeof msg.sampleRate === 'number' ? msg.sampleRate : 16000;
      if (!fromUid || !data) return;
      const peer = this.peers.get(fromUid);
      if (!peer) return;
      this.rxRelayPackets += 1;
      this.rxRelayBytes += Math.floor((data.length * 3) / 4);
      this.lastRelayRxAt = Date.now();
      // Avoid double playback when P2P WebRTC stream is actively connected
      if (this.isPeerP2PConnected(peer) && peer.remoteStream) return;
      peer.relayFallback = true;
      this.playRelayAudioChunk(peer, data, sampleRate);
      return;
    }

    if (type === 'voice:pong') {
      if (typeof msg.ts === 'number') {
        this.rttMs = Math.max(1, Math.min(999, Date.now() - msg.ts));
        this.emitSnapshot();
      }
      return;
    }

    if (type === 'voice:error') {
      this.status = 'error';
      this.error = typeof msg.message === 'string' ? msg.message : 'Voice error';
      this.emitSnapshot();
    }
  }

  private playRelayAudioChunk(peer: RemotePeerRuntime, b64: string, sampleRate: number) {
    const blocked = this.blockedPeers.has(peer.uid);
    const mutedByMe = this.mutedPeers.has(peer.uid);
    const audible =
      this.settings.enabled &&
      this.settings.speakerEnabled &&
      !this.settings.muteAll &&
      !blocked &&
      !mutedByMe;
    if (!audible) return;

    const ctx = getOrCreatePlaybackCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      this.audioPlaybackBlocked = true;
      ctx
        .resume()
        .then(() => {
          this.audioPlaybackBlocked = false;
          this.emitSnapshot();
        })
        .catch(() => {
          this.emitSnapshot();
        });
      return;
    }

    try {
      const pcm = base64ToInt16(b64);
      if (pcm.length === 0) return;
      const buf = ctx.createBuffer(1, pcm.length, sampleRate);
      const out = buf.getChannelData(0);
      for (let i = 0; i < pcm.length; i++) {
        out[i] = pcm[i] / 32768;
      }

      if (!peer.gainNode) {
        peer.gainNode = ctx.createGain();
        peer.gainNode.connect(ctx.destination);
      }
      peer.gainNode.gain.value = clamp(this.settings.voiceVolume, 0, 1);

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(peer.gainNode);

      const now = ctx.currentTime;
      const startAt = Math.max(now + 0.02, peer.nextRelayPlayTime);
      peer.nextRelayPlayTime = Math.min(now + 0.35, startAt + buf.duration);
      src.start(startAt);

      peer.speaking = true;
      if (peer.relaySpeakingTimer !== null) {
        window.clearTimeout(peer.relaySpeakingTimer);
      }
      peer.relaySpeakingTimer = window.setTimeout(() => {
        peer.relaySpeakingTimer = null;
        if (!this.disposed) {
          peer.speaking = false;
          this.emitSnapshot();
        }
      }, 280);
    } catch {
      // Ignore malformed audio frame
    }
  }

  private ensurePeer(raw: Record<string, unknown>, triggerOfferIfInitiator: boolean): RemotePeerRuntime {
    const uid = typeof raw.uid === 'string' ? raw.uid : '';
    const existing = this.peers.get(uid);
    if (existing) {
      existing.name = typeof raw.name === 'string' ? raw.name : existing.name;
      existing.micEnabled = Boolean(raw.micEnabled);
      existing.speakerEnabled = raw.speakerEnabled !== false;
      existing.speaking = Boolean(raw.speaking);
      return existing;
    }

    const peer: RemotePeerRuntime = {
      uid,
      name: typeof raw.name === 'string' ? raw.name : 'Traveler',
      micEnabled: Boolean(raw.micEnabled),
      speakerEnabled: raw.speakerEnabled !== false,
      speaking: Boolean(raw.speaking),
      pc: null,
      makingOffer: false,
      ignoreOffer: false,
      hasOfferedTrack: false,
      iceRestartAttempts: 0,
      relayFallback: false,
      relayTimer: null,
      relaySpeakingTimer: null,
      audioEl: null,
      remoteStream: null,
      gainNode: null,
      remoteSource: null,
      remoteAnalyser: null,
      remoteData: null,
      p2pSpeaking: false,
      nextRelayPlayTime: 0,
      txBytes: 0,
      rxBytes: 0,
      txPackets: 0,
      rxPackets: 0,
    };

    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    peer.pc = pc;
    this.peers.set(uid, peer);

    const isCaller = Boolean(this.localUid && uid && this.localUid < uid);

    // Only caller proactively allocates the single sendrecv transceiver;
    // callee reuses the offer's transceiver in handlePeerSignal so both directions stay on m=audio 0.
    if (isCaller) {
      try {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      } catch {
        // Fallback if addTransceiver unavailable
      }
      if (this.localStream) {
        const track = this.localStream.getAudioTracks()[0];
        if (track) {
          peer.hasOfferedTrack = true;
          const sender = pc.getSenders().find((s) => s.track === null || s.track?.kind === 'audio');
          if (sender) {
            sender.replaceTrack(track).catch(() => {});
          } else {
            pc.addTrack(track, this.localStream);
          }
        }
      }
    }

    // Activate WebSocket relay fallback automatically if P2P ICE fails on strict mobile NATs
    peer.relayTimer = window.setTimeout(() => {
      if (this.disposed || !this.peers.has(uid)) return;
      if (!this.isPeerP2PConnected(peer)) {
        peer.relayFallback = true;
        this.emitSnapshot();
      }
    }, 4500);

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendWs({
          type: 'voice:signal',
          targetUid: uid,
          signal: { candidate: ev.candidate.toJSON() },
        });
      }
    };

    pc.onnegotiationneeded = async () => {
      await this.negotiateOffer(peer);
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams[0] || new MediaStream([ev.track]);
      peer.remoteStream = stream;
      this.attachRemoteAudio(peer, stream);
      this.emitSnapshot();
    };

    pc.oniceconnectionstatechange = () => {
      const ice = pc.iceConnectionState;
      if (ice === 'connected' || ice === 'completed') {
        peer.relayFallback = false;
        peer.iceRestartAttempts = 0;
      } else if (ice === 'failed') {
        peer.relayFallback = true;
        if (peer.iceRestartAttempts < 2) {
          peer.iceRestartAttempts++;
          try {
            pc.restartIce?.();
          } catch {
            // Ignore restartIce failure
          }
          void this.negotiateOffer(peer);
        }
      } else if (ice === 'disconnected') {
        peer.relayFallback = true;
      }
      this.updateStatusTruthfully();
      this.emitSnapshot();
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        peer.relayFallback = false;
      } else if (pc.connectionState === 'failed') {
        peer.relayFallback = true;
      }
      this.updateStatusTruthfully();
      this.emitSnapshot();
    };

    if (triggerOfferIfInitiator && isCaller) {
      void this.negotiateOffer(peer);
    }

    return peer;
  }

  private async negotiateOffer(peer: RemotePeerRuntime) {
    if (!peer.pc || this.disposed) return;
    if (peer.makingOffer || peer.pc.signalingState !== 'stable') return;
    try {
      peer.makingOffer = true;
      await peer.pc.setLocalDescription();
      if (peer.pc.localDescription) {
        this.sendWs({
          type: 'voice:signal',
          targetUid: peer.uid,
          signal: { sdp: peer.pc.localDescription.toJSON() },
        });
      }
    } catch {
      // Ignore transient negotiation race
    } finally {
      peer.makingOffer = false;
    }
  }

  private async handlePeerSignal(
    peer: RemotePeerRuntime,
    signal: { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
  ) {
    const pc = peer.pc;
    if (!pc || this.disposed) return;

    const polite = this.localUid < peer.uid;

    try {
      if (signal.sdp) {
        const offerCollision =
          signal.sdp.type === 'offer' && (peer.makingOffer || pc.signalingState !== 'stable');
        peer.ignoreOffer = !polite && offerCollision;
        if (peer.ignoreOffer) return;

        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        if (signal.sdp.type === 'offer') {
          const transceiver = this.getAudioTransceiver(pc);
          if (transceiver) {
            try {
              transceiver.direction = 'sendrecv';
            } catch {
              // Ignore immutable direction error
            }
            const localTrack = this.localStream?.getAudioTracks()[0] || null;
            if (localTrack) {
              peer.hasOfferedTrack = true;
              await transceiver.sender.replaceTrack(localTrack).catch(() => {});
            }
          }
          await pc.setLocalDescription();
          if (pc.localDescription) {
            this.sendWs({
              type: 'voice:signal',
              targetUid: peer.uid,
              signal: { sdp: pc.localDescription.toJSON() },
            });
          }
        }
      } else if (signal.candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        } catch (err) {
          if (!peer.ignoreOffer) throw err;
        }
      }
    } catch {
      // Ignore out-of-order signaling frame
    }
  }

  private attachRemoteSpeakingAnalyser(peer: RemotePeerRuntime, stream: MediaStream) {
    const ctx = getOrCreatePlaybackCtx();
    if (!ctx || ctx.state !== 'running' || peer.remoteAnalyser) return;
    try {
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      peer.remoteSource = src;
      peer.remoteAnalyser = analyser;
      peer.remoteData = new Uint8Array(analyser.fftSize);
    } catch {
      // Ignore analyser attach error
    }
  }

  private attachRemoteAudio(peer: RemotePeerRuntime, stream: MediaStream) {
    if (!peer.audioEl) {
      const el = document.createElement('audio');
      el.autoplay = true;
      el.setAttribute('playsinline', 'true');
      el.setAttribute('data-voice-peer', peer.uid);
      const sink = ensureVoiceAudioSink();
      if (sink) sink.appendChild(el);
      peer.audioEl = el;
    }
    peer.audioEl.srcObject = stream;
    this.attachRemoteSpeakingAnalyser(peer, stream);
    this.refreshPeerAudio(peer.uid);
    peer.audioEl
      .play()
      .then(() => {
        if (this.audioPlaybackBlocked) {
          this.audioPlaybackBlocked = false;
          this.emitSnapshot();
        }
      })
      .catch(() => {
        this.audioPlaybackBlocked = true;
        this.emitSnapshot();
      });
  }

  private refreshAllRemoteAudio() {
    for (const uid of this.peers.keys()) {
      this.refreshPeerAudio(uid);
    }
  }

  private refreshPeerAudio(uid: string) {
    const peer = this.peers.get(uid);
    if (!peer) return;

    const blocked = this.blockedPeers.has(uid);
    const mutedByMe = this.mutedPeers.has(uid);
    const audible =
      this.settings.enabled &&
      this.settings.speakerEnabled &&
      !this.settings.muteAll &&
      !blocked &&
      !mutedByMe;

    if (peer.gainNode) {
      peer.gainNode.gain.value = audible ? clamp(this.settings.voiceVolume, 0, 1) : 0;
    }
    if (!peer.audioEl) return;

    peer.audioEl.muted = !audible;
    peer.audioEl.volume = audible ? clamp(this.settings.voiceVolume, 0, 1) : 0;

    if (this.settings.outputDeviceId) {
      const sinkEl = peer.audioEl as HTMLAudioElement & {
        setSinkId?: (id: string) => Promise<void>;
      };
      if (typeof sinkEl.setSinkId === 'function') {
        sinkEl.setSinkId(this.settings.outputDeviceId).catch(() => {});
      }
    }
  }

  private removePeer(uid: string) {
    const peer = this.peers.get(uid);
    if (!peer) return;
    this.peers.delete(uid);
    if (peer.relayTimer !== null) {
      window.clearTimeout(peer.relayTimer);
      peer.relayTimer = null;
    }
    if (peer.relaySpeakingTimer !== null) {
      window.clearTimeout(peer.relaySpeakingTimer);
      peer.relaySpeakingTimer = null;
    }
    if (peer.remoteSource) {
      try {
        peer.remoteSource.disconnect();
      } catch {
        // Ignore remote source cleanup
      }
      peer.remoteSource = null;
    }
    peer.remoteAnalyser = null;
    peer.remoteData = null;
    if (peer.gainNode) {
      try {
        peer.gainNode.disconnect();
      } catch {
        // Ignore gain cleanup error
      }
      peer.gainNode = null;
    }
    if (peer.audioEl) {
      try {
        peer.audioEl.pause();
        peer.audioEl.srcObject = null;
        peer.audioEl.remove();
      } catch {
        // Ignore cleanup failure
      }
      peer.audioEl = null;
    }
    if (peer.pc) {
      try {
        peer.pc.close();
      } catch {
        // Ignore PC close error
      }
      peer.pc = null;
    }
  }

  private clearAllPeers() {
    for (const uid of Array.from(this.peers.keys())) {
      this.removePeer(uid);
    }
  }
}
