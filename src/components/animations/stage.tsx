/**
 * 动画舞台的公共视觉零件：背景、玻璃器皿、液面、火焰、闪光。
 * 目标是对齐三个独立实验页的观感——玻璃有透光和高光、液体有界面和折射、
 * 点火有瞬时闪光、粒子有重力，而不是平涂色块。
 */
import type { ReactNode } from "react";

export const TABLE_Y = 270;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const smooth = (from: number, to: number, v: number) => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

const hexToRgb = (color: string): [number, number, number] => {
  const rgb = color.match(/^rgba?\(([^)]+)\)$/i);
  if (rgb) {
    const [r, g, b] = rgb[1].split(",").map((v) => parseInt(v.trim(), 10));
    return [r, g, b];
  }
  const h = color.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const mixColor = (a: string, b: string, t: number): string => {
  const k = clamp01(t);
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const to = (x: number, y: number) => Math.round(x + (y - x) * k);
  return `rgb(${to(r1, r2)}, ${to(g1, g2)}, ${to(b1, b2)})`;
};

export const lighten = (color: string, t: number) => mixColor(color, "#ffffff", t);
export const darken = (color: string, t: number) => mixColor(color, "#04070f", t);

export const chromaOf = (color: string): number => {
  const [r, g, b] = hexToRgb(color);
  return Math.max(r, g, b) - Math.min(r, g, b);
};

/** 试管/烧杯的通用玻璃外形 */
export const tubePath = (x: number, top: number, w: number, bottom: number, r = w / 2) =>
  `M${x} ${top} V${bottom - r} A${r} ${r} 0 0 0 ${x + w} ${bottom - r} V${top} Z`;

export const beakerPath = (x: number, top: number, w: number, bottom: number, r = 26) =>
  `M${x} ${top} V${bottom - r} A${r} ${r} 0 0 0 ${x + r} ${bottom} H${x + w - r} A${r} ${r} 0 0 0 ${x + w} ${bottom - r} V${top} Z`;

interface DefsProps {
  id: string;
  /** 需要液体渐变时的主色 */
  liquid?: string;
}

