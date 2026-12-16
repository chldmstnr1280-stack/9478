import { useEffect, useMemo, useRef, useState } from 'react';
import { Egg, STAGE_TEXT } from '../components/Egg';
import { Parrot, type Mood } from '../components/Parrot';
import { FallingPetals } from '../components/Art';
import { FlowerDivider, PetalCard, Sprig, TitleBlock, Timeline, withGa, withWa } from '../components/Decor';
import { Icon } from '../components/ui';
import { useStore, HATCH_DAYS } from '../lib/store';
import { sfx, stopAllPlayback } from '../lib/audio';
import { speakEntry } from '../lib/voice';
import { haptic } from '../lib/toss';

export interface SavedFlash {
  grew: boolean;
  stage: number;
}

interface Props {
  flash: SavedFlash | null;
  clearFlash: () => void;
  go: (r: string) => void;
}

export function Home({ flash, clearFlash, go }: Props) {
  const { state, returning, update } = useStore();
  const [greet, setGreet] = useState(returning);
  const isBird = state.petStage === 'bird';

  useEffect(() => {
    if (!greet) return;
    const t = setTimeout(() => setGreet(false), 6000);
    return () => clearTimeout(t);
  }, [greet]);

  // 저장 완료 연출
  useEffect(() => {
    if (!flash) return;
    sfx.chime();
    haptic('success');
    const t = setTimeout(() => {
      clearFlash();
      if (state.petStage === 'egg' && state.growthStage >= HATCH_DAYS) update({ petStage: 'hatching' });
    }, flash.stage >= HATCH_DAYS ? 3600 : 4200);
    return () => clearTimeout(t);
  }, [flash, clearFlash, state.petStage, state.growthStage, update]);

  useEffect(() => {
    if (!flash && state.petStage === 'egg' && state.growthStage >= HATCH_DAYS) update({ petStage: 'hatching' });
  }, [flash, state.petStage, state.growthStage, update]);

  useEffect(() => () => stopAllPlayback(), []);

  const settingsBtn = (
    <div className="corner-actions">
      <button className="icon-btn" onClick={() => go('archive')} aria-label="다정함 보관함">
        <Icon name="book" />
      </button>
      <button className="icon-btn" onClick={() => go('settings')} aria-label="설정">
        <Icon name="gear" />
      </button>
    </div>
  );

  return isBird ? <BirdHome go={go} greet={greet} settingsBtn={settingsBtn} /> : <EggHome flash={flash} greet={greet} go={go} settingsBtn={settingsBtn} />;
}

function EggHome({ flash, greet, go, settingsBtn }: { flash: SavedFlash | null; greet: boolean; go: (r: string) => void; settingsBtn: React.ReactNode }) {
  const { state, entries } = useStore();
  const stage = state.growthStage;

  const sub = flash
    ? flash.stage >= HATCH_DAYS
      ? '알이 조심스럽게 흔들리기 시작했어요…'
      : flash.grew
        ? STAGE_TEXT[flash.stage]
        : '오늘의 말도 소중히 담아둘게요.'
    : null;

  return (
    <main className="screen home home-egg">
      {settingsBtn}
      <TitleBlock pill={stage > 0 ? `${stage}일째 다정함` : '첫 다정함을 기다려요'} />

      <div className="stage-area big">
        <Egg stage={stage} petals={entries.length} glowing={!!flash} />
        {flash && <FallingPetals />}
      </div>

      <Timeline stage={stage} />

      <div className="home-caption" aria-live="polite">
        {greet ? (
          <p className="caption-main">다시 만나서 반가워요. 여기 그대로 있었어요.</p>
        ) : flash ? (
          <>
            <p className="caption-main">오늘의 다정함이 알에게 닿았어요.</p>
            <p className="sub">{sub}</p>
          </>
        ) : (
          <p className="caption-main">{STAGE_TEXT[stage]}</p>
        )}
        <FlowerDivider />
      </div>

      <nav className="home-actions">
        <button className="btn primary big" onClick={() => go('compose')} disabled={!!flash}>
          <Icon name="feather" size={24} />
          <span>다정한 말 들려주기</span>
        </button>
        <button className="btn soft with-icon" onClick={() => go('hardday')} disabled={!!flash}>
          <span className="btn-icon"><Icon name="moon" size={20} /></span>
          <span>오늘은 조금 힘들어요</span>
        </button>
      </nav>
    </main>
  );
}

