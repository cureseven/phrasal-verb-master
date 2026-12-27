import { useId, type CSSProperties } from 'react';

// 跳ねる鏡餅（mochi-bounce の webp）の静止した姿と同じ形・色・位置。動きを付けられるように SVG で描く
const BODY_PATH = 'M10,44 C10,32 19,24 32,24 C45,24 54,32 54,44 C54,55 45,60 32,60 C19,60 10,55 10,44 Z';
const HEAD_PATH = 'M18,20 C18,12 24,6 32,6 C40,6 46,12 46,20 C46,27 40,31 32,31 C24,31 18,27 18,20 Z';
const FACE = '#7c2d12';

const MOCHI = [
  { name: 'pink', x: 26, fallX: -36, lean: 10, delay: 0, top: '#fbcfe8', bottom: '#f9759e', shade: '#9d174d', cheek: '#e11d48' },
  { name: 'orange', x: 90, fallX: -34, lean: -10, delay: 0.8, top: '#fed7aa', bottom: '#f59e0b', shade: '#9a3412', cheek: '#fb7185' },
];

// 寝ているときに浮かぶ z
const ZZZ = [
  { x: 78, y: 42, size: 9, delay: 0 },
  { x: 85, y: 31, size: 11, delay: 0.8 },
  { x: 93, y: 20, size: 13, delay: 1.6 },
];

/** running: ピンクは跳ね、オレンジはそのまま（移動は呼ぶ側で付ける） / returned: 戻ってきて、まばたき・見合い・潰れるを繰り返す / waiting: 体を揺らして待つ / apart・joining: 上の玉が落ちる・戻る / sleeping・waking: 寝ている・飛び起きる */
export type MochiPose = 'running' | 'returned' | 'waiting' | 'apart' | 'joining' | 'sleeping' | 'waking';

// 目線・まばたき・潰れる動きは6秒の繰り返し（globals.css の mochi-look-*・mochi-blink-*・mochi-squash-*）
const loop = (name: string) => `${name} 6s ease-in-out 0.8s infinite`;

const BODY_ANIMATION: Partial<Record<MochiPose, string>> = {
  waiting: 'mochi-sway 1.6s ease-in-out infinite',
  sleeping: 'mochi-breathe 3.2s ease-in-out infinite',
  waking: 'mochi-hop 0.7s ease-out',
};

interface Props {
  pose: MochiPose;
  className: string;
  /** 片方だけを描く（位置は2つ並んだときと同じ） */
  only?: 'pink' | 'orange';
  /** 一度きりの動き（joining・waking）が終わったとき */
  onDone?: () => void;
}

export function MochiFigure({ pose, className, only, onDone }: Props) {
  const id = useId();

  const headStyle = (fallX: number, lean: number): CSSProperties | undefined => {
    if (pose === 'apart' || pose === 'joining') {
      return {
        '--fall-x': `${fallX}px`,
        transformOrigin: '32px 18.5px',
        animation: `${pose === 'apart' ? 'mochi-fall 0.8s' : 'mochi-join 0.6s'} ease-in forwards`,
      } as CSSProperties;
    }
    // 寝ている間は、上の玉が少し傾いてずれる
    return pose === 'sleeping' ? { transform: `translateY(2px) rotate(${lean}deg)`, transformOrigin: '32px 28px' } : undefined;
  };

  return (
    <svg
      viewBox="0 0 156 80"
      aria-hidden="true"
      className={`overflow-visible ${className}`}
      onAnimationEnd={() => {
        if (pose === 'joining' || pose === 'waking') onDone?.();
      }}
    >
      <defs>
        {MOCHI.map((mochi) => (
          <linearGradient key={mochi.name} id={`${id}-${mochi.name}`} x1="20" y1="4" x2="44" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={mochi.top} />
            <stop offset="1" stopColor={mochi.bottom} />
          </linearGradient>
        ))}
      </defs>
      {MOCHI.filter((mochi) => !only || mochi.name === only).map((mochi) => {
        const fill = `url(#${id}-${mochi.name})`;
        const glances = pose === 'apart' || pose === 'returned';
        const blinks = glances || pose === 'waiting';
        const jumps = pose === 'running' && mochi.name === 'pink';
        // animation と animationDelay を混ぜると React が警告するので、遅れも1つにまとめる
        const animation = jumps
          ? 'mochi-hop 0.64s ease-in-out infinite'
          : pose === 'returned'
            ? loop(`mochi-squash-${mochi.name}`)
            : pose === 'waiting'
              ? `${BODY_ANIMATION.waiting} ${mochi.delay}s`
              : BODY_ANIMATION[pose];
        return (
          <g key={mochi.name} transform={`translate(${mochi.x} 20)`}>
            <g
              style={{
                transformOrigin: '32px 60px',
                animation,
              }}
            >
              <path d={BODY_PATH} fill={fill} />
              {/* 上の玉の影は、玉がないときは出さない */}
              <ellipse cx="32" cy="27" rx="15" ry="3.2" fill={mochi.shade} opacity={pose === 'apart' ? 0 : 0.18} />
              <ellipse cx="22" cy="34" rx="7" ry="4" fill="#fff" opacity="0.32" transform="rotate(-20 22 34)" />
              <g style={glances ? { animation: loop(`mochi-look-${mochi.name}`) } : undefined}>
                <ellipse cx="22" cy="46" rx="4" ry="2.4" fill={mochi.cheek} opacity="0.5" />
                <ellipse cx="42" cy="46" rx="4" ry="2.4" fill={mochi.cheek} opacity="0.5" />
                {pose === 'sleeping' ? (
                  <path d="M22,40 Q25,43 28,40 M36,40 Q39,43 42,40" stroke={FACE} strokeWidth="1.8" fill="none" strokeLinecap="round" />
                ) : (
                  <g style={blinks ? { transformOrigin: '32px 40px', animation: loop(`mochi-blink-${mochi.name}`) } : undefined}>
                    <circle cx="25" cy="40" r="2.4" fill={FACE} />
                    <circle cx="39" cy="40" r="2.4" fill={FACE} />
                  </g>
                )}
                {pose === 'apart' || pose === 'waking' ? (
                  <ellipse cx="32" cy="49.5" rx="2.6" ry="3" fill={FACE} />
                ) : pose === 'sleeping' ? (
                  <path d="M29.5,49 Q32,51 34.5,49" stroke={FACE} strokeWidth="1.8" fill="none" strokeLinecap="round" />
                ) : (
                  <path d="M27,48 Q32,52 37,48" stroke={FACE} strokeWidth="2" fill="none" strokeLinecap="round" />
                )}
              </g>
              <g style={headStyle(mochi.fallX, mochi.lean)}>
                <path d={HEAD_PATH} fill={fill} />
                <ellipse cx="26" cy="12" rx="6" ry="3.2" fill="#fff" opacity="0.45" transform="rotate(-20 26 12)" />
              </g>
            </g>
          </g>
        );
      })}
      {pose === 'sleeping' &&
        ZZZ.map((z) => (
          <text
            key={z.size}
            x={z.x}
            y={z.y}
            fontSize={z.size}
            fontWeight="700"
            fill="#a78bfa"
            opacity="0"
            style={{ animation: `mochi-zzz 2.4s ease-in-out ${z.delay}s infinite` }}
          >
            z
          </text>
        ))}
    </svg>
  );
}
