/**
 * 수채화 동화풍 공용 SVG — 필터·그라데이션, 바위·둥지·꽃, 꽃잎, 장식.
 * 장면 SVG는 모두 viewBox 0 0 320 280 좌표계를 공유합니다.
 */

export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="wc" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.42  0 0 0 0 0.46  0 0 0 -0.5 0.3" result="grainA" />
          <feComposite in="grainA" in2="d" operator="in" result="g2" />
          <feBlend in="d" in2="g2" mode="multiply" />
        </filter>
        <filter id="wcSoft" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="blur1"><feGaussianBlur stdDeviation="1" /></filter>
        <filter id="blur2"><feGaussianBlur stdDeviation="2" /></filter>
        <filter id="blur4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" /></filter>
        <filter id="blur10" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" /></filter>
        <filter id="lid" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" /></filter>

        <radialGradient id="gEgg" cx="0.4" cy="0.32" r="0.78">
          <stop offset="0" stopColor="#FFF8F2" />
          <stop offset="0.4" stopColor="#FBE2DD" />
          <stop offset="0.8" stopColor="#F2C5C6" />
          <stop offset="1" stopColor="#E3A7B1" />
        </radialGradient>
        <radialGradient id="gGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF0C8" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#F9DDB8" stopOpacity="0.45" />
          <stop offset="1" stopColor="#F7DCE2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gInner" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF3D2" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFF3D2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gLid" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FCE3D6" />
          <stop offset="0.75" stopColor="#FADCCD" />
          <stop offset="1" stopColor="#F8D6C7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gRock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D8CCBC" />
          <stop offset="1" stopColor="#B3A595" />
        </linearGradient>
        <linearGradient id="gNest" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A9875F" />
          <stop offset="1" stopColor="#7C5E44" />
        </linearGradient>
        <linearGradient id="gPetal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FDEBEC" />
          <stop offset="0.6" stopColor="#F6CDD3" />
          <stop offset="1" stopColor="#EFB5C0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* ───────── 결정적 난수 (매번 같은 둥지 모양) ───────── */

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function ellipseArc(cx: number, cy: number, rx: number, ry: number, t0: number, t1: number, wob: number, r: () => number): string {
  const steps = 5;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    const x = cx + Math.cos(t) * rx + (r() - 0.5) * wob;
    const y = cy + Math.sin(t) * ry + (r() - 0.5) * wob;
    d += i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

const TWIG_COLORS = ['#9C7A5A', '#B8936B', '#7A5C44', '#C9A57C', '#8C6B4F'];

function twigs(cx: number, cy: number, rx: number, ry: number, front: boolean, n: number, seed: number) {
  const r = rng(seed);
  const out: Array<{ d: string; c: string; w: number }> = [];
  for (let i = 0; i < n; i++) {
    const base = front ? r() * Math.PI : Math.PI + r() * Math.PI;
    const len = 0.5 + r() * 0.9;
    const k = 0.86 + r() * 0.28;
    const dy = (front ? r() * 14 : -r() * 4) - 2;
    out.push({
      d: ellipseArc(cx, cy + dy, rx * k, ry * k, base - len / 2, base + len / 2, 2.2, r),
      c: TWIG_COLORS[Math.floor(r() * TWIG_COLORS.length)],
      w: 1 + r() * 1.6,
    });
  }
  return out;
}

export function NestBack({ cx = 160, cy = 204, s = 1 }: { cx?: number; cy?: number; s?: number }) {
  const list = twigs(cx, cy, 70 * s, 18 * s, false, 26, 11);
  return (
    <g filter="url(#wcSoft)">
      <ellipse cx={cx} cy={cy + 2} rx={66 * s} ry={15 * s} fill="#6F5440" opacity="0.75" />
      {list.map((t, i) => (
        <path key={i} d={t.d} stroke={t.c} strokeWidth={t.w} fill="none" strokeLinecap="round" opacity="0.9" />
      ))}
    </g>
  );
}

export function NestFront({ cx = 160, cy = 204, s = 1, flowers = true }: { cx?: number; cy?: number; s?: number; flowers?: boolean }) {
  const list = twigs(cx, cy, 76 * s, 22 * s, true, 80, 23);
  return (
    <g>
      <g filter="url(#wcSoft)">
        <path
          d={`M${cx - 80 * s} ${cy - 2 * s} C ${cx - 76 * s} ${cy + 36 * s}, ${cx + 76 * s} ${cy + 36 * s}, ${cx + 80 * s} ${cy - 2 * s} C ${cx + 54 * s} ${cy + 14 * s}, ${cx - 54 * s} ${cy + 14 * s}, ${cx - 80 * s} ${cy - 2 * s} Z`}
          fill="url(#gNest)"
        />
        {list.map((t, i) => (
          <path key={i} d={t.d} stroke={t.c} strokeWidth={t.w} fill="none" strokeLinecap="round" opacity="0.92" />
        ))}
        {/* 둥지에 얹힌 이끼 */}
        <ellipse cx={cx - 52 * s} cy={cy + 8 * s} rx={16 * s} ry={6 * s} fill="#A9B98A" opacity="0.85" />
        <ellipse cx={cx + 48 * s} cy={cy + 12 * s} rx={18 * s} ry={6 * s} fill="#9DB07E" opacity="0.8" />
        <ellipse cx={cx + 4 * s} cy={cy + 22 * s} rx={14 * s} ry={4 * s} fill="#B5C39A" opacity="0.7" />
      </g>
      {flowers && (
        <>
          <Clover x={cx - 70 * s} y={cy - 8 * s} s={0.9 * s} />
          <Clover x={cx + 70 * s} y={cy - 12 * s} s={0.8 * s} r={30} />
          <Flower x={cx - 26 * s} y={cy + 20 * s} r={6 * s} />
          <Flower x={cx + 30 * s} y={cy + 22 * s} r={5 * s} tint="#F7DCE2" />
        </>
      )}
    </g>
  );
}

/** 이끼 덮인 바위 */
export function Ground() {
  const r = rng(7);
  const grass = Array.from({ length: 34 }).map(() => {
    const x = 34 + r() * 252;
    const h = 4 + r() * 8;
    const lean = (r() - 0.5) * 6;
    return `M${x.toFixed(1)} ${(216 + r() * 6).toFixed(1)} q ${(lean / 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${lean.toFixed(1)} ${(-h).toFixed(1)}`;
  });
  return (
    <g>
      <ellipse cx="160" cy="262" rx="150" ry="12" fill="#C9B8A6" opacity="0.35" filter="url(#blur4)" />
      <g filter="url(#wc)">
        <path d="M22 236 C 28 214, 70 206, 120 208 C 170 204, 240 204, 286 214 C 304 220, 306 246, 288 256 C 230 268, 90 268, 40 260 C 22 256, 18 246, 22 236 Z" fill="url(#gRock)" />
      </g>
      <path d="M60 244 q 30 6 70 2 M180 250 q 40 4 80 -4" stroke="#9C8E80" strokeWidth="1" fill="none" opacity="0.5" />
      {/* 이끼 */}
      <g filter="url(#blur1)">
        <path d="M26 228 C 40 210, 90 204, 140 210 C 190 204, 250 204, 284 214 C 290 224, 270 226, 240 224 C 190 230, 120 230, 80 228 C 50 232, 30 236, 26 228 Z" fill="#A6B784" opacity="0.92" />
        <ellipse cx="72" cy="232" rx="30" ry="6" fill="#B7C597" opacity="0.8" />
        <ellipse cx="236" cy="230" rx="34" ry="6" fill="#98AC79" opacity="0.7" />
      </g>
      <g stroke="#879D69" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.8">
        {grass.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <Flower x={52} y={226} r={5} />
      <Flower x={270} y={222} r={4.4} tint="#F7DCE2" />
      <Flower x={110} y={236} r={3.6} />
      <Flower x={214} y={238} r={4} />
      <Clover x={36} y={218} s={0.8} />
      <Clover x={292} y={214} s={0.7} r={-20} />
    </g>
  );
}

export function Flower({ x, y, r = 5, tint = '#FFFDF8' }: { x: number; y: number; r?: number; tint?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy={-r * 0.62} rx={r * 0.5} ry={r * 0.66} fill={tint} stroke="#EBC9CD" strokeWidth="0.4" transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.28} fill="#E8C77C" />
    </g>
  );
}

export function Clover({ x, y, s = 1, r = 0 }: { x: number; y: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0 q 1 8 -1 14" stroke="#8EA36F" strokeWidth="1" fill="none" />
      {[0, 120, 240].map((a) => (
        <path key={a} d="M0 0 C -6 -3, -6 -10, 0 -8 C 6 -10, 6 -3, 0 0 Z" fill="#A9BC86" transform={`rotate(${a})`} />
      ))}
    </g>
  );
}

export const PETAL_PATH = 'M0 -9 C 6 -6, 6.5 4, 0 9 C -6.5 4, -6 -6, 0 -9 Z';

const PETAL_SPOTS: Array<[number, number, number]> = [
  [70, 240, -30], [250, 242, 40], [96, 250, 10], [222, 252, -20], [40, 246, 70], [284, 240, -60],
  [130, 254, 30], [190, 256, -40], [24, 236, 20], [300, 230, -15], [160, 258, 85], [58, 256, -70], [270, 254, 60], [110, 244, 5],
];

/** 건넨 말 하나하나가 바위 위 꽃잎이 됩니다. */
export function RestingPetals({ count }: { count: number }) {
  const n = Math.min(count, PETAL_SPOTS.length);
  return (
    <g>
      {PETAL_SPOTS.slice(0, n).map(([x, y, r], i) => (
        <path
          key={i}
          className="resting-petal"
          d={PETAL_PATH}
          transform={`translate(${x} ${y}) rotate(${r}) scale(${0.7 + (i % 3) * 0.1})`}
          fill={i % 3 === 0 ? '#F7DCE2' : i % 3 === 1 ? '#EBB0BE' : '#F2C3CE'}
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
            <path d={PETAL_PATH} fill={i % 2 ? '#EBB0BE' : '#F7DCE2'} />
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
      fill="#FFF1C4"
    />
  );
}

/* ───────── 화면 가장자리의 수채화 꽃가지 ───────── */

function Blossom({ x, y, r, rot = 0, tone = 0 }: { x: number; y: number; r: number; rot?: number; tone?: number }) {
  const fill = ['#F6C9D2', '#F2B6C3', '#FADDE2'][tone % 3];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d={`M0 0 C ${-r * 0.55} ${-r * 0.4}, ${-r * 0.5} ${-r * 1.05}, 0 ${-r * 0.95} C ${r * 0.5} ${-r * 1.05}, ${r * 0.55} ${-r * 0.4}, 0 0 Z`} fill={fill} opacity="0.95" transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.22} fill="#D9727F" opacity="0.8" />
      {[20, 80, 140, 200, 260, 320].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={`M0 0 L0 ${-r * 0.48}`} stroke="#C9606F" strokeWidth="0.5" />
          <circle cy={-r * 0.5} r="0.8" fill="#E1B95E" />
        </g>
      ))}
    </g>
  );
}

