/**
 * 앱인토스(토스 미니앱) 연동.
 * 토스 앱 WebView 안에서만 네이티브 브리지가 있어서, 일반 브라우저에서는 모든 호출을 건너뜁니다.
 */
import {
  closeView,
  generateHapticFeedback,
  getPermission,
  graniteEvent,
  openPermissionDialog,
  requestPermission,
  Storage,
  type HapticFeedbackType,
} from '@apps-in-toss/web-framework';

const MIC = { name: 'microphone', access: 'access' } as const;

function detect(): boolean {
  if (typeof window === 'undefined') return false;
  if ((window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView) return true;
  // 개발 중 devtools mock으로 토스 환경을 흉내 낼 때: 주소에 ?toss=1
  if (import.meta.env.DEV) {
    try {
      if (new URLSearchParams(location.search).has('toss')) sessionStorage.setItem('pink-echo:toss', '1');
      return sessionStorage.getItem('pink-echo:toss') === '1';
    } catch {
      return false;
    }
  }
  return false;
}

export const IN_TOSS = detect();

if (IN_TOSS) document.documentElement.classList.add('in-toss');

/** 녹음 전에 토스 앱의 마이크 권한을 확인·요청합니다. 브라우저에서는 바로 true. */
export async function ensureMicPermission(): Promise<'allowed' | 'denied'> {
  if (!IN_TOSS) return 'allowed';
  try {
    const status = await getPermission(MIC);
    if (status === 'allowed') return 'allowed';
    const result = status === 'denied' ? await openPermissionDialog(MIC) : await requestPermission(MIC);
    return result === 'allowed' ? 'allowed' : 'denied';
  } catch {
    // 권한 API를 쓸 수 없는 버전이면 getUserMedia의 결과에 맡깁니다.
    return 'allowed';
  }
}

export function haptic(type: HapticFeedbackType) {
  if (!IN_TOSS) return;
  generateHapticFeedback({ type }).catch(() => {});
}

/**
 * 토스 내비게이션 바·안드로이드 시스템 뒤로가기.
 * 앱 안에 이전 화면이 있으면 그 화면으로, 첫 화면이면 미니앱을 닫습니다.
 */
export function subscribeBack(isHome: () => boolean): () => void {
  if (!IN_TOSS) return () => {};
  try {
    return graniteEvent.addEventListener('backEvent', {
      onEvent: () => {
        if (isHome()) closeView().catch(() => {});
        else history.back();
      },
      onError: () => {},
    });
  } catch {
    return () => {};
  }
}

/* ───────── 네이티브 저장소 백업 ─────────
 * WebView의 localStorage/IndexedDB는 기기·앱 업데이트 상황에 따라 비워질 수 있어서,
 * 성장 상태와 글 기록(녹음 제외)을 토스 앱 저장소에도 함께 보관합니다. */

export async function backupGet(key: string): Promise<string | null> {
  if (!IN_TOSS) return null;
  try {
    // 브리지가 응답하지 않아도 앱이 멈추지 않도록 시간 제한을 둡니다.
    return await Promise.race([Storage.getItem(key), new Promise<null>((r) => setTimeout(() => r(null), 2500))]);
  } catch {
    return null;
  }
}

export function backupSet(key: string, value: string) {
  if (!IN_TOSS) return;
  Storage.setItem(key, value).catch(() => {});
}

export async function backupClear(keys: string[]) {
  if (!IN_TOSS) return;
  await Promise.all(keys.map((k) => Storage.removeItem(k).catch(() => {})));
}
