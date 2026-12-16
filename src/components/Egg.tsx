import { useState } from 'react';
import { NestBack, NestFront, RestingPetals, Sparkle } from './Art';
import { sfx } from '../lib/audio';

export const EGG_PATH = 'M100 30 C 141 30 168 100 168 146 C 168 190 138 214 100 214 C 62 214 32 190 32 146 C 32 100 59 30 100 30 Z';
export const CRACK_PATH = 'M58 104 L70 112 L79 101 L90 114 L101 103 L112 116 L123 104 L133 113 L143 106';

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

interface Props {
  stage: number;
  petals?: number;
  listening?: boolean;
  glowing?: boolean;
  level?: number;
  interactive?: boolean;
  label?: string;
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
      viewBox="0 0 200 250"
      className={`character egg stage-${stage} ${listening ? 'is-listening' : ''} ${glowing ? 'is-glowing' : ''}`}
      role={interactive ? 'button' : 'img'}
      aria-label={label ?? `분홍빛 알. ${STAGE_TEXT[Math.min(stage, 7)]}`}
      tabIndex={interactive ? 0 : -1}
      onClick={tap}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && tap()}
    >
      {/* 온기 */}
      <ellipse
        className="egg-glow"
        cx="100"
        cy="130"
        rx="98"
        ry="104"
        fill="url(#gGlow)"
        style={{ opacity: (warm ? 0.55 + stage * 0.05 : 0.18) + (glowing ? 0.35 : 0) + level * 0.4 }}
      />
      <NestBack />
      <g key={wiggle} className={`egg-body ${wiggle ? 'tapped' : ''}`}>
        <g className="egg-rock">
          <g filter="url(#wc)">
            <path d={EGG_PATH} fill="url(#gEgg)" />
          </g>
          {/* 속에서 비치는 빛 */}
          {stage >= 3 && <ellipse className="egg-inner" cx="100" cy="128" rx="44" ry="56" fill="url(#gInner)" />}
          {/* 반점 */}
          <g opacity="0.45">
            <ellipse cx="128" cy="92" rx="3.2" ry="2.2" fill="#D58C9E" />
            <ellipse cx="62" cy="152" rx="2.6" ry="1.8" fill="#D58C9E" />
            <ellipse cx="136" cy="166" rx="4" ry="2.6" fill="#DCC18A" />
            <ellipse cx="84" cy="70" rx="2" ry="1.4" fill="#DCC18A" />
            <ellipse cx="116" cy="190" rx="2.4" ry="1.6" fill="#D58C9E" />
          </g>
          {/* 하이라이트 */}
          <ellipse cx="76" cy="82" rx="11" ry="24" transform="rotate(-22 76 82)" fill="#FFFFFF" opacity="0.55" filter="url(#blur2)" />
          {/* 균열 */}
          {stage >= 6 && (
            <g className="egg-crack">
              <path d={CRACK_PATH} stroke="#F6DFA8" strokeWidth="5" fill="none" filter="url(#blur2)" opacity="0.9" />
              <path d={CRACK_PATH} stroke="#8E5E66" strokeWidth="1.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          )}
          {/* 안에서 들리는 작은 소리 */}
          {stage >= 5 && (
            <g className="egg-tap-rings">
              <circle cx="104" cy="140" r="10" fill="none" stroke="#FFF6E4" strokeWidth="1.4" />
              <circle cx="104" cy="140" r="10" fill="none" stroke="#FFF6E4" strokeWidth="1.2" />
            </g>
          )}
        </g>
      </g>
      <NestFront />
      <RestingPetals count={petals} />
      {stage >= 3 && (
        <g>
          <Sparkle x={150} y={70} s={1} />
          <Sparkle x={46} y={110} s={0.7} delay={1.1} />
          <Sparkle x={160} y={150} s={0.55} delay={2.1} />
          {stage >= 5 && <Sparkle x={60} y={52} s={0.8} delay={0.6} />}
        </g>
      )}
    </svg>
  );
}
