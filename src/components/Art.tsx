/**
 * 수채화 동화풍 공용 SVG 정의 · 둥지 · 꽃잎.
 * 캐릭터 SVG들은 모두 viewBox 0 0 200 250 좌표계를 공유합니다.
 */

export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="wc" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.42  0 0 0 0 0.46  0 0 0 -0.55 0.36" result="grainA" />
          <feComposite in="grainA" in2="d" operator="in" result="g2" />
          <feBlend in="d" in2="g2" mode="multiply" />
        </filter>
        <filter id="wcSoft" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="blur2"><feGaussianBlur stdDeviation="2" /></filter>
        <filter id="blur4"><feGaussianBlur stdDeviation="4" /></filter>
        <filter id="blur10" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" /></filter>

        <radialGradient id="gEgg" cx="0.38" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#FFF5F2" />
          <stop offset="0.38" stopColor="#F8D7DE" />
          <stop offset="0.78" stopColor="#ECB1C0" />
          <stop offset="1" stopColor="#D995A8" />
        </radialGradient>
        <radialGradient id="gGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#F6DFA8" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#F3CFC0" stopOpacity="0.35" />
          <stop offset="1" stopColor="#F7DCE2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gInner" cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor="#FFF3D6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFF3D6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gBody" cx="0.42" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#FDEBEE" />
          <stop offset="0.42" stopColor="#F4C3CF" />
          <stop offset="0.8" stopColor="#E9A7B7" />
          <stop offset="1" stopColor="#D88FA2" />
        </radialGradient>
        <radialGradient id="gBelly" cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#FFF6F1" stopOpacity="0.95" />
          <stop offset="1" stopColor="#F7DCE2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gWing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EDB0BF" />
          <stop offset="1" stopColor="#D68CA0" />
        </linearGradient>
        <linearGradient id="gBeak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4E0" />
          <stop offset="1" stopColor="#EFD9B4" />
        </linearGradient>
        <linearGradient id="gNest" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A88B6E" />
          <stop offset="1" stopColor="#7D6352" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const NEST_STRANDS_BACK = [
  'M30 204 C 60 186, 140 186, 170 204',
  'M36 200 C 70 190, 130 188, 166 202',
  'M28 208 C 70 194, 132 192, 172 208',
];

const NEST_STRANDS_FRONT = [
  'M24 206 C 50 240, 150 240, 176 206',
  'M28 214 C 60 244, 142 244, 172 214',
  'M34 222 C 70 248, 132 248, 166 222',
  'M22 210 C 70 226, 132 228, 178 210',
  'M30 218 C 80 232, 124 234, 170 216',
  'M40 230 C 80 242, 122 242, 160 230',
  'M26 212 Q 60 200, 96 222',
  'M104 224 Q 140 202, 176 212',
];

export function NestBack() {
  return (
    <g filter="url(#wcSoft)">
      <ellipse cx="100" cy="206" rx="74" ry="16" fill="#8E735E" opacity="0.55" />
      {NEST_STRANDS_BACK.map((d, i) => (
        <path key={i} d={d} stroke={i % 2 ? '#B59B7C' : '#9C7F66'} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      ))}
    </g>
  );
}

export function NestFront() {
  return (
    <g filter="url(#wcSoft)">
      <path d="M22 206 C 30 246, 170 246, 178 206 C 150 222, 50 222, 22 206 Z" fill="url(#gNest)" opacity="0.92" />
      {NEST_STRANDS_FRONT.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke={['#C2A684', '#9F8268', '#B89D7E', '#8C715D'][i % 4]}
          strokeWidth={i % 3 === 0 ? 2.6 : 1.8}
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />
      ))}
      {/* 이끼 */}
      <ellipse cx="44" cy="214" rx="12" ry="5" fill="#B9C8B1" opacity="0.8" />
      <ellipse cx="152" cy="218" rx="14" ry="5" fill="#A9BAA0" opacity="0.75" />
      <ellipse cx="98" cy="236" rx="10" ry="3.5" fill="#B9C8B1" opacity="0.6" />
      {/* 작은 잎 */}
      <path d="M168 206 q 16 -10 22 -2 q -10 10 -22 2 z" fill="#B9C8B1" />
      <path d="M170 206 q 10 -4 18 -3" stroke="#90A487" strokeWidth="0.8" fill="none" />
      <path d="M30 208 q -14 -12 -22 -4 q 8 12 22 4 z" fill="#A9BAA0" />
    </g>
  );
}

export const PETAL_PATH = 'M0 -9 C 6 -6, 6.5 4, 0 9 C -6.5 4, -6 -6, 0 -9 Z';

const PETAL_SPOTS: Array<[number, number, number]> = [
  [36, 226, -30],
  [164, 230, 40],
  [58, 240, 10],
  [142, 242, -20],
  [18, 236, 70],
  [184, 238, -60],
  [80, 246, 30],
  [120, 247, -40],
  [10, 222, 20],
  [192, 222, -15],
  [100, 249, 85],
  [48, 248, -70],
  [154, 249, 60],
  [28, 246, 5],
];

/** 건넨 말 하나하나가 둥지 주변의 꽃잎이 됩니다. */
export function RestingPetals({ count }: { count: number }) {
  const n = Math.min(count, PETAL_SPOTS.length);
  return (
    <g>
      {PETAL_SPOTS.slice(0, n).map(([x, y, r], i) => (
        <path
          key={i}
          className="resting-petal"
          d={PETAL_PATH}
          transform={`translate(${x} ${y}) rotate(${r}) scale(${0.75 + (i % 3) * 0.12})`}
          fill={i % 3 === 0 ? '#F7DCE2' : i % 3 === 1 ? '#E9A7B7' : '#F2C3CE'}
          opacity="0.9"
          style={{ animationDelay: `${i * 60}ms` }}
        />
      ))}
    </g>
  );
}

/** 화면 전체에 내려오는 꽃잎 */
export function FallingPetals({ count = 16 }: { count?: number }) {
  return (
    <div className="falling-petals" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => {
        const left = (i * 61) % 100;
        const delay = (i % 8) * 0.28;
        const dur = 3.6 + (i % 5) * 0.5;
        const size = 12 + (i % 4) * 4;
        return (
          <svg
            key={i}
            className="falling-petal"
            viewBox="-10 -10 20 20"
            style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s`, animationDuration: `${dur}s` }}
          >
            <path d={PETAL_PATH} fill={i % 2 ? '#E9A7B7' : '#F7DCE2'} />
          </svg>
        );
      })}
    </div>
  );
}

/** 배경에 떠다니는 따뜻한 빛 */
export function LightMotes() {
  return (
    <div className="motes" aria-hidden="true">
      {Array.from({ length: 10 }).map((_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37 + 8) % 100}%`,
            top: `${(i * 53 + 12) % 80}%`,
            animationDelay: `${i * 0.9}s`,
            width: 4 + (i % 3) * 3,
            height: 4 + (i % 3) * 3,
          }}
        />
      ))}
    </div>
  );
}

export function Sparkle({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <path
      className="sparkle"
      style={{ animationDelay: `${delay}s` }}
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -6 C 0.8 -1.2, 1.2 -0.8, 6 0 C 1.2 0.8, 0.8 1.2, 0 6 C -0.8 1.2, -1.2 0.8, -6 0 C -1.2 -0.8, -0.8 -1.2, 0 -6 Z"
      fill="#FFF3D0"
    />
  );
}
