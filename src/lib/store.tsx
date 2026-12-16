import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as db from './db';
import type { KindnessEntry } from './db';
import type { Category } from './phrases';
import { toLocalDate } from './dates';
import { checkText } from './safety';
import { IN_TOSS, backupClear, backupGet, backupSet } from './toss';
import { forgetCachedVoice, setAmbient, sfx, stopAllPlayback } from './audio';

export type PetStage = 'egg' | 'hatching' | 'bird';
export type VoiceMode = 'parrot' | 'original';

export interface AppState {
  onboardingCompleted: boolean;
  petName: string;
  petStage: PetStage;
  growthStage: number;
  activeDates: string[];
  hatchedAt: string | null;
  soundEnabled: boolean;
  ambientEnabled: boolean;
  reducedMotion: boolean;
  voiceMode: VoiceMode;
  recognitionEnabled: boolean;
  lastVisitAt: string | null;
}

const KEY = 'pink-echo:state:v1';
const ENTRIES_KEY = 'pink-echo:entries:v1';

const PET_ORDER: Record<PetStage, number> = { egg: 0, hatching: 1, bird: 2 };

/** 토스 저장소에 백업된 상태와 기기 상태를 합칩니다. 성장은 줄어들지 않게 합칩니다. */
function mergeState(local: AppState, remote: Partial<AppState>): AppState {
  const r = { ...DEFAULT_STATE, ...remote };
  const activeDates = [...new Set([...local.activeDates, ...r.activeDates])].sort();
  const useRemoteSettings = !local.onboardingCompleted && r.onboardingCompleted;
  const base = useRemoteSettings ? { ...r, lastVisitAt: local.lastVisitAt ?? r.lastVisitAt } : local;
  const petStage = PET_ORDER[r.petStage] > PET_ORDER[local.petStage] ? r.petStage : local.petStage;
  return {
    ...base,
    onboardingCompleted: local.onboardingCompleted || r.onboardingCompleted,
    activeDates,
    growthStage: Math.max(local.growthStage, r.growthStage, Math.min(HATCH_DAYS, activeDates.length)),
    petStage,
    petName: local.petName || r.petName,
    hatchedAt: local.hatchedAt ?? r.hatchedAt,
  };
}
export const HATCH_DAYS = 7;

const DEFAULT_STATE: AppState = {
  onboardingCompleted: false,
  petName: '',
  petStage: 'egg',
  growthStage: 0,
  activeDates: [],
  hatchedAt: null,
  soundEnabled: true,
  ambientEnabled: false,
  reducedMotion: false,
  voiceMode: 'parrot',
  recognitionEnabled: false,
  lastVisitAt: null,
};

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_STATE };
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveState(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 저장 공간이 없을 때도 앱은 계속 동작합니다 */
  }
}

export interface NewEntryInput {
  text: string | null;
  audio: Blob | null;
  category: Category;
}

export interface AddResult {
  entry: KindnessEntry;
  grew: boolean;
  stage: number;
}

interface Store {
  state: AppState;
  entries: KindnessEntry[];
  entriesLoaded: boolean;
  /** 앱을 연 시점에 3일 이상 만나지 못했는지 */
  returning: boolean;
  update(patch: Partial<AppState>): void;
  addEntry(input: NewEntryInput): Promise<AddResult>;
  editEntry(id: string, patch: Partial<Pick<KindnessEntry, 'text' | 'isFavorite' | 'approvedForReplay'>>): Promise<void>;
  removeEntry(id: string): Promise<void>;
  resetAll(): Promise<void>;
  /** 개발 테스트용 */
  devSetActiveDates(dates: string[]): void;
}

const Ctx = createContext<Store | null>(null);

