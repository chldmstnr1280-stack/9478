import { useEffect, useState, type ReactNode } from 'react';

export type IconName = 'back' | 'mic' | 'stop' | 'play' | 'pause' | 'heart' | 'heartFill' | 'book' | 'gear' | 'pen' | 'trash' | 'keyboard' | 'close' | 'refresh' | 'leaf' | 'feather' | 'moon' | 'chat' | 'heartLeaf' | 'chevron';

const ICONS: Record<IconName, ReactNode> = {
  back: <path d="M15 5l-7 7 7 7" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
    </>
  ),
  stop: <rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" stroke="none" />,
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="7" y="5.5" width="3.4" height="13" rx="1.2" fill="currentColor" stroke="none" />
      <rect x="13.6" y="5.5" width="3.4" height="13" rx="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />,
  heartFill: <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill="currentColor" />,
  book: (
    <>
      <path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z" />
      <path d="M12 6v13" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" />
    </>
  ),
  pen: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
  trash: <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />,
  keyboard: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="3" />
      <path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  refresh: <path d="M19 8a7.5 7.5 0 10.8 6M19 3.5V8h-4.5" />,
  leaf: <path d="M5 19c0-8 6-13 14-14-1 8-6 14-14 14zM5 19l7-7" />,
  feather: (
    <>
      <path d="M20 4C12 4 6 9 5 17l-1 3" />
      <path d="M20 4c0 7-5 12-13 13M9 13h6M11 10h6" />
    </>
  ),
  moon: <path d="M19 15.5A8 8 0 018.5 5a7.5 7.5 0 1010.5 10.5z" />,
  chat: (
    <>
      <path d="M4 12c0-4 3.6-7 8-7s8 3 8 7-3.6 7-8 7c-1.2 0-2.4-.2-3.4-.6L4 20l1.3-3.6C4.5 15.1 4 13.6 4 12z" />
      <path d="M9 12h.01M12 12h.01M15 12h.01" />
    </>
  ),
  heartLeaf: (
    <>
      <path d="M12 13s-4-2.6-4-5.6a2.3 2.3 0 014-1.4 2.3 2.3 0 014 1.4C16 10.4 12 13 12 13z" />
      <path d="M12 21v-5M12 18c-2-2-5-2-7-1 2 2 5 2 7 1zM12 18c2-2 5-2 7-1-2 2-5 2-7 1z" />
    </>
  ),
  chevron: <path d="M9 5l7 7-7 7" />,
};

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export function TopBar({ title, onBack, right }: { title?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="topbar">
      {onBack ? (
        <button className="icon-btn" onClick={onBack} aria-label="뒤로">
          <Icon name="back" />
        </button>
      ) : (
        <span className="icon-spacer" />
      )}
      {title && <h1 className="topbar-title">{title}</h1>}
      <div className="topbar-right">{right ?? <span className="icon-spacer" />}</div>
    </header>
  );
}

export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

/* ───────────── 해시 라우팅 (모바일 뒤로가기 지원) ───────────── */

export type Route = { name: 'home' } | { name: 'compose' } | { name: 'archive' } | { name: 'settings' } | { name: 'hardday' } | { name: 'echo'; id: string };

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/');
  switch (parts[0]) {
    case 'compose':
      return { name: 'compose' };
    case 'archive':
      return { name: 'archive' };
    case 'settings':
      return { name: 'settings' };
    case 'hardday':
      return { name: 'hardday' };
    case 'echo':
      return parts[1] ? { name: 'echo', id: parts[1] } : { name: 'home' };
    default:
      return { name: 'home' };
  }
}

export function useRoute(): [Route, (r: string, replace?: boolean) => void, () => void] {
  const [route, setRoute] = useState<Route>(() => parse(location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (r: string, replace = false) => {
    const h = r === 'home' ? '#/' : `#/${r}`;
    if (replace) {
      history.replaceState(null, '', h);
      setRoute(parse(h));
    } else location.hash = h;
  };
  const back = () => {
    if (history.length > 1 && route.name !== 'home') history.back();
    else go('home', true);
  };
  return [route, go, back];
}
