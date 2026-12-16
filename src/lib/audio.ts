/**
 * 음성 녹음 · 앵무새 목소리 변환 · 재생 · 효과음.
 * 모든 처리는 기기 안에서만 이루어집니다.
 */

type ACtor = typeof AudioContext;

let ctx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (!ctx) {
    const AC: ACtor | undefined = window.AudioContext || (window as unknown as { webkitAudioContext?: ACtor }).webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/* ───────────── 입 모양 동기화를 위한 음량 버스 ───────────── */

type LevelFn = (v: number) => void;
const levelListeners = new Set<LevelFn>();
export const levelBus = {
  emit(v: number) {
    levelListeners.forEach((fn) => fn(v));
  },
  subscribe(fn: LevelFn) {
    levelListeners.add(fn);
    return () => {
      levelListeners.delete(fn);
    };
  },
};

function rms(analyser: AnalyserNode, buf: Float32Array): number {
  analyser.getFloatTimeDomainData(buf);
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

/* ───────────── 기능 감지 ───────────── */

export function recordingSupport(): { ok: boolean; reason?: string } {
  if (!window.isSecureContext) return { ok: false, reason: '보안 연결(HTTPS)에서만 녹음할 수 있어요.' };
  if (!navigator.mediaDevices?.getUserMedia) return { ok: false, reason: '이 브라우저는 마이크를 지원하지 않아요.' };
  if (typeof window.MediaRecorder === 'undefined') return { ok: false, reason: '이 브라우저는 음성 녹음을 지원하지 않아요.' };
  return { ok: true };
}

export function voiceConversionSupported(): boolean {
  return !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);
}

/* ───────────── 녹음 ───────────── */

export interface Recording {
  stop(): Promise<Blob>;
  cancel(): void;
  level(): number;
}

function pickMime(): string | undefined {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg;codecs=opus'];
  for (const t of types) {
    try {
      if (MediaRecorder.isTypeSupported(t)) return t;
    } catch {
      /* ignore */
    }
  }
  return undefined;
}

export class MicError extends Error {
  kind: 'denied' | 'unavailable' | 'unknown';
  constructor(kind: 'denied' | 'unavailable' | 'unknown', msg: string) {
    super(msg);
    this.kind = kind;
  }
}

export async function startRecording(): Promise<Recording> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (e) {
    const name = (e as DOMException)?.name;
    if (name === 'NotAllowedError' || name === 'SecurityError') throw new MicError('denied', '마이크 사용이 허용되지 않았어요.');
    if (name === 'NotFoundError' || name === 'OverconstrainedError') throw new MicError('unavailable', '사용할 수 있는 마이크를 찾지 못했어요.');
    throw new MicError('unknown', '마이크를 여는 중 문제가 생겼어요.');
  }

  const mime = pickMime();
  const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const ac = getAudioContext();
  let analyser: AnalyserNode | null = null;
  let srcNode: MediaStreamAudioSourceNode | null = null;
  const buf = new Float32Array(1024);
  if (ac) {
    try {
      srcNode = ac.createMediaStreamSource(stream);
      analyser = ac.createAnalyser();
      analyser.fftSize = 1024;
      srcNode.connect(analyser);
    } catch {
      analyser = null;
    }
  }

  const cleanup = () => {
    stream.getTracks().forEach((t) => t.stop());
    try {
      srcNode?.disconnect();
    } catch {
      /* ignore */
    }
  };

  rec.start(250);

  return {
    level: () => (analyser ? Math.min(1, rms(analyser, buf) * 6) : 0),
    cancel: () => {
      try {
        if (rec.state !== 'inactive') rec.stop();
      } catch {
        /* ignore */
      }
      cleanup();
    },
    stop: () =>
      new Promise<Blob>((resolve) => {
        rec.onstop = () => {
          cleanup();
          resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }));
        };
        try {
          rec.stop();
        } catch {
          cleanup();
          resolve(new Blob(chunks, { type: mime || 'audio/webm' }));
        }
      }),
  };
}

/* ───────────── 앵무새 목소리 변환 (그래뉼러 피치 시프트) ───────────── */

/**
 * 길이는 그대로 두고 음정만 ratio 배로 올립니다.
 * Hann 창을 겹쳐 더하는 방식으로, 말의 내용은 바꾸지 않고 음색만 바꿉니다.
 */