function Leaf({ x, y, s, rot }: { x: number; y: number; s: number; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M0 0 C 6 -8, 20 -10, 30 0 C 20 10, 6 8, 0 0 Z" fill="#B3C291" opacity="0.9" />
      <path d="M0 0 L 28 0" stroke="#8FA36E" strokeWidth="0.7" />
    </g>
  );
}

export function CornerDecor() {
  return (
    <div className="corner-decor" aria-hidden="true">
      <svg className="corner tl" viewBox="0 0 200 170">
        <g filter="url(#wcSoft)">
          <path d="M-10 40 C 30 30, 60 36, 96 26 C 120 20, 150 10, 176 4" stroke="#8B6650" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M60 34 C 70 56, 72 74, 66 96" stroke="#8B6650" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M110 22 C 122 36, 126 52, 122 64" stroke="#8B6650" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <Leaf x={30} y={40} s={1.1} rot={70} />
          <Leaf x={86} y={30} s={1.2} rot={-20} />
          <Leaf x={66} y={80} s={1} rot={110} />
          <Leaf x={140} y={14} s={1} rot={10} />
          <Leaf x={122} y={58} s={0.9} rot={80} />
          <Leaf x={6} y={52} s={1.2} rot={120} />
        </g>
        <Blossom x={44} y={28} r={13} tone={0} />
        <Blossom x={72} y={52} r={11} rot={20} tone={1} />
        <Blossom x={104} y={16} r={12} rot={-10} tone={2} />
        <Blossom x={62} y={100} r={9} rot={40} tone={0} />
        <Blossom x={128} y={42} r={9} rot={15} tone={1} />
        <Blossom x={18} y={30} r={10} rot={-30} tone={2} />
      </svg>
      <svg className="corner bl" viewBox="0 0 120 160">
        <g filter="url(#wcSoft)">
          <path d="M20 170 C 24 130, 34 100, 54 60" stroke="#8FA36E" strokeWidth="1.6" fill="none" />
          <path d="M8 170 C 10 140, 8 120, 2 96" stroke="#8FA36E" strokeWidth="1.4" fill="none" />
          <Leaf x={30} y={120} s={1} rot={-50} />
          <Leaf x={20} y={150} s={1.1} rot={-150} />
          <Leaf x={6} y={130} s={0.9} rot={-110} />
          <Leaf x={40} y={92} s={0.8} rot={-30} />
        </g>
        <Blossom x={54} y={58} r={8} tone={1} />
        <Blossom x={40} y={84} r={6} rot={30} tone={0} />
        <Blossom x={2} y={94} r={7} rot={10} tone={2} />
        <Blossom x={60} y={140} r={11} rot={-10} tone={0} />
      </svg>
      <svg className="corner br" viewBox="0 0 120 160">
        <g filter="url(#wcSoft)">
          <path d="M100 170 C 96 130, 86 100, 66 60" stroke="#8FA36E" strokeWidth="1.6" fill="none" />
          <path d="M112 170 C 110 140, 112 120, 118 96" stroke="#8FA36E" strokeWidth="1.4" fill="none" />
          <Leaf x={90} y={120} s={1} rot={-130} />
          <Leaf x={100} y={150} s={1.1} rot={-30} />
          <Leaf x={114} y={130} s={0.9} rot={-70} />
          <Leaf x={80} y={92} s={0.8} rot={-150} />
        </g>
        <Blossom x={66} y={58} r={8} tone={2} />
        <Blossom x={80} y={84} r={6} rot={30} tone={0} />
        <Blossom x={60} y={138} r={11} rot={-10} tone={1} />
        <Blossom x={116} y={100} r={7} rot={10} tone={0} />
      </svg>
    </div>
  );
}

/** 금빛 곡선 장식 (제목 위) */
export function GoldFlourish() {
  return (
    <svg className="flourish" viewBox="0 0 200 60" aria-hidden="true">
      <path d="M60 30 C 100 6, 150 4, 186 22 C 196 28, 194 44, 182 52" stroke="#D7B77A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M118 12 C 112 4, 116 -2, 122 2 C 128 -2, 132 4, 126 12 Z" fill="#EBA9B7" transform="translate(-2 4)" />
    </svg>
  );
}

export function Laurel({ flip }: { flip?: boolean }) {
  return (
    <svg className="laurel" viewBox="0 0 30 50" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
      <path d="M24 48 C 12 40, 8 24, 14 4" stroke="#CDAA67" strokeWidth="1.2" fill="none" />
      {[8, 16, 24, 32, 40].map((y, i) => (
        <path key={y} d={`M${13 - i * 0.2} ${y} c -6 -2 -9 -6 -9 -10 c 5 1 8 5 9 10 z`} fill="#D9BD82" />
      ))}
    </svg>
  );
}
