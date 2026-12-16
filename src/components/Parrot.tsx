import { useEffect, useRef, useState } from 'react';
import { levelBus } from '../lib/audio';
import { NestBack, NestFront, RestingPetals } from './Art';

export type Mood = 'idle' | 'listening' | 'speaking' | 'happy' | 'resting';

/** 솜털 느낌의 울퉁불퉁한 타원 */
function fluffy(cx: number, cy: number, rx: number, ry: number, bumps: number, amp: number): string {
  const pts: Array<[number, number]> = [];
  const n = bumps * 2;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 === 0 ? 1 : 1 + amp;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 2) {
    const c = pts[i];
    const e = pts[i + 1] ?? pts[0];
    d += ` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
  }
  return d + ' Z';
}

// 새는 둥지(y≈206) 안에 앉아 있도록 배치합니다.
const BODY = fluffy(100, 150, 58, 54, 22, 0.035);
const BELLY = fluffy(100, 170, 34, 28, 14, 0.05);

interface Props {
  mood?: Mood;
  petals?: number;
  inNest?: boolean;
  onTap?: () => void;
  label?: string;
  className?: string;
  /** 부화 장면에서 눈을 감고 있게 할 때 */
  eyesClosed?: boolean;
}

export function ParrotFigure({ mood = 'idle', eyesClosed, onTap }: { mood?: Mood; eyesClosed?: boolean; onTap?: () => void }) {
  const jawRef = useRef<SVGGElement>(null);
  const mouthRef = useRef<SVGEllipseElement>(null);
  const [blink, setBlink] = useState(false);

  // 말하는 동안 실제 음량에 맞춰 부리를 움직입니다.
  useEffect(() => {
    if (mood !== 'speaking') {
      jawRef.current?.setAttribute('transform', '');
      mouthRef.current?.setAttribute('ry', '0');
      return;
    }
    let smooth = 0;
    return levelBus.subscribe((v) => {
      smooth = smooth * 0.55 + v * 0.45;
      const open = Math.min(1, smooth);
      jawRef.current?.setAttribute('transform', `translate(0 ${(open * 5).toFixed(2)}) rotate(${(open * 6).toFixed(2)} 100 152)`);
      mouthRef.current?.setAttribute('ry', (open * 4.5).toFixed(2));
    });
  }, [mood]);

  // 자연스러운 눈 깜빡임
  useEffect(() => {
    if (mood === 'resting' || eyesClosed) return;
    let t: number;
    const schedule = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 140);
        schedule();
      }, 2400 + Math.random() * 3200);
    };
    schedule();
    return () => clearTimeout(t);
  }, [mood, eyesClosed]);

  const closed = mood === 'resting' || eyesClosed;

  return (
    <g className={`parrot mood-${mood}`} onClick={onTap}>
      <g className="parrot-tilt">
        <g className="parrot-breath">
          {/* 날개 */}
          <g className="wing wing-l">
            <path d="M50 140 C 36 148, 34 172, 46 184 C 54 178, 60 160, 58 142 Z" fill="url(#gWing)" filter="url(#wcSoft)" />
            <path d="M46 160 q 4 10 2 18" stroke="#C97F93" strokeWidth="0.9" fill="none" opacity="0.6" />
          </g>
          <g className="wing wing-r">
            <path d="M150 140 C 164 148, 166 172, 154 184 C 146 178, 140 160, 142 142 Z" fill="url(#gWing)" filter="url(#wcSoft)" />
            <path d="M154 160 q -4 10 -2 18" stroke="#C97F93" strokeWidth="0.9" fill="none" opacity="0.6" />
          </g>

          {/* 몸 */}
          <g filter="url(#wc)">
            <path d={BODY} fill="url(#gBody)" />
          </g>
          <path d={BELLY} fill="url(#gBelly)" />
          {/* 솜털 결 */}
          <g stroke="#FFF6F4" strokeWidth="1" strokeLinecap="round" opacity="0.55" fill="none">
            <path d="M84 184 q 3 -4 6 0" />
            <path d="M104 190 q 3 -4 6 0" />
            <path d="M94 176 q 3 -4 6 0" />
            <path d="M114 178 q 3 -4 6 0" />
          </g>

          {/* 머리 깃털 */}
          <g className="crest" filter="url(#wcSoft)">
            <path d="M98 100 C 90 90, 88 80, 92 72 C 100 80, 102 90, 100 100 Z" fill="#E39AAD" />
            <path d="M101 100 C 104 88, 112 80, 120 80 C 116 90, 110 97, 103 101 Z" fill="#E9A7B7" />
            <path d="M97 101 C 90 95, 82 94, 78 97 C 84 102, 90 103, 97 102 Z" fill="#EDB6C3" />
          </g>

          {/* 볼 홍조 */}
          <ellipse cx="66" cy="158" rx="11" ry="6.5" fill="#F09AAE" opacity="0.45" filter="url(#blur2)" />
          <ellipse cx="134" cy="158" rx="11" ry="6.5" fill="#F09AAE" opacity="0.45" filter="url(#blur2)" />

          {/* 눈 */}
          {closed ? (
            <g stroke="#3A2C29" strokeWidth="2.2" strokeLinecap="round" fill="none">
              <path d="M73 142 Q 80 148 87 142" />
              <path d="M113 142 Q 120 148 127 142" />
            </g>
          ) : (
            <g className={`eyes ${blink ? 'blink' : ''}`}>
              <circle cx="80" cy="141" r="7.6" fill="#2E2422" />
              <circle cx="82.8" cy="137.8" r="2.6" fill="#FFFFFF" />
              <circle cx="78" cy="144.4" r="1.1" fill="#FFFFFF" opacity="0.8" />
              <circle cx="120" cy="141" r="7.6" fill="#2E2422" />
              <circle cx="122.8" cy="137.8" r="2.6" fill="#FFFFFF" />
              <circle cx="118" cy="144.4" r="1.1" fill="#FFFFFF" opacity="0.8" />
            </g>
          )}

          {/* 부리 */}
          <ellipse ref={mouthRef} cx="100" cy="156" rx="5" ry="0" fill="#B86A7A" />
          <g ref={jawRef}>
            <path d="M94 152 Q 100 165 106 152 Q 100 156 94 152 Z" fill="#EBD3A9" stroke="#D3B98F" strokeWidth="0.6" />
          </g>
          <path
            d="M91 147 C 93 140, 107 140, 109 147 C 108 154, 103 159, 100 161 C 97 159, 92 154, 91 147 Z"
            fill="url(#gBeak)"
            stroke="#D9C29A"
            strokeWidth="0.8"
          />
          <ellipse cx="96.5" cy="145" rx="2.4" ry="1.2" fill="#FFFFFF" opacity="0.7" />

          {/* 발 */}
          <g fill="#EEC6B8" stroke="#D9A898" strokeWidth="0.6">
            <path d="M84 200 q -4 6 -1 8 q 3 -2 4 -4 q 1 3 4 3 q 1 -4 -3 -8 z" />
            <path d="M116 200 q 4 6 1 8 q -3 -2 -4 -4 q -1 3 -4 3 q -1 -4 3 -8 z" />
          </g>
        </g>
      </g>
      {mood === 'resting' && (
        <g className="zzz" fill="#A76D7E" fontFamily="'Noto Serif KR', serif" fontSize="12">
          <text x="140" y="104">z</text>
          <text x="150" y="92" fontSize="9">z</text>
        </g>
      )}
    </g>
  );
}

export function Parrot({ mood = 'idle', petals = 0, inNest = true, onTap, label, className = '' }: Props) {
  return (
    <svg
      viewBox="0 0 200 250"
      className={`character parrot-svg ${className}`}
      role={onTap ? 'button' : 'img'}
      tabIndex={onTap ? 0 : -1}
      aria-label={label ?? '분홍색 아기 앵무새'}
      onKeyDown={(e) => onTap && (e.key === 'Enter' || e.key === ' ') && onTap()}
    >
      <ellipse cx="100" cy="140" rx="96" ry="100" fill="url(#gGlow)" opacity="0.45" className="egg-glow" />
      {inNest && <NestBack />}
      <ParrotFigure mood={mood} onTap={onTap} />
      {inNest && <NestFront />}
      <RestingPetals count={petals} />
    </svg>
  );
}