function BirdHome({ go, greet, settingsBtn }: { go: (r: string) => void; greet: boolean; settingsBtn: React.ReactNode }) {
  const { state, entries } = useStore();
  const name = state.petName || '아기 앵무새';
  const [mood, setMood] = useState<Mood>('idle');
  const idleTimer = useRef<number>();
  const moodTimer = useRef<number>();
  const busy = useRef(false);

  // 말풍선: 사용자가 건넨 말 중 재생을 허용한 문장 (하루 단위로 바뀜)
  const bubble = useMemo(() => {
    const list = entries.filter((e) => e.approvedForReplay && e.text);
    if (!list.length) return null;
    return list[Math.floor(Date.now() / 86400000) % list.length];
  }, [entries]);

  const recent = entries.filter((e) => e.text).slice(0, 2);

  const armIdle = () => {
    clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setMood('resting'), 45000);
  };

  useEffect(() => {
    armIdle();
    return () => {
      clearTimeout(idleTimer.current);
      clearTimeout(moodTimer.current);
    };
  }, []);

  const tap = () => {
    if (busy.current) return;
    sfx.chirp();
    haptic('tickWeak');
    setMood('happy');
    clearTimeout(moodTimer.current);
    moodTimer.current = window.setTimeout(() => setMood('idle'), 1600);
    armIdle();
  };

  const sayBubble = async () => {
    if (!bubble || busy.current) return;
    busy.current = true;
    armIdle();
    setMood('speaking');
    const res = await speakEntry(bubble, state.voiceMode === 'parrot');
    if (res.playback) await res.playback.done;
    else await new Promise((r) => setTimeout(r, 2000));
    busy.current = false;
    setMood('thanks');
    moodTimer.current = window.setTimeout(() => setMood('idle'), 2200);
  };

  return (
    <main className="screen home home-bird">
      {settingsBtn}
      <TitleBlock size="small" pill={`${withWa(name)} 함께`} />

      <div className="stage-area bird-stage">
        <Parrot mood={mood} petals={entries.length} onTap={tap} label={`${name}. 쓰다듬으려면 눌러주세요`} />
        {bubble && !greet && (
          <button className={`speech-bubble ${mood === 'speaking' ? 'speaking' : ''}`} onClick={sayBubble} aria-label={`${withGa(name)} 이 말을 들려줘요: ${bubble.text}`}>
            <span>{bubble.text}</span>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill="none" stroke="#D9727F" strokeWidth="1.8" />
            </svg>
          </button>
        )}
        {greet && (
          <div className="speech-bubble static">
            <span>다시 만나서 반가워요.<br />여기 그대로 있었어요.</span>
          </div>
        )}
      </div>

      <nav className="home-actions">
        <button className="btn primary big" onClick={() => go('compose')}>
          <Icon name="chat" size={24} />
          <span className="btn-sep" />
          <span>이야기하기</span>
        </button>
        <button className="btn soft with-icon" onClick={() => go('hardday')}>
          <span className="btn-icon"><Icon name="heartLeaf" size={22} /></span>
          <span>오늘은 조금 힘들어요</span>
        </button>
      </nav>

      <section className="archive-peek">
        <button className="peek-head" onClick={() => go('archive')}>
          <span className="peek-line" />
          <Sprig />
          <Icon name="book" size={20} />
          <span className="peek-title">다정함 보관함</span>
          <Sprig flip />
          <span className="peek-line" />
          <Icon name="chevron" size={18} />
        </button>
        {recent.length > 0 ? (
          <div className="peek-cards">
            {recent.map((e, i) => (
              <PetalCard key={e.id} tone={i} onClick={() => go('archive')} label={`보관함 열기: ${e.text}`}>
                {e.text}
              </PetalCard>
            ))}
          </div>
        ) : (
          <p className="tiny muted center">글로 적어둔 말이 여기 꽃잎으로 모여요.</p>
        )}
      </section>
    </main>
  );
}
