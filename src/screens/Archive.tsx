import { useEffect, useState } from 'react';
import { Icon, Sheet, TopBar } from '../components/ui';
import { useStore } from '../lib/store';
import type { KindnessEntry } from '../lib/db';
import { formatKoreanDate } from '../lib/dates';
import { CATEGORY_LABEL } from '../lib/phrases';
import { stopAllPlayback, type Playback } from '../lib/audio';
import { speakEntry, DELIVERY_NOTE } from '../lib/voice';
import { checkText } from '../lib/safety';

export function Archive({ onBack }: { onBack: () => void }) {
  const { state, entries, entriesLoaded, editEntry, removeEntry } = useStore();
  const [filter, setFilter] = useState<'all' | 'fav'>('all');
  const [playing, setPlaying] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [editing, setEditing] = useState<KindnessEntry | null>(null);
  const [draft, setDraft] = useState('');
  const [deleting, setDeleting] = useState<KindnessEntry | null>(null);
  const [pb, setPb] = useState<Playback | null>(null);
  const hatched = state.petStage === 'bird';

  useEffect(() => () => stopAllPlayback(), []);

  const list = filter === 'fav' ? entries.filter((e) => e.isFavorite) : entries;

  const play = async (e: KindnessEntry) => {
    if (playing === e.id) {
      pb?.stop();
      setPlaying(null);
      return;
    }
    stopAllPlayback();
    setPlaying(e.id);
    setNote(null);
    const res = await speakEntry(e, hatched && state.voiceMode === 'parrot');
    if (DELIVERY_NOTE[res.delivery]) setNote(DELIVERY_NOTE[res.delivery]);
    if (res.playback) {
      setPb(res.playback);
      await res.playback.done;
    }
    setPlaying((cur) => (cur === e.id ? null : cur));
  };

  const saveEdit = async () => {
    if (!editing) return;
    const t = draft.trim();
    const patch: Partial<KindnessEntry> = { text: t || null };
    if (checkText(t) !== 'ok') patch.approvedForReplay = false;
    await editEntry(editing.id, patch);
    setEditing(null);
  };

  return (
    <main className="screen archive">
      <TopBar title="다정함 보관함" onBack={onBack} />
      <p className="sub center archive-intro">당신이 건넨 말들이 꽃잎이 되어 모여 있어요</p>
      <div className="segmented small" role="tablist" aria-label="보기">
        <button role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
          전체 {entries.length}
        </button>
        <button role="tab" aria-selected={filter === 'fav'} className={filter === 'fav' ? 'on' : ''} onClick={() => setFilter('fav')}>
          아끼는 말 {entries.filter((e) => e.isFavorite).length}
        </button>
      </div>
      {note && <p className="notice">{note}</p>}

      {entriesLoaded && list.length === 0 && (
        <p className="empty title-serif">{filter === 'fav' ? '마음에 남는 말에 하트를 눌러 보세요.' : '아직 담긴 말이 없어요.\n첫 다정함을 건네 보세요.'}</p>
      )}

      <ul className="petal-list">
        {list.map((e, i) => (
          <li key={e.id} className={`petal-card tone-${i % 3}`}>
            <div className="petal-top">
              <span className="tiny muted">
                {formatKoreanDate(e.localDate)} · {e.audioBlobId ? '목소리' : '글'}
                {e.category !== 'free' && ` · ${CATEGORY_LABEL[e.category]}`}
              </span>
              <button className={`icon-btn fav ${e.isFavorite ? 'on' : ''}`} aria-label={e.isFavorite ? '아끼는 말에서 빼기' : '아끼는 말로 표시'} aria-pressed={e.isFavorite} onClick={() => editEntry(e.id, { isFavorite: !e.isFavorite })}>
                <Icon name={e.isFavorite ? 'heartFill' : 'heart'} size={20} />
              </button>
            </div>
            <p className="petal-text title-serif">{e.text ?? <span className="muted">목소리로 건넨 말</span>}</p>
            <div className="petal-actions">
              <button className={`btn round small ${playing === e.id ? 'active' : ''}`} onClick={() => void play(e)} aria-label={playing === e.id ? '멈추기' : '다시 듣기'}>
                <Icon name={playing === e.id ? 'pause' : 'play'} size={18} />
              </button>
              <label className="toggle-inline">
                <input
                  type="checkbox"
                  checked={e.approvedForReplay}
                  onChange={(ev) => editEntry(e.id, { approvedForReplay: ev.target.checked })}
                />
                <span>힘든 날 들려주기</span>
              </label>
              <span className="spacer" />
              <button
                className="icon-btn"
                aria-label="고치기"
                onClick={() => {
                  setEditing(e);
                  setDraft(e.text ?? '');
                }}
              >
                <Icon name="pen" size={18} />
              </button>
              <button className="icon-btn" aria-label="지우기" onClick={() => setDeleting(e)}>
                <Icon name="trash" size={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Sheet open={!!editing} onClose={() => setEditing(null)} label="문장 고치기">
        <h3 className="title-serif">문장 고치기</h3>
        {editing?.audioBlobId && <p className="tiny muted">녹음된 목소리는 그대로 두고, 적어둔 글만 바뀌어요.</p>}
        <textarea className="field area" rows={3} maxLength={120} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="문장" />
        <div className="sheet-actions">
          <button className="btn ghost" onClick={() => setEditing(null)}>
            취소
          </button>
          <button className="btn primary" onClick={saveEdit} disabled={!editing?.audioBlobId && !draft.trim()}>
            저장
          </button>
        </div>
      </Sheet>

      <Sheet open={!!deleting} onClose={() => setDeleting(null)} label="지우기 확인">
        <h3 className="title-serif">이 말을 지울까요?</h3>
        <p className="sub">지워도 알과 앵무새가 자란 만큼은 그대로예요.</p>
        <div className="sheet-actions">
          <button className="btn ghost" onClick={() => setDeleting(null)}>
            그대로 두기
          </button>
          <button
            className="btn danger"
            onClick={async () => {
              if (deleting) {
                if (playing === deleting.id) stopAllPlayback();
                await removeEntry(deleting.id);
              }
              setDeleting(null);
            }}
          >
            지우기
          </button>
        </div>
      </Sheet>
    </main>
  );
}
