import { useEffect, useState } from 'react';
import { Sheet, TopBar } from '../components/ui';
import { useStore } from '../lib/store';
import { recordingSupport, voiceConversionSupported } from '../lib/audio';
import { getKoreanVoice, recognitionSupported, ttsSupported } from '../lib/speech';
import { storagePersistent } from '../lib/db';
import { IN_TOSS } from '../lib/toss';

function Toggle({ label, desc, checked, onChange, disabled }: { label: string; desc?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`setting-row ${disabled ? 'disabled' : ''}`}>
      <span className="setting-text">
        <span>{label}</span>
        {desc && <span className="tiny muted">{desc}</span>}
      </span>
      <input type="checkbox" role="switch" className="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function Settings({ onBack }: { onBack: () => void }) {
  const { state, entries, update, resetAll } = useStore();
  const [name, setName] = useState(state.petName);
  const [koVoice, setKoVoice] = useState<'checking' | 'yes' | 'no'>('checking');
  const [confirmReset, setConfirmReset] = useState(0);
  const isBird = state.petStage === 'bird';
  const rec = recordingSupport();
  const recog = recognitionSupported();

  useEffect(() => {
    if (!ttsSupported()) {
      setKoVoice('no');
      return;
    }
    getKoreanVoice().then((v) => setKoVoice(v ? 'yes' : 'no'));
  }, []);

  return (
    <main className="screen settings">
      <TopBar title="설정" onBack={onBack} />

      {isBird && (
        <section className="setting-group">
          <h2 className="group-title">앵무새</h2>
          <form
            className="setting-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) update({ petName: name.trim() });
            }}
          >
            <input className="field" value={name} maxLength={10} onChange={(e) => setName(e.target.value)} aria-label="앵무새 이름" />
            <button className="btn soft small" type="submit" disabled={!name.trim() || name.trim() === state.petName}>
              바꾸기
            </button>
          </form>
        </section>
      )}

      <section className="setting-group">
        <h2 className="group-title">목소리</h2>
        <div className="setting-row radio-row" role="radiogroup" aria-label="재생 목소리">
          <label>
            <input type="radio" name="voice" checked={state.voiceMode === 'parrot'} onChange={() => update({ voiceMode: 'parrot' })} />
            <span>앵무새 목소리로 듣기</span>
          </label>
          <label>
            <input type="radio" name="voice" checked={state.voiceMode === 'original'} onChange={() => update({ voiceMode: 'original' })} />
            <span>내 목소리 그대로 듣기</span>
          </label>
        </div>
        <p className="tiny muted pad">앵무새 목소리는 부화한 뒤부터 들을 수 있어요. 녹음한 목소리의 음정만 살짝 높일 뿐, 말의 내용은 바꾸지 않아요.</p>
        <ul className="support-list tiny">
          <li>음성 녹음: {rec.ok ? '사용 가능' : `사용할 수 없음 — ${rec.reason}`}</li>
          <li>앵무새 목소리 변환: {voiceConversionSupported() ? '사용 가능' : '사용할 수 없음 (원래 목소리로 재생)'}</li>
          <li>글 읽어주기(한국어 음성): {koVoice === 'checking' ? '확인 중…' : koVoice === 'yes' ? '사용 가능' : '이 기기에서 찾을 수 없음 (글로 보여드려요)'}</li>
        </ul>
        <Toggle
          label="말을 글자로 옮기기"
          desc={
            recog
              ? '녹음할 때 브라우저 음성 인식으로 글을 함께 적어요. 브라우저에 따라 음성이 외부 서버(예: 브라우저 제공 회사)로 전송될 수 있어요.'
              : '이 브라우저는 음성 인식을 지원하지 않아요. 녹음과 글 입력은 그대로 쓸 수 있어요.'
          }
          checked={state.recognitionEnabled && recog}
          disabled={!recog}
          onChange={(v) => update({ recognitionEnabled: v })}
        />
      </section>

      <section className="setting-group">
        <h2 className="group-title">소리와 움직임</h2>
        <Toggle label="효과음" desc="저장할 때의 종소리, 앵무새 소리 등" checked={state.soundEnabled} onChange={(v) => update({ soundEnabled: v })} />
        <Toggle label="배경음" desc="아주 작은 소리로 잔잔한 화음을 틀어요" checked={state.ambientEnabled} onChange={(v) => update({ ambientEnabled: v })} />
        <Toggle label="움직임 줄이기" desc="흔들림과 떨어지는 꽃잎 같은 움직임을 줄여요" checked={state.reducedMotion} onChange={(v) => update({ reducedMotion: v })} />
      </section>

      <section className="setting-group">
        <h2 className="group-title">개인정보와 기록</h2>
        <p className="pad small-text">
          건넨 말과 녹음은 모두 이 기기 안에만 저장돼요. 회원가입이나 서버 전송은 없어요. 지금 {entries.length}개의 말이 담겨 있어요.
        </p>
        <p className="pad tiny muted">
          {IN_TOSS
            ? '성장 상태와 글로 적은 말은 토스 앱 안 저장소에도 함께 보관돼요. 녹음한 목소리는 이 기기에만 있어서, 토스 앱을 지우면 사라질 수 있어요.'
            : '브라우저의 방문 기록·사이트 데이터를 지우면 기록이 함께 사라질 수 있어요.'}
          {!storagePersistent && ' 지금 브라우저에서는 저장소를 쓸 수 없어, 앱을 닫으면 말이 사라져요.'}
        </p>
        <button className="btn danger-ghost" onClick={() => setConfirmReset(1)}>
          전체 데이터 삭제
        </button>
      </section>

      <section className="setting-group about">
        <p className="tiny muted pad">
          분홍빛 메아리는 자기자비 연습을 돕는 웰니스 서비스이며, 정신질환의 진단이나 치료를 제공하지 않아요. 알이 7일 동안 자라는 것은 경험을 위한 설계일 뿐, 검증된 치료 기간을 뜻하지 않아요.
        </p>
        <p className="tiny muted pad">Bloomier Lab · MVP v1.0</p>
      </section>

      <Sheet open={confirmReset > 0} onClose={() => setConfirmReset(0)} label="전체 데이터 삭제">
        <h3 className="title-serif">{confirmReset === 1 ? '모든 기록을 지울까요?' : '정말 처음으로 돌아갈까요?'}</h3>
        <p className="sub">
          {confirmReset === 1
            ? '건넨 말, 녹음, 알과 앵무새의 성장, 설정이 모두 지워지고 되돌릴 수 없어요.'
            : '지우고 나면 새로운 알과 함께 처음부터 시작해요.'}
        </p>
        <div className="sheet-actions">
          <button className="btn ghost" onClick={() => setConfirmReset(0)}>
            그대로 두기
          </button>
          <button
            className="btn danger"
            onClick={async () => {
              if (confirmReset === 1) setConfirmReset(2);
              else {
                await resetAll();
                setConfirmReset(0);
                location.hash = '#/';
              }
            }}
          >
            {confirmReset === 1 ? '지우기' : '모두 지우기'}
          </button>
        </div>
      </Sheet>
    </main>
  );
}
