import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { ChemicalReaction } from "@/data/reactions";
import {
  buildPlan,
  type CatalysisPlan,
  type CombustionPlan,
  type ElectrolysisPlan,
  type GasJarPlan,
  type GasInPlan,
  type MetalAcidPlan,
  type MetalSaltPlan,
  type MixPlan,
  type OrganicPlan,
  type PolymerPlan,
  type ReactionPlan,
  type ReagentPlan,
  type SilverMirrorPlan,
  type ReductionPlan,
  type ThermalPlan,
} from "@/data/animation/plan";
import {
  Dropper,
  Drips,
  Flame,
  Flash,
  GasFlow,
  GasPlume,
  Lamp,
  Liquid,
  StageBackdrop,
  StageDefs,
  Vessel,
  beakerPath,
  clamp01,
  lighten,
  mixColor,
  smooth,
  tubePath,
} from "./stage";

interface Props {
  reaction: ChemicalReaction;
  className?: string;
}

/**
 * 反应演示动画：480×300 的 SVG 舞台 + 八个场景。
 * 全部画面由进度 p（0~1）驱动，只有一个 rAF 循环；玻璃、液面、火焰等
 * 质感由 ./stage 的零件统一提供，避免各场景风格漂移。
 */
export default function ReactionAnimation({ reaction, className }: Props) {
  const plan = useMemo(() => buildPlan(reaction), [reaction]);
  const [p, setP] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    setP(0);
    setPlaying(true);
    setRunId((n) => n + 1);
  }, [plan.reactionId]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / plan.duration);
      setP(k);
      if (k < 1) raf = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, plan.duration, runId]);

  const stepText = useMemo(() => {
    let text = plan.steps[0]?.text ?? "";
    for (const s of plan.steps) if (p >= s.at) text = s.text;
    return text;
  }, [plan, p]);

  const replay = () => {
    setP(0);
    setPlaying(true);
    setRunId((n) => n + 1);
  };

  return (
    <div className={className}>
      <div className="overflow-hidden rounded-xl border border-darkroom-700 bg-darkroom-950">
        <div className="flex items-center gap-2 border-b border-darkroom-800 px-3 py-2 text-[11px] text-darkroom-400">
          <span className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-300">动画演示</span>
          <span className="truncate">{plan.caption}</span>
          <span className="ml-auto shrink-0 tabular-nums">{Math.round(p * 100)}%</span>
        </div>

        <svg viewBox="0 0 480 300" className="block w-full" role="img" aria-label={plan.caption}>
          <Scene plan={plan} p={p} />
        </svg>

        <div className="flex items-start gap-3 border-t border-darkroom-800 px-3 py-2.5">
          <p className="min-h-[2.5rem] flex-1 text-xs leading-relaxed text-darkroom-200">{stepText}</p>
          <button
            type="button"
            onClick={replay}
            className="flex shrink-0 items-center gap-1 rounded-md border border-darkroom-600 px-2 py-1 text-[11px] text-darkroom-300 transition hover:border-teal-400 hover:text-teal-300"
          >
            <RotateCcw className="h-3 w-3" />
            {playing ? "重播" : "再看"}
          </button>
        </div>
        <div className="h-0.5 w-full bg-darkroom-800">
          <div className="h-full bg-teal-400" style={{ width: `${p * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

function Scene({ plan, p }: { plan: ReactionPlan; p: number }) {
  switch (plan.kind) {
    case "combustion":
      return <CombustionStage plan={plan} p={p} />;
    case "gasJar":
      return <GasJarStage plan={plan} p={p} />;
    case "electrolysis":
      return <ElectrolysisStage plan={plan} p={p} />;
    case "catalysis":
      return <CatalysisStage plan={plan} p={p} />;
    case "thermal":
      return <ThermalStage plan={plan} p={p} />;
    case "metalAcid":
      return <MetalAcidStage plan={plan} p={p} />;
    case "metalSalt":
      return <MetalSaltStage plan={plan} p={p} />;
    case "oxideReduction":
      return <ReductionStage plan={plan} p={p} />;
    case "gasIntoSolution":
      return <GasInStage plan={plan} p={p} />;
    case "solutionMix":
      return <MixStage plan={plan} p={p} />;
    case "silverMirror":
      return <SilverMirrorStage plan={plan} p={p} />;
    case "reagent":
      return <ReagentStage plan={plan} p={p} />;
    case "organic":
      return <OrganicStage plan={plan} p={p} />;
    case "polymer":
      return <PolymerStage plan={plan} p={p} />;
  }
}

const darkenTint = (color: string) => mixColor(color, "#0a1224", 0.35);

/* ------------------------------ 燃烧 ------------------------------ */

const JAR = "M188 86 V98 H152 V240 Q152 266 178 266 H302 Q328 266 328 240 V98 H292 V86 Z";

function CombustionStage({ plan, p }: { plan: CombustionPlan; p: number }) {
  const id = plan.reactionId;
  const flameOn = plan.ignite === "flame" ? smooth(0.04, 0.13, p) : 0;
  const gone = 1 - smooth(0.82, 0.95, p);
  const flame = flameOn * gone;
  const heat = smooth(0.5, 0.95, p);
  const flash = plan.ignite === "flame" ? smooth(0.04, 0.1, p) * (1 - smooth(0.12, 0.3, p)) * (plan.intensity / 3) : 0;
  const coldOn = plan.coldGlow ? smooth(0.05, 0.3, p) * gone : 0;
  const remain = 1 - smooth(0.35, 0.9, p);
  const isSpoon = plan.holder.includes("燃烧匙");
  const onPlate = plan.holder.includes("表面皿");
  const jet = plan.jet;
  const tipY = 142 + 46 * remain;
  const burnY = isSpoon || onPlate ? 150 : tipY;
  const fx = 242.5;
  const mediumGone = smooth(0.42, 0.96, p) * plan.mediumFade;
  const smokeColor = plan.smokeColor ?? "#ffffff";
  const surfaceFilm = plan.surfaceOnly ? smooth(0.25, 0.9, p) : 0;

  return (
    <g>
      <StageDefs id={id} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={JAR} />
        </clipPath>
      </defs>

      <Vessel
        id={id}
        d={JAR}
        clipId={`clip-${id}`}
        rim={{ cx: 240, cy: 86, rx: 52, ry: 8 }}
        shine={{ x: 166, y1: 116, y2: 226 }}
      >
        {/* 瓶内的气体介质：氯气黄绿、溴蒸气红棕，反应后颜色变浅 */}
        {plan.mediumColor && (
          <g opacity={0.16 * (1 - 0.72 * mediumGone)}>
            <rect x="152" y="92" width="176" height="174" fill={lighten(plan.mediumColor, 0.3)} />
            <ellipse cx="222" cy="150" rx="56" ry="34" fill={lighten(plan.mediumColor, 0.15)} opacity="0.45" filter={`url(#blur-${id})`} />
            <ellipse cx="268" cy="212" rx="46" ry="28" fill={lighten(plan.mediumColor, 0.45)} opacity="0.4" filter={`url(#blur-${id})`} />
          </g>
        )}

        {/* 剧烈燃烧：火焰照亮整个瓶内 */}
        {plan.intensity >= 2 && flameOn > 0 && (
          <ellipse cx={fx} cy={burnY - 20} rx={92} ry={78} fill={plan.glow} opacity={0.16 * flame} filter={`url(#blur-${id})`} />
        )}

        {/* 常温化学发光：无明火，固体周围一团冷色辉光与亮核 */}
        {plan.coldGlow && coldOn > 0 && (
          <g>
            <ellipse cx={fx} cy={burnY - 6} rx={58} ry={46} fill={plan.glow} opacity={0.38 * coldOn} filter={`url(#blur-${id})`} />
            <ellipse cx={fx} cy={burnY - 6} rx={22} ry={15} fill={plan.core} opacity={0.6 * coldOn} filter={`url(#blur-${id})`} />
            <ellipse cx={fx} cy={burnY - 8} rx={9} ry={6} fill={plan.core} opacity={0.95 * coldOn} />
          </g>
        )}

        {plan.water && (
          <g>
            <rect x="152" y="238" width="176" height="28" fill="#2f7fb5" opacity="0.3" />
            <rect x="152" y="238" width="176" height="1.5" fill="#9ad2ff" opacity="0.5" />
          </g>
        )}

        {/* 产物落到底部（烟类物质同时另有烟柱） */}
        {plan.product && !plan.surfaceOnly && (
          <g opacity={heat}>
            <ellipse cx="240" cy="263" rx={40 + 10 * heat} ry="6" fill={plan.product.color} opacity="0.45" />
            <path
              d={`M${240 - (26 + 6 * heat)} 263 Q240 ${243 - 5 * heat} ${240 + (26 + 6 * heat)} 263 Z`}
              fill={plan.product.color}
            />
            <path d={`M${240 - (16 + 4 * heat)} 263 Q240 ${249 - 4 * heat} ${240 + (16 + 4 * heat)} 263 Z`} fill="#ffffff" opacity="0.25" />
            {Array.from({ length: 9 }, (_, i) => (
              <circle key={`a${i}`} cx={214 + ((i * 13) % 52)} cy={262 - (i % 3) * 2} r={1.2 + (i % 2) * 0.8} fill={plan.product!.color} opacity="0.7" />
            ))}
          </g>
        )}

        {/* 第二种固体产物：镁在 CO₂ 中燃烧析出的黑色碳粒裹在白色 MgO 里 */}
        {plan.product2 && (
          <g opacity={heat}>
            {Array.from({ length: 11 }, (_, i) => (
              <circle
                key={`p2${i}`}
                cx={216 + ((i * 19) % 48)}
                cy={259 - (i % 4) * 2.4}
                r={1.3 + (i % 3) * 0.7}
                fill={plan.product2!.color}
                opacity="0.85"
              />
            ))}
          </g>
        )}

        {/* 烟：固体微粒，颜色随产物（NaCl 白烟、FeCl₃ 棕黄色烟） */}
        {plan.smoke && (
          <g clipPath={`url(#clip-${id})`} opacity={flameOn > 0 ? flameOn : 0.45}>
            <g filter={`url(#blur-${id})`}>
              {Array.from({ length: 10 }, (_, i) => {
                const k = (p * 0.9 + i / 10) % 1;
                return (
                  <circle
                    key={`smb${i}`}
                    cx={fx + Math.sin(i * 1.9 + p * 5) * (14 + k * 40)}
                    cy={burnY - 22 - k * 76}
                    r={14 + k * 26}
                    fill={smokeColor}
                    opacity={0.5 * (1 - k * 0.8)}
                  />
                );
              })}
            </g>
            {Array.from({ length: 14 }, (_, i) => {
              const k = (p * 1.3 + i / 14) % 1;
              return (
                <circle
                  key={`sm${i}`}
                  cx={fx + Math.sin(i * 2.3 + p * 6) * (10 + k * 34)}
                  cy={burnY - 12 - k * 80}
                  r={4 + k * 9}
                  fill={lighten(smokeColor, 0.18)}
                  opacity={0.5 * (1 - k * 0.7)}
                />
              );
            })}
          </g>
        )}

        {/* 白雾：酸雾类，贴着瓶口向外扩 */}
        {plan.mist && (
          <g filter={`url(#blur-${id})`} opacity={smooth(0.14, 0.5, p)}>
            {Array.from({ length: 9 }, (_, i) => {
              const k = (p * 0.9 + i / 9) % 1;
              return (
                <circle
                  key={`mi${i}`}
                  cx={fx + Math.sin(i * 2.3 + p * 4) * (14 + k * 30)}
                  cy={burnY - 18 - k * 58}
                  r={10 + k * 18}
                  fill="#ffffff"
                  opacity={0.34 * (1 - k)}
                />
              );
            })}
          </g>
        )}

        {plan.droplets &&
          Array.from({ length: 7 }, (_, i) => {
            const on = smooth(0.5 + i * 0.02, 0.64 + i * 0.02, p);
            return (
              <ellipse
                key={`d${i}`}
                cx={170 + (i % 4) * 46}
                cy={112 + Math.floor(i / 4) * 16}
                rx="2.8"
                ry="4"
                fill="#dcefff"
                opacity={on * 0.9}
              />
            );
          })}
      </Vessel>

      {/* 瓶口内侧的玻璃反光 */}
      <path d="M186 100 Q240 112 294 100" fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="3" />

      {jet ? (
        /* 导管送气：氢气在氯气中安静燃烧 */
        <g>
          <path d="M242.5 12 V140" stroke="#8fa8c8" strokeWidth="5" strokeLinecap="round" />
          <path d="M240 16 V138" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M242.5 146 L239 138 H246 Z" fill="#dcefff" opacity={0.45 + 0.3 * Math.sin(p * 40)} />
        </g>
      ) : isSpoon || onPlate ? null : (
        <g>
          <line x1="302" y1="40" x2="247" y2="140" stroke="#8f9cba" strokeWidth="5" strokeLinecap="round" />
          <line x1="320" y1="52" x2="252" y2="136" stroke="#5f6f8d" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <ellipse cx="243" cy="146" rx="17" ry="6" fill="#4b5b74" />
          <ellipse cx="243" cy="143.5" rx="17" ry="5" fill="#65758f" />
        </g>
      )}

      {/* 燃料本体 */}
      {jet ? null : isSpoon ? (
        <g>
          <ellipse cx="243" cy="150" rx="17" ry="6" fill="#4b5b74" />
          <ellipse cx="243" cy="148" rx="16" ry="5" fill="#65758f" />
          {remain > 0.02 && (
            <>
              <ellipse cx="243" cy="145" rx={11 * (0.55 + 0.45 * remain)} ry={3.4 * (0.6 + 0.4 * remain)} fill={plan.fuelColor} />
              <ellipse cx="239" cy="143.6" rx="3" ry="1.4" fill="#ffffff" opacity="0.25" />
            </>
          )}
        </g>
      ) : onPlate ? (
        /* 常温放置的银器：表面 progressively 变黑 */
        <g>
          <ellipse cx="243" cy="152" rx="26" ry="5" fill="#3d4b63" opacity="0.7" />
          <rect x="215" y="140" width="56" height="11" rx="5.5" fill={plan.fuelColor} />
          <rect x="215" y="140" width="56" height="4" rx="2" fill="#ffffff" opacity="0.3" />
          <rect x="215" y="140" width="56" height="11" rx="5.5" fill={plan.product?.color ?? "#1b1f26"} opacity={0.75 * surfaceFilm} />
        </g>
      ) : (
        <g>
          <rect x="239.5" y="142" width="6" height={Math.max(3, 46 * remain)} rx="3" fill={`url(#metal-${id})`} />
          <rect x="239.5" y="142" width="2" height={Math.max(3, 46 * remain)} fill="#ffffff" opacity="0.35" />
          {remain > 0.03 && <ellipse cx="242.5" cy={tipY} rx="4.5" ry="2.2" fill={plan.fuelColor} opacity="0.9" />}
          {/* 只有表层变化（铜片变黑）时，产物以氧化膜的形态盖在金属表面 */}
          {plan.surfaceOnly && plan.product && (
            <rect
              x="239.5"
              y="142"
              width="6"
              height={Math.max(3, 46 * remain)}
              rx="3"
              fill={plan.product.color}
              opacity={0.72 * surfaceFilm}
            />
          )}
        </g>
      )}

      {plan.ignite === "flame" ? (
        /木炭|碳粉|焦炭/.test(plan.fuelLabel) ? (
          /* 木炭在氧气中燃烧：不产生火苗，而是炭块本身白热发白光 */
          <g opacity={flame}>
            <ellipse cx={fx} cy={burnY - 2} rx={16} ry={11} fill={plan.core} opacity={0.55} filter={`url(#blur-${id})`} />
            <ellipse cx={fx} cy={burnY - 2} rx={8.5 * (0.7 + 0.3 * remain)} ry={6.5 * (0.7 + 0.3 * remain)} fill={plan.core} opacity={0.95} />
            <ellipse cx={fx - 2} cy={burnY - 4} rx="3.4" ry="2.4" fill="#ffffff" opacity="0.9" />
          </g>
        ) : (
        <Flame
          id={id}
          cx={fx}
          baseY={burnY}
          scale={
            (isSpoon
              ? plan.flameScale * 0.95
              : jet
                ? Math.max(1.25, plan.flameScale * 1.9)
                : plan.flameScale * (0.78 + 0.16 * remain)) * 1.75
          }
          slim={jet}
          outer={plan.flame}
          core={plan.core}
          glow={plan.glow}
          p={p}
          opacity={flame}
        />
        )
      ) : plan.ignite === "heat" ? (
        <g opacity={smooth(0.1, 0.3, p) * gone}>
          {[0, 1, 2].map((i) => (
            <path
              key={`hh${i}`}
              d={`M${fx - 16 + i * 8} ${burnY + 26} q6 -10 0 -20 q-6 -10 0 -20`}
              fill="none"
              stroke="#ffb37a"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity={0.32}
            />
          ))}
        </g>
      ) : null}

      {/* 火花：水平初速 + 重力下坠 */}
      {plan.sparks &&
        Array.from({ length: 26 }, (_, i) => {
          const k = (p * 3.4 + i / 26) % 1;
          const ang = i * 2.399;
          const vx = Math.cos(ang) * (26 + (i % 5) * 9);
          const vy = Math.sin(ang) * 18 - 30;
          return (
            <circle
              key={`s${i}`}
              cx={fx + vx * k}
              cy={burnY + 4 + vy * k + 130 * k * k}
              r={2.4 * (1 - k) + 0.6}
              fill="#ffe6b8"
              opacity={flame * (1 - k)}
            />
          );
        })}

      <Flash id={id} amount={flash} cy={150} />

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        集气瓶 · {plan.fuelLabel}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        {plan.holder}
      </text>
      {plan.mediumLabel && (
        <text x="462" y="26" fill={plan.mediumColor ?? "#8ea0bb"} fontSize="11" textAnchor="end">
          瓶内：{plan.mediumLabel}
        </text>
      )}
      {plan.product && (
        <text
          x="462"
          y="292"
          fill={plan.product.textColor ?? plan.product.color}
          fontSize="11"
          textAnchor="end"
          opacity={0.5 + 0.5 * heat}
        >
          {plan.product.label}
        </text>
      )}
    </g>
  );
}