function pitchShift(input: Float32Array, sampleRate: number, ratio: number): Float32Array {
  const grain = Math.floor(sampleRate * 0.05);
  const hop = Math.floor(grain / 4);
  const out = new Float32Array(input.length);
  const norm = new Float32Array(input.length);
  const win = new Float32Array(grain);
  for (let i = 0; i < grain; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (grain - 1));

  for (let start = 0; start < input.length; start += hop) {
    for (let i = 0; i < grain; i++) {
      const o = start + i;
      if (o >= out.length) break;
      const pos = start + i * ratio;
      const i0 = Math.floor(pos);
      if (i0 + 1 >= input.length) break;
      const frac = pos - i0;
      const s = input[i0] * (1 - frac) + input[i0 + 1] * frac;
      out[o] += s * win[i];
      norm[o] += win[i];
    }
  }
  for (let i = 0; i < out.length; i++) if (norm[i] > 1e-3) out[i] /= norm[i];
  return out;
}

const PARROT_RATIO = Math.pow(2, 4.5 / 12); // 반음 4.5개 정도 — 부드럽게 귀여운 높이

const bufferCache = new Map<string, AudioBuffer>();

async function decode(blob: Blob): Promise<AudioBuffer> {
  const ac = getAudioContext();
  if (!ac) throw new Error('no audio context');
  const ab = await blob.arrayBuffer();
  return await new Promise<AudioBuffer>((resolve, reject) => {
    const p = ac.decodeAudioData(ab, resolve, reject);
    if (p && typeof p.then === 'function') p.then(resolve, reject);
  });
}

async function toParrotBuffer(blob: Blob, cacheKey?: string): Promise<AudioBuffer> {
  if (cacheKey && bufferCache.has(cacheKey)) return bufferCache.get(cacheKey)!;
  const ac = getAudioContext()!;
  const src = await decode(blob);
  const len = src.length;
  const mono = new Float32Array(len);
  for (let c = 0; c < src.numberOfChannels; c++) {
    const d = src.getChannelData(c);
    for (let i = 0; i < len; i++) mono[i] += d[i] / src.numberOfChannels;
  }
  const shifted = pitchShift(mono, src.sampleRate, PARROT_RATIO);
  let peak = 0;
  for (let i = 0; i < shifted.length; i++) peak = Math.max(peak, Math.abs(shifted[i]));
  const gain = peak > 0 ? Math.min(4, 0.85 / peak) : 1;
  // 앞뒤 무음을 살짝 다듬고 부드럽게 페이드
  const fade = Math.floor(src.sampleRate * 0.02);
  for (let i = 0; i < shifted.length; i++) {
    let g = gain;
    if (i < fade) g *= i / fade;
    if (i > shifted.length - fade) g *= (shifted.length - i) / fade;
    shifted[i] *= g;
  }
  const out = ac.createBuffer(1, len, src.sampleRate);
  out.getChannelData(0).set(shifted);
  if (cacheKey) bufferCache.set(cacheKey, out);
  return out;
}

export function forgetCachedVoice(key: string) {
  bufferCache.delete(key);
}

/* ───────────── 재생 ───────────── */

export interface Playback {
  done: Promise<void>;
  stop(): void;
}

let current: Playback | null = null;

