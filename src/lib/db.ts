import type { Category } from './phrases';

export interface KindnessEntry {
  id: string;
  text: string | null;
  audioBlobId: string | null;
  createdAt: string;
  localDate: string;
  category: Category;
  isFavorite: boolean;
  approvedForReplay: boolean;
}

interface AudioRecord {
  id: string;
  data: ArrayBuffer;
  mime: string;
}

const DB_NAME = 'pink-echo';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memEntries = new Map<string, KindnessEntry>();
const memAudio = new Map<string, AudioRecord>();
export let storagePersistent = true;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (!('indexedDB' in window)) throw new Error('no idb');
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('entries')) db.createObjectStore('entries', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        storagePersistent = false;
        resolve(null);
      };
    } catch {
      storagePersistent = false;
      resolve(null);
    }
  });
  return dbPromise;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return openDb().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        if (!db) return resolve(undefined);
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => resolve(req ? (req.result as T) : undefined);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      })
  );
}

export function newId(): string {
  if ('randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function getAllEntries(): Promise<KindnessEntry[]> {
  const db = await openDb();
  const list = db ? ((await tx<KindnessEntry[]>('entries', 'readonly', (s) => s.getAll())) ?? []) : [...memEntries.values()];
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function putEntry(e: KindnessEntry): Promise<void> {
  const db = await openDb();
  if (!db) {
    memEntries.set(e.id, e);
    return;
  }
  await tx('entries', 'readwrite', (s) => s.put(e));
}

export async function deleteEntry(e: KindnessEntry): Promise<void> {
  const db = await openDb();
  if (!db) {
    memEntries.delete(e.id);
    if (e.audioBlobId) memAudio.delete(e.audioBlobId);
    return;
  }
  await tx('entries', 'readwrite', (s) => s.delete(e.id));
  if (e.audioBlobId) await tx('audio', 'readwrite', (s) => s.delete(e.audioBlobId!));
}

export async function putAudio(blob: Blob): Promise<string> {
  const id = newId();
  const rec: AudioRecord = { id, data: await blob.arrayBuffer(), mime: blob.type || 'audio/webm' };
  const db = await openDb();
  if (!db) memAudio.set(id, rec);
  else await tx('audio', 'readwrite', (s) => s.put(rec));
  return id;
}

export async function getAudio(id: string): Promise<Blob | null> {
  const db = await openDb();
  const rec = db ? await tx<AudioRecord>('audio', 'readonly', (s) => s.get(id)) : memAudio.get(id);
  return rec ? new Blob([rec.data], { type: rec.mime }) : null;
}

export async function clearAll(): Promise<void> {
  memEntries.clear();
  memAudio.clear();
  const db = await openDb();
  if (!db) return;
  await tx('entries', 'readwrite', (s) => s.clear());
  await tx('audio', 'readwrite', (s) => s.clear());
}
