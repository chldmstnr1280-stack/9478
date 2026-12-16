import { useEffect, useRef, useState } from 'react';
import { Parrot, type Mood } from '../components/Parrot';
import { FallingPetals } from '../components/Art';
import { TopBar } from '../components/ui';
import { withGa } from '../components/Decor';
import { useStore } from '../lib/store';
import { sfx, stopAllPlayback } from '../lib/audio';
import { speakEntry, DELIVERY_NOTE, type Delivery } from '../lib/voice';

/** 앵무새가 방금 들은 말을 따라 말하는 화면 */
export function Echo({ id, onHome }: { id: string; onHome: () => void }) {
  const { state, entries, entriesLoaded } = useStore();
  const entry = entries.find((e) => e.id === id);
  const [mood, setMood] = useState<Mood>('listening');
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [done, setDone] = useState(false);
  const started = useRef(false);

  const play = async () => {
    if (!entry) return;
    setDone(false);
    setMood('listening');
    await new Promise((r) => setTimeout(r, 900));
    sfx.chirp();
    await new Promise((r) => setTimeout(r, 450));
    setMood('speaking');
    const res = await speakEntry(entry, state.voiceMode === 'parrot');
    setDelivery(res.delivery);
    if (res.playback) await res.playback.done;
    else await new Promise((r) => setTimeout(r, 2400));
    setMood('thanks');
    setDone(true);
  };

  useEffect(() => {
    if (!entry || started.current) return;
    started.current = true;
    void play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry]);

  useEffect(() => () => stopAllPlayback(), []);

  if (entriesLoaded && !entry) {
    return (
      <main className="screen echo">
        <TopBar onBack={onHome} />
        <p className="sub center">이 말을 찾을 수 없어요.</p>
      </main>
    );
  }

  return (
    <main className="screen echo">
      <TopBar onBack={onHome} />
      <div className="stage-area big">
        <Parrot mood={mood} petals={entries.length} label={`${withGa(state.petName || '아기 앵무새')} 당신의 말을 따라 해요`} />
        {done && <FallingPetals count={10} />}
      </div>
      <div className="echo-text" aria-live="polite">
        <p className="title-serif echo-quote">{entry?.text ? `“${entry.text}”` : '“당신의 목소리로 건넨 말”'}</p>
        {delivery && DELIVERY_NOTE[delivery] && <p className="tiny muted">{DELIVERY_NOTE[delivery]}</p>}
        <p className={`sub fade ${done ? 'in' : ''}`}>{withGa(state.petName || '아기 앵무새')} 이 말을 기억할게요. 보관함에 담겼어요.</p>
      </div>
      <nav className={`home-actions fade ${done ? 'in' : ''}`}>
        <button className="btn primary big" onClick={onHome} disabled={!done}>
          고마워
        </button>
        <button className="btn ghost" onClick={() => void play()} disabled={!done}>
          한 번 더 듣기
        </button>
      </nav>
    </main>
  );
}
