import { playRecording, type Playback } from './audio';
import { getAudio, type KindnessEntry } from './db';
import { speakText } from './speech';

export type Delivery = 'parrot' | 'original' | 'tts' | 'text-only';

export interface SpeakResult {
  playback: Playback | null;
  delivery: Delivery;
}

/**
 * 사용자가 실제로 건넨 말만 재생합니다. 문장을 바꾸거나 새로 지어내지 않습니다.
 * - 녹음이 있으면: 앵무새 목소리(가능할 때) 또는 원래 목소리
 * - 글만 있으면: 기기의 한국어 음성 읽기(가능할 때)
 * - 둘 다 어려우면: 화면에 문장만 보여줍니다(text-only)
 */
export async function speakEntry(entry: Pick<KindnessEntry, 'id' | 'text' | 'audioBlobId'>, parrot: boolean): Promise<SpeakResult> {
  if (entry.audioBlobId) {
    const blob = await getAudio(entry.audioBlobId);
    if (blob) {
      try {
        const { playback, used } = await playRecording(blob, parrot, entry.audioBlobId);
        return { playback, delivery: used };
      } catch {
        /* fall back to text */
      }
    }
  }
  if (entry.text) {
    const pb = await speakText(entry.text, parrot);
    if (pb) return { playback: pb, delivery: 'tts' };
  }
  return { playback: null, delivery: 'text-only' };
}

export async function speakPlain(text: string, parrot: boolean): Promise<SpeakResult> {
  const pb = await speakText(text, parrot);
  return pb ? { playback: pb, delivery: 'tts' } : { playback: null, delivery: 'text-only' };
}

export const DELIVERY_NOTE: Record<Delivery, string> = {
  parrot: '',
  original: '이 기기에서는 목소리 변환이 어려워 원래 목소리로 들려줘요.',
  tts: '',
  'text-only': '이 기기에서는 소리로 읽어줄 수 없어 글로 전해요.',
};
