import { useEffect, useMemo, useRef, useState } from 'react';
import { Egg } from '../components/Egg';
import { Parrot } from '../components/Parrot';
import { Icon, Sheet, TopBar } from '../components/ui';
import { useStore, type AddResult } from '../lib/store';
import { MicError, playRecording, recordingSupport, startRecording, stopAllPlayback, type Playback, type Recording } from '../lib/audio';
import { recognitionSupported, startTranscriber, type Transcriber } from '../lib/speech';
import { dailyPhrases, PHRASES, type Phrase } from '../lib/phrases';
import { ensureMicPermission } from '../lib/toss';
import { checkText, HELP_LINES, type SafetyLevel } from '../lib/safety';

const MAX_SEC = 30;

interface Props {
  onBack: () => void;
  onSaved: (r: AddResult) => void;
}

export function Compose({ onBack, onSaved }: Props) {
  const { state, entries, addEntry } = useStore();
  const isBird = state.petStage === 'bird';
  const support = useMemo(recordingSupport, []);
  const [mode, setMode] = useState<'voice' | 'text'>(support.ok ? 'voice' : 'text');
  const [recState, setRecState] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [text, setText] = useState('');
  const [script, setScript] = useState<Phrase | null>(null);
  const [micError, setMicError] = useState<string | null>(support.ok ? null : support.reason ?? null);
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [safety, setSafety] = useState<SafetyLevel>('ok');
  const [seed, setSeed] = useState(() => Math.floor(Date.now() / 86400000));
  const recRef = useRef<Recording | null>(null);
  const transRef = useRef<Transcriber | null>(null);
  const previewRef = useRef<Playback | null>(null);
  const useRecognition = state.recognitionEnabled && recognitionSupported();

  const phrases = dailyPhrases(seed);

  useEffect(
    () => () => {
      recRef.current?.cancel();
      transRef.current?.stop();
      stopAllPlayback();
    },
    []
  );

  // 녹음 중 음량과 시간
  useEffect(() => {
    if (recState !== 'recording') return;
    const t0 = performance.now();
    let raf = 0;
    const loop = () => {
      const r = recRef.current;
      if (!r) return;
      setLevel(r.level());
      const sec = (performance.now() - t0) / 1000;
      setElapsed(sec);
      if (sec >= MAX_SEC) {
        void stopRec();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recState]);

  const startRec = async () => {
    setMicError(null);
    stopAllPlayback();
    if ((await ensureMicPermission()) === 'denied') {
      setMicError('마이크 권한이 꺼져 있어요. 글로도 충분히 건넬 수 있어요.');
      setMode('text');
      return;
    }
    try {
      recRef.current = await startRecording();
      setBlob(null);
      setElapsed(0);
      setRecState('recording');
      if (useRecognition) transRef.current = startTranscriber((t) => setText(t));
    } catch (e) {
      const err = e as MicError;
      setMicError(err.kind === 'denied' ? '마이크 사용이 허용되지 않았어요. 글로도 충분히 건넬 수 있어요.' : err.message);
      setMode('text');
    }
  };

  const stopRec = async () => {
    const r = recRef.current;
    if (!r) return;
    recRef.current = null;
    const b = await r.stop();
    setLevel(0);
    if (transRef.current) {
      const t = await transRef.current.stop();
      transRef.current = null;
      if (t) setText(t);
    }
    if (b.size < 800) {
      setRecState('idle');
      setMicError('녹음이 너무 짧았어요. 한 번 더 들려줄래요?');
      return;
    }
    setBlob(b);
    setRecState('recorded');
  };

  const preview = async () => {
    if (!blob) return;
    if (previewing) {
      previewRef.current?.stop();
      setPreviewing(false);
      return;
    }
    setPreviewing(true);
    const { playback } = await playRecording(blob, false);
    previewRef.current = playback;
    await playback.done;
    setPreviewing(false);
  };

  const pick = (p: Phrase) => {
    if (mode === 'text') setText(p.text);
    else {
      setScript(p);
      setText(p.text);
    }
  };

  const canSave = mode === 'text' ? text.trim().length > 0 : !!blob;

  const doSave = async () => {
    setSaving(true);
    stopAllPlayback();
    const finalText = text.trim() || null;
    // 추천 문장을 그대로 쓴 경우에만 자기자비 요소로 분류합니다.
    const cat = PHRASES.find((p) => p.text === finalText)?.category ?? 'free';
    const result = await addEntry({ text: finalText, audio: mode === 'voice' ? blob : null, category: cat });
    setSaving(false);
    onSaved(result);
  };

  const save = () => {
    if (!canSave || saving) return;
    const s = checkText(text);
    if (s !== 'ok') {
      setSafety(s);
      return;
    }
    void doSave();
  };

  const companion = isBird ? (
    <Parrot layout="center" mood={recState === 'recording' ? 'listening' : 'idle'} petals={0} label="귀 기울이는 아기 앵무새" />
  ) : (
    <Egg stage={state.growthStage} listening={recState === 'recording'} level={level} interactive={false} petals={Math.min(entries.length, 6)} />
  );

  return (
    <main className="screen compose">
      <TopBar onBack={onBack} />
      <div className="stage-area small">{companion}</div>
      <h2 className="title-serif compose-q">{recState === 'recording' ? (isBird ? '가만히 듣고 있어요…' : '알이 귀 기울이고 있어요…') : '오늘, 어떤 말을 들려주고 싶나요?'}</h2>

      {support.ok && (
        <div className="segmented" role="tablist" aria-label="건네는 방식">
          <button role="tab" aria-selected={mode === 'voice'} className={mode === 'voice' ? 'on' : ''} onClick={() => setMode('voice')} disabled={recState === 'recording'}>
            <Icon name="mic" size={18} /> 목소리로
          </button>
          <button role="tab" aria-selected={mode === 'text'} className={mode === 'text' ? 'on' : ''} onClick={() => setMode('text')} disabled={recState === 'recording'}>
            <Icon name="keyboard" size={18} /> 글로
          </button>
        </div>
      )}
      {micError && <p className="notice">{micError}</p>}

      {mode === 'voice' ? (
        <section className="voice-panel">
          {script && recState !== 'recorded' && <p className="script title-serif">“{script.text}”</p>}
          {recState !== 'recorded' ? (
            <>
              <button
                className={`mic-btn ${recState === 'recording' ? 'rec' : ''}`}
                onClick={recState === 'recording' ? stopRec : startRec}
                aria-label={recState === 'recording' ? '녹음 마치기' : '녹음 시작'}
                style={{ ['--lvl' as string]: level.toFixed(3) }}
              >
                <span className="ripple r1" />
                <span className="ripple r2" />
                <span className="ripple r3" />
                <Icon name={recState === 'recording' ? 'stop' : 'mic'} size={34} />
              </button>
              <p className="hint">{recState === 'recording' ? `${Math.floor(elapsed)}초 · 다 말했으면 눌러주세요` : '버튼을 누르고 천천히 말해 보세요'}</p>
            </>
          ) : (
            <div className="recorded">
              <div className="recorded-row">
                <button className="btn round" onClick={preview} aria-label={previewing ? '미리 듣기 멈추기' : '미리 듣기'}>
                  <Icon name={previewing ? 'pause' : 'play'} />
                </button>
                <span className="recorded-label">녹음한 말 · {Math.max(1, Math.round(elapsed))}초</span>
                <button className="btn ghost small" onClick={() => { stopAllPlayback(); setRecState('idle'); setBlob(null); }}>
                  <Icon name="refresh" size={16} /> 다시
                </button>
              </div>
              <label className="field-label" htmlFor="caption">
                어떤 말이었는지 적어두면 보관함에서 찾기 쉬워요 <span className="muted">(선택)</span>
              </label>
              <input id="caption" className="field" value={text} maxLength={120} onChange={(e) => setText(e.target.value)} placeholder="예: 오늘도 애썼어" />
              {useRecognition && <p className="tiny muted">브라우저 음성 인식으로 옮긴 글이에요. 다르면 고쳐주세요.</p>}
            </div>
          )}
        </section>
      ) : (
        <section className="text-panel">
          <textarea
            className="field area"
            value={text}
            maxLength={120}
            rows={3}
            onChange={(e) => setText(e.target.value)}
            placeholder="나에게 건네고 싶은 말을 적어 주세요"
            aria-label="다정한 말"
          />
          <p className="tiny muted right">{text.length}/120</p>
        </section>
      )}

      {recState !== 'recording' && (
        <section className="suggest">
          <div className="suggest-head">
            <span className="tiny muted">말이 떠오르지 않을 땐</span>
            <button className="link-btn tiny" onClick={() => setSeed((s) => s + 1)}>
              다른 문장
            </button>
          </div>
          <div className="chips">
            {phrases.map((p) => (
              <button key={p.text} className={`chip ${text === p.text ? 'on' : ''}`} onClick={() => pick(p)}>
                {p.text}
              </button>
            ))}
          </div>
          {mode === 'voice' && <p className="tiny muted">고른 문장을 소리 내어 읽어 보세요.</p>}
        </section>
      )}

      <div className="bottom-cta">
        <button className="btn primary big" disabled={!canSave || saving || recState === 'recording'} onClick={save}>
          {saving ? '건네는 중…' : isBird ? '앵무새에게 들려주기' : '알에게 건네기'}
        </button>
      </div>

      <Sheet open={safety !== 'ok'} onClose={() => setSafety('ok')} label="마음 확인">
        {safety === 'crisis' ? (
          <>
            <h3 className="title-serif">많이 힘든 마음이 느껴져요</h3>
            <p>
              이 말은 {isBird ? '앵무새가' : '알이'} 따라 하지 않을게요. 지금 혼자 견디기 어렵다면, 믿을 수 있는 사람이나 전문가에게 꼭 이야기해 주세요.
            </p>
            <ul className="help-lines">
              {HELP_LINES.map((h) => (
                <li key={h.number}>
                  <a href={`tel:${h.number}`}>
                    {h.name} <strong>{h.number}</strong>
                  </a>
                </li>
              ))}
            </ul>
            <p className="tiny muted">24시간 상담할 수 있어요. 위급한 상황이라면 112 또는 119에 연락해 주세요.</p>
          </>
        ) : (
          <>
            <h3 className="title-serif">이 말은 조금 아프게 들려요</h3>
            <p>그런 마음이 드는 날도 있어요. 그래도 {isBird ? '앵무새가' : '알이'} 이 말을 그대로 배우지 않도록, 조금 다정하게 바꿔볼까요?</p>
            <div className="chips">
              {['지금 내가 힘들다는 것을 알아차렸어.', '나는 실수할 수도 있어.', '누구에게나 힘든 날이 있어.'].map((t) => (
                <button
                  key={t}
                  className="chip"
                  onClick={() => {
                    setText(t);
                    setSafety('ok');
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="sheet-actions">
          <button className="btn soft" onClick={() => setSafety('ok')}>
            다른 말로 바꿔보기
          </button>
          {safety === 'harsh' && !isBird && (
            <button className="btn ghost" onClick={() => { setSafety('ok'); void doSave(); }}>
              그대로 보관만 하기
            </button>
          )}
        </div>
      </Sheet>
    </main>
  );
}