/* --------------------------- 集气瓶气体反应 --------------------------- */

function GasJarStage({ plan, p }: { plan: GasJarPlan; p: number }) {
  const id = plan.reactionId;
  const t = smooth(0.3, 0.92, p);
  const mistOn = smooth(0.25, 0.6, p);
  const condOn = plan.condensate ? smooth(0.45, 0.9, p) : 0;
  const sparkOn = plan.mode === "spark" ? smooth(0.22, 0.4, p) * (1 - smooth(0.8, 0.95, p)) : 0;
  const heatOn = plan.mode === "heat" ? smooth(0.12, 0.3, p) : 0;
  const catalystOn = plan.mode === "catalyst" ? smooth(0.2, 0.45, p) : 0;

  let gasColor = plan.colorBefore ?? plan.colorAfter ?? "#0e1626";
  let gasAlpha = 0;
  if (plan.colorBefore && plan.colorAfter) {
    gasColor = mixColor(plan.colorBefore, plan.colorAfter, t);
    gasAlpha = 0.55;
  } else if (plan.colorBefore) {
    gasColor = plan.colorBefore;
    gasAlpha = 0.55 * (1 - 0.92 * t);
  } else if (plan.colorAfter) {
    gasColor = plan.colorAfter;
    gasAlpha = 0.55 * t;
  }

  return (
    <g>
      <StageDefs id={id} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={JAR} />
        </clipPath>
      </defs>

      {plan.mode === "heat" && <Lamp id={id} cx={240} topY={262} lit={heatOn} flameScale={0.66} />}

      <Vessel
        id={id}
        d={JAR}
        clipId={`clip-${id}`}
        rim={{ cx: 240, cy: 86, rx: 52, ry: 8 }}
        shine={{ x: 166, y1: 116, y2: 226 }}
      >
        {/* 瓶内气体 */}
        <g opacity={gasAlpha}>
          <rect x="152" y="92" width="176" height="174" fill={gasColor} />
          <ellipse cx="214" cy="146" rx="54" ry="34" fill={lighten(gasColor, 0.1)} opacity="0.4" filter={`url(#blur-${id})`} />
          <ellipse cx="272" cy="208" rx="46" ry="28" fill={darkenTint(gasColor)} opacity="0.4" filter={`url(#blur-${id})`} />
        </g>

        {/* 催化剂：一段装铁触媒的玻璃管，气体从中通过 */}
        {plan.mode === "catalyst" && (
          <g opacity={catalystOn}>
            <rect x="160" y="176" width="160" height="26" rx="13" fill="#cfe0f3" fillOpacity="0.12" stroke="#93b8d8" strokeOpacity="0.6" strokeWidth="1.4" />
            {Array.from({ length: 14 }, (_, i) => (
              <circle key={`cg${i}`} cx={200 + ((i * 17) % 80)} cy={183 + (i % 3) * 6} r={2.2} fill="#39404d" opacity="0.9" />
            ))}
            <text x="240" y="170" fill="#8ea0bb" fontSize="9" textAnchor="middle">
              {plan.catalystLabel}
            </text>
            <GasFlow d="M162 189 H318" p={p} active={catalystOn} dur={2.2} count={3} size={0.8} color="#dbe9ff" />
          </g>
        )}

        {/* 放电：两电极间的火花 */}
        {plan.mode === "spark" && (
          <g opacity={sparkOn}>
            <line x1="196" y1="92" x2="196" y2="178" stroke="#8f9cba" strokeWidth="4" strokeLinecap="round" />
            <line x1="284" y1="92" x2="284" y2="178" stroke="#8f9cba" strokeWidth="4" strokeLinecap="round" />
            <polyline
              points={`200,178 ${212 + Math.sin(p * 30) * 4},170 ${222},182 ${232 - Math.sin(p * 26) * 4},172 ${244},180 ${254},171 ${266},181 ${278},178`}
              fill="none"
              stroke="#dff0ff"
              strokeWidth="2.2"
              strokeLinejoin="round"
              opacity={0.9}
            />
            <circle cx="240" cy="176" r="12" fill="#dcefff" opacity="0.4" filter={`url(#blur-${id})`} />
          </g>
        )}

        {/* 白雾 / 红棕色气体在瓶内扩散 */}
        {plan.mist === "white" && (
          <g filter={`url(#blur-${id})`} opacity={mistOn}>
            {Array.from({ length: 12 }, (_, i) => {
              const k = (p * 1.1 + i / 12) % 1;
              return (
                <circle
                  key={`m${i}`}
                  cx={214 + Math.sin(i * 1.7 + p * 3) * (14 + k * 30)}
                  cy={214 - k * 110}
                  r={10 + k * 17}
                  fill="#ffffff"
                  opacity={0.42 * (1 - k * 0.55)}
                />
              );
            })}
          </g>
        )}

        {plan.mist === "brown" && (
          <g filter={`url(#blur-${id})`} opacity={mistOn}>
            {Array.from({ length: 7 }, (_, i) => {
              const k = (p * 1.1 + i / 7) % 1;
              return (
                <circle
                  key={`mb${i}`}
                  cx={214 + Math.sin(i * 1.5 + p * 3) * (16 + k * 24)}
                  cy={206 - k * 96}
                  r={10 + k * 14}
                  fill="#a8432a"
                  opacity={0.32 * (1 - k * 0.6)}
                />
              );
            })}
          </g>
        )}

        {/* 冷却凝出的液滴 / 晶体 */}
        {plan.condensate && (
          <g opacity={condOn}>
            {Array.from({ length: 6 }, (_, i) => (
              <ellipse
                key={`cd${i}`}
                cx={206 + (i % 3) * 30}
                cy={104 + Math.floor(i / 3) * 18}
                rx={2.2}
                ry={3.2 + (i % 2)}
                fill={plan.condensate ?? "#cfe6ff"}
                opacity="0.9"
              />
            ))}
          </g>
        )}

        {/* 瓶底/瓶壁析出的固体（硫、炭黑） */}
        {plan.deposit && (() => {
          const dep = plan.deposit!;
          return (
          <g opacity={smooth(0.45, 0.9, p)}>
            {/* 瓶底沉积 */}
            <ellipse cx="240" cy="252" rx="52" ry="7" fill={dep.color} opacity="0.9" />
            <ellipse cx="240" cy="249" rx="46" ry="6" fill="#ffffff" opacity="0.12" />
            {/* 瓶壁附着薄层 */}
            <rect x="154" y="150" width="6" height="102" fill={dep.color} opacity="0.35" />
            <rect x="320" y="150" width="6" height="102" fill={dep.color} opacity="0.35" />
            {/* 贴壁细颗粒 */}
            {Array.from({ length: 12 }, (_, i) => (
              <circle
                key={`dp${i}`}
                cx={162 + ((i * 19) % 156)}
                cy={232 + ((i * 13) % 20)}
                r={1.6 + (i % 3) * 0.7}
                fill={dep.color}
                opacity="0.85"
              />
            ))}
          </g>
          );
        })()}

        {/* 反应后留在瓶底的液体（PCl₃ 无色液体等），渐入 */}
        {plan.liquidResidue && (
          <g opacity={smooth(0.45, 0.85, p)}>
            <ellipse cx="240" cy="253.5" rx="47" ry="11" fill={mixColor(plan.liquidResidue.color, "#04070f", 0.32)} opacity="0.9" />
            <ellipse cx="240" cy="251.5" rx="44" ry="8.5" fill={plan.liquidResidue.color} stroke={mixColor(plan.liquidResidue.color, "#04070f", 0.55)} strokeWidth="1" opacity="0.9" />
            <ellipse cx="240" cy="249.5" rx="39" ry="3.2" fill="#ffffff" opacity="0.2" />
            <ellipse cx="232" cy="248.5" rx="14" ry="1.8" fill="#ffffff" opacity="0.28" />
          </g>
        )}

        {/* 反应前瓶底液体样品（PCl₃ 无色液体），随分解逐渐减少 */}
        {plan.initialLiquid && (() => {
          const liq = plan.initialLiquid!;
          const remain = 1 - smooth(0.3, 0.75, p);
          if (remain <= 0.01) return null;
          const s = 0.55 + 0.45 * remain;
          return (
            <g opacity={remain}>
              <ellipse cx="240" cy="253.5" rx={47 * s} ry={11 * s} fill={mixColor(liq.color, "#04070f", 0.32)} opacity="0.9" />
              <ellipse cx="240" cy="251.5" rx={44 * s} ry={8.5 * s} fill={liq.color} stroke={mixColor(liq.color, "#04070f", 0.55)} strokeWidth="1" opacity="0.9" />
              <ellipse cx="240" cy="249.5" rx={38 * s} ry={3.2} fill="#ffffff" opacity="0.22" />
            </g>
          );
        })()}

        {/* 反应前瓶底固体堆积（PCl₅ 白色固体），随分解塌陷融化成液体 */}
        {plan.initialSolid && (() => {
          const solid = plan.initialSolid!;
          const remain = 1 - smooth(0.35, 0.8, p);
          if (remain <= 0.01) return null;
          const s = 0.5 + 0.5 * remain;
          return (
            <g opacity={remain}>
              {/* 堆底 */}
              <ellipse cx="240" cy="250" rx={36 * s} ry={8 * s} fill={solid.color} opacity="0.95" />
              {/* 中堆 */}
              <ellipse cx="238" cy="245" rx={23 * s} ry={6.5 * s} fill={lighten(solid.color, 0.08)} opacity="0.92" />
              {/* 顶堆 */}
              <ellipse cx="241" cy="239" rx={12 * s} ry={5 * s} fill={lighten(solid.color, 0.16)} opacity="0.92" />
              {/* 散落颗粒 */}
              <circle cx="222" cy="249" r={2.4 * s} fill={solid.color} opacity="0.85" />
              <circle cx="258" cy="250" r={2 * s} fill={lighten(solid.color, 0.1)} opacity="0.8" />
              <circle cx="248" cy="244" r={1.6 * s} fill={solid.color} opacity="0.8" />
            </g>
          );
        })()}

        {/* 气体从瓶内向外扩散（NO 逸出遇空气变红棕） */}
        {plan.mode === "static" && plan.colorAfter && (
          <g opacity={t}>
            {Array.from({ length: 5 }, (_, i) => {
              const k = (p * 1.4 + i / 5) % 1;
              return (
                <circle
                  key={`g${i}`}
                  cx={214 + ((i * 13) % 52)}
                  cy={190 - k * 90}
                  r={6 + k * 8}
                  fill={plan.colorAfter ?? "#a8432a"}
                  opacity={0.18 * (1 - k)}
                  filter={`url(#blur-${id})`}
                />
              );
            })}
          </g>
        )}
      </Vessel>

      {/* 瓶口的红棕色气体：一氧化氮遇到空气才变色 */}
      {plan.plume === "brown" && (
        <g opacity={smooth(0.35, 0.65, p)} filter={`url(#blur-${id})`}>
          {Array.from({ length: 6 }, (_, i) => {
            const k = (p * 1.2 + i / 6) % 1;
            return (
              <circle
                key={`pl${i}`}
                cx={222 + Math.sin(i * 2 + p * 3) * (8 + k * 14)}
                cy={80 - k * 44}
                r={7 + k * 12}
                fill="#a8432a"
                opacity={0.3 * (1 - k)}
              />
            );
          })}
        </g>
      )}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        集气瓶 · {plan.gasLabel}
      </text>
      <text x="462" y="26" fill="#9fd8ff" fontSize="11" textAnchor="end">
        {plan.beforeName} → {plan.afterName}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        {plan.mode === "catalyst"
          ? "铁触媒 · 高温高压"
          : plan.mode === "spark"
            ? "两电极放电"
            : plan.mode === "heat"
              ? "加热混合气体"
              : "静置观察"}
      </text>
      <text x="462" y="292" fill="#9db1d8" fontSize="10" textAnchor="end">
        {plan.note}
      </text>
    </g>
  );
}

