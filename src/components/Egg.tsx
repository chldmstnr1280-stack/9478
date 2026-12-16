import { useState } from 'react';
import { Ground, NestBack, NestFront, RestingPetals, Sparkle } from './Art';
import { sfx } from '../lib/audio';

/** 알 모양 — 200×250 좌표계. 장면에서는 EGG_TRANSFORM으로 배치합니다. */
export const EGG_PATH = 'M100 30 C 141 30 168 100 168 146 C 168 190 138 214 100 214 C 62 214 32 190 32 146 C 32 100 59 30 100 30 Z';
export const CRACK_PATH = 'M58 104 L70 112 L79 101 L90 114 L101 103 L112 116 L123 104 L133 113 L143 106';
export const EGG_TRANSFORM = 'translate(92 70) scale(0.68)';

export const STAGE_TEXT: Record<number, string> = {
  0: '작은 분홍빛 알이 둥지에서 기다리고 있어요',
  1: '작은 분홍빛 알이 당신의 말을 들었어요',
  2: '알에서 은은한 온기가 느껴져요',
  3: '알 표면에 작은 빛이 생겼어요',
  4: '알이 아주 조금씩 움직여요',
  5: '알 속에서 작은 소리가 들려요',
  6: '알 표면에 작은 균열이 생겼어요',
  7: '아기 앵무새가 나오려 해요',
};

const SPECKS: Array<[number, number, number]> = [
  [128, 84, 2.4], [62, 150, 2], [138, 166, 2.8], [84, 66, 1.6], [116, 192, 2], [72, 112, 1.4], [150, 128, 1.8], [96, 140, 1.2], [110, 52, 1.4], [56, 180, 1.6],
];

interface Props {
  stage: number;
  petals?: number;
  listening?: boolean;
  glowing?: boolean;
  level?: number;
  interactive?: boolean;
  label?: string;
}

export function EggBody({ stage }: { stage: number }) {
  return (
    <>
      <g filter="url(#wc)">
        <path d={EGG_PATH} fill="url(#gEgg)" />
      </g>
      {stage >= 2 && <ellipse className="egg-inner" cx="100" cy="132" rx="46" ry="58" fill="url(#gInner)" style={{ opacity: 0.35 + stage * 0.08 }} />}
      <g>
        {SPECKS.map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.7} fill={i % 3 === 0 ? '#DCC18A' : '#E2A3AF'} opacity="0.5" />
        ))}
      </g>
      <ellipse cx="74" cy="84" rx="12" ry="26" transform="rotate(-22 74 84)" fill="#FFFFFF" opacity="0.6" filter="url(#blur2)" />
      {stage >= 6 && (
        <g className="egg-crack">
          <path d={CRACK_PATH} stroke="#FFE3A0" strokeWidth="6" fill="none" filter="url(#blur2)" />
          <path d={CRACK_PATH} stroke="#B07A55" strokeWidth="1.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M101 103 L98 92 L103 84" stroke="#B07A55" strokeWidth="1.1" fill="none" />
          <path d="M123 104 L128 96" stroke="#B07A55" strokeWidth="1" fill="none" />
        </g>
      )}
    </>
  );
}

export function Egg({ stage, petals = 0, listening, glowing, level = 0, interactive = true, label }: Props) {
  const [wiggle, setWiggle] = useState(0);
  const warm = stage >= 2;

  const tap = () => {
    if (!interactive) return;
    setWiggle((w) => w + 1);
    if (stage >= 5) sfx.knock();
  };

  return (
    <svg
      viewBox="0 0 320 280"
      className={`character scene egg stage-${stage} ${listening ? 'is-listening' : ''} ${glowing ? 'is-glowing' : ''}`}
      role={interactive ? 'button' : 'img'}
      aria-label={label ?? `분홍빛 알. ${STAGE_TEXT[Math.min(stage, 7)]}`}
      tabIndex={interactive ? 0 : -1}
      onClick={tap}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && tap()}
    >
      <ellipse
        className="egg-glow"
        cx="160"
        cy="140"
        rx="120"
        ry="110"
        fill="url(#gGlow)"
        style={{ opacity: (warm ? 0.5 + stage * 0.06 : 0.3) + (glowing ? 0.3 : 0) + level * 0.4 }}
      />
      <Ground />
      <NestBack />
      <g key={wiggle} className={`egg-body ${wiggle ? 'tapped' : ''}`}>
        <g className="egg-rock">
          <g transform={EGG_TRANSFORM}>
            <EggBody stage={stage} />
            {stage >= 5 && (
              <g className="egg-tap-rings">
                <circle cx="104" cy="140" r="10" fill="none" stroke="#FFF6E4" strokeWidth="1.6" />
                <circle cx="104" cy="140" r="10" fill="none" stroke="#FFF6E4" strokeWidth="1.4" />
              </g>
            )}
          </g>
        </g>
      </g>
      <NestFront />
      <RestingPetals count={petals} />
      {/* 움직임 표시 */}
      {stage >= 4 && (
        <g className="motion-marks" stroke="#C9A97A" strokeWidth="1.4" fill="none" strokeLinecap="round">
          <path d="M104 108 q -6 10 0 20" />
          <path d="M96 112 q -4 7 0 14" />
          <path d="M216 108 q 6 10 0 20" />
          <path d="M224 112 q 4 7 0 14" />
        </g>
      )}
      {stage >= 3 && (
        <g>
          <Sparkle x={214} y={80} s={1} />
          <Sparkle x={104} y={92} s={0.7} delay={1.1} />
          <Sparkle x={226} y={150} s={0.55} delay={2.1} />
          <Sparkle x={160} y={60} s={0.6} delay={0.4} />
          {stage >= 5 && <Sparkle x={120} y={56} s={0.8} delay={0.6} />}
        </g>
      )}
    </svg>
  );
}
