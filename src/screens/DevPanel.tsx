import { useState } from 'react';
import { useStore, HATCH_DAYS } from '../lib/store';
import { addDays, toLocalDate } from '../lib/dates';

/**
 * 개발 테스트용 패널. 주소 뒤에 ?dev=1 을 붙였을 때만 보입니다.
 * 일반 사용자 화면에는 나타나지 않습니다.
 */
export function devEnabled(): boolean {
  try {
    if (new URLSearchParams(location.search).has('dev') || location.hash === '#dev') sessionStorage.setItem('pink-echo:dev', '1');
    return sessionStorage.getItem('pink-echo:dev') === '1';
  } catch {
    return false;
  }
}

export function DevPanel() {
  const { state, update, devSetActiveDates, resetAll } = useStore();
  const [open, setOpen] = useState(false);

  const nextDay = () => {
    const sorted = [...state.activeDates].sort();
    const last = sorted[sorted.length - 1];
    const d = last ? addDays(last, 1) : toLocalDate();
    devSetActiveDates([...state.activeDates, d]);
  };

  const hatchNow = () => {
    const dates = [...state.activeDates];
    let d = dates.length ? [...dates].sort().slice(-1)[0] : toLocalDate();
    while (new Set(dates).size < HATCH_DAYS) {
      d = addDays(d, 1);
      dates.push(d);
    }
    devSetActiveDates(dates);
    if (state.petStage === 'egg') update({ petStage: 'hatching' });
  };

  return (
    <div className="dev">
      <button className="dev-toggle" onClick={() => setOpen((o) => !o)}>
        DEV
      </button>
      {open && (
        <div className="dev-panel">
          <p>
            stage {state.growthStage} · {state.petStage} · days {state.activeDates.length}
          </p>
          <button onClick={nextDay}>다음 활동일 시뮬레이션</button>
          <button onClick={hatchNow}>즉시 부화 테스트</button>
          <button
            onClick={async () => {
              await resetAll();
              location.hash = '#/';
            }}
          >
            앱 상태 초기화
          </button>
        </div>
      )}
    </div>
  );
}