/* ------------------------------ 电解水 ------------------------------ */

function ElectrolysisStage({ plan, p }: { plan: ElectrolysisPlan; p: number }) {
  const id = plan.reactionId;
  const BEAKER = beakerPath(140, 152, 200, 262);
  const level = 172;
  const on = smooth(0.1, 0.3, p);
  const fill = smooth(0.2, 0.95, p);
  const grow = smooth(0.3, 0.95, p);
  const maxH = 92;
  // 倒扣集气管：气体从管顶往下把液体压下去
  // 电解消耗 Cu²⁺/Cl⁻，溶液颜色随之变浅
  const liquid = plan.liquidAfter ? mixColor(plan.liquidColor, plan.liquidAfter, smooth(0.35, 0.95, p)) : plan.liquidColor;
  const dissolve = smooth(0.3, 0.95, p);
  const leftTop = 104 + maxH * plan.left.ratio * 0.5 * fill;
  const rightTop = 104 + maxH * plan.right.ratio * 0.5 * fill;

  const sides = [
    { x: 170, top: leftTop, data: plan.left, sign: "+", cx: 188, label: "阳极" },
    { x: 274, top: rightTop, data: plan.right, sign: "−", cx: 292, label: "阴极" },
  ];

  return (
    <g>
      <StageDefs id={id} liquid={liquid} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={BEAKER} />
        </clipPath>
      </defs>

      <Vessel
        id={id}
        d={BEAKER}
        clipId={`clip-${id}`}
        rim={{ cx: 240, cy: 152, rx: 100, ry: 7 }}
        shine={{ x: 152, y1: 180, y2: 244 }}
      >
        <Liquid id={id} x={140} w={200} level={level} bottom={262} />
        {/* 酚酞遇阴极区 OH⁻ 变红 */}
        {/酚酞/.test(plan.note) && (
          <rect x="244" y={level} width="96" height={262 - level} fill="#e2456e" opacity={0.24 * smooth(0.55, 0.9, p)} />
        )}
        {plan.molten && (
          <rect x="142" y={level} width="196" height={262 - level} fill="#e8b96a" opacity="0.5" />
        )}
      </Vessel>

      {/* 阳极泥：Ag、Au 等不活泼杂质落到槽底 */}
      {plan.sludge && (
        <g opacity={0.9 * smooth(0.4, 0.9, p)}>
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse
              key={`sl${i}`}
              cx={176 + ((i * 23) % 128)}
              cy={254 + (i % 3) * 2}
              rx={3.4 + (i % 2) * 1.4}
              ry={1.8 + (i % 2) * 0.7}
              fill={plan.sludge!}
              opacity={0.75}
            />
          ))}
        </g>
      )}

      {/* 液态铝沉在槽底 */}
      {plan.poolDeposit && (
        <g opacity={on}>
          <path d="M148 262 Q148 244 240 244 Q332 244 332 262 Z" fill={plan.poolDeposit.color} opacity={0.92 * smooth(0.35, 0.9, p)} />
          <path d="M150 246 Q240 240 330 246" fill="none" stroke="#ffffff" strokeOpacity={0.5 * smooth(0.35, 0.9, p)} strokeWidth="1.4" />
          <text x="392" y="252" fill="#cfd8e4" fontSize="9.5" opacity={smooth(0.5, 0.9, p)}>
            {plan.poolDeposit.label}
          </text>
        </g>
      )}


      {/* 熔融电解质：底部热辉光 */}
      {plan.molten && (
        <ellipse cx="240" cy="240" rx="86" ry="16" fill="#ffb45c" opacity={0.18 * on} />
      )}

      {sides.map(({ x, top, data, sign, cx, label }) => (
        <g key={sign}>
          {data.ratio > 0 && (
            <>
              <rect x={x} y="96" width="38" height="140" rx="6" fill="#cfe0f3" fillOpacity="0.08" stroke="#7fa3cc" strokeOpacity="0.55" strokeWidth="1.6" />
              {/* 管内已收集的气体：无色气体用淡白填充，液面线清晰，便于比较 1:2 体积 */}
              <rect x={x + 2} y="100" width="34" height={Math.max(0, top - 100)} fill={data.color} opacity="0.42" />
              <rect x={x + 2} y="100" width="34" height={Math.max(0, top - 100)} fill="#ffffff" opacity="0.14" />
              <rect x={x + 2} y={top} width="34" height="2.6" fill="#ffffff" opacity="0.72" />
            </>
          )}
          {/* 电极 */}
          <line
            x1={cx}
            y1="96"
            x2={cx}
            y2={228 - (plan.burnAnode && sign === "+" ? 18 * smooth(0.3, 0.95, p) : 0)}
            stroke={plan.burnAnode && sign === "+" ? "#3b4049" : "#5d6a80"}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <rect x={cx - 9} y="88" width="18" height="12" rx="3" fill={sign === "+" ? "#c2543f" : "#3f5f8f"} />
          <text x={cx} y="98" fill="#f2f6ff" fontSize="10" textAnchor="middle">
            {sign}
          </text>

          {/* 可溶阳极：金属板随溶解变薄、变短 */}
          {data.dissolve && (
            <g opacity={on}>
              <rect
                x={cx - 6 + 4 * dissolve}
                y={168 + 14 * dissolve}
                width={12 - 8 * dissolve}
                height={60 - 16 * dissolve}
                rx={(12 - 8 * dissolve) / 2}
                fill={data.color}
                opacity={0.95}
              />
              {/* 脱离电极的金属离子 */}
              {Array.from({ length: 5 }, (_, i) => {
                const k = (p * 1.8 + i / 5) % 1;
                return (
                  <circle
                    key={`io${i}`}
                    cx={cx + 12 + k * 16}
                    cy={200 - k * 26 + Math.sin(i * 2 + p * 4) * 4}
                    r={2.2}
                    fill={lighten(data.color, 0.25)}
                    opacity={on * (1 - k) * 0.85}
                  />
                );
              })}
            </g>
          )}

          {/* 阴极析出金属（液铝沉槽底的场景不挂在极板上） */}
          {data.deposit && !plan.poolDeposit && (
            <g opacity={on}>
              {/* 镀层/析出层从电极表面自下而上长满整片，并略微增厚 */}
              <rect
                x={cx - 6.5}
                y={228 - 60 * grow}
                width="13"
                height={60 * grow}
                rx="5.5"
                fill={data.deposit.color}
                opacity={0.92}
              />
              <rect
                x={cx - 6.5}
                y={228 - 60 * grow}
                width="4"
                height={60 * grow}
                fill="#ffffff"
                opacity={0.26}
              />
              {Array.from({ length: 7 }, (_, i) => {
                const g = smooth(0.35 + i * 0.07, 0.6 + i * 0.07, p);
                return <circle key={`dp${i}`} cx={cx - 4 + (i % 3) * 4} cy={224 - i * 7} r={1.7} fill="#ffffff" opacity={0.6 * g} />;
              })}
            </g>
          )}

          {/* 气泡 */}
          {data.ratio > 0 &&
            Array.from({ length: 6 }, (_, i) => {
              const k = (p * 2.4 + i / 6) % 1;
              return (
                <circle
                  key={`ab${i}`}
                  cx={cx + (i % 2 ? 4 : -4)}
                  cy={top + 4 + (226 - top - 4) * (1 - k)}
                  r={2 + (i % 3) * 0.7}
                  fill="#ffffff"
                  opacity={on * (1 - k * 0.25) * 0.9}
                />
              );
            })}
          <text x={cx} y="82" fill="#9fd8ff" fontSize="10" textAnchor="middle">
            {label}{" "}
            {data.dissolve
              ? `${data.label} 溶解`
              : data.deposit
                ? /膜/.test(data.deposit.label)
                  ? `${data.deposit.label} 生成`
                  : `${data.deposit.label} 析出`
                : data.label}
          </text>
        </g>
      ))}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        电解 · {plan.liquidLabel}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        阳极：{plan.left.test}
      </text>
      <text x="462" y="292" fill="#9db1d8" fontSize="10" textAnchor="end">
        {plan.ratioNote}
      </text>
      {plan.note && (
        <text x="462" y="276" fill="#9fd8ff" fontSize="9" textAnchor="end" opacity={0.8}>
          {plan.note}
        </text>
      )}
    </g>
  );
}

/* ---------------------------- 催化制气 ---------------------------- */

