import { useEffect, useRef, useState } from 'react';
import { Egg, STAGE_TEXT } from '../components/Egg';
import { Parrot, type Mood } from '../components/Parrot';
import { FallingPetals } from '../components/Art';
import { Icon } from '../components/ui';
import { useStore, HATCH_DAYS } from '../lib/store';
import { sfx } from '../lib/audio';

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
  const { state, entries, returning, update } = useStore();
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
    const t = setTimeout(() => {
      clearFlash();
      if (state.petStage === 'egg' && state.growthStage >= HATCH_DAYS) update({ petStage: 'hatching' });
    }, flash.stage >= HATCH_DAYS ? 3600 : 4200);
    return () => clearTimeout(t);
  }, [flash, clearFlash, state.petStage, state.growthStage, update]);

  // 혹시 저장 연출 없이 부화 조건을 만족한 경우
  useEffect(() => {
    if (!flash && state.petStage === 'egg' && state.growthStage >= HATCH_DAYS) update({ petStage: 'hatching' });
  }, [flash, state.petStage, state.growthStage, update]);

  const flashMessage = flash
    ? flash.stage >= HATCH_DAYS
      ? '알이 조심스럽게 흔들리기 시작했어요…'
      : flash.grew
        ? STAGE_TEXT[flash.stage]
        : '오늘의 말도 소중히 담아둘게요.'
    : '';

  return (
    <main className={`screen home ${isBird ? 'home-bird' : 'home-egg'}`}>
      <div className="window-light" aria-hidden="true" />
      <header className="home-top">
        <span className="home-name title-serif">{isBird ? state.petName || '아기 앵무새' : '분홍빛 알'}</span>
        <div className="home-icons">
          <button className="icon-btn" onClick={() => go('archive')} aria-label="다정함 보관함">
            <Icon name="book" />
          </button>
          <button className="icon-btn" onClick={() => go('settings')} aria-label="설정">
            <Icon name="gear" />
          </button>
        </div>
      </header>

      <div className="stage-area big">
        {isBird ? (
          <BirdStage petals={entries.length} />
        ) : (
          <Egg stage={state.growthStage} petals={entries.length} glowing={!!flash} />
        )}
        {flash && <FallingPetals />}
      </div>

      <div className="home-caption" aria-live="polite">
        {greet ? (
          <p className="greet title-serif">다시 만나서 반가워요. 여기 그대로 있었어요.</p>
        ) : flash ? (
          <>
            <p className="title-serif saved-title">오늘의 다정함이 잘 전해졌어요.</p>
            <p className="sub">{flashMessage}</p>
          </>
        ) : isBird ? (
          <p className="sub">{state.petName || '아기 앵무새'}가 당신의 말을 기다려요</p>
        ) : (
          <>
            <p className="sub">{STAGE_TEXT[state.growthStage]}</p>
            <StageDots stage={state.growthStage} />
          </>
        )}
      </div>

      <nav className="home-actions">
        <button className="btn primary big" onClick={() => go('compose')} disabled={!!flash}>
          {isBird ? '이야기하기' : '다정한 말 건네기'}
        </button>
        <button className="btn soft" onClick={() => go('hardday')} disabled={!!flash}>
          오늘은 조금 힘들어요
        </button>
      </nav>
    </main>
  );
}

function StageDots({ stage }: { stage: number }) {
  return (
    <div className="stage-dots" role="img" aria-label={`다정한 말을 건넨 날 ${stage}일 / ${HATCH_DAYS}일`}>
      {Array.from({ length: HATCH_DAYS }).map((_, i) => (
        <span key={i} className={i < stage ? 'on' : ''} />
      ))}
    </div>
  );
}

function BirdStage({ petals }: { petals: number }) {
  const [mood, setMood] = useState<Mood>('idle');
  const idleTimer = useRef<number>();
  const moodTimer = useRef<number>();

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
    sfx.chirp();
    setMood('happy');
    clearTimeout(moodTimer.current);
    moodTimer.current = window.setTimeout(() => setMood('idle'), 1600);
    armIdle();
  };

  return <Parrot mood={mood} petals={petals} onTap={tap} label="아기 앵무새. 쓰다듬으려면 눌러주세요" />;
}
