import { useEffect, useState } from 'react';
import { Egg } from '../components/Egg';
import { getAudioContext } from '../lib/audio';

const LINES = ['이 작은 알은 다정한 말을 먹고 자라요.', '당신이 건네는 말이 이 아이의 첫 번째 세상이 됩니다.', '오늘, 어떤 말을 들려주고 싶나요?'];

export function Onboarding({ onStart }: { onStart: () => void }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (shown >= LINES.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 700 : 1700);
    return () => clearTimeout(t);
  }, [shown]);

  return (
    <main className="screen onboarding">
      <div className="window-light" aria-hidden="true" />
      <p className="brand">Bloomier Lab</p>
      <h1 className="title-serif onboarding-title">분홍빛 메아리</h1>
      <div className="stage-area">
        <Egg stage={0} interactive={false} label="둥지 안의 작은 분홍빛 알" />
      </div>
      <div className="story">
        {LINES.map((l, i) => (
          <p key={i} className={`story-line ${i < shown ? 'in' : ''}`}>
            {l}
          </p>
        ))}
      </div>
      <button
        className={`btn primary big ${shown >= LINES.length ? 'in' : 'pre'}`}
        onClick={() => {
          getAudioContext();
          onStart();
        }}
      >
        다정함을 건네기
      </button>
      <button className="link-btn skip" onClick={() => setShown(LINES.length)} style={{ visibility: shown >= LINES.length ? 'hidden' : 'visible' }}>
        바로 시작하기
      </button>
    </main>
  );
}
