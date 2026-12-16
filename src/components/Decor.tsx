import type { ReactNode } from 'react';
import { GoldFlourish } from './Art';
import { HATCH_DAYS } from '../lib/store';

export function TitleBlock({ size = 'large', pill, sub }: { size?: 'large' | 'small'; pill?: ReactNode; sub?: string }) {
  return (
    <div className={`title-block ${size}`}>
      <div className="title-wrap">
        <GoldFlourish />
        <h1 className="app-title">분홍빛 메아리</h1>
      </div>
      {sub && <p className="title-sub">{sub}</p>}
      {pill && <Pill>{pill}</Pill>}
    </div>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <div className="pill-row">
      <Sprig />
      <span className="pill">{children}</span>
      <Sprig flip />
    </div>
  );
}

export function Sprig({ flip }: { flip?: boolean }) {
  return (
    <svg className="sprig" viewBox="0 0 28 16" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
      <path d="M2 12 C 10 10, 18 8, 26 4" stroke="#B9A06C" strokeWidth="0.9" fill="none" />
      <path d="M10 10 c -2 -5 1 -8 4 -8 c 0 4 -2 7 -4 8 z" fill="#A9BC86" />
      <path d="M18 7 c -1 -4 2 -6 5 -6 c -1 3 -3 5 -5 6 z" fill="#B8C796" />
      <path d="M8 11 c -4 -1 -6 1 -6 3 c 3 0 5 -1 6 -3 z" fill="#B8C796" />
    </svg>
  );
}

/** 1일 ~ 7일 성장 길 */
export function Timeline({ stage }: { stage: number }) {
  const cur = Math.min(Math.max(stage, 1), HATCH_DAYS);
  return (
    <div className="timeline" role="img" aria-label={`다정한 말을 건넨 날 ${stage}일 / ${HATCH_DAYS}일`}>
      <svg className="timeline-line" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M4 12 C 60 6, 120 14, 150 10 C 190 6, 240 14, 296 9" stroke="#D7B77A" strokeWidth="1.1" fill="none" />
      </svg>
      {Array.from({ length: HATCH_DAYS }).map((_, i) => {
        const day = i + 1;
        const done = day <= stage;
        const now = stage > 0 && day === cur;
        return (
          <div key={day} className={`tl-step ${done ? 'done' : ''} ${now ? 'now' : ''}`}>
            {now && (
              <svg className="tl-sprout" viewBox="0 0 16 14" aria-hidden="true">
                <path d="M8 14 V7" stroke="#8FA36E" strokeWidth="1.2" />
                <path d="M8 8 c -1 -5 -6 -6 -7 -5 c 1 4 4 6 7 5 z" fill="#A9BC86" />
                <path d="M8 7 c 1 -4 5 -6 7 -5 c -1 3 -4 5 -7 5 z" fill="#B8C796" />
              </svg>
            )}
            <span className="tl-dot" />
            <span className="tl-label">{day}일</span>
          </div>
        );
      })}
    </div>
  );
}

/** 작은 꽃 구분선 */
export function FlowerDivider() {
  return (
    <svg className="flower-divider" viewBox="0 0 120 12" aria-hidden="true">
      <path d="M4 6 H48 M72 6 H116" stroke="#D7B77A" strokeWidth="0.8" />
      <circle cx="44" cy="6" r="1.2" fill="#D7B77A" />
      <circle cx="76" cy="6" r="1.2" fill="#D7B77A" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="60" cy="2.6" rx="2.2" ry="3" fill="#EBA9B7" transform={`rotate(${a} 60 6)`} />
      ))}
      <circle cx="60" cy="6" r="1.2" fill="#D9727F" />
    </svg>
  );
}

/** 수채화 꽃잎 모양 카드 */
export function PetalCard({ children, onClick, tone = 0, label }: { children: ReactNode; onClick?: () => void; tone?: number; label?: string }) {
  return (
    <button className={`petal-mini tone-${tone % 2}`} onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 160 124" preserveAspectRatio="none" aria-hidden="true">
        <g filter="url(#wcSoft)">
          <path
            d="M84 8 C 96 2, 110 12, 120 8 C 148 16, 158 52, 150 82 C 142 108, 106 120, 76 118 C 42 116, 10 98, 6 66 C 2 34, 34 8, 66 10 C 74 10, 78 4, 84 8 Z"
            fill="url(#gPetal)"
          />
        </g>
        <g stroke="#E8B55E" strokeWidth="0.7" opacity="0.8">
          <path d="M28 104 l 14 -16 M34 108 l 16 -12 M24 96 l 14 -12" />
        </g>
        <circle cx="42" cy="88" r="1.4" fill="#E1B95E" />
        <circle cx="50" cy="96" r="1.4" fill="#E1B95E" />
        <circle cx="38" cy="84" r="1.2" fill="#E1B95E" />
      </svg>
      <span className="petal-mini-text">{children}</span>
    </button>
  );
}

/** 한국어 조사 '와/과' */
export function withWa(name: string): string {
  const last = name.charCodeAt(name.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return `${name}와`;
  return (last - 0xac00) % 28 === 0 ? `${name}와` : `${name}과`;
}

/** '가/이' */
export function withGa(name: string): string {
  const last = name.charCodeAt(name.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return `${name}가`;
  return (last - 0xac00) % 28 === 0 ? `${name}가` : `${name}이`;
}
