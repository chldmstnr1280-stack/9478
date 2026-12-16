import { useEffect, useMemo, useRef, useState } from 'react';
import { NestBack, NestFront, FallingPetals, Sparkle } from '../components/Art';
import { CRACK_PATH, EGG_PATH } from '../components/Egg';
import { ParrotFigure } from '../components/Parrot';
import { useStore } from '../lib/store';
import { getAudioContext, sfx, stopAllPlayback } from '../lib/audio';
import { speakEntry, speakPlain, DELIVERY_NOTE, type Delivery } from '../lib/voice';

type Phase = 'intro' | 'shake' | 'crack' | 'open' | 'reveal' | 'wake' | 'message' | 'echo' | 'name';

const DUR: Partial<Record<Phase, number>> = {
  shake: 2800,
  crack: 2400,
  open: 1900,
  reveal: 2000,
  wake: 1500,
  message: 4200,
};
const NEXT: Partial<Record<Phase, Phase>> = { shake: 'crack', crack: 'open', open: 'reveal', reveal: 'wake', wake: 'message', message: 'echo' };

const TOP_CLIP = '0,0 200,0 200,106 143,106 133,113 123,104 112,116 101,103 90,114 79,101 70,112 58,104 0,104';
const BOTTOM_CLIP = '0,250 200,250 200,106 143,106 133,113 123,104 112,116 101,103 90,114 79,101 70,112 58,104 0,104';

const NAME_IDEAS = ['몽글', '보리', '다온', '메아리', '솜솜'];

