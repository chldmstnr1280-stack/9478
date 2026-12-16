import { useEffect, useMemo, useRef, useState } from 'react';
import { Ground, NestBack, NestFront, FallingPetals, Sparkle, Laurel } from '../components/Art';
import { CRACK_PATH, EGG_PATH, EGG_TRANSFORM } from '../components/Egg';
import { BirdImage } from '../components/Parrot';
import { useStore } from '../lib/store';
import { getAudioContext, sfx, stopAllPlayback } from '../lib/audio';
import { speakEntry, speakPlain, DELIVERY_NOTE, type Delivery } from '../lib/voice';
import { formatKoreanDate } from '../lib/dates';
import { haptic } from '../lib/toss';

type Phase = 'intro' | 'shake' | 'crack' | 'open' | 'reveal' | 'wake' | 'message' | 'echo' | 'name';

const DUR: Partial<Record<Phase, number>> = {
  shake: 2800,
  crack: 2400,
  open: 1900,
  reveal: 2100,
  wake: 1600,
  message: 4400,
};
const NEXT: Partial<Record<Phase, Phase>> = { shake: 'crack', crack: 'open', open: 'reveal', reveal: 'wake', wake: 'message', message: 'echo' };
const AFTER_OPEN: Phase[] = ['open', 'reveal', 'wake', 'message', 'echo', 'name'];
const AFTER_REVEAL: Phase[] = ['reveal', 'wake', 'message', 'echo', 'name'];
const AFTER_WAKE: Phase[] = ['wake', 'message', 'echo', 'name'];
const TITLED: Phase[] = ['message', 'echo', 'name'];

const TOP_CLIP = '0,0 200,0 200,106 143,106 133,113 123,104 112,116 101,103 90,114 79,101 70,112 58,104 0,104';
const BOTTOM_CLIP = '0,250 200,250 200,106 143,106 133,113 123,104 112,116 101,103 90,114 79,101 70,112 58,104 0,104';

