import { useEffect, useRef, useState } from 'react';
import { levelBus } from '../lib/audio';
import { Ground, NestBack, NestFront, RestingPetals, Sparkle } from './Art';
import { EGG_PATH } from './Egg';

export type Mood = 'idle' | 'listening' | 'speaking' | 'happy' | 'resting' | 'thanks';

export const BIRD_SRC = `${import.meta.env.BASE_URL}art/parrot.webp`;
/** 원본 그림의 크기와 눈 위치 (이미지 좌표) */
const IMG_W = 880;
const IMG_H = 1155;
const EYES = [
  { cx: 448, cy: 440, rx: 52, ry: 55, rot: 0 },
  { cx: 728, cy: 354, rx: 42, ry: 52, rot: -12 },
];

/**
 * 그림 위에 덮는 눈꺼풀. 깜빡임·잠든 눈·웃는 눈을 표현합니다.
 * kind: 'sleep' 아래로 감은 눈 / 'smile' 웃으며 감은 눈
 */
function Lids({ kind }: { kind: 'sleep' | 'smile' }) {
  return (
    <g className="lids">
      {EYES.map((e, i) => (
        <g key={i} transform={`rotate(${e.rot} ${e.cx} ${e.cy})`}>
          <ellipse cx={e.cx} cy={e.cy} rx={e.rx + 12} ry={e.ry + 12} fill="url(#gLid)" filter="url(#lid)" />
          <ellipse cx={e.cx} cy={e.cy} rx={e.rx + 4} ry={e.ry + 4} fill="#FBE0D2" />
          {kind === 'sleep' ? (
            <path
              d={`M${e.cx - e.rx * 0.95} ${e.cy - 2} Q ${e.cx} ${e.cy + e.ry * 0.7} ${e.cx + e.rx * 0.95} ${e.cy - 2}`}
              stroke="#5B3F35"
              strokeWidth="9"
              fill="none"
              strokeLinecap="round"
            />
          ) : (
            <path
              d={`M${e.cx - e.rx * 0.9} ${e.cy + 10} Q ${e.cx} ${e.cy - e.ry * 0.75} ${e.cx + e.rx * 0.9} ${e.cy + 10}`}
              stroke="#5B3F35"
              strokeWidth="9"
              fill="none"
              strokeLinecap="round"
            />
          )}
        </g>
      ))}
    </g>
  );
}

interface BirdProps {
  mood?: Mood;
  /** 장면 좌표에서의 위치·크기 */
  x: number;
  y: number;
  width: number;
  eyesClosed?: boolean;
  onTap?: () => void;
}

/** 수채화 앵무새 그림 + 감정 표현 */
export function BirdImage({ mood = 'idle', x, y, width, eyesClosed, onTap }: BirdProps) {
  const talkRef = useRef<SVGGElement>(null);
  const [blink, setBlink] = useState(false);
  const scale = width / IMG_W;

  // 말하는 동안 실제 음량에 맞춰 몸을 통통 움직입니다.
  useEffect(() => {
    if (mood !== 'speaking') {
      talkRef.current?.setAttribute('transform', '');
      return;
    }
    let smooth = 0;
    return levelBus.subscribe((v) => {
      smooth = smooth * 0.6 + v * 0.4;
      const sx = 1 + smooth * 0.025;
      const sy = 1 - smooth * 0.04;
      const rot = smooth * 2.5;
      talkRef.current?.setAttribute(
        'transform',
        `translate(${IMG_W / 2} ${IMG_H}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-IMG_W / 2} ${-IMG_H})`
      );
    });
  }, [mood]);

  // 가끔 눈을 깜빡여요
  useEffect(() => {
    if (mood === 'resting' || mood === 'thanks' || eyesClosed) return;
    let t: number;
    const schedule = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 150);
        schedule();
      }, 3000 + Math.random() * 3500);
    };
    schedule();
    return () => clearTimeout(t);
  }, [mood, eyesClosed]);

  const lid = mood === 'resting' || eyesClosed ? 'sleep' : mood === 'thanks' || mood === 'happy' ? 'smile' : blink ? 'sleep' : null;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={`bird mood-${mood}`} onClick={onTap}>
        <g className="bird-tilt">
          <g className="bird-breath">
            <g ref={talkRef}>
              <ellipse cx={IMG_W * 0.5} cy={IMG_H - 10} rx={IMG_W * 0.34} ry="34" fill="#7C6656" opacity="0.18" filter="url(#lid)" />
              <image href={BIRD_SRC} width={IMG_W} height={IMG_H} preserveAspectRatio="xMidYMid meet" />
              {lid && <Lids kind={lid} />}
            </g>
          </g>
        </g>
        {/* 감정 표시 */}
        {mood === 'listening' && (
          <text className="mark mark-q" x={IMG_W * 0.92} y={IMG_H * 0.12} fontSize="200" fill="#D9B46A" fontFamily="'Noto Serif KR', serif">
            ?
          </text>
        )}
        {(mood === 'speaking' || mood === 'happy') && (
          <g className="mark mark-lines" stroke="#E0BD72" strokeWidth="18" strokeLinecap="round">
            <path d={`M${IMG_W * 0.98} ${IMG_H * 0.3} l 90 -40`} />
            <path d={`M${IMG_W * 1.0} ${IMG_H * 0.38} l 110 0`} />
            <path d={`M${IMG_W * 0.98} ${IMG_H * 0.46} l 90 40`} />
            {mood === 'happy' && (
              <>
                <path d={`M${IMG_W * 0.1} ${IMG_H * 0.2} l -80 -50`} />
                <path d={`M${IMG_W * 0.04} ${IMG_H * 0.3} l -100 -10`} />
              </>
            )}
          </g>
        )}
        {mood === 'resting' && (
          <g className="mark mark-z" fill="#B48A6A" fontFamily="'Noto Serif KR', serif" fontWeight="600">
            <text x={IMG_W * 0.86} y={IMG_H * 0.12} fontSize="150">z</text>
            <text x={IMG_W * 0.98} y={IMG_H * 0.02} fontSize="110">z</text>
          </g>
        )}
        {mood === 'thanks' && (
          <path
            className="mark mark-heart"
            transform={`translate(${IMG_W * 0.86} ${IMG_H * 0.02}) scale(9)`}
            d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"
            fill="#EE9AA8"
          />
        )}
      </g>
    </g>
  );
}