export function Hatch({ onDone }: { onDone: () => void }) {
  const { state, entries, update } = useStore();
  const [phase, setPhase] = useState<Phase>('intro');
  const [speaking, setSpeaking] = useState(false);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [echoDone, setEchoDone] = useState(false);
  const [name, setName] = useState('');
  const stopRef = useRef<() => void>();
  const reduced = state.reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // 처음 건넨 말 중 재생을 허용한 것
  const first = useMemo(() => {
    const ok = entries.filter((e) => e.approvedForReplay && (e.text || e.audioBlobId));
    return ok.sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] ?? null;
  }, [entries]);

  useEffect(() => {
    const d = DUR[phase];
    const next = NEXT[phase];
    if (!d || !next) return;
    if (phase === 'crack') sfx.crack();
    if (phase === 'open') {
      sfx.crack();
      setTimeout(() => sfx.bloom(), 400);
    }
    if (phase === 'wake') setTimeout(() => sfx.chirp(), 500);
    const t = setTimeout(() => setPhase(next), reduced ? Math.min(d, phase === 'message' ? 3000 : 700) : d);
    return () => clearTimeout(t);
  }, [phase, reduced]);

  const playEcho = async () => {
    setEchoDone(false);
    setSpeaking(true);
    const parrot = state.voiceMode === 'parrot';
    const res = first ? await speakEntry(first, parrot) : await speakPlain('완벽하지 않아도 괜찮아.', parrot);
    setDelivery(res.delivery);
    if (res.playback) {
      stopRef.current = res.playback.stop;
      await res.playback.done;
    } else {
      await new Promise((r) => setTimeout(r, 2600));
    }
    setSpeaking(false);
    setEchoDone(true);
  };

  useEffect(() => {
    if (phase !== 'echo') return;
    const t = setTimeout(() => void playEcho(), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => () => stopAllPlayback(), []);

  const finish = () => {
    stopAllPlayback();
    update({ petStage: 'bird', petName: name.trim() || '아기 앵무새', hatchedAt: new Date().toISOString() });
    onDone();
  };

  const opened = ['open', 'reveal', 'wake', 'message', 'echo', 'name'].includes(phase);
  const birdUp = ['reveal', 'wake', 'message', 'echo', 'name'].includes(phase);
  const eyesOpen = ['wake', 'message', 'echo', 'name'].includes(phase);
  const mood = speaking ? 'speaking' : phase === 'wake' ? 'happy' : 'idle';

  return (
    <main className={`screen hatch phase-${phase}`}>
      <div className="hatch-light" aria-hidden="true" />
      {phase === 'intro' && (
        <div className="hatch-intro">
          <p className="title-serif">알이 조심스럽게 움직이기 시작했어요</p>
        </div>
      )}

      <div className="stage-area hatch-stage">
        <svg viewBox="0 0 200 250" className="character hatch-svg" role="img" aria-label="알에서 아기 앵무새가 부화하는 모습">
          <defs>
            <clipPath id="clipTop">
              <polygon points={TOP_CLIP} />
            </clipPath>
            <clipPath id="clipBottom">
              <polygon points={BOTTOM_CLIP} />
            </clipPath>
          </defs>
          <ellipse className="hatch-glow" cx="100" cy="128" rx="100" ry="108" fill="url(#gGlow)" />
          <g className="rays" opacity={opened ? 1 : 0}>
            {Array.from({ length: 12 }).map((_, i) => (
              <path key={i} d="M100 108 L96 -20 L104 -20 Z" fill="#F6DFA8" opacity="0.28" transform={`rotate(${i * 30} 100 108)`} />
            ))}
          </g>
          <NestBack />

          {/* 아기 앵무새 — 알보다 작게 */}
          <g className={`hatch-bird ${birdUp ? 'up' : ''}`}>
            <g transform="translate(28 64) scale(0.72)">
              <ParrotFigure mood={mood} eyesClosed={!eyesOpen} />
            </g>
          </g>

          <g className="hatch-egg">
            {/* 아래 껍데기 */}
            <g clipPath="url(#clipBottom)">
              <g filter="url(#wc)">
                <path d={EGG_PATH} fill="url(#gEgg)" />
              </g>
            </g>
            {/* 위 껍데기 */}
            <g className="shell-top">
              <g clipPath="url(#clipTop)">
                <g filter="url(#wc)">
                  <path d={EGG_PATH} fill="url(#gEgg)" />
                </g>
                <ellipse cx="76" cy="82" rx="11" ry="24" transform="rotate(-22 76 82)" fill="#FFFFFF" opacity="0.5" filter="url(#blur2)" />
              </g>
            </g>
            {/* 균열과 새어 나오는 빛 */}
            <g className="hatch-crack">
              <path d={CRACK_PATH} stroke="#FFE9B0" strokeWidth="7" fill="none" filter="url(#blur4)" />
              <path d={CRACK_PATH} stroke="#8E5E66" strokeWidth="1.6" fill="none" strokeLinejoin="round" pathLength={1} className="crack-line" />
            </g>
          </g>
          <NestFront />
          {birdUp && (
            <g>
              <Sparkle x={40} y={70} s={0.9} />
              <Sparkle x={162} y={80} s={1.1} delay={0.7} />
              <Sparkle x={150} y={40} s={0.6} delay={1.4} />
              <Sparkle x={56} y={36} s={0.7} delay={2} />
            </g>
          )}
        </svg>
        {(phase === 'open' || phase === 'reveal') && <FallingPetals count={18} />}
      </div>

      <div className="hatch-text" aria-live="polite">
        {phase === 'intro' && (
          <button
            className="btn primary big"
            onClick={() => {
              getAudioContext();
              setPhase('shake');
            }}
          >
            곁에서 지켜보기
          </button>
        )}
        {phase === 'message' && (
          <>
            <p className="title-serif hatch-line l1">당신의 다정함으로 태어난 아이예요.</p>
            <p className="title-serif hatch-line l2">이제 당신에게 다정함을 돌려주고 싶대요.</p>
          </>
        )}
        {phase === 'echo' && (
          <div className="echo-first">
            <p className="tiny muted">{first ? `${first.localDate.slice(5).replace('-', '월 ')}일, 당신이 건넨 말` : '아기 앵무새가 처음 배운 말 (기본 문장)'}</p>
            <p className="title-serif echo-quote">{first?.text ? `“${first.text}”` : first ? '“당신의 목소리로 건넨 말”' : '“완벽하지 않아도 괜찮아.”'}</p>
            {delivery && DELIVERY_NOTE[delivery] && <p className="tiny muted">{DELIVERY_NOTE[delivery]}</p>}
            <div className={`echo-actions ${echoDone ? 'in' : ''}`}>
              <button className="btn ghost" onClick={() => void playEcho()} disabled={speaking}>
                한 번 더 듣기
              </button>
              <button className="btn primary" onClick={() => setPhase('name')} disabled={speaking}>
                이름 지어주기
              </button>
            </div>
          </div>
        )}
        {phase === 'name' && (
          <form
            className="name-form"
            onSubmit={(e) => {
              e.preventDefault();
              finish();
            }}
          >
            <label className="title-serif" htmlFor="petname">
              이 아이를 뭐라고 부를까요?
            </label>
            <input id="petname" className="field center" value={name} maxLength={10} onChange={(e) => setName(e.target.value)} placeholder="이름" autoFocus />
            <div className="chips center">
              {NAME_IDEAS.map((n) => (
                <button type="button" key={n} className={`chip ${name === n ? 'on' : ''}`} onClick={() => setName(n)}>
                  {n}
                </button>
              ))}
            </div>
            <button className="btn primary big" type="submit" disabled={!name.trim()}>
              이 이름으로 부를게요
            </button>
            <button type="button" className="link-btn" onClick={finish}>
              나중에 지을게요
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