/** 每个场景一份：背景光、桌面阴影、玻璃、闪光、柔光滤镜 */
export function StageDefs({ id, liquid }: DefsProps) {
  // 溶液越“没颜色”，画出来的透明度越高：这样无色溶液是清水，不是白色乳液
  const chroma = liquid ? chromaOf(liquid) : 255;
  const k = Math.min(1, Math.max(0.26, chroma / 90));
  return (
    <defs>
      <radialGradient id={`bg-${id}`} cx="50%" cy="42%" r="72%">
        <stop offset="0%" stopColor="#1b2a4e" />
        <stop offset="55%" stopColor="#101a30" />
        <stop offset="100%" stopColor="#070b16" />
      </radialGradient>
      <radialGradient id={`shadow-${id}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`glass-${id}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.1" />
        <stop offset="22%" stopColor="#ffffff" stopOpacity="0.028" />
        <stop offset="72%" stopColor="#9fc4ea" stopOpacity="0.035" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.09" />
      </linearGradient>
      <linearGradient id={`vglass-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#cfe6ff" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#7fa3cc" stopOpacity="0.03" />
      </linearGradient>
      <radialGradient id={`burst-${id}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="32%" stopColor="#eaf4ff" stopOpacity="0.5" />
        <stop offset="68%" stopColor="#cfe6ff" stopOpacity="0.16" />
        <stop offset="100%" stopColor="#cfe6ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`metal-${id}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#7d879c" />
        <stop offset="32%" stopColor="#eef3fb" />
        <stop offset="62%" stopColor="#c3cbd9" />
        <stop offset="100%" stopColor="#8791a6" />
      </linearGradient>
      {liquid && (
        <linearGradient id={`liq-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={lighten(liquid, 0.18)} stopOpacity={0.9 * k} />
          <stop offset="46%" stopColor={liquid} stopOpacity={0.92 * k} />
          <stop offset="100%" stopColor={darken(liquid, 0.32)} stopOpacity={0.96 * k} />
        </linearGradient>
      )}
      <filter id={`blur-${id}`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <filter id={`soft-${id}`} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="2.2" />
      </filter>
    </defs>
  );
}

/** 背景 + 桌面 + 器皿投影 */
export function StageBackdrop({ id }: { id: string }) {
  return (
    <g>
      <rect x="0" y="0" width="480" height="300" fill={`url(#bg-${id})`} />
      <ellipse cx="240" cy={TABLE_Y + 2} rx="180" ry="13" fill={`url(#shadow-${id})`} />
      <line x1="10" y1={TABLE_Y} x2="470" y2={TABLE_Y} stroke="#31456b" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
    </g>
  );
}

interface VesselProps {
  id: string;
  d: string;
  /** 顶部开口的椭圆（试管口 / 烧杯口） */
  rim?: { cx: number; cy: number; rx: number; ry: number };
  /** 竖向高光的位置 */
  shine?: { x: number; y1: number; y2: number };
  children?: ReactNode;
  clipId?: string;
}

/** 玻璃器皿外壳：透光填充 + 内壁高光 + 描边 + 杯口 */
export function Vessel({ id, d, rim, shine, children, clipId }: VesselProps) {
  return (
    <g>
      <path d={d} fill={`url(#glass-${id})`} />
      {children ? <g clipPath={clipId ? `url(#${clipId})` : undefined}>{children}</g> : null}
      <path d={d} fill={`url(#vglass-${id})`} opacity="0.4" />
      <path d={d} fill="none" stroke="#7fa3cc" strokeOpacity="0.55" strokeWidth="2" strokeLinejoin="round" />
      {shine && (
        <line
          x1={shine.x}
          y1={shine.y1}
          x2={shine.x}
          y2={shine.y2}
          stroke="#ffffff"
          strokeOpacity="0.22"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {rim && <ellipse cx={rim.cx} cy={rim.cy} rx={rim.rx} ry={rim.ry} fill="#0a1224" fillOpacity="0.35" stroke="#7fa3cc" strokeOpacity="0.55" strokeWidth="2" />}
    </g>
  );
}

interface LiquidProps {
  id: string;
  x: number;
  w: number;
  level: number;
  bottom: number;
}

/** 液面：渐变主体 + 明亮的界面线 + 弯月面 */
export function Liquid({ id, x, w, level, bottom }: LiquidProps) {
  return (
    <g>
      <rect x={x} y={level} width={w} height={Math.max(0, bottom - level)} fill={`url(#liq-${id})`} />
      <rect x={x} y={level} width={w} height="1.6" fill="#ffffff" opacity="0.35" />
      <ellipse cx={x + w / 2} cy={level} rx={w / 2 - 0.5} ry="3.2" fill="#ffffff" opacity="0.1" />
      <rect x={x + 2} y={level + 4} width={w * 0.16} height={Math.max(0, bottom - level - 10)} fill="#ffffff" opacity="0.07" />
    </g>
  );
}

interface FlameProps {
  id: string;
  cx: number;
  baseY: number;
  scale: number;
  outer: string;
  core: string;
  glow: string;
  p: number;
  opacity: number;
  /** 火焰形状：宽焰（燃烧匙）或细焰（灯焰） */
  slim?: boolean;
}

/** 多层火焰：外发光 + 主体渐变 + 内芯 + 火舌抖动 */
export function Flame({ id, cx, baseY, scale, outer, core, glow, p, opacity, slim }: FlameProps) {
  const wob = Math.sin(p * 46) * 0.06 + Math.sin(p * 73) * 0.03;
  const gid = `fl-${id}`;
  const h = slim ? 34 : 44;
  const wd = slim ? 13 : 20;
  return (
    <g opacity={opacity}>
      <defs>
        <radialGradient id={`fg-${id}`} cx="50%" cy="62%" r="60%">
          <stop offset="0%" stopColor={core} />
          <stop offset="55%" stopColor={outer} />
          <stop offset="100%" stopColor={outer} stopOpacity="0.75" />
        </radialGradient>
        <radialGradient id={`fa-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={glow} stopOpacity="0.4" />
          <stop offset="48%" stopColor={glow} stopOpacity="0.12" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={baseY - h * 0.45 * scale} r={46 * scale} fill={`url(#fa-${id})`} />
      <g
        style={{
          transformOrigin: `${cx}px ${baseY}px`,
          transform: `scale(${scale * (1 + wob)}, ${scale * (1 - wob)})`,
        }}
      >
        <path
          d={`M${cx} ${baseY - h} C${cx + wd} ${baseY - h * 0.55} ${cx + wd * 0.95} ${baseY - h * 0.18} ${cx + wd * 0.75} ${baseY - 4} A${wd * 0.78} ${wd * 0.5} 0 0 1 ${cx - wd * 0.75} ${baseY - 4} C${cx - wd * 0.95} ${baseY - h * 0.18} ${cx - wd} ${baseY - h * 0.55} ${cx} ${baseY - h} Z`}
          fill={`url(#${gid})`}
        />
        <path
          d={`M${cx} ${baseY - h * 0.55} C${cx + wd * 0.42} ${baseY - h * 0.3} ${cx + wd * 0.4} ${baseY - h * 0.1} ${cx + wd * 0.3} ${baseY - 5} A${wd * 0.34} ${wd * 0.28} 0 0 1 ${cx - wd * 0.3} ${baseY - 5} C${cx - wd * 0.4} ${baseY - h * 0.1} ${cx - wd * 0.42} ${baseY - h * 0.3} ${cx} ${baseY - h * 0.55} Z`}
          fill={core}
          opacity="0.9"
        />
      </g>
    </g>
  );
}

/** 点火瞬间的整屏柔光 */
export function Flash({ id, amount, cy = 150 }: { id: string; amount: number; cy?: number }) {
  if (amount <= 0.001) return null;
  return (
    <ellipse cx="240" cy={cy} rx="240" ry="180" fill={`url(#burst-${id})`} opacity={amount} style={{ mixBlendMode: "screen" }} />
  );
}

interface GasFlowProps {
  /** 气流的路径：沿导管走，箭头会贴着管路转向 */
  d: string;
  /** 0~1：气流出现的程度，通常由进度 p 推出来 */
  active?: number;
  /** 一个箭头走完全程的秒数，越小越快 */
  dur?: number;
  /** 同时有几个箭头在管道里 */
  count?: number;
  color?: string;
  size?: number;
  /** 底衬流动虚线的浓度 */
  trail?: number;
  /** 供虚线相位使用，传入进度 p 即可让虚线也跟着走 */
  p?: number;
}

/**
 * 沿任意路径流动的气体：一层持续流动的虚线 + 沿路径运动的箭头。
 * 箭头用 SVG 的 animateMotion 贴着路径走并自动转向，弯管也不会错位。
 */
export function GasFlow({
  d,
  active = 1,
  dur = 2.2,
  count = 3,
  color = "#dcf2ff",
  size = 1,
  trail = 0.55,
  p = 0,
}: GasFlowProps) {
  if (active <= 0.01) return null;
  const dashOffset = -((p * 900) % 16);
  return (
    <g opacity={active} pointerEvents="none">
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeOpacity={0.42 * trail}
        strokeWidth={3.4 * size}
        strokeLinecap="round"
        strokeDasharray="5 11"
        strokeDashoffset={dashOffset}
      />
      {Array.from({ length: count }, (_, i) => (
        <polygon
          key={`ar${i}`}
          points={`${-4.6 * size},${-3.8 * size} ${4.8 * size},0 ${-4.6 * size},${3.8 * size}`}
          fill={color}
          opacity="0.95"
        >
          <animateMotion
            path={d}
            dur={`${dur}s`}
            begin={`${-(i * dur) / count}s`}
            repeatCount="indefinite"
            rotate="auto"
          />
        </polygon>
      ))}
    </g>
  );
}

interface DropperProps {
  /** 滴管尖端落点（不含下探位移） */
  x: number;
  y: number;
  /** 下探位移，正值向下：0 在高处，1 到位 */
  travel?: number;
  /** 胶头压缩 0~1，模拟挤压 */
  squeeze?: number;
  color: string;
  /** 倾斜（度），空间不够时让它斜着进画面 */
  tilt?: number;
  scale?: number;
  opacity?: number;
}

/** 胶头滴管：胶头 + 玻璃管身 + 管内试剂 + 尖嘴，靠 travel / squeeze 做出下探和挤压 */
export function Dropper({ x, y, travel = 0, squeeze = 0, color, tilt = 0, scale = 1, opacity = 1 }: DropperProps) {
  const bodyH = 52;
  return (
    <g
      transform={`translate(${x} ${y + travel}) rotate(${tilt}) scale(${scale})`}
      opacity={opacity}
      pointerEvents="none"
    >
      <path
        d={`M-4.4 0 L-6 -11 V${-bodyH} H6 V-11 L4.4 0 Z`}
        fill="#cfe0f3"
        fillOpacity="0.14"
        stroke="#93b8d8"
        strokeOpacity="0.85"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="-4" y={-bodyH + 11} width="8" height={bodyH - 24} fill={color} opacity="0.9" />
      <rect x="-3.4" y={-bodyH + 11} width="2.2" height={bodyH - 24} fill="#ffffff" opacity="0.28" />
      <ellipse
        cx="0"
        cy={-bodyH - 7}
        rx={9 + 1.6 * squeeze}
        ry={12.5 - 4.2 * squeeze}
        fill="#3d4f6d"
        stroke="#6d88b4"
        strokeOpacity="0.85"
        strokeWidth="1.4"
      />
      <ellipse cx="-2.8" cy={-bodyH - 11} rx="2.3" ry="3.4" fill="#ffffff" opacity="0.16" />
      <rect x="-4.6" y={-bodyH - 2} width="9.2" height="3" rx="1.4" fill="#5b6b84" opacity="0.8" />
    </g>
  );
}

interface DripsProps {
  x: number;
  fromY: number;
  toY: number;
  p: number;
  color: string;
  count?: number;
  /** 每秒下落几滴 */
  speed?: number;
  active?: number;
  /** 落点涟漪 */
  splash?: boolean;
}

/** 从尖端下落的液滴 + 落点涟漪 */
export function Drips({ x, fromY, toY, p, color, count = 3, speed = 2.4, active = 1, splash = true }: DripsProps) {
  if (active <= 0.01) return null;
  return (
    <g opacity={active} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => {
        const k = (p * speed + i / count) % 1;
        return (
          <ellipse
            key={`dr${i}`}
            cx={x + Math.sin((p * 6 + i) * 2) * 0.7}
            cy={fromY + (toY - fromY) * (k * k * 0.6 + k * 0.4)}
            rx={2.1}
            ry={2.9}
            fill={color}
            opacity={0.9 * (1 - k * 0.15)}
          />
        );
      })}
      {splash &&
        Array.from({ length: 2 }, (_, i) => {
          const k = (p * speed + i / 2) % 1;
          return (
            <ellipse
              key={`sp${i}`}
              cx={x}
              cy={toY}
              rx={2 + k * 9}
              ry={0.8 + k * 2.4}
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.4 * (1 - k)}
              strokeWidth="1"
            />
          );
        })}
    </g>
  );
}

/** 开口朝上的器皿口冒出的气体：向上的小箭头 + 淡出 */
export function GasPlume({
  x,
  y,
  p,
  active = 1,
  count = 6,
  color = "#e8f6ff",
  spread = 26,
  rise = 40,
}: {
  x: number;
  y: number;
  p: number;
  active?: number;
  count?: number;
  color?: string;
  spread?: number;
  rise?: number;
}) {
  if (active <= 0.01) return null;
  return (
    <g opacity={active} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => {
        const k = (p * 1.5 + i / count) % 1;
        const px = x + ((i * 11) % spread) - spread / 2 + Math.sin((p + i) * 3) * 2;
        return (
          <polygon
            key={`gp${i}`}
            points="0,-4.4 3.6,2.4 -3.6,2.4"
            fill={color}
            opacity={0.85 * (1 - k)}
            transform={`translate(${px} ${y - k * rise})`}
          />
        );
      })}
    </g>
  );
}

/** 酒精灯（玻璃灯体 + 灯芯 + 火焰） */
export function Lamp({
  id,
  cx,
  topY,
  lit,
  wide,
  flameScale = 0.8,
}: {
  id: string;
  cx: number;
  topY: number;
  lit: number;
  wide?: boolean;
  flameScale?: number;
}) {
  const w = wide ? 54 : 44;
  return (
    <g>
      <rect x={cx - w / 2} y={topY + 12} width={w} height={30} rx="9" fill="#26344f" stroke="#6d88b4" strokeOpacity="0.7" strokeWidth="1.6" />
      <rect x={cx - w / 2 + 3} y={topY + 18} width={w - 6} height="18" rx="6" fill="#7fb6e8" opacity="0.35" />
      <rect x={cx - w / 2 + 5} y={topY + 19} width={w - 10} height="5" rx="2.5" fill="#cfe6ff" opacity="0.3" />
      <rect x={cx - 8} y={topY + 4} width="16" height="12" rx="3" fill="#4d5f80" />
      <rect x={cx - 3} y={topY} width="6" height="6" rx="2" fill="#8a6a45" />
      {lit > 0 && (
        <Flame
          id={`${id}-lamp`}
          cx={cx}
          baseY={topY + 2}
          scale={flameScale}
          outer="#ffb84d"
          core="#fff6d8"
          glow="#ff9f43"
          p={lit}
          opacity={lit}
          slim
        />
      )}
    </g>
  );
}