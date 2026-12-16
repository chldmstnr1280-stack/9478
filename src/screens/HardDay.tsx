import { useEffect, useMemo, useRef, useState } from 'react';
import { Egg } from '../components/Egg';
import { Parrot, type Mood } from '../components/Parrot';
import { TopBar } from '../components/ui';
import { withGa } from '../components/Decor';
import { useStore } from '../lib/store';
import { stopAllPlayback, type Playback } from '../lib/audio';
import { speakEntry, speakPlain, DELIVERY_NOTE, type Delivery } from '../lib/voice';
import { DEFAULT_COMFORT } from '../lib/phrases';
import { HELP_LINES } from '../lib/safety';
import { formatKoreanDate } from '../lib/dates';
import type { KindnessEntry } from '../lib/db';

type Item = { kind: 'entry'; entry: KindnessEntry } | { kind: 'default'; text: string };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function HardDay({ onBack }: { onBack: () => void }) {
  const { state, entries } = useStore();
  const isBird = state.petStage === 'bird';
  const name = state.petName || '아기 앵무새';

  // 즐겨찾기한 말을 먼저, 그다음 나머지를 섞어서
  const queue = useMemo<Item[]>(() => {
    const ok = entries.filter((e) => e.approvedForReplay && (e.text || e.audioBlobId));
    if (!ok.length) return shuffle(DEFAULT_COMFORT).map((text) => ({ kind: 'default', text }));
    const fav = shuffle(ok.filter((e) => e.isFavorite));
    const rest = shuffle(ok.filter((e) => !e.isFavorite));
    return [...fav, ...rest].map((entry) => ({ kind: 'entry', entry }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [idx, setIdx] = useState(-1);
  const [speaking, setSpeaking] = useState(false);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const pbRef = useRef<Playback | null>(null);
  const usingDefaults = queue[0]?.kind === 'default';

  useEffect(() => () => stopAllPlayback(), []);

  const playAt = async (i: number) => {
    const item = queue[i % queue.length];
    setIdx(i);
    setSpeaking(true);
    const parrot = isBird && state.voiceMode === 'parrot';
    const res = item.kind === 'entry' ? await speakEntry(item.entry, parrot) : await speakPlain(item.text, parrot);
    setDelivery(res.delivery);
    pbRef.current = res.playback;
    if (res.playback) await res.playback.done;
    setSpeaking(false);
  };

  const current = idx >= 0 ? queue[idx % queue.length] : null;
  const mood: Mood = speaking ? 'speaking' : idx < 0 ? 'resting' : 'idle';

  return (
    <main className="screen hardday">
      <TopBar onBack={onBack} />
      <div className="stage-area">
        {isBird ? <Parrot mood={mood} label={`${withGa(name)} 곁에 있어요`} /> : <Egg stage={state.growthStage} glowing={speaking} interactive={false} level={speaking ? 0.3 : 0} />}
      </div>

      <div className="hardday-text" aria-live="polite">
        {!current ? (
          <>
            <p className="title-serif lead">오늘은 아무것도 하지 않아도 괜찮아요.</p>
            <p className="sub">{usingDefaults ? '작은 말 하나를 들려줄게요.' : '전에 당신이 알려준 말을 들려줄게요.'}</p>
          </>
        ) : (
          <>
            <p className="tiny muted">{current.kind === 'entry' ? `${formatKoreanDate(current.entry.localDate)}, 당신이 건넨 말` : '기본 문장'}</p>
            <p className="title-serif echo-quote">
              {current.kind === 'entry' ? (current.entry.text ? `“${current.entry.text}”` : '“당신의 목소리로 건넨 말”') : `“${current.text}”`}
            </p>
            {delivery && DELIVERY_NOTE[delivery] && <p className="tiny muted">{DELIVERY_NOTE[delivery]}</p>}
          </>
        )}
      </div>

      <nav className="home-actions">
        {!current ? (
          <button className="btn primary big" onClick={() => void playAt(0)}>
            들려줘
          </button>
        ) : (
          <>
            <button className="btn primary big" disabled={speaking} onClick={() => void playAt(idx + 1)}>
              {queue.length > 1 ? '다른 말도 들려줘' : '한 번 더 들려줘'}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                pbRef.current?.stop();
                stopAllPlayback();
                onBack();
              }}
            >
              이제 괜찮아요
            </button>
          </>
        )}
      </nav>

      <aside className="help-note">
        <p>
          마음이 많이 힘들거나 위험하다고 느껴진다면, 혼자 견디지 말고 도움을 요청해 주세요. 이 앱은 전문적인 상담이나 치료를 대신하지 않아요.
        </p>
        <p className="help-inline">
          {HELP_LINES.map((h) => (
            <a key={h.number} href={`tel:${h.number}`}>
              {h.name} {h.number}
            </a>
          ))}
        </p>
      </aside>
    </main>
  );
}
