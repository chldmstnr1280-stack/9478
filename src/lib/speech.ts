import { levelBus, stopAllPlayback, type Playback } from './audio';

/* ───────────── 텍스트 음성 재생 (SpeechSynthesis) ───────────── */

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

let voicePromise: Promise<SpeechSynthesisVoice | null> | null = null;

export function getKoreanVoice(): Promise<SpeechSynthesisVoice | null> {
  if (!ttsSupported()) return Promise.resolve(null);
  if (voicePromise) return voicePromise;
  voicePromise = new Promise((resolve) => {
    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      const ko = voices.filter((v) => v.lang?.toLowerCase().startsWith('ko'));
      if (ko.length) {
        const preferred = ko.find((v) => /yuna|sora|female|여|heami|sunhi|google/i.test(v.name)) || ko[0];
        resolve(preferred);
        return true;
      }
      return false;
    };
    if (pick()) return;
    const onChange = () => {
      if (pick()) window.speechSynthesis.removeEventListener('voiceschanged', onChange);
    };
    window.speechSynthesis.addEventListener('voiceschanged', onChange);
    setTimeout(() => {
      if (!pick()) {
        resolve(null);
        voicePromise = null; // 나중에 다시 시도할 수 있게
      }
    }, 1800);
  });
  return voicePromise;
}

/**
 * 문장을 읽어줍니다. 한국어 음성이 없으면 null을 돌려주고, 호출한 쪽에서 문장을 화면으로 보여줍니다.
 */
export async function speakText(text: string, parrot: boolean): Promise<Playback | null> {
  if (!ttsSupported()) return null;
  const voice = await getKoreanVoice();
  if (!voice) return null;
  stopAllPlayback();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang || 'ko-KR';
  u.pitch = parrot ? 1.65 : 1.0;
  u.rate = parrot ? 0.92 : 0.95;
  u.volume = 1;

  let active = true;
  let resolveDone!: () => void;
  const done = new Promise<void>((r) => (resolveDone = r));
  let boost = 0;
  const finish = () => {
    if (!active) return;
    active = false;
    levelBus.emit(0);
    resolveDone();
  };
  u.onboundary = () => {
    boost = 1;
  };
  u.onend = finish;
  u.onerror = finish;
  const t0 = performance.now();
  const loop = () => {
    if (!active) return;
    const t = (performance.now() - t0) / 1000;
    boost *= 0.9;
    levelBus.emit(Math.min(1, 0.25 + 0.35 * Math.abs(Math.sin(t * 11)) + boost * 0.3));
    requestAnimationFrame(loop);
  };
  u.onstart = () => requestAnimationFrame(loop);
  window.speechSynthesis.speak(u);
  // 일부 브라우저는 onend를 놓치는 경우가 있어 안전장치를 둡니다.
  const guard = setTimeout(finish, Math.max(6000, text.length * 400));
  done.then(() => clearTimeout(guard));
  return {
    done,
    stop: () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
      finish();
    },
  };
}

/* ───────────── 음성 인식 (선택 기능) ───────────── */

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => RecognitionLike;

function getRecognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function recognitionSupported(): boolean {
  return !!getRecognitionCtor();
}

export interface Transcriber {
  stop(): Promise<string>;
}

export function startTranscriber(onInterim: (t: string) => void): Transcriber | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;
  let finalText = '';
  let interim = '';
  let ended = false;
  let endResolve: (() => void) | null = null;
  try {
    const r = new Ctor();
    r.lang = 'ko-KR';
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (ev) => {
      interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interim += res[0].transcript;
      }
      onInterim((finalText + interim).trim());
    };
    r.onerror = () => {};
    r.onend = () => {
      ended = true;
      endResolve?.();
    };
    r.start();
    return {
      stop: () =>
        new Promise<string>((resolve) => {
          const result = () => resolve((finalText + interim).trim());
          if (ended) return result();
          endResolve = result;
          try {
            r.stop();
          } catch {
            result();
          }
          setTimeout(result, 1500);
        }),
    };
  } catch {
    return null;
  }
}