interface Props {
  mood?: Mood;
  petals?: number;
  onTap?: () => void;
  label?: string;
  className?: string;
  /** 둥지 옆에 앉아 있는 장면(홈) / 둥지 없이 가운데(작은 화면) */
  layout?: 'home' | 'center';
}

export function Parrot({ mood = 'idle', petals = 0, onTap, label, className = '', layout = 'home' }: Props) {
  return (
    <svg
      viewBox="0 0 320 280"
      className={`character scene parrot-scene ${className}`}
      role={onTap ? 'button' : 'img'}
      tabIndex={onTap ? 0 : -1}
      aria-label={label ?? '분홍색 아기 앵무새'}
      onKeyDown={(e) => onTap && (e.key === 'Enter' || e.key === ' ') && onTap()}
    >
      <ellipse cx="150" cy="130" rx="140" ry="120" fill="url(#gGlow)" opacity="0.5" className="egg-glow" />
      <Ground />
      {layout === 'home' ? (
        <>
          {/* 깨진 알껍데기가 남은 둥지 */}
          <NestBack cx={242} cy={208} s={0.62} />
          <g transform="translate(206 150) scale(0.36) rotate(-10 100 150)">
            <g clipPath="url(#shellClip)">
              <g filter="url(#wc)">
                <path d={EGG_PATH} fill="url(#gEgg)" />
              </g>
            </g>
            <path d="M34 126 L50 132 L70 118 L90 134 L110 116 L130 132 L150 114 L170 130 L166 120" fill="none" stroke="#D8A2AC" strokeWidth="2" />
            <ellipse cx="100" cy="130" rx="62" ry="9" fill="#E3B0B7" opacity="0.55" />
          </g>
          <g transform="translate(276 186) scale(0.2) rotate(70 100 100)">
            <g clipPath="url(#shellTopClip)">
              <g filter="url(#wc)">
                <path d={EGG_PATH} fill="url(#gEgg)" />
              </g>
            </g>
          </g>
          <NestFront cx={242} cy={208} s={0.62} flowers={false} />
          <BirdImage mood={mood} x={42} y={34} width={150} onTap={onTap} />
        </>
      ) : (
        <BirdImage mood={mood} x={92} y={30} width={140} onTap={onTap} />
      )}
      <RestingPetals count={petals} />
      {mood === 'happy' && (
        <g>
          <Sparkle x={210} y={60} s={1} />
          <Sparkle x={40} y={80} s={0.8} delay={0.4} />
        </g>
      )}
      <defs>
        <clipPath id="shellClip">
          <polygon points="0,250 200,250 200,120 170,128 150,112 130,130 110,114 90,132 70,116 50,130 30,118 0,124" />
        </clipPath>
        <clipPath id="shellTopClip">
          <polygon points="0,0 200,0 200,100 170,108 150,92 130,110 110,94 90,112 70,96 50,110 30,98 0,104" />
        </clipPath>
      </defs>
    </svg>
  );
}