export function stopAllPlayback() {
  current?.stop();
  current = null;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

function trackLevels(analyser: AnalyserNode, isActive: () => boolean) {
  const buf = new Float32Array(analyser.fftSize);
  const loop = () => {
    if (!isActive()) {
      levelBus.emit(0);
      return;
    }
    levelBus.emit(Math.min(1, rms(analyser, buf) * 7));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function playBuffer(buffer: AudioBuffer, opts: { soften: boolean; rate?: number }): Playback {
  const ac = getAudioContext()!;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = opts.rate ?? 1;
  const analyser = ac.createAnalyser();
  analyser.fftSize = 512;
  let node: AudioNode = src;
  if (opts.soften) {
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 160;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 6800;
    lp.Q.value = 0.5;
    const warm = ac.createBiquadFilter();
    warm.type = 'peaking';
    warm.frequency.value = 2600;
    warm.gain.value = -3;
    node.connect(hp);
    hp.connect(lp);
    lp.connect(warm);
    node = warm;
  }
  node.connect(analyser);
  analyser.connect(ac.destination);

  let active = true;
  let resolveDone!: () => void;
  const done = new Promise<void>((r) => (resolveDone = r));
  src.onended = () => {
    active = false;
    levelBus.emit(0);
    resolveDone();
  };
  src.start();
  trackLevels(analyser, () => active);
  return {
    done,
    stop: () => {
      if (!active) return;
      active = false;
      try {
        src.stop();
      } catch {
        /* ignore */
      }
      resolveDone();
    },
  };
}

function playWithElement(blob: Blob): Playback {
  const url = URL.createObjectURL(blob);
  const el = new Audio(url);
  let active = true;
  let resolveDone!: () => void;
  const done = new Promise<void>((r) => (resolveDone = r));
  const finish = () => {
    if (!active) return;
    active = false;
    URL.revokeObjectURL(url);
    levelBus.emit(0);
    resolveDone();
  };
  el.onended = finish;
  el.onerror = finish;
  // 분석기를 쓸 수 없으니 재생 중에는 부드러운 입 모양만 흉내 냅니다.
  const t0 = performance.now();
  const loop = () => {
    if (!active) return;
    const t = (performance.now() - t0) / 1000;
    levelBus.emit(0.35 + 0.3 * Math.abs(Math.sin(t * 9)));
    requestAnimationFrame(loop);
  };
  el.play().then(() => requestAnimationFrame(loop), finish);
  return {
    done,
    stop: () => {
      el.pause();
      finish();
    },
  };
}

export type VoiceUsed = 'parrot' | 'original';

/** 녹음을 재생합니다. parrot=true면 앵무새 목소리로, 실패하면 원래 목소리로 재생합니다. */
export async function playRecording(blob: Blob, parrot: boolean, cacheKey?: string): Promise<{ playback: Playback; used: VoiceUsed }> {
  stopAllPlayback();
  const ac = getAudioContext();
  if (ac && parrot) {
    try {
      const buf = await toParrotBuffer(blob, cacheKey);
      const playback = playBuffer(buf, { soften: true, rate: 1.03 });
      current = playback;
      return { playback, used: 'parrot' };
    } catch {
      /* 변환 실패 → 원래 목소리 */
    }
  }
  if (ac) {
    try {
      const buf = await decode(blob);
      const playback = playBuffer(buf, { soften: false });
      current = playback;
      return { playback, used: 'original' };
    } catch {
      /* fall through */
    }
  }
  const playback = playWithElement(blob);
  current = playback;
  return { playback, used: 'original' };
}

/* ───────────── 효과음 · 배경음 (모두 합성음) ───────────── */

function envTone(ac: AudioContext, freq: number, start: number, dur: number, vol: number, type: OscillatorType = 'sine', glideTo?: number) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, start + dur * 0.8);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + Math.min(0.03, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export const sfx = {
  enabled: true,
  chime() {
    if (!this.enabled) return;
    const ac = getAudioContext();
    if (!ac) return;
    const t = ac.currentTime + 0.02;
    [659.25, 830.61, 987.77, 1318.5].forEach((f, i) => envTone(ac, f, t + i * 0.11, 1.4, 0.05));
  },
  chirp() {
    if (!this.enabled) return;
    const ac = getAudioContext();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    envTone(ac, 2100, t, 0.12, 0.035, 'sine', 3000);
    envTone(ac, 2400, t + 0.15, 0.14, 0.03, 'sine', 3300);
  },
  knock() {
    if (!this.enabled) return;
    const ac = getAudioContext();
    if (!ac) return;
    const t = ac.currentTime + 0.01;
    envTone(ac, 420, t, 0.09, 0.05, 'triangle', 300);
    envTone(ac, 460, t + 0.22, 0.09, 0.04, 'triangle', 320);
  },
  crack() {
    if (!this.enabled) return;
    const ac = getAudioContext();
    if (!ac) return;
    const t = ac.currentTime;
    const len = Math.floor(ac.sampleRate * 0.12);
    const b = ac.createBuffer(1, len, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const s = ac.createBufferSource();
    s.buffer = b;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2400;
    const g = ac.createGain();
    g.gain.value = 0.12;
    s.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    s.start(t);
  },
  bloom() {
    if (!this.enabled) return;
    const ac = getAudioContext();
    if (!ac) return;
    const t = ac.currentTime + 0.02;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => envTone(ac, f, t + i * 0.16, 2.4, 0.04));
  },
};

let ambient: { stop(): void } | null = null;

export function setAmbient(on: boolean) {
  if (!on) {
    ambient?.stop();
    ambient = null;
    return;
  }
  if (ambient) return;
  const ac = getAudioContext();
  if (!ac) return;
  const master = ac.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(0.035, ac.currentTime + 3);
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  lp.connect(master);
  master.connect(ac.destination);
  const oscs: OscillatorNode[] = [];
  [196, 246.94, 293.66, 392].forEach((f, i) => {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 4;
    const g = ac.createGain();
    g.gain.value = 0.25;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.05 + i * 0.023;
    const lg = ac.createGain();
    lg.gain.value = 0.2;
    lfo.connect(lg);
    lg.connect(g.gain);
    o.connect(g);
    g.connect(lp);
    o.start();
    lfo.start();
    oscs.push(o, lfo);
  });
  ambient = {
    stop: () => {
      const t = ac.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 1.2);
      setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            /* ignore */
          }
        });
        master.disconnect();
      }, 1400);
    },
  };
}