function CatalysisStage({ plan, p }: { plan: CatalysisPlan; p: number }) {
  const id = plan.reactionId;
  const TUBE = tubePath(104, 104, 56, 250);
  const jarX = 330;
  const jarW = 116;
  const jarTop = 100;
  const jarBottom = 260;
  const gasFill = smooth(0.2, 0.9, p);
  const splint = smooth(0.78, 0.86, p);
  const bubble = smooth(0.12, 0.24, p) * (1 - smooth(0.86, 0.95, p));
  const gasY = jarTop + (jarBottom - jarTop) * (1 - gasFill);
  const PIPE = "M132 108 C132 72 162 60 200 60 L300 60 C326 60 346 78 346 102 V226";

  return (
    <g>
      <StageDefs id={id} liquid={plan.liquid} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={TUBE} />
        </clipPath>
        <linearGradient id={`gas-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bfe4ff" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#9fd8ff" stopOpacity="0.3" />
        </linearGradient>
      </defs>

      {plan.heating && <Lamp id={id} cx={132} topY={256} lit={smooth(0.06, 0.18, p) * (1 - smooth(0.86, 0.94, p))} flameScale={0.62} />}

      <Vessel
        id={id}
        d={TUBE}
        clipId={`clip-${id}`}
        rim={{ cx: 132, cy: 104, rx: 28, ry: 5 }}
        shine={{ x: 114, y1: 130, y2: 220 }}
      >
        {plan.solidMode ? (
          <>
            {/* 固体加热：试管底部是白色氯酸钾与黑色二氧化锰的混合粉末 */}
            <path d="M110 248 Q116 224 132 224 Q148 224 154 248 Z" fill={plan.solidColor ?? "#eef3f9"} />
            <rect x="110" y="242" width="44" height="8" rx="3" fill={plan.solidColor ?? "#eef3f9"} />
            {Array.from({ length: 18 }, (_, i) => (
              <circle
                key={`k${i}`}
                cx={112 + ((i * 17) % 44)}
                cy={240 - (i % 3) * 5}
                r={1.6 + (i % 2) * 0.8}
                fill="#1a1f28"
                opacity="0.85"
              />
            ))}
            {/* 受热后白色氯化钾增多、固体微微塌陷 */}
            {bubble > 0 && <path d="M112 246 Q118 228 132 228 Q146 228 152 246 Z" fill="#ffffff" opacity={0.25 * bubble} />}
          </>
        ) : (
          <>
            <Liquid id={id} x={104} w={56} level={182} bottom={250} />
            {Array.from({ length: 16 }, (_, i) => (
              <circle key={`k${i}`} cx={112 + ((i * 17) % 40)} cy={244 - (i % 3) * 3} r={1.8 + (i % 2) * 0.8} fill="#1a1f28" opacity={0.9} />
            ))}
            {Array.from({ length: 16 }, (_, i) => {
              const k = (p * 2.6 + i / 16) % 1;
              return (
                <circle
                  key={`b${i}`}
                  cx={112 + ((i * 13) % 40)}
                  cy={244 - k * 58}
                  r={1.5 + (i % 3) * 0.8}
                  fill="#eaf6ff"
                  opacity={bubble * (1 - k * 0.5)}
                />
              );
            })}
          </>
        )}
      </Vessel>

      {/* 导气管 */}
      <path
        d={PIPE}
        fill="none"
        stroke="#8fa8c8"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d={PIPE}
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.25"
      />
      <GasFlow d={PIPE} p={p} active={smooth(0.18, 0.34, p)} dur={2.6} count={3} size={0.9} />
      <text x="196" y="50" fill="#9fd8ff" fontSize="10">
        {plan.gasLabel} →
      </text>

      {/* 集气瓶 */}
      <rect x={jarX} y={jarTop} width={jarW} height={jarBottom - jarTop} rx="12" fill="#ffffff" fillOpacity="0.04" stroke="#7fa3cc" strokeOpacity="0.55" strokeWidth="2" />
      {/* 瓶内残留的水：气体从瓶口把水压下去，水面随集气量下降 */}
      <rect
        x={jarX + 2}
        y={gasY}
        width={jarW - 4}
        height={Math.max(0, jarBottom - 6 - gasY)}
        fill="#a6cde8"
        opacity={0.26 * (1 - 0.35 * gasFill)}
      />
      {/* 上部已收集的气体 */}
      <rect
        x={jarX + 2}
        y={jarTop + 2}
        width={jarW - 4}
        height={Math.max(0, gasY - jarTop - 4)}
        fill={`url(#gas-${id})`}
        opacity={0.25 + 0.6 * gasFill}
      />
      {gasFill > 0.04 && (
        <line x1={jarX + 2} y1={gasY} x2={jarX + jarW - 2} y2={gasY} stroke="#9fd8ff" strokeOpacity="0.55" strokeDasharray="5 5" strokeWidth="1.4" />
      )}
      <text x={jarX + jarW / 2} y={jarTop + 30} fill="#cfeaff" fontSize="15" textAnchor="middle" opacity={0.3 + 0.6 * gasFill}>
        {plan.gasLabel}
      </text>
      <rect x={jarX + 4} y={jarTop + 4} width="5" height={jarBottom - jarTop - 8} fill="#ffffff" opacity="0.09" />

      {/* 瓶内导管口冒出的气泡 */}
      {Array.from({ length: 9 }, (_, i) => {
        const k = (p * 3 + i / 9) % 1;
        return (
          <circle
            key={`g${i}`}
            cx={346 + Math.sin(i * 2 + p * 8) * 8}
            cy={222 - k * (222 - gasY - 8)}
            r={1.6 + (i % 3) * 0.7}
            fill="#dff2ff"
            opacity={bubble * (1 - k) * 0.85}
          />
        );
      })}

      {/* 带火星木条 */}
      <g opacity={splint}>
        <line x1="474" y1="52" x2="408" y2="96" stroke="#a8804f" strokeWidth="4.5" strokeLinecap="round" />
        <g style={{ transformOrigin: "404px 104px", transform: `scale(${0.7 + 0.5 * smooth(0.86, 0.95, p)})` }}>
          <circle cx="402" cy="106" r="16" fill="#ffd08a" opacity="0.3" />
          <path d="M404 88 C413 99 416 105 416 111 A12 12 0 0 1 392 111 C392 105 395 99 404 88 Z" fill="#ffb347" opacity="0.95" />
          <path d="M404 96 C408 103 410 107 410 110 A6 6 0 0 1 398 110 C398 107 400 103 404 96 Z" fill="#fff0c9" />
        </g>
      </g>

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        试管 + 集气瓶（{plan.gasLabel}）
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        催化剂：{plan.catalyst}
      </text>
      <text x="462" y="292" fill="#7fb7d6" fontSize="11" textAnchor="end" opacity={0.35 + 0.65 * splint}>
        {plan.testLabel}
      </text>
    </g>
  );
}

/* ---------------------------- 加热分解 ---------------------------- */

function ThermalStage({ plan, p }: { plan: ThermalPlan; p: number }) {
  const id = plan.reactionId;
  const TOP = 58;
  const BOTTOM = 218;
  const TUBE = tubePath(202, TOP, 66, BOTTOM);
  const solidY = 210;
  const heat = smooth(0.08, 0.2, p) * (1 - smooth(0.9, 0.97, p));
  const change = smooth(0.35, 0.85, p);
  const solid = mixColor(plan.solidBefore, plan.solidAfter, change);
  const bubbling = plan.gas ? smooth(0.25, 0.42, p) : 0;
  const strong = plan.heat === "strong";
  const drops = smooth(0.5, 0.7, p);
  const fill = smooth(0.1, 0.46, p);
  const waterLevel = 214 - 64 * fill;
  const sample = plan.sample;
  const cond = plan.condensate ? smooth(0.4, 0.8, p) : 0;
  const liquid = plan.liquidSample;
  const liquidColor = liquid ? mixColor(liquid.from, liquid.to, smooth(0.4, 0.95, p)) : plan.solidBefore;
  const consumed = plan.consumed ? 1 - smooth(0.3, 0.85, p) : 1;
  const atmosphereOn = plan.atmosphere ? 0.16 : 0;
  const sparkCount = plan.explode ? 26 : plan.violent ? 16 : 12;

  return (
    <g>
      <StageDefs id={id} liquid={liquid ? liquidColor : plan.addWater ? "#8fbcd8" : undefined} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={TUBE} />
        </clipPath>
      </defs>

      {/* 酒精灯先画，火焰透过试管玻璃 */}
      {plan.heat !== "none" && (
        <Lamp id={id} cx={235} topY={228} lit={heat} wide={strong} flameScale={strong ? 0.95 : 0.82} />
      )}

      <Vessel
        id={id}
        d={TUBE}
        clipId={`clip-${id}`}
        rim={{ cx: 235, cy: TOP, rx: 33, ry: 6 }}
        shine={{ x: 212, y1: TOP + 24, y2: BOTTOM - 20 }}
      >
        {plan.heat !== "none" && (
          <ellipse
            cx="235"
            cy={solidY + 4}
            rx={32 * (0.6 + 0.4 * heat)}
            ry="15"
            fill={strong ? "#ff7b3d" : "#ff9f43"}
            opacity={0.12 * heat}
            filter={`url(#soft-${id})`}
          />
        )}

        {/* 试管里的气体氛围（H₂ 还原、硫蒸气中加热等） */}
        {plan.atmosphere && (
          <g opacity={atmosphereOn}>
            <rect x="203" y={TOP + 4} width="64" height={BOTTOM - TOP - 24} fill={plan.atmosphere.color} />
            <ellipse cx="228" cy={TOP + 54} rx="26" ry="20" fill={lighten(plan.atmosphere.color, 0.3)} opacity="0.5" filter={`url(#blur-${id})`} />
          </g>
        )}

        {/* 注入的水在管底积起来 */}
        {plan.addWater && fill > 0.01 && <Liquid id={id} x={204} w={62} level={waterLevel} bottom={214} />}

        {/* 液态样品：浓硝酸见光/受热分解，溶液逐渐变黄，管内充满红棕色气体 */}
        {liquid && (
          <g>
            <Liquid id={id} x={204} w={62} level={150} bottom={214} />
            {liquid.gasColor && (
              <rect
                x="203"
                y={TOP + 6}
                width="64"
                height={150 - TOP - 6}
                fill={liquid.gasColor}
                opacity={0.32 * smooth(0.3, 0.9, p)}
              />
            )}
            {Array.from({ length: 9 }, (_, i) => {
              const k = (p * 1.2 + i / 9) % 1;
              return (
                <circle
                  key={`nt${i}`}
                  cx={210 + ((i * 13) % 50)}
                  cy={200 - k * 120}
                  r={1.6 + (i % 3)}
                  fill={liquid.gasColor ?? "#cfe0f0"}
                  opacity={0.5 * smooth(0.25, 0.5, p) * (1 - k * 0.5)}
                />
              );
            })}
          </g>
        )}

        {/* 固体粉末 / 金属片 */}
        {!liquid &&
          (sample === "strip" ? (
            <g opacity={0.25 + 0.75 * consumed}>
              <rect x="228" y={112} width="14" height={96} rx="3" fill={plan.solidBefore} />
              <rect x="228" y={112} width="4" height="96" fill="#ffffff" opacity="0.28" />
              <rect x="228" y={112} width="14" height={96} rx="3" fill={lighten(plan.solidAfter, 0.1)} opacity={0.82 * change} />
              <ellipse cx="235" cy={208} rx="17" ry="5" fill="#0a1224" opacity="0.35" />
            </g>
          ) : (
            <g opacity={consumed}>
              <ellipse cx="235" cy={solidY + 2} rx={(30 + 6 * (1 - change)) * consumed} ry={11 * consumed} fill={solid} />
              <ellipse cx="235" cy={solidY - 5} rx={(22 + 4 * (1 - change)) * consumed} ry={8 * consumed} fill={solid} opacity="0.85" />
              <ellipse cx="224" cy={solidY - 8} rx="8" ry="4.6" fill={lighten(solid, 0.2)} opacity={0.7 * consumed} />
              <ellipse cx="246" cy={solidY - 1} rx="5" ry="3" fill="#ffffff" opacity={0.18 * consumed} />
            </g>
          ))}

        {/* 熔融产物：铝热反应生成的铁水在管底发亮 */}
        {plan.molten && (
          <g opacity={smooth(0.5, 0.85, p)}>
            <ellipse cx="235" cy={solidY + 4} rx="26" ry="8" fill="#ff8a3d" opacity="0.55" filter={`url(#blur-${id})`} />
            <ellipse cx="235" cy={solidY + 3} rx="17" ry="5.4" fill="#ffd9a0" opacity="0.9" />
            <ellipse cx="231" cy={solidY + 1} rx="8" ry="2.6" fill="#fff4d8" opacity="0.9" />
          </g>
        )}

        {/* 红热：剧烈放热的固体反应会发红，剧烈/爆炸时光晕更强更亮 */}
        {plan.redHot && (
          <g opacity={smooth(0.22, 0.45, p) * (1 - smooth(0.85, 0.98, p))}>
            <ellipse
              cx="235"
              cy={solidY - 4}
              rx={plan.explode ? 40 + 4 * Math.sin(p * 26) : 34 + 3 * Math.sin(p * 22)}
              ry={plan.explode ? 19 : 16}
              fill={plan.explode ? "#ff5a1f" : "#ff6a2a"}
              opacity={plan.explode ? "0.6" : "0.55"}
              filter={`url(#blur-${id})`}
            />
            {/* 固体表面烧红的实心层 */}
            {/* 固体表面烧红的实心层 */}
            <ellipse cx="235" cy={solidY - 3} rx={plan.explode ? 29 : 27} ry={plan.explode ? 12 : 11} fill="#ff5a1f" opacity="0.95" />
            <ellipse cx="235" cy={solidY - 4} rx={plan.explode ? 19 : 17} ry={plan.explode ? 8 : 7} fill="#ffe9b8" opacity="0.95" />
            <ellipse cx="235" cy={solidY - 4} rx={plan.explode ? 19 : 17} ry={plan.explode ? 8 : 7} fill="#fff0c0" opacity="0.95" />
          </g>
        )}

        {/* 飞溅的火星：铝热熔铁 / 剧烈化合 / 爆炸迸溅（置于红热层之上，飞出表面） */}
        {(plan.molten || plan.violent || plan.explode) && (
          <g opacity={smooth(0.3, 0.55, p)}>
            {Array.from({ length: sparkCount }, (_, i) => {
              const k = (p * (plan.explode ? 2.6 : 1.9) + i / sparkCount) % 1;
              const ang = i * 2.399;
              const vx = Math.cos(ang) * (16 + (i % 5) * 8);
              const vy = Math.sin(ang) * 12 - (plan.explode ? 46 : 34);
              const x = 235 + vx * k;
              const y = solidY + 2 + vy * k + 70 * k * k;
              return (
                <circle
                  key={`sp${i}`}
                  cx={x}
                  cy={y}
                  r={(plan.explode ? 1.8 : 1.4) + k * 1.1}
                  fill={i % 3 === 0 ? "#fff3c8" : "#ffc066"}
                  opacity={0.95 * (1 - k * 0.85)}
                />
              );
            })}
          </g>
        )}

        {/* 爆裂飞溅的细小固体碎屑：剧烈化合/爆炸时从反应面多角度外抛，受重力回落 */}
        {(plan.violent || plan.explode) && (
          <g opacity={smooth(0.25, 0.45, p) * (1 - smooth(0.8, 0.92, p))}>
            {Array.from({ length: plan.explode ? 20 : 12 }, (_, i) => {
              const fragCount = plan.explode ? 20 : 12;
              const k = (p * (plan.explode ? 2.2 : 1.5) + i / fragCount) % 1;
              const ang = i * 2.399963 + (i % 3) * 0.18;
              const vx = Math.cos(ang) * (22 + (i % 5) * 7);
              const vy = Math.sin(ang) * 12 - (plan.explode ? 28 : 22);
              const cx0 = 235 + ((i * 17) % 28) - 14;
              const x = cx0 + vx * k;
              const y = solidY + 2 + vy * k + 50 * k * k;
              const r = 1.0 + (i % 3) * 0.55;
              const col = mixColor(plan.solidAfter, "#e8eef1", 0.6);
              return (
                <circle
                  key={`frag${i}`}
                  cx={x}
                  cy={y}
                  r={r}
                  fill={col}
                  opacity={0.9 * (1 - k * 0.7)}
                />
              );
            })}
          </g>
        )}

        {/* 爆炸：瞬间强闪光 */}
        {plan.explode && <Flash id={id} amount={0.9 * smooth(0.04, 0.12, p) * (1 - smooth(0.32, 0.48, p))} cy={solidY - 10} />}
        {/* 剧烈化合（非爆炸）：反应中段透出一道柔和白光，表现放热发光 */}
        {!plan.explode && plan.violent && (
          <Flash id={id} amount={0.4 * smooth(0.2, 0.4, p) * (1 - smooth(0.6, 0.8, p))} cy={solidY - 10} />
        )}

        {plan.gas &&
          !liquid &&
          Array.from({ length: 12 }, (_, i) => {
            const k = (p * 2.1 + i / 12) % 1;
            return (
              <circle
                key={`b${i}`}
                cx={220 + ((i * 11) % 30)}
                cy={solidY - 22 - k * 126}
                r={1.5 + (i % 3) * 0.7}
                fill="#eaf6ff"
                opacity={bubbling * (1 - k * 0.4)}
              />
            );
          })}

        {plan.droplets &&
          Array.from({ length: 6 }, (_, i) => (
            <ellipse
              key={`w${i}`}
              cx={208 + (i % 3) * 24}
              cy={TOP + 12 + Math.floor(i / 3) * 11}
              rx="2.6"
              ry="3.8"
              fill="#dcefff"
              opacity={drops * 0.9}
            />
          ))}

        {/* 冷凝：CS₂ 无色液体挂在管壁下段 */}
        {plan.condensate && (
          <g opacity={cond}>
            {Array.from({ length: 7 }, (_, i) => (
              <ellipse
                key={`cd${i}`}
                cx={206 + (i % 2) * 56}
                cy={120 + Math.floor(i / 2) * 22}
                rx={2.2}
                ry={3.4 + (i % 3)}
                fill={plan.condensate ?? "#dbe9f4"}
                opacity={0.85}
              />
            ))}
            {/* 生成的是水珠时只在管壁挂珠，管底不积液 */}
            {!/水珠/.test(plan.condensateLabel ?? "") && (
              <ellipse cx="235" cy={206} rx="22" ry="5" fill={plan.condensate ?? "#dbe9f4"} opacity="0.8" />
            )}
          </g>
        )}

        {/* 升华：管口冷处重新凝成白色固体 */}
        {plan.sublimate && (
          <g opacity={smooth(0.3, 0.7, p)}>
            {Array.from({ length: 5 }, (_, i) => {
              const k = (p * 1.2 + i / 5) % 1;
              return (
                <circle
                  key={`sb${i}`}
                  cx={232 + Math.sin(i * 2 + p * 4) * (6 + k * 10)}
                  cy={solidY - 40 - k * 90}
                  r={4 + k * 7}
                  fill="#ffffff"
                  opacity={0.4 * (1 - k)}
                  filter={`url(#blur-${id})`}
                />
              );
            })}
            <ellipse cx="235" cy={TOP + 8} rx="19" ry="5.4" fill="#f4f7fa" opacity="0.9" />
            <ellipse cx="235" cy={TOP + 7} rx="13" ry="3.4" fill="#ffffff" opacity="0.75" />
          </g>
        )}

        {plan.addWater && (
          <g>
            {Array.from({ length: 2 }, (_, i) => {
              const k = (p * 3 + i / 2) % 1;
              return (
                <ellipse
                  key={`rp${i}`}
                  cx="235"
                  cy={waterLevel + 1}
                  rx={3 + k * 13}
                  ry={0.9 + k * 3.2}
                  fill="none"
                  stroke="#eaf6ff"
                  strokeOpacity={0.45 * (1 - k) * smooth(0.08, 0.18, p) * (1 - smooth(0.44, 0.54, p))}
                  strokeWidth="1.1"
                />
              );
            })}
            {fill > 0.15 && (
              <rect x="204" y={waterLevel} width="62" height={214 - waterLevel} fill={`url(#liq-${id})`} opacity="0.55" />
            )}
            <g filter={`url(#blur-${id})`}>
              {Array.from({ length: 8 }, (_, i) => {
                const k = (p * 1.15 + i / 8) % 1;
                return (
                  <circle
                    key={`st${i}`}
                    cx={236 + Math.sin(i * 2.1 + p * 4.5) * (5 + k * 15)}
                    cy={waterLevel - 6 - k * 66}
                    r={2.2 + k * 4.4}
                    fill="#ffffff"
                    opacity={0.16 * smooth(0.22, 0.42, p) * (1 - k)}
                  />
                );
              })}
            </g>
          </g>
        )}
      </Vessel>

      {/* 进气导管：H₂ 从左侧通入试管 */}
      {plan.atmosphere?.inlet && (
        <g>
          <path d="M96 96 H150 C176 96 196 104 202 112" fill="none" stroke="#8fa8c8" strokeWidth="6" strokeLinecap="round" />
          <path d="M96 96 H150 C176 96 196 104 202 112" fill="none" stroke="#ffffff" strokeWidth="1.3" strokeOpacity="0.3" strokeLinecap="round" />
          <GasFlow d="M96 96 H150 C176 96 196 104 202 112" p={p} active={smooth(0.02, 0.14, p)} dur={1.8} count={3} size={0.8} />
          <text x="94" y="88" fill="#9db1d8" fontSize="11">
            {plan.atmosphere.label}
          </text>
        </g>
      )}

      {/* 加水反应：胶头滴管斜着下探、挤压、逐滴滴入 */}
      {plan.addWater && (
        <g>
          <Dropper
            x={235}
            y={50}
            travel={10 * smooth(0.02, 0.12, p) * (1 - smooth(0.42, 0.52, p))}
            squeeze={smooth(0.1, 0.16, p) * (1 - smooth(0.32, 0.4, p))}
            color="#bfe3ff"
            scale={0.92}
            opacity={smooth(0.01, 0.06, p) * (1 - smooth(0.48, 0.56, p))}
          />
          <Drips
            x={235}
            fromY={TOP + 6}
            toY={waterLevel}
            p={p}
            color="#cfeaff"
            count={3}
            speed={3}
            active={smooth(0.1, 0.16, p) * (1 - smooth(0.4, 0.5, p))}
          />
        </g>
      )}

      {/* 试管口气体逸出：浓硝酸分解的红棕色气体、普通无色气体分开处理 */}
      {plan.liquidSample ? (
        <GasPlume x={235} y={TOP - 4} p={p} active={smooth(0.3, 0.5, p)} count={6} spread={30} rise={34} color={plan.liquidSample.gasColor ?? "#cfe0f0"} />
      ) : plan.gas && !plan.addWater ? (
        <GasPlume x={235} y={TOP - 4} p={p} active={smooth(0.28, 0.46, p) * (1 - smooth(0.9, 0.98, p))} count={5} spread={28} rise={32} />
      ) : null}

      {plan.smoke && (
        <g filter={`url(#blur-${id})`} opacity={smooth(0.3, 0.6, p)}>
          {Array.from({ length: 7 }, (_, i) => {
            const k = (p * 1.3 + i / 7) % 1;
            return (
              <circle
                key={`ts${i}`}
                cx={235 + Math.sin(i * 1.7 + p * 3) * (8 + k * 18)}
                cy={TOP - 6 - k * 40}
                r={6 + k * 10}
                fill="#ffffff"
                opacity={0.22 * (1 - k)}
              />
            );
          })}
        </g>
      )}

      {plan.testPaper && (
        <g opacity={smooth(0.28, 0.5, p)}>
          <rect x="286" y={TOP - 26} width="58" height="14" rx="2" fill={plan.testPaper.from} />
          <rect x="286" y={TOP - 26} width="58" height="14" rx="2" fill={plan.testPaper.to} opacity={smooth(0.55, 0.92, p)} />
          <rect x="286" y={TOP - 26} width="58" height="2.6" fill="#ffffff" opacity="0.3" />
          <text x="315" y={TOP - 32} fill="#9db1d8" fontSize="8.5" textAnchor="middle">
            湿润红色石蕊试纸
          </text>
        </g>
      )}

      {plan.exothermic &&
        [186, 284].map((x, i) => {
          const on = smooth(0.22 + i * 0.05, 0.42 + i * 0.05, p);
          const wob = Math.sin(p * 14 + i * 2.1) * 2.4;
          return (
            <path
              key={`hw${i}`}
              d={`M${x} ${solidY - 2} q${5 + wob} -8 0 -16 q${-5 + wob} -8 0 -16`}
              fill="none"
              stroke="#ffbe86"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity={0.4 * on}
            />
          );
        })}

      {plan.heat === "none" && !plan.addWater && !plan.liquidSample && (
        <g opacity={smooth(0.2, 0.5, p)}>
          {Array.from({ length: 4 }, (_, i) => (
            <circle key={`s${i}`} cx={226 + i * 6} cy={solidY - 30 - i * 12} r="2.2" fill="#9fb0c7" opacity={0.4} />
          ))}
        </g>
      )}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        {plan.liquidSample
          ? "见光 / 受热 · 试管"
          : plan.heat === "none"
            ? plan.addWater
              ? "常温 · 加水反应"
              : "常温放置"
            : strong
              ? "高温加热"
              : "酒精灯加热"}
        {plan.liquidSample ? "" : " · 试管"}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        {plan.liquidSample ? `液体：${plan.liquidSample.label}` : `固体：${plan.solidLabel}`}
      </text>
      {plan.condensateLabel && (
        <text x="300" y="150" fill="#9fd8ff" fontSize="10" opacity={cond}>
          {plan.condensateLabel}
        </text>
      )}
      <text x="462" y="292" fill="#8ea0bb" fontSize="11" textAnchor="end" opacity={0.5 + 0.5 * change}>
        {plan.residueLabel}
      </text>
    </g>
  );
}

/* ---------------------------- 金属 + 酸 ---------------------------- */

function MetalAcidStage({ plan, p }: { plan: MetalAcidPlan; p: number }) {
  const id = plan.reactionId;
  const TUBE = tubePath(202, 82, 68, 240);
  const start = smooth(0.08, 0.22, p);
  const solution = mixColor(plan.solution, plan.solutionAfter, smooth(0.18, 0.95, p));
  const rate = plan.intensity === 3 ? 3.4 : 2.4;

  return (
    <g>
      <StageDefs id={id} liquid={solution} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={TUBE} />
        </clipPath>
      </defs>

      <Vessel
        id={id}
        d={TUBE}
        clipId={`clip-${id}`}
        rim={{ cx: 236, cy: 82, rx: 34, ry: 6 }}
        shine={{ x: 214, y1: 108, y2: 208 }}
      >
        <Liquid id={id} x={202} w={68} level={136} bottom={240} />
        {/* 金属条：插在酸里随反应溶解变细；钠则浮在液面熔成小球游动 */}
        {plan.floating ? (
          <g opacity={smooth(0.06, 0.16, p)}>
            {(() => {
              const cx = 236 + 16 * Math.sin(p * 11);
              const cy = 133 + 1.8 * Math.cos(p * 17);
              const r = 10.5 * (1 - 0.56 * smooth(0.3, 0.95, p));
              return (
                <>
                  <ellipse cx={cx} cy={cy + 4} rx={r * 1.3} ry={r * 0.4} fill="#0b1220" opacity="0.22" />
                  <circle cx={cx} cy={cy} r={r + 2.5} fill="#ffffff" opacity="0.12" />
                  <circle cx={cx} cy={cy} r={r} fill={plan.metalColor} />
                  <circle cx={cx - r * 0.3} cy={cy - r * 0.34} r={r * 0.32} fill="#ffffff" opacity="0.7" />
                  <circle cx={cx} cy={cy} r={r} fill="none" stroke="#04070f" strokeOpacity="0.45" strokeWidth="1" />
                </>
              );
            })()}
          </g>
        ) : (
          <g style={{ transformOrigin: "236px 236px", transform: `scale(${1 - 0.24 * start}, ${1 - 0.12 * start})` }}>
            <rect x="230" y="118" width="12" height={114} rx="2" fill={plan.metalColor} />
            <rect x="230" y="118" width="4" height={114} fill="#ffffff" opacity="0.22" />
            <rect x="238" y="118" width="4" height={114} fill="#04070f" opacity="0.16" />
            <rect x="230" y="118" width="12" height={114} rx="2" fill="none" stroke="#04070f" strokeOpacity="0.26" strokeWidth="1" />
            {plan.coat && (
              <>
                <rect x="230" y="118" width="12" height={114} rx="2" fill={plan.coat.color} opacity={0.78 * smooth(0.25, 0.75, p)} />
                <text x="252" y="152" fill="#cfd8e4" fontSize="9.5" opacity={smooth(0.4, 0.8, p)}>
                  {plan.coat.label}
                </text>
              </>
            )}
          </g>
        )}
        {Array.from({ length: 26 }, (_, i) => {
          const k = (p * rate + i / 26) % 1;
          return (
            <circle
              key={`b${i}`}
              cx={216 + ((i * 13) % 38)}
              cy={222 - k * 82}
              r={1.6 + (i % 3) * 0.8}
              fill="#ffffff"
              stroke="#7fa3cc"
              strokeOpacity="0.35"
              strokeWidth="0.6"
              opacity={start * (1 - k * 0.55) * 0.95}
            />
          );
        })}
      </Vessel>

      {/* 管口逸出的氢气：向上流动的小箭头 */}
      <GasPlume x={236} y={76} p={p} active={start} count={6} spread={30} rise={40} />
      <text x="264" y="68" fill="#9fd8ff" fontSize="10.5" opacity={0.35 + 0.65 * start}>
        H₂ ↑
      </text>

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        试管：{plan.acidLabel}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        {plan.metalLabel}
      </text>
      <text x="462" y="292" fill="#9fd8ff" fontSize="11" textAnchor="end" opacity={0.35 + 0.65 * start}>
        产生气泡
      </text>
    </g>
  );
}

/* --------------------------- 金属 + 盐溶液 --------------------------- */

function MetalSaltStage({ plan, p }: { plan: MetalSaltPlan; p: number }) {
  const id = plan.reactionId;
  const TUBE = tubePath(200, 88, 68, 238);
  const t = smooth(0.26, 0.92, p);
  const faded = mixColor(plan.solutionFrom, lighten(plan.solutionFrom, 0.5), smooth(0.15, 0.6, p));
  const solution = mixColor(faded, plan.solutionTo, t);
  const coat = smooth(0.32, 0.9, p);

  return (
    <g>
      <StageDefs id={id} liquid={solution} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={TUBE} />
        </clipPath>
      </defs>

      <Vessel
        id={id}
        d={TUBE}
        clipId={`clip-${id}`}
        rim={{ cx: 234, cy: 88, rx: 34, ry: 6 }}
        shine={{ x: 212, y1: 114, y2: 212 }}
      >
        <Liquid id={id} x={200} w={68} level={130} bottom={238} />
        {plan.liquidDeposit &&
          Array.from({ length: 6 }, (_, i) => (
            <ellipse key={`hg${i}`} cx={216 + i * 8} cy={230 - (i % 2) * 3} rx="4" ry="3" fill={plan.deposit} opacity={coat} />
          ))}
      </Vessel>

      {/* 金属条 */}
      {/* 金属条：从上往下浸入溶液 */}
      <g
        transform={`translate(0 ${-48 * (1 - smooth(0.04, 0.3, p))})`}
        style={{ transformOrigin: "234px 208px", transform: `scale(${1 - 0.16 * coat}, 1)` }}
      >
        <rect x="227" y="100" width="14" height="108" rx="2" fill={plan.metalColor} />
        <rect x="227" y="100" width="4.5" height="108" fill="#ffffff" opacity="0.22" />
        <rect x="236.5" y="100" width="4.5" height="108" fill="#04070f" opacity="0.16" />
        <rect x="227" y="100" width="14" height="108" rx="2" fill="none" stroke="#04070f" strokeOpacity="0.28" strokeWidth="1" />
        {plan.liquidDeposit ? (
          <></>
        ) : (
          <>
            {/* 析出层只长在浸入液面以下的那一段金属上 */}
            <rect x="227" y="132" width="14" height="76" rx="2" fill={plan.deposit} opacity={0.3 * coat} />
            {Array.from({ length: 15 }, (_, i) => {
              const on = smooth(0.3 + (i % 5) * 0.04, 0.5 + (i % 5) * 0.04, p);
              return (
                <circle
                  key={i}
                  cx={229 + (i % 2) * 8 + ((i * 5) % 3) - 1}
                  cy={136 + i * 5}
                  r={1.6 + (i % 3) * 0.5}
                  fill={plan.deposit}
                  opacity={on * 0.9}
                />
              );
            })}
          </>
        )}
      </g>

      {/* 浸入瞬间液面荡开 */}
      {p > 0.22 && p < 0.42 && (
        <ellipse
          cx="234"
          cy="130"
          rx={10 + (p - 0.22) * 140}
          ry={2 + (p - 0.22) * 26}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.35 * (1 - (p - 0.22) / 0.2)}
          strokeWidth="1.2"
        />
      )}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        试管：{plan.saltLabel}溶液
      </text>
      {/* 溶液颜色如实描述：无色、蓝色、浅绿色…不写“变浅”这种含糊说法 */}
      <text
        x="18"
        y="292"
        fill={t > 0.72 ? (plan.toColorName === "无色" ? "#c8d6e4" : plan.solutionTo) : "#8ea0bb"}
        fontSize="11"
      >
        {t > 0.72
          ? plan.fromColorName === plan.toColorName
            ? `溶液仍为${plan.toColorName}`
            : `溶液由${plan.fromColorName}变为${plan.toColorName}`
          : `原溶液 · ${plan.fromColorName}`}
      </text>
      <text x="462" y="292" fill="#a3b1c6" fontSize="11" textAnchor="end">
        {plan.metalLabel}表面 · {plan.depositLabel}
      </text>
    </g>
  );
}

/* ---------------------------- 高温还原 ---------------------------- */

function ReductionStage({ plan, p }: { plan: ReductionPlan; p: number }) {
  const id = plan.reactionId;
  const tubeD = "M110 150 H350 A22 22 0 0 1 350 194 H110 A22 22 0 0 1 110 150 Z";
  const heat = smooth(0.16, 0.3, p) * (1 - smooth(0.92, 0.98, p));
  const change = smooth(0.36, 0.88, p);
  const powder = mixColor(plan.powderFrom, plan.powderTo, change);
  // 只有通入气体（H₂ / CO）的装置才有进气导管；炭粉是混在粉末里的固体还原剂
  const hasGasInlet = /H₂|CO/.test(plan.gasLabel);
  // 尾气去向：H₂ 还原生成水蒸气，用无水硫酸铜检验；C / CO 还原生成 CO₂，通入石灰水
  const waterTest = plan.gasLabel === "H₂";
  const tailGas = plan.tailLabel ?? (waterTest ? "H₂O" : "CO₂");
  // 碳还原氧化铅生成的是 CO，通石灰水不会变浑浊，要改成点燃处理
  const coTail = tailGas === "CO" && !waterTest;
  const inflow = smooth(0.04, 0.16, p);
  const outflow = smooth(0.26, 0.42, p);
  const turbid = waterTest || coTail ? 0 : smooth(0.52, 0.92, p);
  const blue = waterTest ? smooth(0.52, 0.9, p) : 0;
  const OUT = "M350 172 H374 V240";
  const BEAKER = beakerPath(354, 190, 58, 264);
  const level = 208;

  return (
    <g>
      <StageDefs id={id} liquid={waterTest ? undefined : "#dcecf8"} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={tubeD} />
        </clipPath>
        <clipPath id={`clip-${id}-tail`}>
          <path d={waterTest ? tubePath(360, 200, 34, 262, 17) : BEAKER} />
        </clipPath>
      </defs>

      <Lamp id={id} cx={230} topY={222} lit={heat} wide flameScale={1.02} />

      {/* 硬质玻璃管 */}
      <Vessel id={id} d={tubeD} clipId={`clip-${id}`} shine={{ x: 128, y1: 158, y2: 186 }}>
        <rect x="110" y="150" width="240" height="44" fill="#ff9f43" opacity={0.06 * heat} />
        {/* 粉末堆：颗粒感 + 受热变色 */}
        <path d="M176 190 Q190 164 220 164 Q250 164 264 190 Z" fill={powder} />
        <rect x="176" y="182" width="88" height="8" fill={powder} />
        {Array.from({ length: 16 }, (_, i) => (
          <circle
            key={`g${i}`}
            cx={180 + ((i * 13) % 82)}
            cy={186 - (i % 4) * 6}
            r={1.6 + (i % 3) * 0.7}
            fill={lighten(powder, 0.22)}
            opacity="0.75"
          />
        ))}
        <ellipse cx="214" cy="172" rx="15" ry="4.5" fill="#ffffff" opacity={0.18} />
        {heat > 0 && <path d="M176 190 Q190 164 220 164 Q250 164 264 190 Z" fill="#ffb066" opacity={0.3 * heat} />}
      </Vessel>

      {/* 进气导管（只在通 H₂ / CO 时出现） */}
      {hasGasInlet && (
        <g>
          <line x1="54" y1="172" x2="108" y2="172" stroke="#8fa8c8" strokeWidth="6" strokeLinecap="round" />
          <line x1="54" y1="172" x2="108" y2="172" stroke="#ffffff" strokeWidth="1.4" strokeOpacity="0.3" strokeLinecap="round" />
          <GasFlow d="M58 172 H106" p={p} active={inflow} dur={1.5} count={2} size={0.8} trail={0.4} />
          <text x="20" y="160" fill="#9db1d8" fontSize="11">
            {plan.gasLabel}
          </text>
        </g>
      )}

      {/* 尾气导管 → 检验装置 */}
      <path d={OUT} fill="none" stroke="#8fa8c8" strokeWidth="4.5" strokeLinecap="round" />
      <path d={OUT} fill="none" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.25" strokeLinecap="round" />
      <GasFlow d={OUT} p={p} active={outflow} dur={1.9} count={3} size={0.85} />
      <text x="326" y="142" fill="#9fd8ff" fontSize="10">
        {tailGas} →
      </text>

      {coTail ? (
        <>
          {/* 尾气 CO：直接点燃，蓝色火焰 */}
          <line x1="374" y1="240" x2="374" y2="248" stroke="#8fa8c8" strokeWidth="4.5" strokeLinecap="round" />
          {/* CO 在管口直接点燃：向上燃烧的蓝色小焰 */}
          <g opacity={smooth(0.5, 0.7, p)}>
            <ellipse cx="374" cy="243" rx="15" ry="9" fill="#4a7cf0" opacity="0.3" />
            <path
              d="M374 214 C381 224 384 232 379 239 C376 243 371 243 368 239 C363 233 368 222 374 214 Z"
              fill="#5b8dfa"
              opacity="0.92"
            />
            <path
              d="M374 224 C378 230 379 234 376 238 C374.5 240 372 239.5 370.5 237 C368.5 233 371 228 374 224 Z"
              fill="#e2eeff"
              opacity="0.9"
            />
          </g>
          <text x="396" y="238" fill="#8ea0bb" fontSize="9.5">
            CO 尾气
          </text>
          <text x="396" y="252" fill="#8ec4ff" fontSize="9.5" opacity={smooth(0.55, 0.75, p)}>
            点燃除去
          </text>
        </>
      ) : waterTest ? (
        <>
          {/* 无水硫酸铜：白色粉末遇水变蓝 */}
          <Vessel
            id={`${id}-w`}
            d={tubePath(360, 200, 34, 262, 17)}
            rim={{ cx: 377, cy: 200, rx: 17, ry: 4 }}
            shine={{ x: 367, y1: 214, y2: 248 }}
          >
            <ellipse cx="377" cy="252" rx="14" ry="6" fill={mixColor("#eef4fb", "#3f7fd6", blue)} />
            <ellipse cx="377" cy="247" rx="12" ry="5.4" fill={mixColor("#fbfdff", "#7db5ee", blue)} />
            <rect x="360" y="224" width="34" height="28" fill="#ffffff" opacity={0.1 + 0.28 * blue} />
          </Vessel>
          <text x="400" y="230" fill="#8ea0bb" fontSize="9.5">
            无水 CuSO₄
          </text>
          <text x="400" y="244" fill="#8ec4ff" fontSize="9.5" opacity={blue}>
            变蓝
          </text>
        </>
      ) : (
        <>
          {/* 石灰水烧杯：导管口冒泡 + 变浑浊 */}
          <Vessel
            id={id}
            d={BEAKER}
            clipId={`clip-${id}-tail`}
            rim={{ cx: 383, cy: 190, rx: 29, ry: 5.5 }}
            shine={{ x: 363, y1: 206, y2: 254 }}
          >
            <Liquid id={id} x={354} w={58} level={level} bottom={264} />
            <rect x="354" y={level} width="58" height={264 - level} fill="#ffffff" opacity={0.1 + 0.6 * turbid} />
            <ellipse cx="383" cy="259" rx={26} ry={4.5} fill="#ffffff" opacity={0.12 + 0.45 * turbid} />
            {/* 从导管口冒出的气泡：贴着管口上升、到液面破掉 */}
            {Array.from({ length: 8 }, (_, i) => {
              const k = (p * 2.6 + i / 8) % 1;
              return (
                <circle
                  key={`tb${i}`}
                  cx={374 + Math.sin((p + i) * 4) * 3.4}
                  cy={238 - k * (238 - level - 2)}
                  r={1.5 + (i % 3) * 0.7}
                  fill="#ffffff"
                  opacity={outflow * (1 - k) * 0.8}
                />
              );
            })}
          </Vessel>
          <text x="418" y="232" fill="#8ea0bb" fontSize="9.5">
            石灰水
          </text>
          <text x="418" y="246" fill="#dfeaf5" fontSize="9.5" opacity={turbid}>
            变浑浊
          </text>
        </>
      )}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        硬质玻璃管 · 高温
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        固体：{plan.powderLabel}
      </text>
      <text x="462" y="292" fill="#c9d1da" fontSize="11" textAnchor="end" opacity={0.45 + 0.55 * change}>
        {plan.productLabel}
      </text>
    </g>
  );
}

/* --------------------------- 通气入液 --------------------------- */

function GasInStage({ plan, p }: { plan: GasInPlan; p: number }) {
  const id = plan.reactionId;
  const TUBE = tubePath(190, 92, 80, 246);
  const flow = smooth(0.12, 0.28, p);
  const result = smooth(0.32, 0.9, p);
  const seq = plan.gasSequence;
  const dual = plan.gasDual;
  const phase1 = smooth(0.06, 0.22, p) * (1 - smooth(0.4, 0.55, p));
  const phase2 = smooth(0.46, 0.62, p);
  const tubes = seq
    ? [
        { x: 212, gas: seq[0], active: phase1 },
        { x: 248, gas: seq[1], active: phase2 },
      ]
    : dual
      ? [
          { x: 212, gas: dual[0], active: flow },
          { x: 248, gas: dual[1], active: flow },
        ]
      : [{ x: 230, gas: { label: plan.gasLabel, color: plan.gasColor }, active: flow }];
  const cloud = plan.effect === "turbid" ? 0.85 * result : plan.effect === "clear" ? 0.85 * (1 - result) : 0;
  const level = 134;
  // 染色的反应要让液体本身变色，只叠一层半透明色会跟浅蓝底液混成脏色
  const liquidColor =
    plan.effect === "tint" && plan.tintColor
      ? mixColor(plan.solutionColor, plan.tintColor, result)
      : plan.effect === "turbid"
        ? mixColor(plan.solutionColor, plan.resultColor, 0.55 * result)
        : plan.solutionColor;

  return (
    <g>
      <StageDefs id={id} liquid={liquidColor} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={TUBE} />
        </clipPath>
        <linearGradient id={`cloud-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={plan.resultColor} stopOpacity="1" />
          <stop offset="100%" stopColor={plan.resultColor} stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <Vessel
        id={id}
        d={TUBE}
        clipId={`clip-${id}`}
        rim={{ cx: 230, cy: 92, rx: 40, ry: 6 }}
        shine={{ x: 204, y1: 116, y2: 214 }}
      >
        <Liquid id={id} x={190} w={80} level={level} bottom={246} />
        {/* 有色气体：进入管内的气体先在上方气相区显色，随吸收逐渐变浅（F₂ 淡黄绿） */}
        {plan.gasColor !== "#c3d2e6" && (
          <rect
            x="190"
            y="96"
            width="80"
            height={level - 96}
            fill={plan.gasColor}
            opacity={(1 - 0.8 * result) * (0.35 + 0.5 * flow)}
          />
        )}
        {cloud > 0.01 && <rect x="190" y={level} width="80" height={246 - level} fill={`url(#cloud-${id})`} opacity={cloud} />}
        {plan.effect === "tint" && plan.tintColor && (
          <g opacity={result}>
            <rect x="190" y={level} width="80" height={246 - level} fill={plan.tintColor} opacity="0.3" />
            <ellipse cx="230" cy={level + 42} rx="36" ry="26" fill={lighten(plan.tintColor, 0.3)} opacity="0.3" filter={`url(#blur-${id})`} />
            <ellipse cx="230" cy="224" rx="34" ry="20" fill={plan.tintColor} opacity="0.3" filter={`url(#blur-${id})`} />
          </g>
        )}
        {/* 析出的固体沉淀（硫、铁锈、CuS/PbS/HgS 等） */}
        {(plan.precipitate || plan.effect === "turbid") &&
          (() => {
            const ppColor = plan.precipitate?.color ?? plan.resultColor;
            return (
              <g opacity={smooth(0.45, 0.9, p)}>
                {Array.from({ length: 12 }, (_, i) => (
                  <ellipse
                    key={`pp${i}`}
                    cx={198 + ((i * 17) % 64)}
                    cy={238 - (i % 3) * 2}
                    rx={3.6 + (i % 2) * 1.4}
                    ry={2 + (i % 2) * 0.6}
                    fill={ppColor}
                    opacity={0.85}
                  />
                ))}
                <ellipse cx={230} cy={242} rx={32} ry={4.5} fill={ppColor} opacity="0.75" />
              </g>
            );
          })()}
        {plan.effect === "turbid" &&
          Array.from({ length: 14 }, (_, i) => {
            const k = clamp01((p - 0.4 - i * 0.018) / 0.4);
            return (
              <circle
                key={`c${i}`}
                cx={198 + ((i * 19) % 62)}
                cy={level + 10 + k * (240 - level)}
                r={1.8 + (i % 3) * 0.8}
                fill={plan.resultColor}
                opacity={0.5 * k}
              />
            );
          })}
        {Array.from({ length: 18 }, (_, i) => {
          const k = (p * 2.4 + i / 18) % 1;
          return (
            <circle
              key={`b${i}`}
              cx={206 + ((i * 17) % 44)}
              cy={238 - k * (238 - level)}
              r={1.4 + (i % 3) * 0.7}
              fill="#ffffff"
              opacity={flow * (1 - k) * 0.85}
            />
          );
        })}
      </Vessel>

      {/* 导管：单导管 / 顺序双导管 / 同时双导管 */}
      {tubes.map((t, i) => (
        <g key={i}>
          <path
            d={`M${t.x} 46 V236`}
            fill="none"
            stroke="#8fa8c8"
            strokeWidth="6"
            strokeLinecap="round"
            opacity={t.active > 0.05 ? 1 : 0.35}
          />
          <path d={`M${t.x} 46 V236`} fill="none" stroke="#ffffff" strokeWidth="1.4" strokeOpacity="0.3" strokeLinecap="round" />
          <GasFlow d={`M${t.x} 46 V142`} p={p} active={t.active} dur={1.6} count={3} size={0.85} color={t.gas.color} />
          <text x={t.x + 8} y="42" fill="#9db1d8" fontSize="11" opacity={0.35 + 0.65 * t.active}>
            {t.gas.label}
          </text>
        </g>
      ))}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        试管：{plan.solutionLabel}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        {plan.status
          ? plan.status
          : plan.effect === "turbid"
          ? "溶液变浑浊"
          : plan.effect === "clear"
            ? "悬浊液逐渐变澄清"
            : plan.effect === "tint"
              ? `溶液变为${plan.tintName ?? "有色"}`
              : "气体被吸收，无明显现象"}
      </text>
      <text x="462" y="292" fill="#9fd8ff" fontSize="11" textAnchor="end" opacity={0.35 + 0.65 * flow}>
        {plan.testNote ?? `通入 ${plan.gasLabel}`}
      </text>
    </g>
  );
}

/* --------------------------- 固体 + 液体试剂 --------------------------- */

function ReagentStage({ plan, p }: { plan: ReagentPlan; p: number }) {
  const id = plan.reactionId;
  const TOP = 58;
  const BOTTOM = 218;
  const TUBE = tubePath(202, TOP, 66, BOTTOM);
  const level = 146;
  const solidY = 206;
  const change = smooth(0.32, 0.9, p);
  const heat = smooth(0.08, 0.2, p) * (1 - smooth(0.9, 0.97, p));
  const liquidColor = mixColor(plan.reagentColor, plan.afterColor, change);
  const bubbles = plan.gas ? smooth(0.28, 0.46, p) : 0;
  const solidFade = 1 - plan.dissolve * change;
  const gasOn = plan.gas ? smooth(0.34, 0.72, p) : 0;
  const strong = plan.heat === "strong";

  return (
    <g>
      <StageDefs id={id} liquid={liquidColor} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={TUBE} />
        </clipPath>
      </defs>

      {plan.heat !== "none" && (
        <Lamp id={id} cx={235} topY={228} lit={heat} wide={strong} flameScale={strong ? 0.95 : 0.8} />
      )}

      <Vessel
        id={id}
        d={TUBE}
        clipId={`clip-${id}`}
        rim={{ cx: 235, cy: TOP, rx: 33, ry: 6 }}
        shine={{ x: 212, y1: TOP + 24, y2: BOTTOM - 20 }}
      >
        <Liquid id={id} x={204} w={62} level={level} bottom={214} />

        {/* 溶液变白浊：整管液体呈乳白色悬浊，并带悬浮细颗粒 */}
        {(plan.precipitate || /白浊|浑浊/.test(plan.afterColorName)) && (
          <g opacity={0.55 * change}>
            <rect x="204" y={level} width="62" height={214 - level} fill={lighten(plan.afterColor, 0.35)} opacity="0.75" />
            {Array.from({ length: 10 }, (_, i) => (
              <circle
                key={`ms${i}`}
                cx={208 + ((i * 17) % 54)}
                cy={152 + ((i * 23) % 56)}
                r={1.4 + (i % 3) * 0.8}
                fill="#ffffff"
                opacity={0.5 + (i % 4) * 0.12}
              />
            ))}
          </g>
        )}

        {/* 液面上方的气体（有色气体充满管内） */}
        {plan.gas?.color && (
          <g opacity={gasOn}>
            <rect x="203" y={TOP + 6} width="64" height={level - TOP - 6} fill={plan.gas.color} opacity="0.5" />
            <ellipse cx="230" cy={TOP + 44} rx="26" ry="18" fill={lighten(plan.gas.color, 0.25)} opacity="0.4" filter={`url(#blur-${id})`} />
          </g>
        )}

        {/* 固体样品 */}
        <g opacity={0.2 + 0.8 * Math.max(0.05, solidFade)}>
          {plan.solidForm === "strip" ? (
            <g>
              <rect x="228" y={level + 6} width="14" height={solidY - level} rx="3" fill={plan.solidBefore} />
              <rect x="228" y={level + 6} width="4" height={solidY - level} fill="#ffffff" opacity="0.25" />
              <rect
                x="228"
                y={level + 6}
                width="14"
                height={solidY - level}
                rx="3"
                fill={lighten(plan.solidAfter, 0.08)}
                opacity={0.7 * change}
              />
            </g>
          ) : (
            <g>
              <ellipse cx="235" cy={solidY} rx={22 * (0.5 + 0.5 * solidFade) + 4} ry={9 * solidFade + 2} fill={mixColor(plan.solidBefore, plan.solidAfter, change)} />
              <ellipse cx="228" cy={solidY - 5} rx="9" ry="5" fill={lighten(mixColor(plan.solidBefore, plan.solidAfter, change), 0.18)} opacity="0.8" />
            </g>
          )}
        </g>

        {/* 气泡：从固体表面升起 */}
        {plan.gas &&
          Array.from({ length: plan.intense ? 18 : 11 }, (_, i) => {
            const k = (p * 2.2 + i / 12) % 1;
            return (
              <circle
                key={`rb${i}`}
                cx={216 + ((i * 13) % 40)}
                cy={solidY - 8 - k * (solidY - level - 4)}
                r={1.5 + (i % 3) * 0.7}
                fill="#eaf6ff"
                opacity={bubbles * (1 - k * 0.4)}
              />
            );
          })}

        {/* 生成沉淀：白色胶状物沉在底部 */}
        {plan.precipitate && (
          <g opacity={smooth(0.4, 0.9, p)}>
            <ellipse cx="235" cy="210" rx="28" ry="8" fill={plan.precipitate.color} opacity="0.85" />
            <ellipse cx="231" cy="205" rx="16" ry="6" fill={lighten(plan.precipitate.color, 0.2)} opacity="0.7" />
          </g>
        )}

        {plan.heat !== "none" && (
          <ellipse cx="235" cy={solidY + 2} rx="30" ry="14" fill="#ff9f43" opacity={0.1 * heat} filter={`url(#soft-${id})`} />
        )}
      </Vessel>

      {/* 管口气体逸出 */}
      {plan.gas && (
        <GasPlume
          x={235}
          y={TOP - 4}
          p={p}
          active={smooth(0.3, 0.5, p) * (1 - smooth(0.92, 0.99, p))}
          count={5}
          spread={26}
          rise={30}
          color={plan.gas.color ?? "#cfe0f0"}
        />
      )}

      {plan.exothermic &&
        [188, 282].map((x, i) => {
          const on = smooth(0.2 + i * 0.05, 0.4 + i * 0.05, p);
          const wob = Math.sin(p * 14 + i * 2.1) * 2.4;
          return (
            <path
              key={`rh${i}`}
              d={`M${x} ${solidY - 4} q${5 + wob} -8 0 -16 q${-5 + wob} -8 0 -16`}
              fill="none"
              stroke="#ffbe86"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity={0.4 * on}
            />
          );
        })}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        试管 · {plan.reagentLabel}
        {plan.heat === "lamp" ? " · 加热" : ""}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        固体：{plan.solidLabel}
      </text>
      {/* 右侧状态：右对齐到试管右边，长文案不会溢出画布 */}
      <text
        x="468"
        y="120"
        fill="#9fd8ff"
        fontSize="10"
        textAnchor="end"
        opacity={0.4 + 0.6 * change}
      >
        {plan.status ?? `溶液 → ${plan.afterColorName}`}
      </text>
      <text x="462" y="292" fill="#9db1d8" fontSize="10" textAnchor="end">
        {plan.note}
      </text>
    </g>
  );
}

/* ------------------------------ 有机反应 ------------------------------ */

function OrganicStage({ plan, p }: { plan: OrganicPlan; p: number }) {
  const id = plan.reactionId;
  const FLASK = "M222 104 h26 v34 a58 58 0 1 1 -26 0 z";
  const liquid = mixColor(plan.liquidFrom, plan.liquidTo, smooth(0.3, 0.92, p));
  const boil = smooth(0.28, 0.5, p);
  // 常温、不放气的有机反应不该冒气泡
  const bubbleGas = Boolean(plan.gas && /H₂|CO₂|C₂H₄|C₂H₂|O₂|NH₃/.test(plan.gas.label));
  const bub = plan.heat !== "none" ? boil : bubbleGas ? smooth(0.35, 0.62, p) : 0;
  const heatOn = smooth(0.08, 0.2, p);
  const lightOn = smooth(0.06, 0.22, p);
  const layerOn = plan.layers ? smooth(0.55, 0.95, p) : 0;

  return (
    <g>
      <StageDefs id={id} liquid={liquid} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={FLASK} />
        </clipPath>
      </defs>

      {/* 水浴 / 酒精灯 */}
      {plan.heat === "bath" ? (
        <g>
          <rect x="168" y="238" width="134" height="34" rx="5" fill="#cfe0f3" fillOpacity="0.08" stroke="#7fa3cc" strokeOpacity="0.5" strokeWidth="1.6" />
          <rect x="170" y="252" width="130" height="18" fill="#7fb6d8" opacity="0.35" />
          <Lamp id={id} cx={235} topY={288} lit={heatOn} wide flameScale={0.6} />
          <text x="235" y="234" fill="#9fd8ff" fontSize="9" textAnchor="middle" opacity={0.7}>
            水浴
          </text>
        </g>
      ) : plan.heat === "lamp" ? (
        <Lamp id={id} cx={235} topY={272} lit={heatOn} flameScale={0.72} />
      ) : null}

      {/* 冷凝管 */}
      {plan.reflux && (
        <g>
          <rect x="219" y="26" width="32" height="76" rx="6" fill="#cfe0f3" fillOpacity="0.08" stroke="#7fa3cc" strokeOpacity="0.5" strokeWidth="1.4" />
          <line x1="235" y1="30" x2="235" y2="98" stroke="#9fb6d0" strokeWidth="3" />
          {Array.from({ length: 5 }, (_, i) => (
            <circle key={`cf${i}`} cx={235} cy={36 + i * 14} r="2" fill="#cfe6ff" opacity={0.5 * boil} />
          ))}
          <text x="262" y="34" fill="#8ea0bb" fontSize="9">
            冷凝管
          </text>
        </g>
      )}

      {/* 光照：甲烷氯气取代、苯与氯气加成都要有光源 */}
      {plan.light && (
        <g opacity={lightOn}>
          <rect x="200" y="10" width="70" height="12" rx="6" fill="#dfe9ff" opacity="0.9" />
          <rect x="205" y="12.5" width="60" height="4" rx="2" fill="#ffffff" opacity="0.85" />
          {Array.from({ length: 6 }, (_, i) => (
            <line
              key={`lv${i}`}
              x1={208 + i * 11}
              y1="24"
              x2={202 + i * 13}
              y2="92"
              stroke="#dbe9ff"
              strokeWidth="1.3"
              strokeOpacity={0.22 + 0.1 * Math.sin(p * 5 + i)}
            />
          ))}
          <text x="235" y="8" fill="#9fd8ff" fontSize="9" textAnchor="middle">
            光照
          </text>
        </g>
      )}

      <Vessel
        id={id}
        d={FLASK}
        clipId={`clip-${id}`}
        rim={{ cx: 235, cy: 104, rx: 13, ry: 4 }}
        shine={{ x: 196, y1: 160, y2: 214 }}
      >
        <Liquid id={id} x={176} w={118} level={176} bottom={250} />

        {/* 回流冷凝液滴沿着管壁落下 */}
        {plan.reflux &&
          Array.from({ length: 3 }, (_, i) => {
            const k = (p * 1.6 + i / 3) % 1;
            return <circle key={`rd${i}`} cx={235} cy={44 + k * 56} r={2.2} fill="#dff0ff" opacity={0.5 * boil * (1 - k * 0.5)} />;
          })}

        {/* 沸腾气泡 */}
        {Array.from({ length: 10 }, (_, i) => {
          const k = (p * 2 + i / 10) % 1;
          return (
            <circle
              key={`ob${i}`}
              cx={190 + ((i * 19) % 92)}
              cy={238 - k * 58}
              r={1.6 + (i % 3) * 0.8}
              fill="#eaf6ff"
              opacity={bub * (1 - k * 0.5) * 0.8}
            />
          );
        })}

        {/* 分层：上层油状产物 */}
        {plan.layers && layerOn > 0.02 && plan.layerSide === "bottom" && (
          <g opacity={layerOn}>
            {/* 苯胺密度略大于水，无色的油状产物沉在瓶底 */}
            <rect x="176" y={240 - 26 * layerOn} width="118" height={26 * layerOn} fill="#f6efcf" opacity="0.75" />
            <rect x="176" y={240 - 26 * layerOn} width="118" height="1.4" fill="#ffffff" opacity="0.45" />
          </g>
        )}
        {plan.layers && layerOn > 0.02 && plan.layerSide === "top" && (
          <g opacity={layerOn}>
            <rect x="176" y={176} width="118" height={12 + 4 * layerOn} fill={plan.liquidTo} opacity="0.85" />
            <rect x="176" y={176 + 12 + 4 * layerOn} width="118" height="1.4" fill="#ffffff" opacity="0.35" />
          </g>
        )}

        {/* 瓶底析出的沉淀（三溴苯酚白、MnO₂ 棕黑等） */}
        {plan.precipitate &&
          (() => {
            const pp = plan.precipitate!;
            const on = smooth(0.55, 0.92, p);
            return (
              <g opacity={on}>
                <ellipse cx="235" cy="242" rx="40" ry="6" fill={pp.color} opacity="0.9" />
                <ellipse cx="235" cy="239" rx="34" ry="5" fill="#ffffff" opacity="0.12" />
                {Array.from({ length: 12 }, (_, i) => (
                  <circle
                    key={`pp${i}`}
                    cx={192 + ((i * 17) % 86)}
                    cy={234 + ((i * 11) % 12)}
                    r={1.5 + (i % 3) * 0.7}
                    fill={pp.color}
                    opacity="0.85"
                  />
                ))}
              </g>
            );
          })()}

        {/* 内壁沉积的固体（甲烷裂解炭黑等） */}
        {plan.deposit &&
          (() => {
            const dp = plan.deposit!;
            const on = smooth(0.45, 0.9, p);
            return (
              <g opacity={on}>
                <rect x="182" y="150" width="6" height="96" fill={dp.color} opacity="0.4" />
                <rect x="282" y="150" width="6" height="96" fill={dp.color} opacity="0.4" />
                <ellipse cx="235" cy="246" rx="44" ry="6" fill={dp.color} opacity="0.85" />
                {Array.from({ length: 12 }, (_, i) => (
                  <circle
                    key={`dp${i}`}
                    cx={190 + ((i * 16) % 90)}
                    cy={228 + ((i * 12) % 16)}
                    r={1.5 + (i % 3) * 0.7}
                    fill={dp.color}
                    opacity="0.85"
                  />
                ))}
              </g>
            );
          })()}
      </Vessel>

      {plan.gas && (
        <GasPlume
          x={235}
          y={plan.reflux ? 22 : 100}
          p={p}
          active={smooth(0.35, 0.6, p)}
          count={4}
          spread={22}
          rise={26}
          color={plan.gas.color ?? "#cfe0f0"}
        />
      )}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        烧瓶 · {plan.reactantLabel}
      </text>
      <text x="300" y="120" fill="#9fd8ff" fontSize="10">
        {plan.changeLabel ??
          (plan.layers
            ? "出现油状分层"
            : plan.liquidFrom !== plan.liquidTo
              ? "溶液颜色发生变化"
              : plan.gas
                ? `逸出 ${plan.gas.label}`
                : plan.light
                  ? "光照下发生取代"
                  : "溶液保持澄清")}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        生成：{plan.productLabel}
      </text>
      <text x="462" y="292" fill="#9db1d8" fontSize="10" textAnchor="end">
        {plan.light ? "光照" : plan.heat === "bath" ? "水浴加热" : plan.heat === "lamp" ? "加热回流" : "常温"}
      </text>
    </g>
  );
}

/* ------------------------------ 加聚 / 缩聚 ------------------------------ */

function PolymerStage({ plan, p }: { plan: PolymerPlan; p: number }) {
  const id = plan.reactionId;
  const join = smooth(0.12, 0.9, p);
  const appear = smooth(0.04, 0.22, p);
  const n = 6;
  const y = 186;
  const VESSEL = beakerPath(56, 96, 368, 264);
  const beads = Array.from({ length: n }, (_, i) => {
    const x = 96 + i * 54;
    const k = clamp01((join - i * 0.08) / 0.35);
    return { x, k, i };
  });

  return (
    <g>
      <StageDefs id={id} liquid={plan.polymerColor} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={VESSEL} />
        </clipPath>
        <radialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4fd1c5" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#4fd1c5" stopOpacity="0" />
        </radialGradient>
      </defs>

      <Vessel
        id={id}
        d={VESSEL}
        clipId={`clip-${id}`}
        rim={{ cx: 240, cy: 96, rx: 184, ry: 7 }}
        shine={{ x: 68, y1: 126, y2: 250 }}
      >
        <Liquid id={id} x={56} w={368} level={136} bottom={264} />
        {/* 溶液里的链段光泽 */}
        <ellipse cx="240" cy={y} rx="150" ry="34" fill={`url(#glow-${id})`} opacity={0.5 + 0.5 * join} />
      </Vessel>

      <g opacity={0.2 + 0.8 * appear}>
        {beads.map(({ x, k, i }) => (
          <g key={`bd${i}`}>
            {/* 双键：加聚时打开 */}
            {plan.mode === "add" && k < 0.5 && (
              <g opacity={1 - k * 2}>
                <line x1={x - 5} y1={y + 8} x2={x - 5} y2={y - 8} stroke="#9fd8ff" strokeWidth="2" />
                <line x1={x + 5} y1={y + 8} x2={x + 5} y2={y - 8} stroke="#9fd8ff" strokeWidth="2" />
              </g>
            )}
            <circle cx={x} cy={y} r={13} fill={plan.polymerColor} stroke="#4fd1c5" strokeWidth="1.8" strokeOpacity={0.5 + 0.5 * k} />
            <circle cx={x - 3} cy={y - 4} r="3" fill="#9fd8ff" opacity="0.5" />
            {i > 0 && (
              <line
                x1={x - 54 + 13}
                y1={y}
                x2={x - 13}
                y2={y}
                stroke="#4fd1c5"
                strokeWidth="2.6"
                opacity={k}
                strokeDasharray="26"
                strokeDashoffset={26 * (1 - k)}
              />
            )}
            {plan.mode === "condense" && i > 0 && k > 0.6 && (
              <text x={x - 27} y={y + 34} fill="#8fb0d0" fontSize="9" textAnchor="middle" opacity={(k - 0.6) / 0.4}>
                −{plan.byproduct}
              </text>
            )}
          </g>
        ))}
      </g>

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        {plan.mode === "add" ? "加聚反应" : "缩聚反应"} · n 个单体连成长链
      </text>
      <text x="240" y="86" fill="#9fd8ff" fontSize="10" textAnchor="middle">
        单体 {plan.monomerLabel}
      </text>
      <text x="240" y="246" fill="#cfeaff" fontSize="11" textAnchor="middle" opacity={0.35 + 0.65 * join}>
        聚合物 {plan.polymerLabel}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        单体：{plan.monomerLabel}
      </text>
      <text x="462" y="292" fill="#9db1d8" fontSize="10" textAnchor="end">
        {plan.mode === "add" ? "双键打开，相互加成" : `脱去 ${plan.byproduct} 缩合`}
      </text>
    </g>
  );
}

/* --------------------------- 两种溶液混合 --------------------------- */

/** 银镜反应：银附着在洁净试管内壁，形成光亮银膜；不是底部沉淀 */
function SilverMirrorStage({ plan, p }: { plan: SilverMirrorPlan; p: number }) {
  const id = plan.reactionId;
  const TUBE = tubePath(202, 88, 66, 238);
  const level = 134;
  const react = smooth(0.3, 0.9, p);
  const filmH = (234 - level) * react;
  const heat = smooth(0.2, 0.45, p);

  return (
    <g>
      <StageDefs id={id} liquid="#a6cde8" />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={TUBE} />
        </clipPath>
        <linearGradient id={`mirror-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#d5dde5" />
          <stop offset="55%" stopColor="#eef2f6" />
          <stop offset="100%" stopColor="#c3ccd6" />
        </linearGradient>
      </defs>

      {/* 水浴烧杯：试管下半截浸在烧杯的温水里 */}
      <g>
        <rect
          x="176"
          y="204"
          width="118"
          height="46"
          rx="7"
          fill="#cfe0f3"
          fillOpacity="0.08"
          stroke="#7fa3cc"
          strokeOpacity="0.5"
          strokeWidth="1.6"
        />
        <rect x="178" y="224" width="114" height="24" fill="#7fb6d8" opacity="0.36" />
        <ellipse cx="235" cy="224" rx="57" ry="3" fill="#cfe6ff" opacity="0.35" />
        <text x="235" y="200" fill="#9fd8ff" fontSize="9" textAnchor="middle" opacity={0.7}>
          水浴
        </text>
      </g>

      {/* 水浴加热：液面上方的蒸汽 */}
      {heat > 0.02 && (
        <g opacity={0.55 * heat}>
          {[219, 235, 251].map((x, i) => (
            <path
              key={`st${i}`}
              d={`M${x} 78 q5 -8 0 -16 q-5 -8 0 -16`}
              fill="none"
              stroke="#cfe0f0"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          ))}
          <text x="235" y="52" fill="#9fd8ff" fontSize="9" textAnchor="middle" opacity={0.8}>
            水浴加热（蒸汽）
          </text>
        </g>
      )}

      <Vessel
        id={id}
        d={TUBE}
        clipId={`clip-${id}`}
        rim={{ cx: 235, cy: 88, rx: 33, ry: 6 }}
        shine={{ x: 212, y1: 112, y2: 214 }}
      >
        <Liquid id={id} x={204} w={62} level={level} bottom={234} />

        {/* 银镜：沿左右管壁自下而上生长的光亮银膜（贴壁，不沉底） */}
        {react > 0.02 && (
          <g opacity={react}>
            {/* 左壁银膜（外侧偏暗、内侧发亮，做出金属厚度） */}
            <rect x="203" y={234 - filmH} width="10" height={filmH} fill="#c6cfd8" />
            <rect x="205" y={234 - filmH} width="7" height={filmH} fill={`url(#mirror-${id})`} />
            {/* 右壁银膜 */}
            <rect x="257" y={234 - filmH} width="10" height={filmH} fill="#c6cfd8" />
            <rect x="258" y={234 - filmH} width="7" height={filmH} fill={`url(#mirror-${id})`} />
            {/* 管底内壁银膜（贴底弧，不堆积成沉淀） */}
            <ellipse cx="235" cy="230" rx="31" ry="8" fill={`url(#mirror-${id})`} opacity="0.95" />
            <ellipse cx="235" cy="228" rx="24" ry="5" fill="#ffffff" opacity="0.22" />
            {/* 金属高光竖条 */}
            <rect x="206.5" y={234 - filmH} width="1.6" height={filmH} fill="#ffffff" opacity="0.6" />
            <rect x="259.5" y={234 - filmH} width="1.6" height={filmH} fill="#ffffff" opacity="0.6" />
          </g>
        )}
      </Vessel>

      {/* 水浴加热用的酒精灯（烧杯下方） */}
      <Lamp id={id} cx={235} topY={254} lit={heat} wide flameScale={0.6} />

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        试管：{plan.liquidLabel}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        {plan.productLabel}
      </text>
      <text x="462" y="292" fill="#9fd8ff" fontSize="11" textAnchor="end" opacity={clamp01((react - 0.4) / 0.4)}>
        {plan.status}
      </text>
    </g>
  );
}

function MixStage({ plan, p }: { plan: MixPlan; p: number }) {
  const id = plan.reactionId;
  const BEAKER = beakerPath(168, 124, 144, 264);
  const level = 156;
  const pour = smooth(0.1, 0.3, p);
  const react = smooth(0.36, 0.9, p);
  const solution =
    plan.effect === "colorChange" || plan.effect === "precipitate"
      ? mixColor(plan.colorA, plan.solutionAfter, react)
      : plan.colorA;
  // 沉淀析出后溶液里只剩无色盐，画面要跟着褪色，不能还是一杯浓蓝
  const bleach = plan.afterColorName === "无色" && plan.effect !== "none" ? smooth(0.35, 0.95, react) : 0;
  // 两段式：沉淀先生成（0.3–0.55）再被过量试剂溶解（0.62–0.92）
  const midGrow = plan.intermediate ? smooth(0.3, 0.55, p) : 0;
  const midGone = plan.intermediate ? smooth(0.62, 0.92, p) : 0;
  const midAmt = midGrow * (1 - midGone);
  // 深色沉淀（普鲁士蓝、滕氏蓝、Ni(DMG)₂）不能过度提亮，否则会看成灰白絮状物
  const lumOf = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return ((n >> 16 & 255) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114) / 255;
  };
  const deepPrecip = lumOf(plan.resultColor) < 0.45;
  // 深色沉淀少提亮（否则普鲁士蓝、Ni(DMG)₂ 会被冲成灰白絮状物）
  const pSoft = (c: string, k: number) =>
    mixColor(c, "#ffffff", deepPrecip ? Math.min(0.1, k * 0.2) : k);
  const ramp = plan.colorRamp;
  const rampAt = (t: number) => {
    if (!ramp || ramp.length < 2) return plan.resultColor;
    const seg = Math.min(ramp.length - 2, Math.floor(t * (ramp.length - 1)));
    const local = t * (ramp.length - 1) - seg;
    return mixColor(ramp[seg], ramp[seg + 1], clamp01(local));
  };
  const precip = ramp ? rampAt(react) : plan.resultColor;

  return (
    <g>
      <StageDefs id={id} liquid={solution} />
      <StageBackdrop id={id} />
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={BEAKER} />
        </clipPath>
      </defs>

      <Vessel
        id={id}
        d={BEAKER}
        clipId={`clip-${id}`}
        rim={{ cx: 240, cy: 124, rx: 72, ry: 6 }}
        shine={{ x: 180, y1: 148, y2: 226 }}
      >
        <g opacity={1 - 0.58 * bleach}>
          <Liquid id={id} x={168} w={144} level={level} bottom={264} />
        </g>

        {/* 滴入瞬间液面的扩散与混色 */}
        {pour > 0.02 && (
          <ellipse cx="240" cy={level + 2} rx={16 * pour} ry={3.4 * pour} fill={plan.colorB} opacity={0.45 * pour * (1 - smooth(0.4, 0.62, p))} />
        )}

        {plan.bubbles &&
          Array.from({ length: 20 }, (_, i) => {
            const k = (p * 2.3 + i / 20) % 1;
            return (
              <circle
                key={`b${i}`}
                cx={182 + ((i * 19) % 124)}
                cy={254 - k * (254 - level)}
                r={1.6 + (i % 3) * 0.9}
                fill="#ffffff"
                opacity={react * (1 - k * 0.5) * 0.9}
              />
            );
          })}

        {/* 两段式：先生成、后溶解的中间沉淀（Ni(OH)₂ → 溶于过量氨水） */}
        {plan.intermediate && midAmt > 0.01 && (
          <g opacity={midAmt}>
            <rect x="168" y={level} width="144" height={264 - level} fill={plan.intermediate!.color} opacity="0.18" />
            <g filter={`url(#blur-${id})`}>
              {Array.from({ length: 6 }, (_, i) => (
                <ellipse
                  key={`mi${i}`}
                  cx={186 + i * 22}
                  cy={232 - (i % 2) * 8}
                  rx={22}
                  ry={10}
                  fill={plan.intermediate!.color}
                  opacity={0.7}
                />
              ))}
            </g>
            <text x="392" y="210" fill={plan.intermediate!.color} fontSize="9.5" opacity={0.9}>
              {plan.intermediate.label}
            </text>
          </g>
        )}

        {plan.effect === "precipitate" && (
          <>
            {/* 溶液整体变浑 */}
            <rect x="168" y={level} width="144" height={264 - level} fill={lighten(precip, deepPrecip ? 0.6 : 0.55)} opacity={(deepPrecip ? 0.1 : 0.26) * react} />
            {/* 云状沉淀：自下而上增厚，顶边起伏 */}
            <g filter={`url(#blur-${id})`}>
              {Array.from({ length: 7 }, (_, i) => (
                <ellipse
                  key={`cl${i}`}
                  cx={182 + i * 22}
                  cy={level + 20 + react * (232 - level - 20) * 0.72 + Math.sin(i * 1.7) * 6}
                  rx={24}
                  ry={11 + 4 * Math.abs(Math.sin(i))}
                  fill={pSoft(rampAt(clamp01(react - i * 0.06)), 0.3)}
                  opacity={(deepPrecip ? 0.92 : 0.5) * clamp01(react * 1.5)}
                />
              ))}
            </g>
            {/* 絮状颗粒：成团下沉 */}
            {Array.from({ length: 18 }, (_, i) => {
              const k = clamp01((p - 0.38 - i * 0.014) / 0.42);
              const cx = 178 + ((i * 27) % 124);
              const cy = level + 12 + k * (238 - level);
              return (
                <g key={`fl${i}`} opacity={0.85 * k}>
                  <circle cx={cx} cy={cy} r={3.8 + (i % 2)} fill={pSoft(rampAt(k), 0.42)} />
                  <circle cx={cx + 5} cy={cy + 3.5} r={2.8} fill={pSoft(rampAt(k), 0.55)} />
                  <circle cx={cx - 4} cy={cy + 4} r={2.2} fill={pSoft(rampAt(k), 0.3)} />
                </g>
              );
            })}
            {/* 底部沉积 */}
            <ellipse cx="240" cy="255" rx={46 + 12 * react} ry={11 + 5 * react} fill={plan.resultColor} opacity={0.92 * react} />
            <ellipse cx="236" cy="253" rx={30 + 8 * react} ry="4.5" fill={pSoft(rampAt(react), 0.75)} opacity={0.55 * react} />
          </>
        )}

        {plan.effect === "none" && (
          <g opacity={0.32 * react}>
            <path d={`M188 ${level + 18} q16 -7 32 0 t32 0 t32 0`} fill="none" stroke="#ffffff" strokeWidth="1.5" />
            <path d={`M188 ${level + 34} q16 -7 32 0 t32 0 t32 0`} fill="none" stroke="#ffffff" strokeWidth="1.5" />
          </g>
        )}
      </Vessel>

      {/* 胶头滴管：下探 → 挤压 → 滴下 → 抬起 */}
      <Dropper
        x={240}
        y={86}
        travel={30 * smooth(0.03, 0.12, p) * (1 - smooth(0.42, 0.54, p))}
        squeeze={smooth(0.11, 0.17, p) * (1 - smooth(0.3, 0.38, p))}
        color={plan.colorB}
        opacity={smooth(0.02, 0.07, p) * (1 - smooth(0.5, 0.58, p))}
      />
      <Drips
        x={240}
        fromY={117}
        toY={level + 2}
        p={p}
        color={plan.colorB}
        count={3}
        speed={2.8}
        active={smooth(0.11, 0.17, p) * (1 - smooth(0.4, 0.5, p))}
      />

      {/* 加热：杯口升起热气流 */}
      {plan.heat && (
        <g opacity={smooth(0.12, 0.34, p)}>
          {[0, 1, 2].map((i) => {
            const wob = Math.sin(p * 10 + i * 2) * 3;
            return (
              <path
                key={`ht${i}`}
                d={`M${200 + i * 40} ${116} q${8 + wob} -12 0 -24 q${-8 + wob} -12 0 -22`}
                fill="none"
                stroke="#ffbe86"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.42"
              />
            );
          })}
          <text x="240" y="60" fill="#ffcf9a" fontSize="10" textAnchor="middle">
            加热
          </text>
        </g>
      )}

      {/* 中和放热：温度升高的提示 */}
      {plan.exothermic && (
        <g opacity={smooth(0.3, 0.6, p)}>
          <rect x="336" y="128" width="112" height="22" rx="11" fill="#ffb86b" fillOpacity="0.12" stroke="#c98a3f" strokeOpacity="0.5" />
          <text x="392" y="143" fill="#ffcf9a" fontSize="11" textAnchor="middle">
            溶液温度升高
          </text>
        </g>
      )}

      {/* 湿润红色石蕊试纸：遇氨变蓝 */}
      {plan.testPaper && (
        <g opacity={smooth(0.25, 0.5, p)}>
          <rect x="348" y="166" width="64" height="18" rx="3" fill={plan.testPaper.from} opacity="0.9" />
          <rect
            x="348"
            y="166"
            width="64"
            height="18"
            rx="3"
            fill={plan.testPaper.to}
            opacity={smooth(0.5, 0.88, p)}
          />
          <rect x="348" y="166" width="64" height="3" fill="#ffffff" opacity="0.28" />
          <text x="380" y="200" fill="#9db1d8" fontSize="9" textAnchor="middle">
            {plan.testPaper.label}
          </text>
        </g>
      )}

      <text x="18" y="26" fill="#8ea0bb" fontSize="12">
        {plan.solutionALabel} + {plan.solutionBLabel}
      </text>
      <text x="18" y="292" fill="#6f7f97" fontSize="11">
        {plan.effect === "none" ? "无明显外观变化" : plan.resultLabel}
      </text>
      <text
        x="462"
        y="292"
        fill="#9fd8ff"
        fontSize="11"
        textAnchor="end"
        opacity={clamp01((react - 0.45) / 0.4)}
      >
        {plan.effect === "bubble"
          ? "产生气泡"
          : plan.effect === "precipitate"
            ? "出现沉淀"
            : plan.effect === "colorChange"
              ? `溶液变为${plan.afterColorName}`
              : "无明显变化"}
      </text>
    </g>
  );
}