const NAME_IDEAS = ['루미', '몽글', '보리', '다온', '메아리'];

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
    return [...ok].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0] ?? null;
  }, [entries]);

  useEffect(() => {
    const d = DUR[phase];
    const next = NEXT[phase];
    if (!d || !next) return;
    if (phase === 'shake') haptic('wiggle');
    if (phase === 'crack') {
      sfx.crack();
      haptic('softMedium');
    }
    if (phase === 'open') {
      sfx.crack();
      haptic('confetti');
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
    const t = setTimeout(() => void playEcho(), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => () => stopAllPlayback(), []);

  const finish = () => {
    stopAllPlayback();
    update({ petStage: 'bird', petName: name.trim() || '아기 앵무새', hatchedAt: new Date().toISOString() });
    onDone();
  };

  const opened = AFTER_OPEN.includes(phase);
  const birdUp = AFTER_REVEAL.includes(phase);
  const eyesOpen = AFTER_WAKE.includes(phase);
  const titled = TITLED.includes(phase);
  const mood = speaking ? 'speaking' : phase === 'wake' ? 'happy' : echoDone ? 'thanks' : 'idle';

  return (
    <main className={`screen hatch phase-${phase}`}>
      <div className="hatch-light" aria-hidden="true" />
      <p className="mini-title">분홍빛 메아리</p>

      <div className={`hatch-head ${titled ? 'in' : ''}`} aria-hidden={!titled}>
        <div className="hatch-title-row">
          <Laurel />
          <h1 className="hatch-title">부화했어요</h1>
          <Laurel flip />
        </div>
        <p className="hatch-sub">당신의 다정함으로 태어난 아이예요.</p>
      </div>
      {phase === 'intro' && <p className="hatch-intro">알이 조심스럽게 움직이기 시작했어요</p>}

      <div className="stage-area hatch-stage">
        <svg viewBox="0 0 320 280" className="character scene hatch-svg" role="img" aria-label="알에서 아기 앵무새가 부화하는 모습">
          <defs>
            <clipPath id="clipTop">
              <polygon points={TOP_CLIP} />
            </clipPath>
            <clipPath id="clipBottom">
              <polygon points={BOTTOM_CLIP} />
            </clipPath>
            <clipPath id="clipBird">
              <rect x="0" y="0" width="320" height="212" />
            </clipPath>
          </defs>
          <ellipse className="hatch-glow" cx="160" cy="130" rx="150" ry="125" fill="url(#gGlow)" />
          <g className="rays" opacity={opened ? 1 : 0}>
            {Array.from({ length: 14 }).map((_, i) => (
              <path key={i} d="M160 140 L156 -30 L164 -30 Z" fill="#F8E2AE" opacity="0.3" transform={`rotate(${i * (360 / 14)} 160 140)`} />
            ))}
          </g>
          <Ground />
          <NestBack />

          {/* 아기 앵무새 — 알보다 작게, 껍데기 안에서 */}
          <g clipPath="url(#clipBird)">
            <g className={`hatch-bird ${birdUp ? 'up' : ''}`}>
              <BirdImage mood={mood} x={120} y={150} width={80} eyesClosed={!eyesOpen} />
            </g>
          </g>

          <g className="hatch-egg">
            <g transform={EGG_TRANSFORM}>
              <g clipPath="url(#clipBottom)">
                <g filter="url(#wc)">
                  <path d={EGG_PATH} fill="url(#gEgg)" />
                </g>
              </g>
              {/* 깨진 틈에서 새어 나오는 빛 */}
              <path className="rim-light" d={CRACK_PATH} stroke="#FFE7A8" strokeWidth="10" fill="none" filter="url(#blur4)" />
              <g className="hatch-crack">
                <path d={CRACK_PATH} stroke="#FFE3A0" strokeWidth="7" fill="none" filter="url(#blur4)" />
                <path d={CRACK_PATH} stroke="#B07A55" strokeWidth="1.6" fill="none" strokeLinejoin="round" pathLength={1} className="crack-line" />
              </g>
            </g>
          </g>
          <NestFront />
          {/* 위 껍데기 — 뚜껑처럼 들려 올라갑니다 */}
          <g className="hatch-egg">
            <g transform={EGG_TRANSFORM}>
              <g className="shell-top">
                <g clipPath="url(#clipTop)">
                  <path d={EGG_PATH} fill="#FFE9B8" opacity="0.7" filter="url(#blur4)" className="shell-glow" />
                  <g filter="url(#wc)">
                    <path d={EGG_PATH} fill="url(#gEgg)" />
                  </g>
                  <ellipse cx="74" cy="84" rx="12" ry="26" transform="rotate(-22 74 84)" fill="#FFFFFF" opacity="0.55" filter="url(#blur2)" />
                </g>
                <path className="shell-edge" d={CRACK_PATH} stroke="#FFE7A8" strokeWidth="4" fill="none" filter="url(#blur2)" />
              </g>
            </g>
          </g>
          {opened && (
            <g>
              <Sparkle x={92} y={84} s={0.9} />
              <Sparkle x={236} y={70} s={1.1} delay={0.7} />
              <Sparkle x={210} y={36} s={0.6} delay={1.4} />
              <Sparkle x={110} y={40} s={0.7} delay={2} />
              <Sparkle x={250} y={130} s={0.6} delay={1} />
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
        {phase === 'message' && <p className="hatch-line">이제 당신에게 다정함을 돌려주고 싶대요.</p>}
        {phase === 'echo' && (
          <div className="echo-first">
            <p className="tiny muted">{first ? `${formatKoreanDate(first.localDate)}, 당신이 건넨 말` : '아기 앵무새가 처음 배운 말 (기본 문장)'}</p>
            <div className="quote-bubble">
              <p className="echo-quote">{first?.text ? `“ ${first.text} ”` : first ? '“ 당신의 목소리로 건넨 말 ”' : '“ 완벽하지 않아도 괜찮아. ”'}</p>
            </div>
            {delivery && DELIVERY_NOTE[delivery] && <p className="tiny muted">{DELIVERY_NOTE[delivery]}</p>}
            <div className={`echo-actions ${echoDone ? 'in' : ''}`}>
              <button className="btn primary big" onClick={() => setPhase('name')} disabled={speaking}>
                이름 지어주기
              </button>
              <button className="link-btn" onClick={() => void playEcho()} disabled={speaking}>
                한 번 더 듣기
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
            <label htmlFor="petname">이 아이를 뭐라고 부를까요?</label>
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