function stageFor(dates: string[], prev: number) {
  return Math.max(prev, Math.min(HATCH_DAYS, new Set(dates).size));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [entries, setEntries] = useState<KindnessEntry[]>([]);
  const [entriesLoaded, setLoaded] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [returning] = useState(() => {
    const last = state.lastVisitAt;
    return !!last && Date.now() - new Date(last).getTime() > 3 * 86400000;
  });

  useEffect(() => {
    (async () => {
      let list = await db.getAllEntries();
      if (IN_TOSS) {
        const [rs, re] = await Promise.all([backupGet(KEY), backupGet(ENTRIES_KEY)]);
        try {
          if (rs) setState((s) => mergeState(s, JSON.parse(rs)));
        } catch {
          /* 손상된 백업은 무시 */
        }
        try {
          if (!list.length && re) {
            // 녹음 파일은 기기에만 있어서, 글만 되살립니다.
            const restored = (JSON.parse(re) as KindnessEntry[]).map((e) => ({ ...e, audioBlobId: null }));
            const withText = restored.filter((e) => e.text);
            for (const e of withText) await db.putEntry(e);
            list = withText.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          }
        } catch {
          /* 손상된 백업은 무시 */
        }
      }
      setEntries(list);
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    saveState(state);
    if (entriesLoaded) backupSet(KEY, JSON.stringify(state));
  }, [state, entriesLoaded]);

  useEffect(() => {
    if (entriesLoaded) backupSet(ENTRIES_KEY, JSON.stringify(entries));
  }, [entries, entriesLoaded]);

  useEffect(() => {
    sfx.enabled = state.soundEnabled;
  }, [state.soundEnabled]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', state.reducedMotion);
  }, [state.reducedMotion]);

  useEffect(() => {
    if (!state.ambientEnabled) {
      setAmbient(false);
      return;
    }
    // 브라우저 정책상 소리는 사용자 동작 이후에만 시작할 수 있어요.
    const start = () => setAmbient(true);
    window.addEventListener('pointerdown', start, { once: true });
    start();
    return () => window.removeEventListener('pointerdown', start);
  }, [state.ambientEnabled]);

  useEffect(() => {
    const mark = () => setState((s) => ({ ...s, lastVisitAt: new Date().toISOString() }));
    mark();
    const onVis = () => document.visibilityState === 'hidden' && mark();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const update = useCallback((patch: Partial<AppState>) => setState((s) => ({ ...s, ...patch })), []);

  const addEntry = useCallback(async (input: NewEntryInput): Promise<AddResult> => {
    const now = new Date();
    const localDate = toLocalDate(now);
    const audioBlobId = input.audio ? await db.putAudio(input.audio) : null;
    const text = input.text?.trim() || null;
    const entry: KindnessEntry = {
      id: db.newId(),
      text,
      audioBlobId,
      createdAt: now.toISOString(),
      localDate,
      category: input.category,
      isFavorite: false,
      approvedForReplay: checkText(text) === 'ok',
    };
    await db.putEntry(entry);
    setEntries((list) => [entry, ...list]);
    const s = stateRef.current;
    const had = s.activeDates.includes(localDate);
    const activeDates = had ? s.activeDates : [...s.activeDates, localDate];
    const stage = stageFor(activeDates, s.growthStage);
    const grew = stage > s.growthStage;
    setState((prev) => ({ ...prev, activeDates, growthStage: stage }));
    return { entry, grew, stage };
  }, []);

  const editEntry = useCallback(async (id: string, patch: Partial<Pick<KindnessEntry, 'text' | 'isFavorite' | 'approvedForReplay'>>) => {
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    const base = (await db.getAllEntries()).find((e) => e.id === id);
    if (base) await db.putEntry({ ...base, ...patch });
  }, []);

  // 기록을 지워도 이미 자란 성장 단계는 줄어들지 않습니다(activeDates는 그대로 둡니다).
  const removeEntry = useCallback(async (id: string) => {
    const all = await db.getAllEntries();
    const e = all.find((x) => x.id === id);
    if (!e) return;
    await db.deleteEntry(e);
    if (e.audioBlobId) forgetCachedVoice(e.audioBlobId);
    setEntries((list) => list.filter((x) => x.id !== id));
  }, []);

  const resetAll = useCallback(async () => {
    stopAllPlayback();
    setAmbient(false);
    await db.clearAll();
    await backupClear([KEY, ENTRIES_KEY]);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setEntries([]);
    setState({ ...DEFAULT_STATE, lastVisitAt: new Date().toISOString() });
  }, []);

  const devSetActiveDates = useCallback((dates: string[]) => {
    setState((s) => ({ ...s, activeDates: dates, growthStage: stageFor(dates, s.growthStage) }));
  }, []);

  const value = useMemo<Store>(
    () => ({ state, entries, entriesLoaded, returning, update, addEntry, editEntry, removeEntry, resetAll, devSetActiveDates }),
    [state, entries, entriesLoaded, returning, update, addEntry, editEntry, removeEntry, resetAll, devSetActiveDates]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}
