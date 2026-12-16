/**
 * 演示动画方案生成：由反应数据推导场景，不需要为每条反应手写配置。
 *
 * 分类依据（优先级从高到低）：人工覆盖表 → 点燃/燃烧 → 催化制气 → 加热/高温
 * （金属氧化物 + 还原剂 → 高温还原，否则加热分解）→ 置换（有酸 → 金属与酸，否则金属与盐）
 * → 复分解（反应物含气态非金属氧化物 → 通气入液，否则两种溶液混合）。
 *
 * 现象文字直接取自 reaction.phenomenon（已人工核对），拆成分步讲解，不另编化学结论。
 */
import type { ChemicalReaction } from "@/data/reactions";

export type SceneKind =
  | "combustion"
  | "thermal"
  | "solutionMix"
  | "metalAcid"
  | "metalSalt"
  | "oxideReduction"
  | "gasIntoSolution"
  | "catalysis"
  | "gasJar"
  | "electrolysis"
  | "reagent"
  | "organic"
  | "polymer"
  | "silverMirror";

export interface AnimStep {
  at: number;
  text: string;
}

interface BasePlan {
  reactionId: string;
  kind: SceneKind;
  caption: string;
  duration: number;
  steps: AnimStep[];
  /** 现象里出现"无明显变化"时，动画不夸大视觉变化 */
  subtle: boolean;
}

export interface CombustionPlan extends BasePlan {
  kind: "combustion";
  fuelLabel: string;
  holder: string;
  fuelColor: string;
  flame: string;
  core: string;
  glow: string;
  intensity: 1 | 2 | 3;
  flameScale: number;
  sparks: boolean;
  smoke: boolean;
  droplets: boolean;
  water: boolean;
  product: { label: string; color: string; textColor?: string } | null;
  /** 第二种固体产物（Mg 在 CO₂ 中燃烧同时生成白色 MgO 和黑色碳） */
  product2?: { label: string; color: string } | null;
  /** 瓶内气体介质的颜色（Cl₂ 黄绿 / Br₂ 红棕 / S 蒸气），氧气为 null */
  mediumColor: string | null;
  mediumLabel: string | null;
  /** 气体被消耗后颜色变浅的程度 */
  mediumFade: number;
  /** 点火方式：点燃 / 加热 / 常温（只有点燃才画火焰） */
  ignite: "flame" | "heat" | "none";
  /** 燃料由导管送入瓶内（氢气在氯气中燃烧） */
  jet: boolean;
  /** 烟（固体微粒）的颜色；白烟用白色 */
  smokeColor: string | null;
  /** 白雾（酸雾）而不是烟 */
  mist: boolean;
  /** 只有表层变化，不整体转化（铜片变黑、银器变黑） */
  surfaceOnly: boolean;
  /** 常温化学发光（冷焰，无明火但有辉光） */
  coldGlow?: boolean;
}

export interface ThermalPlan extends BasePlan {
  kind: "thermal";
  solidLabel: string;
  solidBefore: string;
  solidAfter: string;
  gas: string | null;
  droplets: boolean;
  /** 需要往试管里加水（生石灰遇水、无水硫酸铜遇水） */
  addWater: boolean;
  /** 反应放热明显，画面上给一点热辐射 */
  exothermic: boolean;
  /** lamp=酒精灯 strong=高温热源 none=常温放置 */
  heat: "lamp" | "strong" | "none";
  residueLabel: string;
  /** 试管里的气体氛围；inlet 为真时画出进气导管和气流（H₂ 由导管送入） */
  atmosphere: { label: string; color: string; inlet: boolean } | null;
  /** 固体被完全消耗，不留下残留物 */
  consumed: boolean;
  /** 反应中固体发红热 */
  redHot: boolean;
  /** 剧烈固体化合：红热同时向外迸溅火星（铁硫、钠硫、钙磷、金属热还原等） */
  violent: boolean;
  /** 爆燃/爆炸：强闪光、大量火星迸溅并冒出浓烟（硝酸铵爆炸等） */
  explode: boolean;
  /** 管壁/管口冷凝下来的液体颜色与名称（CS₂ 无色液体、水珠） */
  condensate: string | null;
  condensateLabel: string | null;
  /** 氯化铵式“升华”：管口冷处重新凝成白色固体 */
  sublimate: boolean;
  /** 液态样品（浓硝酸见光分解、氯水见光分解） */
  liquidSample: { from: string; to: string; label: string; gasColor: string | null; gasLabel: string } | null;
  /** 熔融产物（铝热反应的铁水） */
  molten: boolean;
  /** 管口白烟（铝热反应生成的氧化铝烟） */
  smoke: boolean;
  /** 管口湿润石蕊试纸（铵盐与碱共热放氨） */
  testPaper: { from: string; to: string; label: string } | null;
  /** 样品形态：粉末 / 金属片（铜片、银器、硅块） */
  sample: "powder" | "strip";
  /** 只有表面一层转化（铜片变黑、银器变黑、锌粉变灰白） */
  surfaceOnly: boolean;
}

export interface SilverMirrorPlan extends BasePlan {
  kind: "silverMirror";
  /** 试管内液体名称 */
  liquidLabel: string;
  /** 产物标签（Ag 银镜） */
  productLabel: string;
  /** 状态说明 */
  status: string;
}

export interface MixPlan extends BasePlan {
  kind: "solutionMix";
  solutionALabel: string;
  solutionBLabel: string;
  colorA: string;
  colorB: string;
  effect: "precipitate" | "bubble" | "colorChange" | "tint" | "none";
  resultColor: string;
  solutionAfter: string;
  /** 反应后溶液的颜色名，用来决定画面要不要“褪成清水” */
  afterColorName: string;
  resultLabel: string;
  /** 需要加热（铵盐与碱共热放氨） */
  heat: boolean;
  /** 中和放热，画面给温度提示 */
  exothermic: boolean;
  /** 两段式：先生成沉淀、再溶于过量试剂（如 Ni(OH)₂ 溶于过量氨水） */
  intermediate: { color: string; label: string } | null;
  /** 湿润红色石蕊试纸的变色检验 */
  testPaper: { from: string; to: string; label: string } | null;
  /** 沉淀颜色随时间变化（Fe(OH)₂ 白色 → 灰绿 → 红褐） */
  colorRamp: string[] | null;
  /** 是否冒气泡（变色反应也可能同时放气，如铁在酸性溶液中腐蚀） */
  bubbles: boolean;
}

export interface MetalAcidPlan extends BasePlan {
  kind: "metalAcid";
  metalLabel: string;
  metalColor: string;
  acidLabel: string;
  solution: string;
  solutionAfter: string;
  intensity: 1 | 2 | 3;
  /** 反应中附着在金属表面的固体（如 PbCl₂ 白色覆盖层） */
  coat?: { color: string; label: string };
  /** 活泼金属浮在液面熔成小球（钠与水/酸） */
  floating?: boolean;
}

export interface MetalSaltPlan extends BasePlan {
  kind: "metalSalt";
  metalLabel: string;
  metalColor: string;
  saltLabel: string;
  solutionFrom: string;
  solutionTo: string;
  /** 反应前后溶液的颜色名（无色 / 蓝色 / 浅绿色…），用于如实描述颜色变化 */
  fromColorName: string;
  toColorName: string;
  deposit: string;
  depositLabel: string;
  liquidDeposit: boolean;
}

export interface ReductionPlan extends BasePlan {
  kind: "oxideReduction";
  powderLabel: string;
  powderFrom: string;
  powderTo: string;
  gasLabel: string;
  productLabel: string;
  /** 尾气成分：CO₂ 通石灰水，H₂ 还原时以水蒸气形式检验 */
  tailLabel?: string;
}

export interface GasInGas {
  label: string;
  color: string;
}

export interface GasInPlan extends BasePlan {
  kind: "gasIntoSolution";
  gasLabel: string;
  solutionLabel: string;
  solutionColor: string;
  /** turbid=变浑浊 absorb=被吸收无现象 clear=悬浊液变澄清 tint=溶液染上颜色 */
  effect: "turbid" | "absorb" | "clear" | "tint";
  resultColor: string;
  /** tint 时的目标液色、颜色名、气体颜色、附加检验提示 */
  tintColor: string | null;
  tintName: string | null;
  gasColor: string;
  testNote: string | null;
  /** 顺序通入：分段点亮不同导管（先前者后后者） */
  gasSequence?: GasInGas[];
  /** 同时通入：多根导管全程供气 */
  gasDual?: GasInGas[];
  /** 溶液中析出的固体沉淀（硫、铁锈等） */
  precipitate: { label: string; color: string } | null;
  /** 覆盖左下角状态文案 */
  status: string | null;
}

export interface CatalysisPlan extends BasePlan {
  kind: "catalysis";
  catalyst: string;
  liquid: string;
  gasLabel: string;
  testLabel: string;
  heating: boolean;
  /** 固体加热制气（氯酸钾路线）：试管里装的是固体粉末而不是液体 */
  solidMode?: boolean;
  solidColor?: string;
}

export interface GasJarPlan extends BasePlan {
  kind: "gasJar";
  gasLabel: string;
  solutionLabel: string | null;
  /** 瓶内气体颜色（无色气体写 null） */
  colorBefore: string | null;
  beforeName: string;
  colorAfter: string | null;
  afterName: string;
  /** jet=导管喷气燃烧 spark=电火花 catalyst=催化剂 heat=加热 static=静置 */
  mode: "jet" | "spark" | "catalyst" | "heat" | "static";
  flameSpec: { outer: string; core: string; glow: string; scale: number } | null;
  /** 白雾 / 红棕色气体 / 无 */
  mist: "white" | "brown" | null;
  /** 冷却后凝出的液滴颜色（液氨、液溴、碘晶体） */
  condensate: string | null;
  condensateLabel: string | null;
  /** 瓶底/瓶壁析出的固体（硫、炭黑等） */
  deposit: { label: string; color: string } | null;
  /** 反应开始前放在瓶底的固体样品（如 PCl₅ 白色固体），随反应逐渐减少 */
  initialSolid: { label: string; color: string } | null;
  /** 反应开始前放在瓶底的液体样品（如 PCl₃ 无色液体），随反应逐渐减少 */
  initialLiquid: { label: string; color: string } | null;
  /** 反应后留在瓶底的液体（如 PCl₃ 无色液体） */
  liquidResidue: { label: string; color: string } | null;
  /** 瓶口逸出的气体在空气中变色（NO 遇空气变红棕） */
  plume: "brown" | "white" | null;
  catalystLabel: string | null;
  note: string;
}

export interface ElectrolysisPlan extends BasePlan {
  kind: "electrolysis";
  liquidLabel: string;
  /** 两极气体体积比说明 */
  ratioNote: string;
  /** 溶液一侧的附加说明（阴极区变红等） */
  note: string;
  left: ElectrodePlan;
  right: ElectrodePlan;
  /** 溶液本色（CuSO₄ 蓝、CuCl₂ 蓝绿等） */
  liquidColor: string;
  /** 熔融电解质（无溶液，画成高温熔体） */
  molten: boolean;
  /** 电解后溶液的颜色（Cu²⁺ 被消耗，蓝色变浅）；null 表示不变 */
  liquidAfter: string | null;
  /** 槽底阳极泥的颜色（粗铜精炼富集 Ag、Au）；null 表示没有 */
  sludge: string | null;
  /** 液态金属沉在槽底（电解熔融 Al₂O₃ 的液铝）；null 表示没有 */
  poolDeposit?: { color: string; label: string } | null;
  /** 阳极碳棒被消耗变短（电解熔融氧化铝） */
  burnAnode?: boolean;
}

export interface ElectrodePlan {
  label: string;
  color: string;
  /** 气体体积比；0 表示该极不产生气体，而是析出金属 */
  ratio: number;
  test: string;
  deposit?: { label: string; color: string };
  /** 可溶阳极：金属板本身随电解逐渐溶解变薄 */
  dissolve?: boolean;
}

/** 固体 + 液体试剂在试管里反应（溶解、冒泡、气体逸出、溶液变色） */
export interface ReagentPlan extends BasePlan {
  kind: "reagent";
  /** 液体试剂名（浓硫酸 / 浓盐酸 / 氢氧化钠溶液） */
  reagentLabel: string;
  reagentColor: string;
  afterColor: string;
  afterColorName: string;
  solidLabel: string;
  solidBefore: string;
  solidAfter: string;
  solidForm: "powder" | "strip";
  /** 固体消失的程度 0~1 */
  dissolve: number;
  gas: { label: string; color: string | null } | null;
  intense: boolean;
  heat: "lamp" | "none" | "strong";
  exothermic: boolean;
  /** 生成沉淀（氮化镁水解生成氢氧化镁） */
  precipitate: { label: string; color: string } | null;
  /** 覆盖默认的“溶液 → 某色”状态说明 */
  status: string | null;
  note: string;
}

/** 有机反应：烧瓶 + 冷凝管 + 加热，液体变色、分层、放出气体 */
export interface OrganicPlan extends BasePlan {
  kind: "organic";
  reactantLabel: string;
  liquidFrom: string;
  liquidTo: string;
  heat: "lamp" | "bath" | "none";
  reflux: boolean;
  gas: { label: string; color: string | null } | null;
  /** 生成不溶于水的油状物，出现分层 */
  layers: boolean;
  /** 油层在上（酯）还是在下（苯胺等密度大于水的油状物） */
  layerSide: "top" | "bottom";
  layerLabel: string;
  productLabel: string;
  note: string;
  /** 需要光照（甲烷氯气取代、苯与氯气加成） */
  light: boolean;
  /** 画面右侧的状态说明，按反应单独描述 */
  changeLabel: string | null;
  /** 瓶底析出的沉淀（三溴苯酚白色沉淀、MnO₂ 棕黑沉淀等） */
  precipitate: { label: string; color: string } | null;
  /** 内壁沉积的固体（甲烷裂解炭黑等） */
  deposit: { label: string; color: string } | null;
}

/** 加聚 / 缩聚：单体小球连成高分子链 */
export interface PolymerPlan extends BasePlan {
  kind: "polymer";
  monomerLabel: string;
  polymerLabel: string;
  mode: "add" | "condense";
  byproduct: string | null;
  /** 高分子的外观色（聚乙烯白色、聚乙炔黑色、酚醛树脂粉红棕） */
  polymerColor: string;
}

export type ReactionPlan =
  | CombustionPlan
  | GasJarPlan
  | ElectrolysisPlan
  | ReagentPlan
  | OrganicPlan
  | PolymerPlan
  | ThermalPlan
  | MixPlan
  | MetalAcidPlan
  | MetalSaltPlan
  | ReductionPlan
  | GasInPlan
  | CatalysisPlan
  | SilverMirrorPlan;

/* ------------------------------ 配色 ------------------------------ */

const CLAY = "#c9d1da";

const SOLID_RULES: Array<[RegExp, string]> = [
  // 氢氧化物、沉淀、盐：先排具体物质，再排通式
  [/K₂Cr₂O₇|K2Cr2O7|重铬酸钾/, "#c8562f"],
  [/K₂MnO₄|锰酸钾/, "#1f6b4a"],
  [/KMnO₄|高锰酸钾/, "#3a2a52"],
  [/KClO₃|氯酸钾/, "#e8edf4"],
  [/NH₄NO₃|硝酸铵/, "#e6ebf2"],
  [/CaC₂|碳化钙/, "#6b6f74"],
  [/Al₄C₃|碳化铝/, "#8a8f6b"],
  [/Ca₃P₂|磷化钙/, "#585d64"],
  [/Cr₂O₃|三氧化二铬|氧化铬/, "#6fae7e"],
  [/CrO₃|三氧化铬/, "#c0412f"],
  [/WO₃|三氧化钨/, "#c9a227"],
  [/MoO₃|三氧化钼/, "#eef2f7"],
  [/^MnO$|一氧化锰/, "#7d9b86"],
  [/^FeO$|氧化亚铁/, "#2f333a"],
  [/^Mo$|^钼$/, "#8d939b"],
  [/^W$|^钨$/, "#8d939b"],
  [/PbO₂|二氧化铅/, "#4a3a34"],
  [/Ag₂O|氧化银/, "#8a5a34"],
  [/^PbS$|硫化铅/, "#14171c"],
  [/HgS|硫化汞/, "#2a2d33"],
  [/BaSO₃|亚硫酸钡/, "#f4f7fa"],
  [/CaSiO₃|硅酸钙|H₂SiO₃|硅酸/, "#f4f7fa"],
  [/Ag₃PO₄|磷酸银/, "#e8d36a"],
  [/Ca₃\(PO₄\)₂|磷酸钙/, "#f4f7fa"],
  [/PbCl₂|氯化铅/, "#f4f7fa"],
  [/Mg₃N₂|氮化镁/, "#e6d489"],
  [/As₂S₃|三硫化二砷/, "#c9b83a"],
  [/As₂O₃|三氧化二砷/, "#eef2f6"],
  [/^CuSO₄$|无水硫酸铜/, "#f4f7fa"],
  [/HgO|氧化汞/, "#a8402a"],
  [/MnCl₂|氯化锰/, "#e8d8e2"],
  [/Ag₂CO₃|碳酸银/, "#e8d36a"],
  [/Na₂FeO₄|高铁酸钠/, "#8a3f8f"],
  [/Cr₂\(SO₄\)₃|硫酸铬/, "#6fae7e"],
  [/CrCl₃|三氯化铬/, "#6fae7e"],
  [/Fe\(OH\)₂|氢氧化亚铁/, "#7d9b86"],
  [/Fe\(OH\)₃|氢氧化铁/, "#8c4a24"],
  [/Cu\(OH\)₂|氢氧化铜/, "#3f8fd8"],
  [/Mg\(OH\)₂|Al\(OH\)₃|Zn\(OH\)₂|氢氧化镁|氢氧化铝|氢氧化锌/, "#f4f7fa"],
  [/Cu₂\(OH\)₂CO₃|碱式碳酸铜|铜绿/, "#3f8f6b"],
  [/BaSO₄|BaCO₃|CaSO₄|PbSO₄|AgCl|硫酸钡|碳酸钡|硫酸铅/, "#f4f7fa"],
  [/AgBr|溴化银/, "#e3d894"],
  [/AgI|碘化银/, "#e8d36a"],
  // 铁的化合物
  [/Fe₂O₃|氧化铁|铁锈/, "#8c3b25"],
  [/Fe₃O₄|四氧化三铁/, "#2f333a"],
  [/^FeS$|硫化亚铁/, "#1b1f26"],
  [/Cu₃P|磷化铜/, "#1b1f26"],
  [/FeCl₃|氯化铁/, "#a9742c"],
  [/FeBr₃|溴化铁/, "#c8912f"],
  [/FeCl₂|氯化亚铁/, "#7d9b86"],
  [/FeI₂|碘化亚铁/, "#3a3f45"],
  // 铜的化合物
  [/CuSO₄·5H₂O|胆矾|蓝矾/, "#2f6fd0"],
  [/CuCl₂|氯化铜/, "#8a6a2f"],
  [/Cu₂S|硫化亚铜/, "#3a3f45"],
  [/^CuS$|硫化铜/, "#1b1f26"],
  [/CuO|氧化铜/, "#1c2129"],
  [/Cu₂?O|氧化亚铜/, "#a8402a"],
  [/Cu|铜/, "#b0522f"],
  // 其他有色固体
  [/KMnO₄|高锰酸钾/, "#5b2c6f"],
  [/K₂MnO₄|锰酸钾/, "#2f5d3a"],
  [/MnO₂|二氧化锰/, "#20242b"],
  [/^PbO$|氧化铅/, "#c9a227"],
  [/Pb|铅/, "#8d939b"],
  [/Hg|汞/, "#c3ccd6"],
  [/Ag₂S|硫化银/, "#14171c"],
  [/Ag|银/, "#cdd3dc"],
  [/ZnCl₂|氯化锌/, "#f4f7fa"],
  [/^ZnS$|硫化锌/, "#eef2f6"],
  [/^BaS$|硫化钡/, "#eef2f6"],
  [/^MgS$|硫化镁/, "#f0f2e6"],
  [/^CaS$|硫化钙/, "#eef2f6"],
  [/Ca₃P₂|磷化钙/, "#5a5f66"],
  [/SiCl₄|四氯化硅/, "#dfe6ef"],
  [/CCl₄|四氯化碳/, "#e6edf5"],
  [/Na₂S|硫化钠/, "#eef2f7"],
  [/Na₂O₂|过氧化钠/, "#e6d489"],
  [/Na₂O|氧化钠|NaAlO₂|偏铝酸钠|Na₂SiO₃|硅酸钠|Ca\(ClO\)₂|次氯酸钙|CaSO₃|亚硫酸钙|Na₂SO₃|亚硫酸钠|NaHSO₃|亚硫酸氢钠|Na₂CO₃|碳酸钠/, "#f4f7fa"],
  [/KO₂|超氧化钾|K₂O₂|过氧化钾/, "#e2cf6a"],
  [/CS₂|二硫化碳/, "#dbe9f4"],
  [/SiC|碳化硅/, "#3b4a3d"],
  [/CaC₂|碳化钙|电石/, "#3a3f47"],
  [/SiO₂|二氧化硅/, "#eef2f6"],
  [/Si|硅/, "#6b7480"],
  // 白色固体
  [/NaCl|KCl|NaBr|KBr|NaI|KI|氯化钠|氯化钾|溴化钠|碘化钾|氯化铵|硝酸铵|硝酸钾|硝酸钠|氯化钙|氯化钡|硝酸钡/, "#f4f7fa"],
  [/AlCl₃|氯化铝|Al₂O₃|氧化铝|MgO|氧化镁|ZnO|氧化锌|K₂O|氧化钾|Li₂O|氧化锂|BaO|氧化钡|CaO|氧化钙|NaOH|KOH|氢氧化|NaHCO₃|碳酸钠|碳酸氢钠|CaCO₃|碳酸钙|石灰石|大理石/, "#f4f7fa"],
  [/P₂O₅|P₂O₃|五氧化二磷|五氧化三磷/, "#eef2f7"],
  // 单质
  [/S\b|硫/, "#e3cd5e"],
  [/P₄|白磷/, "#f4eccf"],
  [/红磷|(?<![₄A-Za-z])P(?![₄A-Za-z])/, "#c2412f"],
  [/C\b|碳|木炭/, "#20242b"],
  [/Na|钠/, "#d9dce0"],
  [/K|钾/, "#cfd3d8"],
  [/Ca|钙/, "#cfd4d9"],
  [/Ba|钡/, "#c8ccd2"],
  [/Li|锂/, "#d3d6da"],
  [/Mg|镁/, "#dfe4ea"],
  [/Al|铝/, "#b9c2cc"],
  [/Fe|铁/, "#4a4f57"],
  [/Zn|锌/, "#9aa4ae"],
  [/I₂|碘/, "#3d2b4a"],
];

const SOLUTION_RULES: Array<[RegExp, string]> = [
  [/CuSO₄|硫酸铜/, "#2a6fd0"],
  [/CuCl₂|氯化铜/, "#2f8f8a"],
  [/FeCl₂|FeSO₄|硫酸亚铁|氯化亚铁/, "#9ed6b8"],
  [/FeCl₃|硫酸铁|氯化铁/, "#c8912f"],
  [/KMnO₄|高锰酸钾/, "#6a2f8f"],
  [/Br₂|溴水|溴/, "#d98324"],
  [/I₂|碘/, "#8a6a2a"],
  [/Cu\(NO₃\)₂|硝酸铜/, "#2f74c9"],
  [/AlCl₃|NaAlO₂|偏铝酸钠|Na₂SiO₃|硅酸钠/, "#a6cde8"],
  [/K₂Cr₂O₇|重铬酸钾|Cr₂O₇²⁻/, "#e8963a"],
  [/Na₂CrO₄|铬酸钾|CrO₄²⁻/, "#e3cd5e"],
  [/Cr₂\(SO₄\)₃|CrCl₃|Cr\(NO₃\)₃|三价铬/, "#6fae7e"],
  [/Ni²⁺|NiCl₂|NiSO₄|镍离子/, "#6fae7e"],
  [/Co²⁺|CoCl₂·6H₂O|硫酸钴/, "#e8a8b8"],
  [/CoCl₂|无水氯化钴/, "#3f7fb8"],
  [/MnSO₄|Mn\(NO₃\)₂|MnCl₂|氯化锰|二价锰/, "#e8d8e2"],
  [/Fe\(NO₃\)₃|硝酸铁/, "#c8912f"],
  [/Fe\(NO₃\)₂|硝酸亚铁/, "#9ed6b8"],
  [/Na₂FeO₄|高铁酸钠/, "#8a3f8f"],
  [/CrCl₂|氯化亚铬|Cr²⁺/, "#3f7fb8"],
  [/Fe₂\(SO₄\)₃|硫酸铁/, "#c8912f"],

  [/Cu\(OH\)₂|氢氧化铜/, "#2f7fd0"],
  [/Fe\(OH\)₃|氢氧化铁/, "#8c4a24"],
  [/氯水|^Cl₂$/, "#d6e79b"],
  [/淀粉/, "#33518f"],
];

export function solidColor(text: string): string {
  for (const [re, color] of SOLID_RULES) if (re.test(text)) return color;
  return CLAY;
}

/** 无色溶液统一用这个底色，配合 stage 里的低色度低透明度渲染成“清水” */
const CLEAR = "#a6cde8";

function solutionColor(text: string): string {
  for (const [re, color] of SOLUTION_RULES) if (re.test(text)) return color;
  return CLEAR;
}

/** 溶液颜色名：绝大多数盐溶液都是无色，只有少数离子显色 */
const SOLUTION_COLOR_NAMES: Array<[RegExp, string]> = [
  [/CuSO₄|Cu\(NO₃\)₂|硫酸铜|硝酸铜/, "蓝色"],
  [/CuCl₂|氯化铜/, "蓝绿色"],
  [/FeCl₃|Fe₂\(SO₄\)₃|硫酸铁|氯化铁/, "黄色"],
  [/FeCl₂|FeSO₄|硫酸亚铁|氯化亚铁/, "浅绿色"],
  [/KMnO₄|高锰酸钾/, "紫红色"],
  [/Br₂|溴/, "橙黄色"],
  [/I₂|碘/, "黄褐色"],
  [/氯水|^Cl₂$/, "黄绿色"],
  [/淀粉/, "蓝色"],
  [/MnSO₄|Mn\(NO₃\)₂|MnCl₂|氯化锰|二价锰/, "浅粉色"],
  [/K₂Cr₂O₇|Cr₂O₇²⁻|重铬酸钾/, "橙色"],
  [/CrO₄²⁻|铬酸钾/, "黄色"],
  [/Cr₂\(SO₄\)₃|CrCl₃|三价铬/, "绿色"],
  [/Ni²⁺|镍离子/, "绿色"],
  [/Co²⁺|CoCl₂·6H₂O/, "粉红色"],
  [/CoCl₂|无水氯化钴/, "蓝色"],
  [/Fe₂\(SO₄\)₃|Fe\(NO₃\)₃|硫酸铁|硝酸铁/, "黄色"],
  [/Fe\(NO₃\)₂|硝酸亚铁/, "浅绿色"],
  [/Na₂FeO₄|高铁酸钠/, "紫红色"],
  [/CrCl₂|氯化亚铬/, "蓝色"],
  [/Ag₂CrO₄|铬酸银/, "砖红色"],

];

export function solutionColorName(text: string): string {
  for (const [re, name] of SOLUTION_COLOR_NAMES) if (re.test(text)) return name;
  return "无色";
}

/** 常见气体的颜色（只涉及有颜色的几种，其余按无色处理） */
const GAS_COLORS: Array<[RegExp, string, string]> = [
  [/Cl₂|氯气/, "#b9d356", "黄绿色"],
  [/F₂|氟气/, "#d9e88f", "淡黄绿色"],
  [/Br₂|溴蒸气|溴/, "#a8452c", "红棕色"],
  [/I₂|碘蒸气/, "#7a5aa8", "紫色"],
  [/NO₂|二氧化氮/, "#a8432a", "红棕色"],
  [/NO\b|一氧化氮/, "#c3d2e6", "无色"],
];

export function gasColor(text: string): string {
  for (const [re, color] of GAS_COLORS) if (re.test(text)) return color;
  return "#c3d2e6";
}

export function gasColorName(text: string): string {
  for (const [re, , name] of GAS_COLORS) if (re.test(text)) return name;
  return "无色";
}

/* ---------------------------- 燃烧物表 ---------------------------- */

interface FuelSpec {
  label: string;
  holder: string;
  color: string;
  flame: string;
  core: string;
  glow: string;
  intensity: 1 | 2 | 3;
  flameScale: number;
  sparks: boolean;
  smoke: boolean;
  droplets: boolean;
  water: boolean;
  /** 烟/白雾的颜色，默认白色 */
  smokeColor?: string;
  /** 烟量 0~1，默认 0.55 */
  smokeAmount?: number;
  /** 只有表层变化 */
  surfaceOnly?: boolean;
  /** 常温化学发光（冷焰，无明火但有辉光） */
  coldGlow?: boolean;
}

const FUELS: Record<string, FuelSpec> = {
  Mg: {
    label: "镁条", holder: "坩埚钳", color: "#dfe4ea",
    flame: "#fff3c4", core: "#ffffff", glow: "#fffdf0",
    intensity: 3, flameScale: 1.15, sparks: false, smoke: false, droplets: false, water: false,
  },
  S: {
    label: "硫粉", holder: "燃烧匙", color: "#e3cd5e",
    flame: "#7b5cff", core: "#d9cfff", glow: "#8b6bff",
    intensity: 2, flameScale: 0.9, sparks: false, smoke: false, droplets: false, water: true,
  },
  P: {
    label: "红磷", holder: "燃烧匙", color: "#c2412f",
    flame: "#ffcf5c", core: "#fff8e1", glow: "#ffb703",
    intensity: 3, flameScale: 1, sparks: false, smoke: true, droplets: false, water: true,
  },
  P4: {
    label: "白磷", holder: "燃烧匙", color: "#f4eccf",
    flame: "#eaf6ff", core: "#ffffff", glow: "#bfe6ff",
    intensity: 3, flameScale: 0.8, sparks: false, smoke: false, droplets: false, water: false,
    coldGlow: true,
  },
  C: {
    label: "木炭", holder: "坩埚钳", color: "#20242b",
    flame: "#ffb35c", core: "#fff0d6", glow: "#ff9a3d",
    intensity: 2, flameScale: 0.75, sparks: true, smoke: false, droplets: false, water: false,
  },
  H: {
    label: "氢气", holder: "导管", color: "#cfe6ff",
    flame: "#9fc6ff", core: "#eaf4ff", glow: "#8fb9ff",
    intensity: 1, flameScale: 0.85, sparks: false, smoke: false, droplets: true, water: false,
  },
  CO: {
    label: "一氧化碳", holder: "导管", color: "#d5e2f0",
    flame: "#7fa8ff", core: "#dbe9ff", glow: "#6f97f0",
    intensity: 1, flameScale: 0.8, sparks: false, smoke: false, droplets: false, water: false,
  },
  CH4: {
    label: "甲烷", holder: "导管", color: "#d5e2f0",
    flame: "#7fa8ff", core: "#dbe9ff", glow: "#6f97f0",
    intensity: 1, flameScale: 0.8, sparks: false, smoke: false, droplets: true, water: false,
  },
  C2H5OH: {
    label: "乙醇", holder: "燃烧匙", color: "#d8ecff",
    flame: "#8fb8ff", core: "#e8f2ff", glow: "#7aa4f0",
    intensity: 1, flameScale: 0.95, sparks: false, smoke: false, droplets: true, water: false,
  },
  Na: {
    label: "钠块", holder: "燃烧匙", color: "#d9dce0",
    flame: "#ffd24d", core: "#fff6c9", glow: "#ffb703",
    intensity: 3, flameScale: 1.05, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.95,
  },
  K: {
    label: "钾块", holder: "燃烧匙", color: "#cfd3d8",
    flame: "#a980ff", core: "#e6dcff", glow: "#8e63ff",
    intensity: 3, flameScale: 1.05, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.95,
  },
  Li: {
    label: "锂块", holder: "燃烧匙", color: "#d3d6da",
    flame: "#ff6b6b", core: "#ffd6d6", glow: "#ff5252",
    intensity: 2, flameScale: 0.95, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.6,
  },
  Ca: {
    label: "钙块", holder: "燃烧匙", color: "#cfd4d9",
    flame: "#ff7a4d", core: "#ffd9c2", glow: "#ff5f2e",
    intensity: 2, flameScale: 1, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.6,
  },
  Ba: {
    label: "钡块", holder: "燃烧匙", color: "#c8ccd2",
    flame: "#d9e86a", core: "#f6ffd2", glow: "#c2d94d",
    intensity: 2, flameScale: 1, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.5,
  },
  Al: {
    label: "铝粉", holder: "燃烧匙", color: "#b9c2cc",
    flame: "#ffffff", core: "#ffffff", glow: "#dceaff",
    intensity: 3, flameScale: 1.2, sparks: true, smoke: true, droplets: false, water: false,
    smokeAmount: 0.9,
  },
  Cu: {
    label: "铜丝", holder: "坩埚钳", color: "#b0522f",
    flame: "#ffb35c", core: "#fff0c9", glow: "#ff9a3d",
    intensity: 2, flameScale: 0.7, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.85,
  },
  Fe: {
    label: "细铁丝", holder: "坩埚钳", color: "#8b95a1",
    flame: "#ffcf7a", core: "#fff2cf", glow: "#ffa53d",
    intensity: 2, flameScale: 0.55, sparks: true, smoke: true, droplets: false, water: true,
    smokeAmount: 0.7,
  },
  Sn: {
    label: "锡粒", holder: "坩埚钳", color: "#b8bfc8",
    flame: "#ffd88a", core: "#fff6d9", glow: "#ffc46b",
    intensity: 2, flameScale: 0.9, sparks: false, smoke: false, droplets: false, water: false,
  },
  Pb: {
    label: "铅粒", holder: "坩埚钳", color: "#8d939b",
    flame: "#ffcf7a", core: "#fff2cf", glow: "#ffb457",
    intensity: 1, flameScale: 0.8, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.5,
  },
  Cr: {
    label: "铬粉", holder: "坩埚钳", color: "#b0b7c0",
    flame: "#ffffff", core: "#ffffff", glow: "#e2ecff",
    intensity: 3, flameScale: 1.05, sparks: true, smoke: false, droplets: false, water: false,
  },
  W: {
    label: "钨粉", holder: "坩埚钳", color: "#8e949c",
    flame: "#ffe3a8", core: "#fffaf0", glow: "#ffcf7a",
    intensity: 3, flameScale: 1, sparks: true, smoke: false, droplets: false, water: false,
  },
  Mo: {
    label: "钼粉", holder: "坩埚钳", color: "#9aa0a8",
    flame: "#ffe0a0", core: "#fff8e8", glow: "#ffca70",
    intensity: 3, flameScale: 1, sparks: true, smoke: false, droplets: false, water: false,
  },
  Mn: {
    label: "锰粉", holder: "坩埚钳", color: "#9aa1a9",
    flame: "#fff0c0", core: "#ffffff", glow: "#ffd88a",
    intensity: 3, flameScale: 0.95, sparks: true, smoke: true, droplets: false, water: false,
    smokeAmount: 0.6,
  },
  Ti: {
    label: "钛粉", holder: "坩埚钳", color: "#a8b0b9",
    flame: "#ffffff", core: "#ffffff", glow: "#dceaff",
    intensity: 3, flameScale: 1.05, sparks: true, smoke: true, droplets: false, water: false,
    smokeAmount: 0.7,
  },
  CS2: {
    label: "二硫化碳", holder: "燃烧匙", color: "#e8dfb8",
    flame: "#a9c8ff", core: "#eef4ff", glow: "#7fa8ff",
    intensity: 2, flameScale: 0.95, sparks: false, smoke: true, droplets: false, water: false,
    smokeColor: "#3a4250", smokeAmount: 0.4,
  },
  H2S: {
    label: "硫化氢", holder: "导管", color: "#d5e2f0",
    flame: "#9fc6ff", core: "#eaf4ff", glow: "#8fb9ff",
    intensity: 1, flameScale: 0.85, sparks: false, smoke: false, droplets: true, water: false,
  },
  C2H4: {
    label: "乙烯", holder: "导管", color: "#d5e2f0",
    flame: "#ffcf7a", core: "#fff2cf", glow: "#ffa53d",
    intensity: 2, flameScale: 0.9, sparks: false, smoke: true, droplets: true, water: false,
    smokeColor: "#2a2f38", smokeAmount: 0.7,
  },
  C2H2: {
    label: "乙炔", holder: "导管", color: "#d5e2f0",
    flame: "#ffc46b", core: "#fff0d6", glow: "#ff9a3d",
    intensity: 2, flameScale: 0.95, sparks: true, smoke: true, droplets: true, water: false,
    smokeColor: "#22262d", smokeAmount: 0.95,
  },
  C6H6: {
    label: "苯", holder: "燃烧匙", color: "#e6edf5",
    flame: "#ffcf7a", core: "#fff2cf", glow: "#ffa53d",
    intensity: 2, flameScale: 0.85, sparks: false, smoke: true, droplets: false, water: false,
    smokeColor: "#22262d", smokeAmount: 1,
  },
  C6H12O6: {
    label: "葡萄糖", holder: "燃烧匙", color: "#f2f6fa",
    flame: "#ffd88a", core: "#fff6d9", glow: "#ffb457",
    intensity: 1, flameScale: 0.8, sparks: false, smoke: true, droplets: true, water: false,
    smokeColor: "#22262d", smokeAmount: 0.5,
  },
  CH3OH: {
    label: "甲醇", holder: "燃烧匙", color: "#dff0ff",
    flame: "#9fc6ff", core: "#eaf4ff", glow: "#8fb9ff",
    intensity: 1, flameScale: 0.85, sparks: false, smoke: false, droplets: true, water: false,
  },
  Si: {
    label: "硅粉", holder: "燃烧匙", color: "#6b7480",
    flame: "#ffe9b0", core: "#fffdf2", glow: "#ffcf7a",
    intensity: 2, flameScale: 0.9, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.5,
  },
  Ag: {
    label: "银器", holder: "表面皿", color: "#cdd3dc",
    flame: "#ffffff", core: "#ffffff", glow: "#ffffff",
    intensity: 1, flameScale: 0, sparks: false, smoke: false, droplets: false, water: false,
    surfaceOnly: true,
  },
  Zn: {
    label: "锌粒", holder: "坩埚钳", color: "#9aa4ae",
    flame: "#dce7ff", core: "#ffffff", glow: "#cfe0ff",
    intensity: 2, flameScale: 0.8, sparks: false, smoke: true, droplets: false, water: false,
    smokeAmount: 0.8,
  },
  NH3: {
    label: "氨气", holder: "导管", color: "#d5e2f0",
    flame: "#c8f06a", core: "#f2ffd6", glow: "#a6d84a",
    intensity: 2, flameScale: 0.9, sparks: false, smoke: false, droplets: true, water: false,
  },
  C2H6: {
    label: "乙烷", holder: "导管", color: "#d5e2f0",
    flame: "#bcd4ff", core: "#eaf2ff", glow: "#9dbcff",
    intensity: 2, flameScale: 0.85, sparks: false, smoke: false, droplets: true, water: false,
  },
};

/* ---------------------------- 人工覆盖 ---------------------------- */

/** 少数按规则会分错场景的反应，在这里钉死 */
const FAMILY_OVERRIDE: Record<string, SceneKind> = {
  "c-o2": "combustion", // 碳不充分燃烧
  "p-o-p2o3": "combustion", // 磷在氧气不足时燃烧
  "mg-co2-mgo-c": "combustion", // 镁在二氧化碳中燃烧
  "redox-co-o2": "combustion",
  "redox-ch4-o2": "combustion",
  "h-o": "combustion",
  "c-h2o-co-h2": "thermal", // 水蒸气通过炽热炭层
  "redox-c-co2": "thermal", // 碳与二氧化碳高温
  "decomp-nh4hco3": "thermal", // 常温分解
  "phet-co2-decomp": "thermal",
  "cao-h2o-caoh2": "thermal", // 块状固体 + 水，放热
  "co2-cao-caco3": "thermal", // 固体与气体直接化合
  "c6h5no2-fe-c6h5nh2": "organic", // 硝基苯被铁粉还原：黄色液体褪为无色苯胺
  "ch3cho-agno3-ag": "silverMirror",
  "hcho-silver-mirror": "silverMirror",
  "organic-hcho-silver-mirror": "silverMirror",
  "organic-hcooh-silver-mirror": "silverMirror",
  "organic-glucose-silver-mirror": "silverMirror",
  "ethyl-formate-silver": "silverMirror",
  // 金属氧化物粉末 + 酸：试管里固体逐渐溶解、溶液变色
  "fe2o3-hcl-fecl3": "reagent",
  "cuo-hcl-cucl2": "reagent",
  "cuo-h2so4-cuso4": "reagent",
  "cl-h-n": "gasJar", // HCl 与 NH₃ 两气体相遇生成白烟
  "electrochem-iron-corrosion": "reagent", // 铁在潮湿空气中生锈：铁片表面变红棕
  "industrial-pyrite-roast": "combustion", // 黄铁矿在沸腾炉中燃烧
  "f2-h2-hf": "combustion", // 氢气在氟气中燃烧（暗处即爆燃）
  "f2-h2o-hf-o2": "gasIntoSolution", // 氟气通入水中反应
  // —— 大学分组 ——
  "ca3p2-h2o-caph2": "reagent", // 磷化钙固体遇水，放出 PH₃
  "hydrolysis-al4c3": "reagent", // 碳化铝固体遇水，放出 CH₄ 并析出 Al(OH)₃
  "complex-al-f-cryolite": "reagent", // 白色 Al(OH)₃ 溶于氢氟酸
  "phet-f2-h2o-of2": "gasIntoSolution", // 氟气通入水中
  "phet-of2-h2o": "gasIntoSolution", // 二氟化氧通入水中
  "edu-cuso4-hydrate": "thermal", // 白色粉末遇水变蓝
  "co2-h2o-h2co3": "gasIntoSolution", // 二氧化碳溶于水
  "baco3-co2-h2o-bahco32": "gasIntoSolution", // 悬浊液变澄清
  "caco3-h2o-co2-ca-hco3": "gasIntoSolution",
  "replace-cu-hg": "metalSalt",
  "cl-na": "thermal", // 熔融四氯化钛与钠剧烈热还原，高温反应
  "cucl2-fe-fecl2-cu": "metalSalt", // 铁片浸入氯化铜溶液，常温置换
  "br2-ki-kbr-i2": "solutionMix",
  "na2co3-co2-h2o-nahco3": "gasIntoSolution",
  "na-hcl-nacl-h2": "metalAcid",
  "replace-c-cuo": "oxideReduction",
  "replace-c-fe2o3": "oxideReduction",
  "replace-c-zno": "oxideReduction",
  "redox-co-cuo": "oxideReduction",
  "redox-co-fe2o3": "oxideReduction",
  "co-fe3o4-fe-co2": "oxideReduction",
  "pbo-c-pb-co": "oxideReduction",
  "pbo-co-pb-co2": "oxideReduction",
  "ca-hco3-heat-caco3": "thermal",
};

/** 少数按规则生成不通顺的标题，单独给一句 */
const CAPTION_OVERRIDE: Record<string, string> = {
  "phet-p4-f2-pf3": "白磷与氟气在常温下剧烈反应并发光",
  "c6h5no2-fe-c6h5nh2": "铁粉还原硝基苯（加热）",
  "phet-of2-h2o": "向水中通入 OF₂，缓慢放出氧气",
  "complex-ag-nh3-formation": "向 Ag₂O 中滴加氨水，沉淀溶解得到银氨溶液",
  "fe-o-s": "常温下铁遇浓硫酸钝化，表面生成致密氧化膜",
  "organic-sucrose-hydrolysis": "蔗糖在稀硫酸催化下水解成葡萄糖和果糖",
  "hydrolysis-fecl3-colloid": "向沸水中滴加 FeCl₃ 饱和溶液，制得红褐色胶体",
  "hydrolysis-al2so43-colloid": "加热促进 Al₂(SO₄)₃ 水解，生成氢氧化铝胶体",
  "industrial-hou-soda": "向饱和食盐水中先通 NH₃ 再通 CO₂，析出 NaHCO₃",
  "ag-br": "银器在溴蒸气中变暗，生成淡黄色 AgBr",
  "k2cr2o7-hcl-kcl-crcl3": "重铬酸钾与浓盐酸共热制氯气",
  "c-h2o-co-h2": "水蒸气通过炽热的炭层",
  "redox-c-co2": "碳与二氧化碳在高温下反应",
  "edu-cuso4-hydrate": "白色硫酸铜粉末遇水变蓝",
  "co2-cao-caco3": "氧化钙与二氧化碳化合",
  "cao-h2o-caoh2": "生石灰与水反应，放出大量热",
  "co2-h2o-h2co3": "二氧化碳溶于水生成碳酸",
  "baco3-co2-h2o-bahco32": "向碳酸钡悬浊液中通入二氧化碳",
  "caco3-h2o-co2-ca-hco3": "向碳酸钙悬浊液中通入二氧化碳",
  "decomp-nh4hco3": "碳酸氢铵常温下就会分解",
  "na-o-na2o": "钠在常温下被空气氧化",
  "na2o-o-na2o2": "氧化钠在氧气中加热生成过氧化钠",
  "na2o-co2-na2co3": "氧化钠吸收二氧化碳",
  "na2o2-co2-o2": "过氧化钠吸收二氧化碳并放出氧气",
  "fe-h2o-fe3o4-h2": "红热的铁与水蒸气反应",
  "hclo-decomp": "氯水见光分解",
  "al-fe2o3-al2o3-fe": "铝热反应：铝粉与氧化铁高温反应",
  "al-mno2-al2o3-mn": "铝热反应：铝粉与二氧化锰高温反应",
  "nh4cl-caoh2-nh3-cacl2": "氯化铵与氢氧化钙共热制氨气",
  "feoh2-o2-h2o-feoh3": "白色氢氧化亚铁在空气中被氧化",
  "nahco3-naoh-na2co3": "碳酸氢钠与氢氧化钠混合",
};

const OXIDE_REDUCTION_REAGENTS = ["CO", "C", "H₂", "H2"];

function isBurning(r: ChemicalReaction): boolean {
  return /点燃|燃烧|不充分/.test(r.condition);
}

function leftSide(r: ChemicalReaction): string {
  return r.equation.split(/→|⇌/)[0] ?? r.equation;
}

function rightSide(r: ChemicalReaction): string {
  const parts = r.equation.split(/→|⇌/);
  return parts.length > 1 ? parts[1] : "";
}

function classify(r: ChemicalReaction): SceneKind {
  // 人工钉死的场景优先于任何自动判定
  const forced = FAMILY_OVERRIDE[r.id];
  if (forced) return forced;
  const high = HIGH_FAMILY[r.id];
  if (high) return high;
  if ((r.grades ?? []).includes("高中")) return highScene(r);

  const left = leftSide(r);
  const type = r.type ?? "其他";

  if (/MnO₂催化|催化/.test(r.condition)) return "catalysis";
  if (isBurning(r)) return "combustion";
  if (/通电|电解/.test(r.condition)) return "metalSalt";

  if (/加热|高温/.test(r.condition)) {
    const hasOxide = /Fe₂O₃|Fe₃O₄|CuO|PbO|ZnO/.test(left);
    const hasReducer = OXIDE_REDUCTION_REAGENTS.some((g) => left.includes(g));
    return hasOxide && hasReducer ? "oxideReduction" : "thermal";
  }

  if (type === "置换") {
    return /HCl|H₂SO₄/.test(left) ? "metalAcid" : "metalSalt";
  }
  if (type === "复分解" || type === "化合" || type === "分解") {
    if (/CO₂|SO₂|NH₃/.test(left) && /溶液|石灰水|NaOH|KOH|Ba\(OH\)₂|Ca\(OH\)₂/.test(left)) {
      return "gasIntoSolution";
    }
    return "solutionMix";
  }
  return "solutionMix";
}

/* ---------------------------- 文案工具 ---------------------------- */

const clean = (s: string) => s.replace(/[。；;]$/u, "").trim();

/** 去掉方程式里的系数、箭头、附着符号，用于界面上的物质名 */
const stripCoef = (s: string) =>
  s
    .replace(/[↑↓]/g, "")
    .trim()
    .replace(/^\d+\s*/, "")
    .trim();

/** 拆方程式两侧的物质，已去掉系数 */
const species = (side: string): string[] =>
  side
    .split("+")
    .map(stripCoef)
    .filter(Boolean);

const GAS_SPECIES = /^(CO₂|O₂|H₂|NH₃|SO₂|Cl₂|CO)$/;

/** 界面上的常用物质名：方程式里是化学式，讲解用中文更顺 */
const DISPLAY_NAME: Record<string, string> = {
  C: "碳粉",
  S: "硫粉",
  Fe: "铁粉",
  Cu: "铜片",
  Zn: "锌粉",
  Si: "硅粉",
  Ca: "钙块",
  Na: "钠块",
  K: "钾块",
  Li: "锂块",
  Ba: "钡块",
  Mg: "镁条",
  Al: "铝粉",
  Ag: "银器",
  "O₂": "氧气",
  "H₂": "氢气",
  "Cl₂": "氯气",
  "Br₂": "溴蒸气",
  "I₂": "碘",
  "NH₄Cl": "氯化铵",
  "NH₄NO₃": "硝酸铵",
  "NaOH": "氢氧化钠",
  "KOH": "氢氧化钾",
  "HNO₃": "稀硝酸",
  "Na₂O₂": "过氧化钠",
  "Na₂O": "氧化钠",
  "Al₂O₃": "氧化铝",
  "Al(OH)₃": "氢氧化铝",
  "Fe₂O₃": "氧化铁",
  "Fe₃O₄": "四氧化三铁",
  "FeO": "氧化亚铁",
  "MnO₂": "二氧化锰",
  "Fe(OH)₂": "氢氧化亚铁",
  "FeCl₃": "氯化铁",
  "FeCl₂": "氯化亚铁",
  "Cu(NO₃)₂": "硝酸铜",
  "NaAlO₂": "偏铝酸钠",
  "H₂SO₄": "硫酸",
  "Ca(OH)₂": "氢氧化钙",
};

const displayName = (formula: string) => DISPLAY_NAME[formula] ?? formula;
const METAL_ELEMENT = /^(Mg|Al|Zn|Fe|Cu|Hg|Ag|Na|K|Ca|Pb|Sn|Ni|Mn|Ti)$/;

/** 把现象拆成 2~3 条短句，用于分步讲解 */
function splitPhenomenon(text: string): string[] {
  const raw = text
    .split(/[；;。]/u)
    .map((s) => clean(s))
    .filter(Boolean);
  if (raw.length >= 2) return raw.slice(0, 3);
  const single = raw[0] ?? clean(text);
  const parts = single.split(/[，,]/u);
  if (parts.length >= 3) {
    const mid = Math.ceil(parts.length / 2);
    return [clean(parts.slice(0, mid).join("，")), clean(parts.slice(mid).join("，"))];
  }
  return [single];
}

/** 取反应物里的"主角"：排除指定物质（如氧气、酸） */
function mainReactant(r: ChemicalReaction, exclude: RegExp): string {
  const items = species(leftSide(r));
  const hit = items.find((s) => !exclude.test(s));
  return hit ?? items[0] ?? "";
}

/** 组装讲解步骤：准备 → 操作 → 现象（1~3 条）→ 结论 */
function composeSteps(opening: string, action: string, phenomenon: string, closing: string): AnimStep[] {
  const facts = splitPhenomenon(phenomenon);
  const steps: AnimStep[] = [
    { at: 0, text: opening },
    { at: 0.16, text: action },
  ];
  // 现象落在 0.36~0.86 之间均分，结论固定 0.92 出现
  const from = 0.36;
  const to = 0.86;
  const gap = facts.length > 1 ? (to - from) / (facts.length - 1) : 0;
  facts.forEach((text, i) => steps.push({ at: Number((from + i * gap).toFixed(3)), text }));
  steps.push({ at: 0.92, text: closing });
  return steps;
}

const DURATION = 10000;

/* ---------------------------- 高中人工分派 ---------------------------- */

/**
 * 高中首批 50 条反应逐条钉死场景。
 * 规则引擎（按条件/类型）在高中会误判：Cl₂ 通入 NaBr 溶液会被当成金属置换、
 * 电解水会被当成金属与盐、N₂ + H₂ 会被当成普通化合，所以这批全部显式指定。
 */
const HIGH_FAMILY: Record<string, SceneKind> = {
  "organic-hcooh-silver-mirror": "solutionMix",
  "k2cr2o7-hcl-kcl-crcl3": "reagent",
  "redox-mno2-hcl": "reagent",
  "fe-o-s": "reagent",
  "phet-p4-h2-ph3": "thermal",
  "hydrolysis-ch3coona": "solutionMix",
  "organic-sucrose-hydrolysis": "organic",
  "ethyl-formate-silver": "solutionMix",
  "h-cl": "combustion",
  "h-n": "gasJar",
  "h-c": "thermal",
  "n-o": "gasJar",
  "n-o2": "gasJar",
  "cu-o": "thermal",
  "na-cl": "combustion",
  "h-s": "thermal",
  "ca-o": "combustion",
  "al-o": "combustion",
  "zn-o": "thermal",
  "k-o": "thermal",
  "li-o": "combustion",
  "fe-cl": "combustion",
  "cu-cl": "combustion",
  "h-br": "gasJar",
  "h-i": "gasJar",
  "c-h": "thermal",
  "si-o": "thermal",
  "ca-c": "thermal",
  "ag-s": "thermal",
  "fe-s": "thermal",
  "cu-s": "thermal",
  "zn-s": "thermal",
  "na-s": "thermal",
  "na-br": "combustion",
  "k-cl": "combustion",
  "al-cl": "combustion",
  "c-s": "thermal",
  "si-c": "thermal",
  "na-o2-na2o2": "combustion",
  "ba-o": "combustion",
  "decomp-h2o": "electrolysis",
  "decomp-cuoh2": "thermal",
  "decomp-feoh3": "thermal",
  "decomp-aloh3": "thermal",
  "decomp-mgoh2": "thermal",
  "decomp-nh4cl": "thermal",
  "decomp-hno3": "thermal",
  "replace-cu-ag": "metalSalt",
  "replace-cl-br": "gasIntoSolution",
  "replace-cl-i": "gasIntoSolution",
  "replace-h2-cuo": "oxideReduction",
  "replace-h2-fe2o3": "oxideReduction",
  "replace-zn-fecl2": "metalSalt",
  "double-koh-hno3": "solutionMix",
  "double-naoh-hno3": "solutionMix",
  "double-nh4cl-naoh": "solutionMix",
  "double-nh4no3-naoh": "solutionMix",
  "redox-c2h5oh-o2": "combustion",
  // —— 第二批（第 51~100 条）——
  "redox-cu-h2so4": "reagent",
  "redox-cu-hno3": "reagent",
  "redox-c-hno3-dilute": "reagent",
  "na-o-na2o": "thermal",
  "na2o-o-na2o2": "thermal",
  "na2o-h2o-naoh": "reagent",
  "na2o-co2-na2co3": "thermal",
  "na2o2-h2o-o2": "reagent",
  "na2o2-co2-o2": "thermal",
  "nahco3-naoh-na2co3": "solutionMix",
  "al-naoh-h2o-naalo2-h2": "reagent",
  "al2o3-naoh-naalo2": "reagent",
  "aloh3-naoh-naalo2": "reagent",
  "aloh3-hcl-alcl3": "reagent",
  "al2o3-hcl-alcl3": "reagent",
  "al-fe2o3-al2o3-fe": "thermal",
  "al-mno2-al2o3-mn": "thermal",
  "alcl3-nh3h2o-aloh3": "solutionMix",
  "naalo2-hcl-aloh3": "solutionMix",
  "naalo2-co2-aloh3": "gasIntoSolution",
  "fe-h2o-fe3o4-h2": "thermal",
  "feoh2-o2-h2o-feoh3": "solutionMix",
  "fecl2-cl2-fecl3": "gasIntoSolution",
  "fecl3-fe-fecl2": "reagent",
  "fecl3-cu-fecl2-cucl2": "reagent",
  "feo-hcl-fecl2": "reagent",
  "fe3o4-hcl-fecl2-fecl3": "reagent",
  "cu-hno3-dilute": "reagent",
  "cl2-h2o-hcl-hclo": "gasIntoSolution",
  "cl2-naoh-nacl-naclo": "gasIntoSolution",
  "cl2-caoh2-cacl2-ca(clo)2": "gasIntoSolution",
  "hclo-decomp": "thermal",
  "nacl-h2o-electrolysis": "electrolysis",
  "electrochem-lead-acid-discharge": "electrolysis",
  "so2-h2o-h2so3": "gasIntoSolution",
  "so2-o2-so3": "gasJar",
  "so3-h2o-h2so4": "gasIntoSolution",
  "so2-naoh-na2so3": "gasIntoSolution",
  "so2-naoh-nahso3": "gasIntoSolution",
  "so2-caoh2-caso3": "gasIntoSolution",
  "so2-cl2-h2o-h2so4-hcl": "gasJar",
  "c-h2so4-concentrated": "reagent",
  "nh3-h2o-nh3h2o": "gasIntoSolution",
  "nh3-hcl-nh4cl": "gasJar",
  "nh3-o2-no-h2o": "gasJar",
  "no2-h2o-hno3-no": "gasJar",
  "no2-o2-h2o-hno3": "gasJar",
  "no-o2-h2o-hno3": "gasJar",
  "nh4cl-caoh2-nh3-cacl2": "thermal",
  "si-naoh-h2o-na2sio3-h2": "reagent",
};

/* ---------------- 其余高中反应：按物态与反应类型归类 ---------------- */

const GAS_SET = new Set([
  "O₂", "H₂", "N₂", "Cl₂", "F₂", "CO", "CO₂", "SO₂", "SO₃", "NO", "NO₂",
  "N₂O", "N₂O₅", "N₂O₃", "NH₃", "H₂S", "SiF₄", "CF₄", "PCl₃", "PCl₅", "PH₃",
  "CH₄", "C₂H₄", "C₂H₆", "C₂H₂", "C₂H₅Cl", "CH₃Cl",
]);

const ORGANIC_RE =
  /^(CH₄|C₂H₆|C₂H₅|C₂H₄|C₂H₂|C₂H₄O|CH₃CO|CH₃CH|C₆H₆|C₆H₅|C₆H₁₂O₆|C₁₂H₂₂O₁₁|C₁₆H₃₄|C₄H₁₀|C₈H₁₈|CH₃|CH₂|CHCl₃|CCl₄|HCHO|NH₂CH₂COOH|\(C₆H₁₀O₅\)ₙ)/;

/** 单质固体（金属与固态非金属） */
const SOLID_ELEMENT_RE = /^(Li|Na|K|Mg|Ca|Ba|Al|Zn|Fe|Cu|Ag|Sn|Pb|Mn|Cr|W|Mo|Ti|Hg|Be|C|Si|P|S|I₂)$/;

/** 固体氧化物 */
const SOLID_OXIDE_RE =
  /^(Li₂O|Na₂O|Na₂O₂|K₂O|K₂O₂|KO₂|MgO|CaO|BaO|BaO₂|Al₂O₃|SiO₂|P₂O₅|Ag₂O|HgO|CuO|Cu₂O|FeO|Fe₂O₃|Fe₃O₄|ZnO|PbO|PbO₂|MnO|MnO₂|Mn₃O₄|Cr₂O₃|WO₃|MoO₃|SnO₂|TiO₂)$/;

/** 难溶盐与难溶碱 */
const INSOLUBLE_RE =
  /^(FeS|CuS|Cu₂S|PbS|HgS|Ag₂S|AgCl|AgBr|AgI|BaSO₄|CaSO₄|CaCO₃|BaCO₃|Ag₂CO₃|MgCO₃|H₂SiO₃|CaSiO₃|Ag₃PO₄|Ca₃\(PO₄\)₂|PbCl₂|BaSO₃|CaSO₃|Mg\(OH\)₂|Al\(OH\)₃|Fe\(OH\)₂|Fe\(OH\)₃|Cu\(OH\)₂|Zn\(OH\)₂|Be\(OH\)₂|AgOH|Mg₃N₂|Ca₃N₂|Al₄C₃|CaC₂|Na₃P|Ca₃P₂|Mg₃P₂|As₂O₃|As₂S₃|Cu₂S)$/;

const isGas = (x: string) => GAS_SET.has(x);
const isSolid = (x: string) =>
  SOLID_ELEMENT_RE.test(x) || SOLID_OXIDE_RE.test(x) || INSOLUBLE_RE.test(x);

function highScene(r: ChemicalReaction): SceneKind {
  const type = r.type ?? "";
  const cond = r.condition ?? "";
  const ph = r.phenomenon ?? "";
  const left = leftSide(r);
  const items = species(left);
  const gases = items.filter(isGas);
  const others = items.filter((x) => !isGas(x));
  const organic = items.filter((x) => ORGANIC_RE.test(x));
  const heat = /加热|高温|灼烧|焙烧|熔融|水浴/.test(cond);
  const solids = others.filter(isSolid);
  const fluids = others.filter((x) => !isSolid(x));

  if (/加聚|缩聚/.test(type)) return "polymer";
  if (/电解|通电/.test(cond) || type === "电解") return "electrolysis";
  const FUELISH =
    /^(H₂|CO|NH₃|H₂S|CH₄|C₂H₆|C₂H₄|C₂H₂|C₆H₆|C₆H₁₂O₆|CH₃OH|C₂H₅OH|C|S|P₄|P|Si|CS₂)$|^C\d/;
  const METAL_ELEMENT =
    /^(Li|Na|K|Ca|Sr|Ba|Mg|Al|Fe|Zn|Cu|Sn|Pb|Hg|Ag|Ni|Cr|Mn|W|Mo|Ti)$/;
  const fuel = items.some((x) => FUELISH.test(x) || METAL_ELEMENT.test(x));
  const oxidizer = /O₂|Cl₂|F₂|Br₂|I₂|N₂/.test(left);
  if (
    fuel &&
    oxidizer &&
    (/点燃|燃烧|火焰/.test(cond) ||
      (/燃烧|火焰|白烟|剧烈/.test(ph) && /O₂|F₂|Cl₂|Br₂|I₂/.test(left)) ||
      (/Cl₂|F₂|Br₂/.test(left) && /加热|高温/.test(cond) && METAL_ELEMENT.test(items.find((x) => METAL_ELEMENT.test(x)) ?? "")))
  )
    return "combustion";
  if (organic.length && /银镜|砖红色|新制氢氧化铜/.test(ph)) return "solutionMix";
  if (organic.length || /酯化|取代|消去/.test(type)) return "organic";
  if (type === "络合") return "solutionMix";
  if (type === "水解") {
    if (items.some((x) => /H₂O/.test(x)) && solids.length > 0) return "reagent";
    return "solutionMix";
  }

  // 分解又没气体：固体受热分解（AgOH → Ag₂O 等）
  if (type === "分解" && gases.length === 0 && solids.length > 0) return "thermal";

  if (type === "置换") {
    if (organic.length > 0) return "reagent";
    const metal = others.find((x) => /^(Li|Na|K|Ca|Mg|Al|Zn|Fe|Sn|Pb|Cu|Hg|Ag|Ni|Cr|Mn)$/.test(x));
    const halogen = /Cl₂|Br₂|F₂|I₂/.test(left);
    // 金属 + 酸
    if (metal && /HCl|H₂SO₄|HNO₃|H₃PO₄|HBr|HI/.test(left)) return "metalAcid";
    // 卤素 + 卤化物溶液（Cl₂ + NaI）
    if (halogen && others.some((x) => /NaI|NaBr|KI|KBr|NaCl|KCl|Na₂S/.test(x))) return "gasIntoSolution";
    // 卤素 + 金属（Cl₂ + Fe、Br₂ + Mg）
    if (halogen && metal) return "combustion";
    // 液氨 / 熔融介质里的置换
    if (/NH₃/.test(left)) return "reagent";
    // 高温固态还原（铝热、硅还原、TiCl₄ + Mg）
    if (heat && (solids.length >= 2 || /TiCl₄|SiCl₄|Cr₂O₃|SiO₂|Al₂O₃/.test(left))) return "thermal";
    // 金属 + 水 / 水蒸气
    if (/H₂O/.test(left)) return heat ? "thermal" : "reagent";
    // 金属 + 强碱溶液（Al + NaOH）
    if (/NaOH|KOH/.test(left)) return "reagent";
    // 金属 + 盐溶液
    if (metal && others.length > 1) return "metalSalt";
    return "thermal";
  }

  // 气体参与的反应
  if (gases.length >= 1) {
    if (others.length === 0) return "gasJar";
    if (fluids.length > 0) return "gasIntoSolution";
    return "thermal";
  }

  // 液体 + 固体（酸、碱、水溶解固体）→ 试管里反应
  if (
    solids.length > 0 &&
    items.some((f) =>
      /^(H₂O|H₂O₂|HCl|H₂SO₄|HNO₃|H₃PO₄|HF|HBr|HI|NaOH|KOH|NH₃·H₂O|Br₂|I₂|Cl₂|液氨|C₂H₅OH|CH₃COOH|HCOOH|HNO₂)$/.test(
        f.replace(/[（(][^）)]*[）)]/g, "")
      )
    )
  )
    return "reagent";
  if (solids.length >= 2) return "thermal";
  if (heat) return "thermal";
  return "solutionMix";
}

/** 已经做了动画的反应 */
export const HIGH_ANIMATED_IDS: readonly string[] = Object.keys(HIGH_FAMILY);

/* ---------------------------- 方案构建 ---------------------------- */

export function buildPlan(r: ChemicalReaction): ReactionPlan {
  const kind = classify(r);
  const subtle = /无明显|不变|保持无色/.test(r.phenomenon);
  const base = { reactionId: r.id, subtle, duration: DURATION };

  if (kind === "combustion") return buildCombustion(r, base);
  if (kind === "gasJar") return buildGasJar(r, base);
  if (kind === "electrolysis") return buildElectrolysis(r, base);
  if (kind === "reagent") return buildReagent(r, base);
  if (kind === "organic") return buildOrganic(r, base);
  if (kind === "polymer") return buildPolymer(r, base);
  if (kind === "catalysis") return buildCatalysis(r, base);
  if (kind === "thermal") return buildThermal(r, base);
  if (kind === "metalAcid") return buildMetalAcid(r, base);
  if (kind === "metalSalt") return buildMetalSalt(r, base);
  if (kind === "oxideReduction") return buildReduction(r, base);
  if (kind === "gasIntoSolution") return buildGasIn(r, base);
  if (kind === "silverMirror") return buildSilverMirror(r, base);
  return buildMix(r, base);
}

type Base = { reactionId: string; subtle: boolean; duration: number };

const captionOf = (r: ChemicalReaction, fallback: string) => CAPTION_OVERRIDE[r.id] ?? fallback;

/** 本文件内的简易混色，只用于“混合固体”的初始颜色 */
function blend(a: string, b: string, t: number): string {
  const parse = (c: string) => {
    const h = c.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = a.startsWith("#") ? parse(a) : [200, 200, 200];
  const [r2, g2, b2] = b.startsWith("#") ? parse(b) : [200, 200, 200];
  const k = Math.min(1, Math.max(0, t));
  const to = (x: number, y: number) => Math.round(x + (y - x) * k);
  return `rgb(${to(r1, r2)}, ${to(g1, g2)}, ${to(b1, b2)})`;
}

/* ------------------------------ 燃烧 ------------------------------ */

const METAL_FUELS = [
  "Na", "K", "Li", "Ca", "Ba", "Al", "Cu", "Fe", "Mg", "Zn", "Ag",
  "Sn", "Pb", "Cr", "W", "Mo", "Mn", "Ti", "Si",
];

/** 个别反应的火焰色、点燃方式、产物外观与通式不同，逐条钉死 */
const COMBUST_PATCH: Record<
  string,
  Partial<
    Pick<
      CombustionPlan,
      | "fuelLabel"
      | "flame"
      | "core"
      | "glow"
      | "intensity"
      | "flameScale"
      | "ignite"
      | "smoke"
      | "mist"
      | "sparks"
      | "product2"
      | "product"
      | "mediumFade"
    >
  >
> = {
  // 木炭在氧气中发出白光，不是橙色火焰
  "c-o": { flame: "#fffdf2", core: "#ffffff", glow: "#fff8e6", intensity: 3, flameScale: 1.05 },
  // 碳不充分燃烧生成 CO，火焰呈蓝色
  "c-o2": { flame: "#5b8dfa", core: "#cfe0ff", glow: "#4a7cf0", intensity: 1, flameScale: 0.7 },
  // 磷在氧气不足、氯气中燃烧同样是燃烧，要有火焰
  "p-o-p2o3": { ignite: "flame" },
  "p-cl2-pcl3": { ignite: "flame" },
  "p-cl2-pcl5": { ignite: "flame" },
  // 氢与氟在暗处即爆炸燃烧
  "f2-h2-hf": { ignite: "flame", intensity: 3, flameScale: 1.15 },
  // 硅与氯气是加热反应，不出现火焰
  "si-cl2-sicl4": { ignite: "heat" },
  // 黄铁矿在沸腾炉中燃烧：蓝绿色火焰，生成红棕色氧化铁
  "industrial-pyrite-roast": { fuelLabel: "黄铁矿", flame: "#3fd6c4", core: "#d8fff6", glow: "#2fb8a8", intensity: 2, flameScale: 0.95, product: { label: "Fe₂O₃ 氧化铁废渣", color: "#8c3b25" } },
  // 镁在氯气中燃烧：氯气黄绿色褪去
  "mg-cl2": { mediumFade: 0.85 },
  // 铁丝在氯气中燃烧：瓶内充满棕黄色烟
  "fe-cl": { mediumFade: 0.7 },
  // 镁与溴：红棕色溴逐渐褪色
  "br-mg": { mediumFade: 0.85 },
  // 白磷在氟气中常温化学发光（冷焰，淡蓝白辉光）
  "phet-p4-f2-pf3": {
    fuelLabel: "白磷", flame: "#eaf6ff", core: "#ffffff", glow: "#bfe6ff",
    intensity: 3, flameScale: 0.8, smoke: false, mist: true,
  },
  // 镁在 CO₂ 中燃烧：白色 MgO + 黑色碳
  "mg-co2-mgo-c": { product2: { label: "C 碳", color: "#20242b" } },
};

/** 从反应物里认出烧的是什么 */
function fuelKeyOf(left: string): keyof typeof FUELS | "C" {
  const items = species(left);
  if (items.some((s) => /C₂H₅OH|C2H5OH/.test(s))) return "C2H5OH";
  if (items.some((s) => /CH₃OH|CH₄O/.test(s))) return "CH3OH";
  if (items.some((s) => /NH₃|NH3/.test(s))) return "NH3";
  if (items.some((s) => /C₆H₁₂O₆/.test(s))) return "C6H12O6";
  if (items.some((s) => /C₆H₆/.test(s))) return "C6H6";
  if (items.some((s) => /C₂H₂/.test(s))) return "C2H2";
  if (items.some((s) => /C₂H₄/.test(s))) return "C2H4";
  if (items.some((s) => /C₂H₆|C2H6/.test(s))) return "C2H6";
  if (items.some((s) => /CH₄/.test(s))) return "CH4";
  if (items.some((s) => /H₂S/.test(s))) return "H2S";
  if (items.some((s) => /CS₂|CS2/.test(s))) return "CS2";
  if (items.some((s) => s === "H₂")) return "H";
  if (items.some((s) => s === "CO")) return "CO";
  for (const m of METAL_FUELS) if (items.some((s) => s === m)) return m as keyof typeof FUELS;
  if (items.some((s) => s === "S")) return "S";
  if (items.some((s) => /P₄/.test(s))) return "P4";
  if (items.some((s) => /^P/.test(s))) return "P";
  if (items.some((s) => /^C$/.test(s))) return "C";
  return "C";
}

/** 瓶内气体介质：氯气黄绿、溴蒸气红棕，氧气无色 */
function mediumOf(left: string): { color: string | null; label: string; fade: number } {
  if (/Cl₂/.test(left)) return { color: "#b9d356", label: "氯气", fade: 0.82 };
  if (/Br₂/.test(left)) return { color: "#a8452c", label: "溴蒸气", fade: 0.86 };
  if (/F₂/.test(left)) return { color: "#d6e8a8", label: "氟气", fade: 0.8 };
  if (/N₂\b/.test(left)) return { color: null, label: "氮气", fade: 0 };
  if (/CO₂/.test(left)) return { color: null, label: "二氧化碳", fade: 0 };
  return { color: null, label: "氧气", fade: 0 };
}

const GAS_PRODUCTS = /^(HCl|HBr|HI|HF|NH₃|H₂S|CH₄|C₂H₂|C₂H₄|C₂H₆|CO₂|SO₂|NO|NO₂|N₂|O₂|H₂|CO|H₂O|PF₃|OF₂|SiF₄|CF₄|BF₃)$/;

function buildCombustion(r: ChemicalReaction, base: Base): CombustionPlan {
  const left = leftSide(r);
  const key = fuelKeyOf(left);
  const fuel = FUELS[key] ?? FUELS.C;
  const medium = mediumOf(left);
  const productFormula = species(rightSide(r))[0] ?? "";
  const productText = productFormula ? `${productFormula} ${r.productName}` : r.productName;
  const productIsGas = GAS_PRODUCTS.test(productFormula);
  const mist = /白雾|酸雾/.test(r.phenomenon);
  const wantsSmoke = !mist && /烟/.test(r.phenomenon);
  const inert = /氧气|二氧化碳/.test(medium.label);
  const productColor = solidColor(productFormula);

  // 氢气在氯气里烧是苍白色火焰，与在氧气里的淡蓝色不同
  const whiteFlame = key === "H" && medium.label === "氯气";
  const flame = whiteFlame ? "#dce7ff" : fuel.flame;
  const core = whiteFlame ? "#ffffff" : fuel.core;
  const glow = whiteFlame ? "#cfdcff" : fuel.glow;

  const ignite: CombustionPlan["ignite"] = /点燃|燃烧/.test(r.condition)
    ? "flame"
    : /点燃|燃烧/.test(r.phenomenon) && /加热|高温/.test(r.condition)
      ? "flame"
      : /加热|高温/.test(r.condition)
        ? "heat"
        : "none";
  const surfaceOnly = /表面/.test(r.phenomenon) && !/烟|雾/.test(r.phenomenon);
  const weak = /不足/.test(r.condition) || /不充分/.test(r.condition);

  const plan: CombustionPlan = {
    ...base,
    kind: "combustion",
    caption: captionOf(
      r,
      `${fuel.label}在${medium.label}中${ignite === "flame" ? (weak ? "不充分燃烧" : "燃烧") : ignite === "heat" ? "加热反应" : "常温反应"}`
    ),
    fuelLabel: fuel.label,
    holder: fuel.holder,
    fuelColor: fuel.color,
    flame,
    core,
    glow,
    intensity: weak ? 1 : fuel.intensity,
    flameScale: weak ? fuel.flameScale * 0.8 : fuel.flameScale,
    sparks: fuel.sparks,
    smoke: wantsSmoke || (fuel.smoke && !inert),
    droplets: fuel.droplets || /水雾|水珠/.test(r.phenomenon),
    water: fuel.water && inert,
    product:
      productIsGas || !productFormula
        ? null
        : {
            label: productText,
            color: productColor,
            textColor: /Fe₃O₄|^C$|碳|FeS|Cu₂S|Ag₂S/.test(productFormula) ? "#9fb0c7" : undefined,
          },
    mediumColor: medium.color,
    mediumLabel: medium.color ? medium.label : /CO₂|二氧化碳/.test(left) ? "二氧化碳" : null,
    mediumFade: /变浅|消失|颜色/.test(r.phenomenon) ? medium.fade : 0,
    ignite,
    jet: fuel.holder === "导管",
    smokeColor: fuel.smokeColor ?? (wantsSmoke ? productColor : null),
    mist,
    surfaceOnly: surfaceOnly || Boolean(fuel.surfaceOnly),
    coldGlow: Boolean(fuel.coldGlow),
    steps: composeSteps(
      fuel.holder === "导管"
        ? `把${fuel.label}导管伸入盛有${medium.label}的集气瓶`
        : `${fuel.label}用${fuel.holder}夹持，伸入盛有${medium.label}的集气瓶`,
      ignite === "flame" ? `点燃后开始反应${weak ? "（不足量）" : ""}` : ignite === "heat" ? `${r.condition}条件下反应` : (/剧烈/.test(r.phenomenon) ? `${r.condition}条件下剧烈反应` : `${r.condition}条件下反应`),
      r.phenomenon,
      `生成 ${r.productName}（${r.type ?? "反应"}）`
    ),
  };
  const patch = COMBUST_PATCH[r.id];
  return patch ? { ...plan, ...patch } : plan;
}

/* --------------------------- 集气瓶气体反应 --------------------------- */

interface JarSpec {
  gasLabel: string;
  before?: { color: string | null; name: string };
  after?: { color: string | null; name: string };
  mode: GasJarPlan["mode"];
  flame?: GasJarPlan["flameSpec"];
  mist?: "white" | "brown" | null;
  condensate?: string | null;
  condensateLabel?: string | null;
  deposit?: { label: string; color: string };
  plume?: "brown" | "white" | null;
  initialSolid?: { label: string; color: string };
  initialLiquid?: { label: string; color: string };
  liquidResidue?: { label: string; color: string };
  catalystLabel?: string | null;
  note: string;
}

const JAR_SPEC: Record<string, JarSpec> = {
  "phet-co-disprop": {
    gasLabel: "CO",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "static",
    deposit: { label: "黑色炭黑", color: "#14171c" },
    note: "CO 歧化析出黑色炭黑",
  },
  // NO₂ 高温分解：红棕色逐渐变浅
  "phet-no2-decomp": {
    gasLabel: "NO₂",
    before: { color: "#a8432a", name: "红棕色" },
    after: { color: "#c07a62", name: "红棕色变浅" },
    mode: "heat",
    note: "高温下红棕色逐渐变浅，分解为 NO 和 O₂",
  },
  // 氨在过量氧气中催化氧化：最终气体呈红棕色
  "phet-nh3-o2-no2": {
    gasLabel: "NH₃ + O₂",
    before: { color: null, name: "无色" },
    after: { color: "#a8432a", name: "红棕色 NO₂" },
    mode: "catalyst", plume: "brown",
    note: "生成的无色 NO 迅速被氧化为红棕色 NO₂",
  },
  // 氯化氢与氨气相遇：大量白烟（NH₄Cl 固体微粒）
  "cl-h-n": {
    gasLabel: "HCl + NH₃",
    before: { color: null, name: "无色" },
    after: { color: "#f4f7fa", name: "充满白烟" },
    mode: "static", mist: "white",
    note: "两气体相遇立即产生大量白烟（NH₄Cl 固体微粒）",
  },
  // 硫化氢与氯气/二氧化硫混合：瓶壁析出淡黄色硫
  "cl2-h2s-hcl-s": {
    gasLabel: "Cl₂ + H₂S",
    before: { color: "#b9d356", name: "黄绿色" },
    after: { color: null, name: "黄绿色褪去" },
    mode: "static",
    deposit: { label: "瓶壁淡黄色硫", color: "#e3cd5e" },
    note: "Cl₂ 把 H₂S 氧化，瓶壁析出硫",
  },
  "so2-h2s-s-h2o": {
    gasLabel: "SO₂ + H₂S",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "static",
    deposit: { label: "瓶壁淡黄色硫", color: "#e3cd5e" },
    note: "SO₂ 与 H₂S 归中，析出硫单质",
  },
  "phet-pcl5-decomp": {
    gasLabel: "PCl₅",
    before: { color: null, name: "白色固体" },
    after: { color: "#b9d356", name: "黄绿色 Cl₂" },
    mode: "heat",
    initialSolid: { label: "PCl₅ 白色固体", color: "#f4f7fa" },
    liquidResidue: { label: "PCl₃ 无色液体", color: "#dceaf3" },
    note: "PCl₅ 受热分解，放出黄绿色氯气",
  },
  "phet-so2-h2-redox": {
    gasLabel: "SO₂ + H₂",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "heat",
    deposit: { label: "淡黄色硫", color: "#e3cd5e" },
    note: "SO₂ 被 H₂ 还原为硫单质",
  },
  "o-s": {
    gasLabel: "NO₂ + SO₂",
    before: { color: "#a8432a", name: "红棕色" },
    after: { color: null, name: "红棕色褪去" },
    mode: "static",
    catalystLabel: null,
    condensate: null,
    condensateLabel: null,
    note: "2NO₂ ⇌ N₂O₄，降温颜色变浅",
  },
  "phet-pcl3-decomp": {
    gasLabel: "PCl₃",
    before: { color: null, name: "无色液体" },
    after: { color: "#b9d356", name: "黄绿色" },
    mode: "heat",
    initialLiquid: { label: "PCl₃ 无色液体", color: "#dceaf3" },
    deposit: { label: "磷固体", color: "#8a4a2a" },
    catalystLabel: null,
    condensate: null,
    condensateLabel: null,
    note: "高温分解产生黄绿色氯气",
  },
  "no-co-catalytic": {
    gasLabel: "NO + CO",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "static",
    catalystLabel: null,
    condensate: null,
    condensateLabel: null,
    note: "无色 NO 遇空气立即被氧化为红棕色 NO₂",
  },
  "h-n": {
    gasLabel: "N₂ + H₂",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "catalyst",
    catalystLabel: "铁触媒",
    condensate: "#cfe6ff",
    condensateLabel: "液氨",
    note: "催化剂表面反应，冷却后凝出无色液氨",
  },
  "n-o": {
    gasLabel: "N₂ + O₂",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "spark",
    plume: "brown",
    note: "放电生成无色 NO，逸出遇空气才变红棕色",
  },
  "n-o2": {
    gasLabel: "NO + O₂",
    before: { color: null, name: "无色" },
    after: { color: "#a8432a", name: "红棕色" },
    mode: "static",
    note: "无色气体迅速变为红棕色",
  },
  "h-br": {
    gasLabel: "H₂ + Br₂",
    before: { color: "#a8452c", name: "红棕色" },
    after: { color: null, name: "无色" },
    mode: "heat",
    note: "红棕色逐渐变浅直至消失",
  },
  "so2-o2-so3": {
    gasLabel: "SO₂ + O₂",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "catalyst",
    catalystLabel: "V₂O₅",
    condensate: "#e8eef4",
    condensateLabel: "SO₃ 液体",
    note: "催化氧化生成 SO₃，冷却后凝结",
  },
  "so2-cl2-h2o-h2so4-hcl": {
    gasLabel: "SO₂ + Cl₂",
    before: { color: "#b9d356", name: "黄绿色" },
    after: { color: null, name: "无色" },
    mode: "static",
    note: "通入水中，黄绿色褪去，漂白性消失",
  },
  "nh3-hcl-nh4cl": {
    gasLabel: "NH₃ + HCl",
    before: { color: null, name: "无色" },
    after: { color: "#f4f7fa", name: "充满白烟" },
    mode: "static",
    mist: "white",
    note: "两瓶口靠近，立即产生大量白烟",
  },
  "nh3-o2-no-h2o": {
    gasLabel: "NH₃ + O₂",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "catalyst",
    catalystLabel: "铂丝（催化剂）",
    plume: "brown",
    note: "催化氧化生成无色 NO，遇空气变红棕",
  },
  "no2-h2o-hno3-no": {
    gasLabel: "NO₂ + H₂O",
    before: { color: "#a8432a", name: "红棕色" },
    after: { color: null, name: "无色" },
    mode: "static",
    plume: "brown",
    note: "红棕色褪去，放出无色 NO",
  },
  "no2-o2-h2o-hno3": {
    gasLabel: "NO₂ + O₂ + H₂O",
    before: { color: "#a8432a", name: "红棕色" },
    after: { color: null, name: "无色" },
    mode: "static",
    note: "红棕色完全消失，无气体剩余",
  },
  "no-o2-h2o-hno3": {
    gasLabel: "NO + O₂ + H₂O",
    before: { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "static",
    mist: "brown",
    note: "先变红棕色，随后又褪成无色",
  },
  "h-i": {
    gasLabel: "H₂ + I₂",
    before: { color: "#7a5aa8", name: "紫色" },
    after: { color: null, name: "无色" },
    mode: "heat",
    condensate: "#3d2b4a",
    condensateLabel: "碘晶体",
    note: "紫色变浅，冷却后碘凝成紫黑色晶体",
  },
};

function buildGasJar(r: ChemicalReaction, base: Base): GasJarPlan {
  const gasesIn = species(leftSide(r)).filter((x) => GAS_SET.has(x) && !/O₂/.test(x));
  const colored = gasesIn.find((x) => gasColorName(x) !== "无色");
  const spec = JAR_SPEC[r.id] ?? {
    gasLabel: gasesIn.length > 1 ? gasesIn.join(" + ") : mainReactant(r, /O₂/),
    before: colored
      ? { color: gasColor(colored), name: gasColorName(colored) }
      : { color: null, name: "无色" },
    after: { color: null, name: "无色" },
    mode: "static" as const,
    note: r.phenomenon.slice(0, 16),
  };
  const before = spec.before ?? { color: null, name: "无色" };
  const after = spec.after ?? { color: null, name: "无色" };

  return {
    ...base,
    kind: "gasJar",
    caption: captionOf(
      r,
      `${spec && spec.gasLabel.includes("+") ? spec.gasLabel : species(leftSide(r)).join(" + ")} 在集气瓶中的反应${spec.catalystLabel ? `（${spec.catalystLabel}催化）` : r.condition && r.condition !== "常温" ? `（${r.condition}）` : ""}`
    ),
    gasLabel: spec.gasLabel,
    solutionLabel: null,
    colorBefore: before.color,
    beforeName: before.name,
    colorAfter: after.color,
    afterName: after.name,
    mode: spec.mode,
    flameSpec: spec.flame ?? null,
    mist: spec.mist ?? null,
    condensate: spec.condensate ?? null,
    condensateLabel: spec.condensateLabel ?? null,
    deposit: spec.deposit ?? null,
    initialSolid: spec.initialSolid ?? null,
    initialLiquid: spec.initialLiquid ?? null,
    liquidResidue: spec.liquidResidue ?? null,
    plume: spec.plume ?? null,
    catalystLabel: spec.catalystLabel ?? null,
    note: spec.note,
    steps: composeSteps(
      `集气瓶中收集${spec.gasLabel}（${before.name}）`,
      spec.mode === "catalyst"
        ? "通过铁触媒，高温高压"
        : spec.mode === "spark"
          ? "两电极间放电"
          : spec.mode === "heat"
            ? "用酒精灯加热混合气体"
            : "撤去光照，让气体接触",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* ------------------------------ 电解 ------------------------------ */

const ELECTRO_SPEC: Record<string, {
  caption: string;
  liquid: string;
  liquidColor?: string;
  left: ElectrodePlan;
  right: ElectrodePlan;
  ratioNote: string;
  note?: string;
  molten?: boolean;
  /** 电解后溶液颜色（Cu²⁺ 浓度下降，蓝色变浅） */
  liquidAfter?: string;
  /** 槽底沉积的阳极泥颜色 */
  sludge?: string;
  steps: [string, string, string, string];
}> = {
  "electrolysis-cucl2": {
    caption: "电解 CuCl₂ 溶液：阳极氯气、阴极析出铜",
    liquid: "CuCl₂ 溶液（蓝绿色）",
    liquidColor: "#3f8f8a",
    left: { label: "Cl₂", color: "#b9d356", ratio: 1, test: "湿润淀粉碘化钾试纸变蓝" },
    right: { label: "Cu", color: "#c4713c", ratio: 0, test: "阴极表面析出紫红色铜", deposit: { label: "Cu", color: "#c4713c" } },
    ratioNote: "阳极 Cl₂ ，阴极 Cu 析出",
    note: "通电后蓝色逐渐变浅",
    liquidAfter: "#cfe0f3",
    steps: ["电解槽中加入 CuCl₂ 溶液，插入石墨电极", "接通直流电源，两极开始反应", "阳极冒黄绿色气体，阴极析出红色固体", "阳极得 Cl₂，阴极得 Cu，溶液蓝色变浅"],
  },
  "electrolysis-cuso4": {
    caption: "电解 CuSO₄ 溶液：阳极氧气、阴极析出铜",
    liquid: "CuSO₄ 溶液（蓝色）",
    liquidColor: "#2a6fd0",
    left: { label: "O₂", color: "#dcefff", ratio: 1, test: "带火星木条复燃" },
    right: { label: "Cu", color: "#c4713c", ratio: 0, test: "阴极表面析出紫红色铜", deposit: { label: "Cu", color: "#c4713c" } },
    ratioNote: "阳极 O₂ ，阴极 Cu 析出",
    note: "溶液蓝色逐渐变浅",
    liquidAfter: "#cfe0f3",
    steps: ["电解槽中加入 CuSO₄ 溶液，插入石墨电极", "接通电源，阴极周围先出现红色固体", "阳极缓慢冒出无色气泡", "阳极得 O₂，阴极得 Cu，溶液蓝色变浅"],
  },
  "electrolysis-agno3": {
    caption: "电解 AgNO₃ 溶液：阳极氧气、阴极析出银",
    liquid: "AgNO₃ 溶液（无色）",
    liquidColor: "#cfe0f3",
    left: { label: "O₂", color: "#dcefff", ratio: 1, test: "带火星木条复燃" },
    right: { label: "Ag", color: "#dfe6ef", ratio: 0, test: "阴极表面析出银白色银", deposit: { label: "Ag", color: "#e6edf5" } },
    ratioNote: "阳极 O₂ ，阴极 Ag 析出",
    note: "阴极逐渐附着一层银白色金属",
    steps: ["电解槽中加入 AgNO₃ 溶液，插入石墨电极", "接通电源，阴极开始析出银白色金属", "阳极缓慢冒出无色气泡", "阳极得 O₂，阴极得 Ag"],
  },
  "phet-hcl-decomp": {
    caption: "电解盐酸：阴极氢气、阳极氯气",
    liquid: "盐酸（HCl 溶液）",
    liquidColor: "#cfe0f3",
    left: { label: "Cl₂", color: "#b9d356", ratio: 1, test: "阳极产生黄绿色 Cl₂" },
    right: { label: "H₂", color: "#dcefff", ratio: 1, test: "阴极产生无色 H₂" },
    ratioNote: "V(阳极 Cl₂) : V(阴极 H₂) = 1 : 1",
    note: "实质是电解 HCl，溶液浓度逐渐降低",
    steps: ["电解槽中装入盐酸，插入石墨电极", "接通直流电源", "阳极冒黄绿色气体，阴极冒无色气泡", "阳极得 Cl₂、阴极得 H₂，体积比 1:1"],
  },
  "edu-mgcl2-electrolysis": {
    caption: "电解熔融 MgCl₂：阴极析出镁、阳极放出氯气",
    liquid: "熔融 MgCl₂（约 714 ℃）",
    liquidColor: "#e8b96a",
    left: { label: "Cl₂", color: "#b9d356", ratio: 1, test: "阳极放出黄绿色 Cl₂" },
    right: { label: "Mg", color: "#dfe4ea", ratio: 0, test: "阴极析出银白色金属镁", deposit: { label: "Mg", color: "#dfe4ea" } },
    ratioNote: "阳极 Cl₂ ，阴极 Mg 析出",
    note: "工业上由此制取金属镁",
    molten: true,
    steps: ["熔融 MgCl₂ 装入电解槽", "通电，Mg²⁺ 移向阴极、Cl⁻ 移向阳极", "阴极析出镁，阳极放出氯气", "得到金属镁和副产氯气"],
  },
  "electrolysis-nacl-molten": {
    caption: "电解熔融 NaCl：阳极氯气、阴极金属钠",
    liquid: "熔融 NaCl（约 800 ℃）",
    liquidColor: "#e8b96a",
    left: { label: "Cl₂", color: "#b9d356", ratio: 1, test: "湿润淀粉碘化钾试纸变蓝" },
    right: { label: "Na", color: "#e3e9f2", ratio: 0, test: "阴极析出银白色金属钠", deposit: { label: "Na", color: "#e3e9f2" } },
    ratioNote: "阳极 Cl₂ ，阴极 Na 析出",
    note: "熔融状态导电，需高温维持",
    molten: true,
    steps: ["电解槽中装入熔融 NaCl，插入石墨电极", "高温下 NaCl 电离出自由移动的离子", "阳极冒黄绿色气体，阴极析出银白色钠", "阳极得 Cl₂，阴极得金属钠"],
  },
  "electrochem-hydrogen-fuel-cell": {
    caption: "氢氧燃料电池：H₂ 在负极失电子，O₂ 在正极得电子",
    liquid: "电解质溶液（KOH 或 H₂SO₄）",
    liquidColor: "#cfe0f3",
    left: { label: "O₂", color: "#dcefff", ratio: 0, test: "正极通入 O₂，得电子生成 OH⁻ 或 H₂O" },
    right: { label: "H₂", color: "#dcefff", ratio: 0, test: "负极通入 H₂，失电子生成 H⁺ 或 H₂O" },
    ratioNote: "能量转化率高于燃烧，产物只有水",
    note: "不断通入燃料和氧化剂即可持续供电",
    steps: ["两极分别通入 H₂ 和 O₂，中间是电解质", "H₂ 在负极失去电子", "O₂ 在正极得到电子", "化学能直接转化为电能，产物为水"],
  },
  "electrochem-electroplate-zn": {
    caption: "电镀锌：阳极锌溶解，阴极镀件上析出锌",
    liquid: "ZnSO₄ 电镀液",
    liquidColor: "#cfe0f3",
    left: { label: "Zn", color: "#b9c6d6", ratio: 0, test: "阳极锌板不断溶解，质量减小", dissolve: true },
    right: { label: "Zn", color: "#c3d0e0", ratio: 0, test: "阴极镀件表面镀上一层锌", deposit: { label: "Zn", color: "#c3d0e0" } },
    ratioNote: "阳极溶解的 Zn 与阴极析出的 Zn 等量",
    note: "电镀液浓度基本不变",
    steps: ["锌板作阳极，待镀件作阴极，插入 ZnSO₄ 溶液", "接通直流电源", "阳极锌溶解，阴极析出锌", "镀件表面形成均匀锌层"],
  },
  "electrochem-electrorefine-cu": {
    caption: "粗铜精炼：阳极粗铜溶解，阴极析出纯铜",
    liquid: "CuSO₄ 电解液",
    liquidColor: "#2a6fd0",
    left: { label: "Cu", color: "#b0714a", ratio: 0, test: "阳极粗铜溶解，质量减小", dissolve: true },
    right: { label: "Cu", color: "#c4713c", ratio: 0, test: "阴极析出 99.95% 以上的精铜", deposit: { label: "纯 Cu", color: "#c4713c" } },
    ratioNote: "阳极泥沉积在槽底（Ag、Au 等）",
    note: "电解质溶液中的 Cu²⁺ 浓度基本不变",
    sludge: "#6a6f78",
    steps: ["粗铜作阳极，纯铜作阴极，插入 CuSO₄ 溶液", "接通电源，阳极粗铜逐渐溶解", "阴极不断析出紫红色纯铜", "粗铜被提纯，阳极泥富集贵金属"],
  },
  "electrochem-hall-heroult": {
    caption: "电解熔融 Al₂O₃（霍尔－埃鲁法）制铝",
    liquid: "熔融 Al₂O₃ + 冰晶石（约 950 ℃）",
    liquidColor: "#e8b96a",
    left: { label: "O₂", color: "#dcefff", ratio: 1, test: "阳极产生 O₂，同时消耗碳电极" },
    right: { label: "Al", color: "#e3e9f2", ratio: 0, test: "阴极析出熔融铝，沉在槽底", deposit: { label: "Al", color: "#e3e9f2" } },
    ratioNote: "阳极 O₂ ，阴极 Al 析出",
    note: "冰晶石作助熔剂，降低熔化温度",
    molten: true,
    steps: ["熔融 Al₂O₃ 加入冰晶石助熔", "通入强大直流电", "阴极析出熔融铝沉在槽底", "阳极产生 O₂ 并不断消耗碳块"],
  },
  "electrochem-alkaline-battery": {
    caption: "碱性锌锰电池放电：锌为负极被氧化",
    liquid: "KOH 电解液",
    liquidColor: "#cfe0f3",
    left: { label: "MnO₂", color: "#4a4f5a", ratio: 0, test: "正极 MnO₂ 得电子被还原为 MnO(OH)" },
    right: { label: "Zn", color: "#b9c6d6", ratio: 0, test: "负极锌逐渐溶解被氧化" },
    ratioNote: "放电时化学能转化为电能",
    note: "碱性电池容量大于普通锌锰干电池",
    steps: ["锌筒作负极，MnO₂ 作正极，KOH 作电解液", "闭合回路，电池开始放电", "负极锌失去电子被氧化", "正极 MnO₂ 得到电子被还原"],
  },
  "electrochem-nimh-charge-discharge": {
    caption: "镍氢电池充放电：NiO(OH) 与储氢合金的转化",
    liquid: "KOH 电解液",
    liquidColor: "#cfe0f3",
    left: { label: "NiO(OH)", color: "#3f4a52", ratio: 0, test: "充电时阳极 Ni(OH)₂ 被氧化成 NiO(OH)" },
    right: { label: "M", color: "#9aa4b2", ratio: 0, test: "充电时阴极储氢合金吸收氢" },
    ratioNote: "充电储存氢，放电释放电能",
    note: "可反复充放电，电解液浓度基本不变",
    steps: ["正极 NiO(OH)、负极储氢合金，KOH 电解液", "接通电源充电", "正极被氧化、负极储存氢", "放电时反应逆转，对外供电"],
  },
  "electrochem-faraday-electrolysis": {
    caption: "电解 AgNO₃ 溶液（法拉第电解定律演示）",
    liquid: "AgNO₃ 溶液",
    liquidColor: "#cfe0f3",
    left: { label: "O₂", color: "#dcefff", ratio: 1, test: "阳极产生 O₂" },
    right: { label: "Ag", color: "#e6edf5", ratio: 0, test: "阴极析出银，可称量质量", deposit: { label: "Ag", color: "#e6edf5" } },
    ratioNote: "析出 1 mol Ag 需 1 mol 电子（96500 C）",
    note: "析出金属质量与通过的电量成正比",
    steps: ["AgNO₃ 溶液装入电解槽，插入铂电极", "接通电源并串联电量计", "阴极析出银，阳极放出 O₂", "称量析出银的质量可验证法拉第定律"],
  },
  "electrochem-lead-acid-discharge": {
    caption: "铅酸电池放电：两极逐渐覆盖白色 PbSO₄",
    liquid: "稀硫酸（铅酸电池电解液）",
    liquidColor: "#cfe0f3",
    left: { label: "Pb", color: "#9aa4b2", ratio: 0, test: "负极 Pb 被氧化为 PbSO₄", deposit: { label: "PbSO₄", color: "#f0f4f9" } },
    right: { label: "PbO₂", color: "#8a5a34", ratio: 0, test: "正极 PbO₂ 被还原为 PbSO₄", deposit: { label: "PbSO₄", color: "#f0f4f9" } },
    ratioNote: "两极均覆盖白色 PbSO₄",
    note: "放电时化学能转化为电能，电解液密度降低",
    steps: ["铅板与 PbO₂ 板插入稀硫酸电解液", "外电路接通，电池开始放电", "两极逐渐生成白色 PbSO₄ 覆盖层", "化学能转化为电能输出"],
  },
  "electrochem-lead-acid-charge": {
    caption: "铅酸电池充电：阴极还原出铅，阳极生成 PbO₂",
    liquid: "稀硫酸（铅酸电池电解液）",
    liquidColor: "#cfe0f3",
    left: { label: "PbO₂", color: "#8a5a34", ratio: 0, test: "阳极 PbSO₄ 被氧化回 PbO₂（深褐色）", deposit: { label: "PbO₂", color: "#8a5a34" } },
    right: { label: "Pb", color: "#9aa4b2", ratio: 0, test: "阴极 PbSO₄ 被还原成海绵状铅", deposit: { label: "Pb", color: "#9aa4b2" } },
    ratioNote: "两极均无气体，只有电极材料转化",
    note: "充电时电能转化为化学能",
    steps: ["铅酸电池两极均为 PbSO₄，注入稀硫酸", "接通外接电源，开始充电", "阴极生成铅，阳极生成 PbO₂", "电能转化为化学能储存起来"],
  },
  "al-anodic-oxidation": {
    caption: "铝的阳极氧化：阳极生成致密氧化膜",
    liquid: "稀硫酸电解液（铝作阳极）",
    left: { label: "Al₂O₃ 膜", color: "#d3dbe6", ratio: 0, test: "阳极铝表面生成致密 Al₂O₃ 膜", deposit: { label: "Al₂O₃ 膜", color: "#d3dbe6" } },
    right: { label: "H₂", color: "#dcefff", ratio: 2, test: "阴极放出氢气" },
    ratioNote: "阳极生成氧化膜，阴极析出氢气",
    note: "氧化膜使铝的抗腐蚀性明显增强",
    steps: ["铝片作阳极，插入稀硫酸电解液", "接通电源，阳极表面开始氧化", "阳极生成 Al₂O₃ 膜，阴极冒气泡", "得到致密氧化膜，耐腐蚀性提高"],
  },
  "electrolysis-al2o3-molten": {
    caption: "电解熔融 Al₂O₃：阳极氧气、阴极铝",
    liquid: "熔融 Al₂O₃ + 冰晶石（约 950 ℃）",
    liquidColor: "#e8b96a",
    left: { label: "O₂", color: "#dcefff", ratio: 1, test: "产生氧气（电极被消耗）" },
    right: { label: "Al", color: "#dfe6ef", ratio: 0, test: "阴极析出熔融铝", deposit: { label: "Al", color: "#e3e9f2" } },
    ratioNote: "阳极 O₂ ，阴极 Al 析出",
    note: "冰晶石作助熔剂，降低熔化温度",
    molten: true,
    steps: ["电解槽中装入熔融 Al₂O₃（加冰晶石助熔）", "通入强大直流电", "阴极析出熔融铝沉在槽底", "阳极产生 O₂ 并消耗碳电极"],
  },
};

function buildElectrolysis(r: ChemicalReaction, base: Base): ElectrolysisPlan {
  const left = leftSide(r);
  const isWater = /H₂O/.test(left) && !/NaCl|CuCl₂|CuSO₄|AgNO₃|Al₂O₃/.test(left);
  const brine = /NaCl/.test(left) && !/熔融/.test(r.condition);
  const spec = ELECTRO_SPEC[r.id];

  if (spec) {
    return {
      ...base,
      kind: "electrolysis",
      caption: captionOf(r, spec.caption),
      liquidLabel: spec.liquid,
      liquidColor: spec.liquidColor ?? "#a6cde8",
      ratioNote: spec.ratioNote,
      note: spec.note ?? "",
      left: spec.left,
      right: spec.right,
      molten: Boolean(spec.molten),
      liquidAfter: spec.liquidAfter ?? null,
      sludge: spec.sludge ?? null,
      poolDeposit: r.id === "electrolysis-al2o3-molten" ? { color: "#e3e9f2", label: "熔融铝沉于槽底" } : null,
      burnAnode: r.id === "electrolysis-al2o3-molten",
      steps: composeSteps(...spec.steps),
    };
  }

  return {
    ...base,
    kind: "electrolysis",
    caption: captionOf(
      r,
      isWater ? "电解水：正极得氧气，负极得氢气" : brine ? "电解饱和食盐水：阳极氯气、阴极氢气" : `电解 ${species(left).find((x) => x !== "H₂O") ?? "电解质"}`
    ),
    liquidLabel: isWater ? "水（加少量稀硫酸增强导电性）" : brine ? "饱和食盐水" : left,
    liquidColor: brine ? "#cfe0f3" : "#a6cde8",
    ratioNote: brine ? "V(阳极) : V(阴极) = 1 : 1" : "V(正) : V(负) = 1 : 2",
    note: brine ? "阴极区溶液变红（酚酞）" : "",
    left: brine
      ? { label: "Cl₂", color: "#b9d356", ratio: 1, test: "湿润淀粉碘化钾试纸变蓝" }
      : { label: "O₂", color: "#dcefff", ratio: 1, test: "带火星木条复燃" },
    right: brine
      ? { label: "H₂", color: "#dcefff", ratio: 1, test: "可点燃，火焰淡蓝色" }
      : { label: "H₂", color: "#dcefff", ratio: 2, test: "可点燃，火焰淡蓝色" },
    molten: false,
    liquidAfter: null,
    sludge: null,
    steps: composeSteps(
      brine ? "U 形管/电解槽中装入饱和食盐水，插入石墨电极" : "电解器中装满水，两端插入电极并接通直流电源",
      "通电后两极表面同时冒出气泡",
      r.phenomenon,
      brine ? "阳极得氯气、阴极得氢气，阴极区生成 NaOH" : "正极得氧气、负极得氢气，体积比 1:2"
    ),
  };
}

/* --------------------------- 加热 / 高温 --------------------------- */

/** 反应物是两个固体时，画面显示的是混合粉末 */
const MIXED_SOLID = new Set([
  "fe-s", "cu-s", "zn-s", "na-s", "mg-s", "si-c", "ca-c",
  "al-fe2o3-al2o3-fe", "al-mno2-al2o3-mn", "nh4cl-caoh2-nh3-cacl2",
]);

/** 混合反应的专项配色：规则无法直接推断的显色/沉淀 */
const MIX_SPEC: Record<string, {
  colorA?: string; colorB?: string; resultColor?: string; solutionAfter?: string; afterColorName?: string; effect?: MixPlan["effect"];
  label?: string;
  intermediate?: { color: string; label: string };
}> = {
  "chromate-dichromate-conversion": { colorA: "#e3cd5e", solutionAfter: "#e8963a", afterColorName: "橙色", effect: "colorChange" },
  "complex-cocl2-hydrate": { colorA: "#e8a8b8", solutionAfter: "#3f7fb8", afterColorName: "蓝色", effect: "colorChange" },
  "br2-h2o-hbr-hbro": { colorA: "#d98324", solutionAfter: "#d98324", afterColorName: "橙黄色", effect: "colorChange" },
  "complex-fe-scn": { colorA: "#c8912f", solutionAfter: "#a8283f", afterColorName: "血红色", effect: "colorChange" },
  "fecl3-ki-fecl2-i2": { resultColor: "#8a6a2a", solutionAfter: "#8a6a2a", afterColorName: "棕黄色", effect: "colorChange" },
  "complex-cu-nh3-destruction": { colorA: "#2a5fb8", solutionAfter: "#2f74c9", afterColorName: "蓝色", effect: "colorChange" },
  "electrochem-daniell-cell": { colorA: "#2a6fd0", solutionAfter: "#5a97d6", afterColorName: "蓝色变浅", effect: "colorChange" },
  "electrochem-hydrogen-corrosion": { solutionAfter: "#9ed6b8", afterColorName: "浅绿色", effect: "colorChange" },
  "feso4-kmno4-fe2so43": { solutionAfter: "#c8912f", afterColorName: "黄色", effect: "colorChange" },
  // 硫酸亚铁 + 双氧水：浅绿 → 黄色，全程无气体
  "feso4-h2o2-fe2so43": { colorA: "#9ed6b8", solutionAfter: "#c8912f", afterColorName: "黄色", effect: "colorChange" },
  // 氟气通入水：浅黄绿色的气体颜色逐渐褪去
  "phet-f2-h2o-of2": { colorA: "#d9e8a8", solutionAfter: "#eef4fa", afterColorName: "无色", effect: "colorChange" },
  "fe3-s2": { solutionAfter: "#9ed6b8", afterColorName: "浅绿色", resultColor: "#e3cd5e" },
  "h-o-s": { solutionAfter: "#9ed6b8", afterColorName: "浅绿色", effect: "colorChange", label: "FeCl₂ 与 HCl" },
  "na2s2o3-h2so4": { resultColor: "#e3cd5e" },
  "fecl3-h2s-fecl2-s": { solutionAfter: "#9ed6b8", afterColorName: "浅绿色", resultColor: "#e3cd5e" },
  "feso4-naoh-feoh2": { resultColor: "#7d9b86" },
  // 强碱弱酸盐溶液本身无色透明；变红是滴入酚酞后的检验现象，反应动画不染色
  "hydrolysis-ch3coona": { solutionAfter: "#eef4fa", afterColorName: "无色透明", effect: "none" },
  "hydrolysis-na2co3": { solutionAfter: "#eef4fa", afterColorName: "无色透明", effect: "none" },
  "hydrolysis-nahco3": { solutionAfter: "#eef4fa", afterColorName: "无色透明", effect: "none" },
  "hydrolysis-na2s": { solutionAfter: "#eef4fa", afterColorName: "无色透明", effect: "none" },
  // 氯化铁水解：黄色 → 红褐色胶体
  "hydrolysis-fecl3-colloid": { solutionAfter: "#a15a37", afterColorName: "红褐色", effect: "colorChange" },
  // 重铬酸钾氧化亚铁：橙 → 绿
  "dichromate-fe2-redox": { solutionAfter: "#6fae7e", afterColorName: "绿色", effect: "colorChange" },
  // 氯酸钾与浓盐酸：迅速放出黄绿色氯气
  "hcl-kclo3-cl2": { effect: "bubble" },
  "edu-naoh-fecl3": { resultColor: "#8c4a24" },
  // 蛋白质盐析：白色絮状沉淀；双缩脲反应：紫色络合物
  "organic-protein-salting-out": { resultColor: "#f4f7fa" },
  "organic-protein-biuret": { colorA: "#a6cde8", solutionAfter: "#6a3f9e", afterColorName: "紫色", effect: "colorChange" },
  // 麦芽糖水解后用班氏试剂检验生成砖红色 Cu₂O
  "organic-maltose-hydrolysis": { resultColor: "#a8402a", label: "Cu₂O 砖红色沉淀" },
  // 铵盐与偏铝酸盐双水解：白色胶状 Al(OH)₃
  "nh4-al02-double-hydrolysis": { resultColor: "#f4f7fa", label: "Al(OH)₃ 白色胶状沉淀" },
  "al3-al02-double-hydrolysis": { resultColor: "#f4f7fa", label: "Al(OH)₃ 白色胶状沉淀" },
  // 沉淀又溶解：浑浊 → 澄清，画面上不要再留下沉淀
  "complex-zn-nh3": {
    colorA: "#e7eef4", solutionAfter: "#a6cde8", afterColorName: "无色", effect: "colorChange",
    label: "[Zn(NH₃)₄]²⁺ 无色溶液",
    intermediate: { color: "#f4f7fa", label: "Zn(OH)₂ 白色沉淀" },
  },
  "complex-ag-nh3-formation": { colorA: "#8a5a34", solutionAfter: "#a6cde8", afterColorName: "无色", effect: "colorChange" },
  // 醛基与新制氢氧化铜：砖红色 Cu₂O
  "ch3cho-cuoh2-ch3cooh": { resultColor: "#a8402a" },
  "organic-hcho-cuoh2": { resultColor: "#a8402a" },
  "organic-glucose-cuoh2": { resultColor: "#a8402a" },
  // 普鲁士蓝 / 滕氏蓝：深蓝（近墨蓝）沉淀，溶液本身几乎无色
  "complex-prussian-blue": {
    resultColor: "#16265c", solutionAfter: "#dfe8f2", afterColorName: "无色", effect: "precipitate",
    label: "Fe₄[Fe(CN)₆]₃ 普鲁士蓝",
  },
  "complex-turnbull-blue": {
    resultColor: "#16305f", solutionAfter: "#dfe8f2", afterColorName: "无色", effect: "precipitate",
    label: "Fe₃[Fe(CN)₆]₂ 滕氏蓝",
  },
  // 铬黑 T 指示剂：酒红色 → 终点纯蓝
  "complex-ca-edta": { colorA: "#9c2f5a", solutionAfter: "#1f5fd0", afterColorName: "纯蓝色", effect: "colorChange" },
  // 磺基水杨酸指示剂：紫红 → 终点淡黄（Fe³⁺-EDTA 无色）
  "complex-fe-edta": { colorA: "#8f2f66", solutionAfter: "#e8dca8", afterColorName: "淡黄色", effect: "colorChange" },

  // 铜氨配离子：深蓝色溶液
  "complex-cu-nh3-formation": {
    colorA: "#2a6fd0", solutionAfter: "#2a5fb8", afterColorName: "深蓝色", effect: "colorChange",
    label: "[Cu(NH₃)₄]²⁺ 深蓝色溶液",
    intermediate: { color: "#4f86d0", label: "Cu(OH)₂ 蓝色沉淀" },
  },
  // 镍-丁二酮肟：鲜红色沉淀（以红褐呈现）
  "complex-ni-dmg": { resultColor: "#c0392b", afterColorName: "鲜红色", effect: "precipitate" },
  // 锰酸钾歧化：紫红色 KMnO₄ 溶液 + 黑色 MnO₂ 沉淀
  "k2mno4-disproportionation": { colorA: "#4f9b5e", solutionAfter: "#3a2a52", afterColorName: "紫红色", resultColor: "#20242b" },
  // 碳酸铜：蓝绿色沉淀
  "double-cuso4-na2co3": { resultColor: "#3f8f6b" },
  // Mn²⁺ 盐：浅粉色溶液
  "kmno4-hcl-kcl-mncl2-cl2-h2o": { solutionAfter: "#e8d8e2", afterColorName: "浅粉色" },
  "redox-mno2-hcl": { solutionAfter: "#e8d8e2", afterColorName: "浅粉色" },
  // Fe(OH)₃ 红褐色沉淀；Ca(OH)₂ / Al(OH)₃ 白色沉淀
  "fe-h-o": { solutionAfter: "#a6cde8", resultColor: "#8c4a24", afterColorName: "红褐色" },
  "ca3p2-h2o-caph2": { resultColor: "#f4f7fa", afterColorName: "白色" },
  "foam-extinguisher": { resultColor: "#f4f7fa", afterColorName: "白色" },
  "hydrolysis-al4c3": { resultColor: "#f4f7fa", afterColorName: "白色" },
  // AgBr 淡黄色沉淀
  "hbr-agno3-agbr": { resultColor: "#e3d894", afterColorName: "淡黄色" },
  "nabr-agno3-agbr": { resultColor: "#e3d894", afterColorName: "淡黄色" },
  // 银氨配制：棕褐色 Ag₂O 沉淀
  "silver-ammonia-preparation": { resultColor: "#8a5a34", afterColorName: "棕褐色" },
  // 镍氨配离子：蓝紫色溶液；斐林试剂：深蓝色溶液
  "complex-ni-nh3": {
    solutionAfter: "#6a6fd0", afterColorName: "蓝紫色", effect: "colorChange",
    label: "[Ni(NH₃)₆]²⁺ 蓝紫色溶液",
    intermediate: { color: "#4fae62", label: "Ni(OH)₂ 绿色沉淀" },
  },
  "complex-cu-tartrate-fehlings": { solutionAfter: "#2a6fd0", afterColorName: "深蓝色", effect: "colorChange" },
  // 奈斯勒试剂：红棕色沉淀
  "complex-hg-i2-nessler": { resultColor: "#9a3b22", afterColorName: "红棕色", effect: "precipitate" },
  // 溴置换碘：棕黄色碘
  "br2-ki-kbr-i2": { resultColor: "#8a6a2a" },
};

const SAMPLE_LABEL: Record<string, string> = {
  "fe-s": "铁粉 + 硫粉",
  "cu-s": "铜粉 + 硫粉",
  "zn-s": "锌粉 + 硫粉",
  "na-s": "钠块 + 硫粉",
  "mg-s": "镁粉 + 硫粉",
  "pb-s": "铅粉 + 硫粉",
  "ba-s": "钡块 + 硫粉",
  "si-c": "硅粉 + 碳粉",
  "ca-c": "钙块 + 碳粉",
  "ag-s": "银器",
  "cu-o": "铜片",
  "k-o": "钾块",
  "zn-o": "锌粉",
  "si-o": "硅粉",
  "decomp-hno3": "浓硝酸",
  "hclo-decomp": "氯水",
  "na-o-na2o": "钠块",
  "na2o-o-na2o2": "氧化钠",
  "na2o-co2-na2co3": "氧化钠",
  "na2o2-co2-o2": "过氧化钠",
  "fe-h2o-fe3o4-h2": "铁粉",
  "al-fe2o3-al2o3-fe": "铝粉 + 氧化铁",
  "al-mno2-al2o3-mn": "铝粉 + 二氧化锰",
  "nh4cl-caoh2-nh3-cacl2": "氯化铵 + 氢氧化钙",
};

/** 试管内需要预先充入/持续通入的气体 */
const ATMOSPHERE: Record<string, { label: string; color: string; inlet: boolean }> = {
  "h-c": { label: "H₂", color: "#cfe6ff", inlet: true },
  "h-s": { label: "H₂", color: "#cfe6ff", inlet: true },
  "c-h": { label: "H₂", color: "#cfe6ff", inlet: true },
  "c-s": { label: "S 蒸气", color: "#e0cd6a", inlet: false },
  "na2o-o-na2o2": { label: "O₂", color: "#cfe6ff", inlet: true },
  "na2o-co2-na2co3": { label: "CO₂", color: "#cfd9e4", inlet: true },
  "na2o2-co2-o2": { label: "CO₂", color: "#cfd9e4", inlet: true },
  "fe-h2o-fe3o4-h2": { label: "水蒸气", color: "#cfe0f0", inlet: true },
  // 氢气还原金属氧化物：试管里先通 H₂ 排空气
  "h2-wo3-w-h2o": { label: "H₂", color: "#cfe6ff", inlet: true },
  "h2-moo3-mo-h2o": { label: "H₂", color: "#cfe6ff", inlet: true },
  "h2-cuo-ag2o": { label: "H₂", color: "#cfe6ff", inlet: true },
  "cr2o3-h2-cr-h2o": { label: "H₂", color: "#cfe6ff", inlet: true },
  "pbo-h2-pb-h2o": { label: "H₂", color: "#cfe6ff", inlet: true },
};

/** 固体被完全消耗、管口冷凝、升华等特例 */
const THERMAL_SPECIAL: Record<
  string,
  { consumed?: boolean; glow?: boolean; violent?: boolean; explode?: boolean; sublimate?: boolean; condensate?: string; condensateLabel?: string; residue?: string }
> = {
  "h-c": { consumed: true, residue: "碳粉全部消耗" },
  "h-s": { consumed: true, residue: "硫全部气化" },
  "c-s": { consumed: true, condensate: "#dbe9f4", condensateLabel: "CS₂ 液体", residue: "碳粉全部消耗" },
  "fe-s": { glow: true, violent: true },
  "zn-s": { glow: true, violent: true },
  "na-s": { glow: true, violent: true },
  // 镁与硫共热：剧烈化合，发白光并迸溅火星
  "mg-s": { glow: true, violent: true },
  "si-c": { glow: true },
  "ca-c": { glow: true },
  // 钙与磷共热：剧烈化合，红热并迸溅火星
  "ca-p": { violent: true },
  // 熔融四氯化钛被镁剧烈还原：红热并放热
  "cl-mg": { violent: true },
  // 熔融四氯化钛被钠剧烈还原：红热并放热
  "cl-na": { violent: true },
  // 红热的铁与水蒸气反应：铁保持红热
  "fe-h2o-fe3o4-h2": { glow: true },
  // 铝热反应：耀眼白光（熔融金属与火星已由 molten 表现）
  "cr2o3-al-cr-al2o3": { glow: true },
  "aluminothermic-cr2o3": { glow: true },
  "aluminothermic-v2o5": { glow: true },
  // 硝酸铵爆炸：爆燃闪光、大量火星与浓烟
  "nh4no3-explode": { explode: true, consumed: true, residue: "气体与热瞬间放出" },
  "decomp-nh4cl": { consumed: true, sublimate: true, residue: "管口白色固体（NH₄Cl）" },
  "decomp-hno3": { consumed: true, residue: "溶液逐渐变黄" },
  "hclo-decomp": { consumed: true, residue: "氯水颜色变浅，漂白性减弱" },
  "al-fe2o3-al2o3-fe": { glow: true, consumed: true, residue: "熔融铁（铁水）" },
  "al-mno2-al2o3-mn": { glow: true, consumed: true, residue: "熔融锰" },
  "nh4cl-caoh2-nh3-cacl2": { residue: "残留 CaCl₂" },
  // 氢气还原金属氧化物：管壁出现水珠
  "h2-moo3-mo-h2o": { condensate: "#dcecf8", condensateLabel: "管壁水珠" },
  "h2-wo3-w-h2o": { condensate: "#dcecf8", condensateLabel: "管壁水珠" },
  "h2-cuo-ag2o": { condensate: "#dcecf8", condensateLabel: "管壁水珠" },
  "cr2o3-h2-cr-h2o": { condensate: "#dcecf8", condensateLabel: "管壁水珠" },
  "pbo-h2-pb-h2o": { condensate: "#dcecf8", condensateLabel: "管壁水珠" },
};

/** 铝热反应：一律生成熔融金属（铁水/锰/铬/钒）与氧化铝渣 */
const THERMITE: Record<string, { metal: string; color: string }> = {
  "al-fe2o3-al2o3-fe": { metal: "铁", color: "#4a4f57" },
  "al-mno2-al2o3-mn": { metal: "锰", color: "#9aa1a9" },
  "aluminothermic-cr2o3": { metal: "铬", color: "#b9c2cc" },
  "aluminothermic-v2o5": { metal: "钒", color: "#c3cad3" },
  "cr2o3-al-cr-al2o3": { metal: "铬", color: "#b9c2cc" },
};

function buildThermal(r: ChemicalReaction, base: Base): ThermalPlan {
  const reactants = species(leftSide(r));
  const products = species(rightSide(r));
  const gases = products.filter((p) => GAS_SPECIES.test(p));
  const solidProduct = products.find((p) => !GAS_SPECIES.test(p) && !/(^|\+)H₂O(g)?$/.test(p)) ?? "";
  const others = reactants.filter((s) => GAS_SPECIES.test(s) && s !== "O₂");

  const atmosphereSpec = ATMOSPHERE[r.id] ?? null;
  const solid =
    SAMPLE_LABEL[r.id] !== undefined && atmosphereSpec
      ? (reactants.find((s) => !GAS_SPECIES.test(s)) ?? reactants[0] ?? "")
      : (SAMPLE_LABEL[r.id] ?? reactants.find((s) => !GAS_SPECIES.test(s)) ?? reactants[0] ?? "");

  // 两个固体混合加热：初始颜色取两种粉末的混色
  const solids = reactants.filter((s) => !GAS_SPECIES.test(s));
  const mixed = (MIXED_SOLID.has(r.id) || solids.length >= 2) && !atmosphereSpec;
  const solidBefore = r.id === "h2-moo3-mo-h2o"
    ? "#efe6b8"
    : r.id === "ca-p"
      ? "#d7dce2"
    : mixed
      ? blend(solidColor(solids[0]), solidColor(solids[1]), 0.45)
      : solidColor(solid);
  const solidAfter = solidProduct ? solidColor(solidProduct) : solidColor(solid);

  const special = THERMAL_SPECIAL[r.id] ?? {};
  const thermite = THERMITE[r.id] ?? null;
  const liquidSample =
    r.id === "decomp-hno3"
      ? { from: CLEAR, to: "#e4d489", label: "浓硝酸", gasColor: "#a8432a", gasLabel: "NO₂（红棕色）" }
      : r.id === "hclo-decomp"
        ? { from: "#d6e79b", to: CLEAR, label: "氯水", gasColor: null, gasLabel: "O₂（无色）" }
        : null;
  const addWater = others.includes("H₂O") && !/H₂O\(g\)/.test(leftSide(r)) && !atmosphereSpec;

  const heat: ThermalPlan["heat"] = r.condition.includes("高温") || r.condition.includes("熔融")
    ? "strong"
    : r.condition.includes("加热")
      ? "lamp"
      : "none";

  const solidName = displayName(solid);
  const medium = /O₂/.test(leftSide(r))
    ? "氧气"
    : others.length > 0
      ? /H₂O/.test(others[0]) && heat === "strong"
        ? "水蒸气"
        : displayName(others[0])
      : mediumOf(leftSide(r)).label === "氧气"
        ? "空气"
        : mediumOf(leftSide(r)).label;
  const fallbackCaption =
    atmosphereSpec
      ? `${solidName}在${displayName(atmosphereSpec.label)}中${r.condition.includes("高温") ? "高温反应" : "加热反应"}`
      : mixed && solids.length >= 2
        ? `${displayName(solids[0])}与${displayName(solids[1])}${heat === "none" ? "混合反应" : "混合加热"}`
        : others.length > 0
          ? `${solidName}与${others.map((x) => (/H₂O/.test(x) && heat === "strong" ? "水蒸气" : displayName(x))).join("、")}反应`
          : r.type === "分解"
            ? heat === "none"
              ? `${solidName} 分解`
              : `加热分解 ${solidName}`
            : heat === "none"
              ? `${solidName}在${medium}中常温反应`
              : `${solidName}在${medium}中${heat === "strong" ? "高温加热" : "加热"}`;

  return {
    ...base,
    kind: "thermal",
    caption: captionOf(r, fallbackCaption),
    solidLabel: solidName || "固体样品",
    solidBefore,
    solidAfter: thermite ? thermite.color : solidAfter,
    gas: gases.length > 0 ? gases.join("、") : null,
    droplets: /水珠|水滴|水雾|凝结/.test(r.phenomenon),
    addWater,
    exothermic: (/放热|大量热|温度升高|发烫|红热|发光|剧烈/.test(r.phenomenon)) && !/吸热/.test(r.phenomenon),
    heat,
    residueLabel:
      special.residue ??
      (thermite ? `熔融${thermite.metal}与氧化铝渣` : solidProduct ? `残留 ${solidProduct}` : `生成 ${r.productName}`),
    atmosphere: atmosphereSpec,
    consumed: Boolean(special.consumed) || Boolean(thermite),
    violent: Boolean(special.violent),
    explode: Boolean(special.explode),
    redHot: Boolean(special.glow) || Boolean(special.violent) || Boolean(special.explode),
    condensate: special.condensate ?? null,
    condensateLabel: special.condensateLabel ?? null,
    sublimate: Boolean(special.sublimate),
    liquidSample,
    molten: Boolean(thermite),
    smoke: Boolean(thermite) || Boolean(special.explode),
    testPaper:
      /湿润红色石蕊试纸变蓝|石蕊试纸变蓝/.test(r.phenomenon)
        ? { from: "#d9584f", to: "#4f7fe0", label: "湿润红色石蕊试纸变蓝" }
        : null,
    sample: mixed
      ? "powder"
      : /片|丝|块|器|棒/.test(solid) || /片|器/.test(SAMPLE_LABEL[r.id] ?? "")
        ? "strip"
        : "powder",
    surfaceOnly: /表面/.test(r.phenomenon),
    steps: composeSteps(
      liquidSample
        ? `试管中取少量${liquidSample.label}，管口朝向暗处`
        : mixed
          ? `${solids[0]}与${solids[1]}混合均匀后装入试管`
          : atmosphereSpec
            ? `${solid}装入试管，先通一会儿${atmosphereSpec.label}排尽空气`
            : `${solid || "固体样品"}装入试管`,
      heat === "strong" ? "用高温热源加热" : heat === "lamp" ? "用酒精灯加热试管" : liquidSample ? "见光或微热即分解" : "常温放置，让它自己分解",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* -------------------------- 固体 + 液体试剂 -------------------------- */

interface ReagentSpec {
  reagent: string;
  reagentColor?: string;
  solid?: string;
  solidAfter?: string;
  form?: "powder" | "strip";
  gas?: { label: string; color: string | null } | null;
  after?: string;
  afterName?: string;
  heat?: "lamp" | "none" | "strong";
  intense?: boolean;
  dissolve?: number;
  exothermic?: boolean;
  precipitate?: { label: string; color: string } | null;
  /** 画面右侧的状态说明（银器表面变黄这类没有溶液颜色变化的反应） */
  status?: string;
  note: string;
  caption: string;
}

const REAGENT_SPEC: Record<string, ReagentSpec> = {
  // 铁在潮湿空气中生锈：表面由银灰变红棕色铁锈，铁片不消失
  "electrochem-iron-corrosion": {
    reagent: "水（溶有 O₂）", reagentColor: "#cfe0f3", solid: "铁片", form: "strip",
    solidAfter: "#a0522d", dissolve: 0, heat: "none",
    after: "#e8e0d6", afterName: "铁锈水",
    status: "铁表面 → 红棕色铁锈",
    note: "铁片表面逐渐出现红棕色铁锈，失去银灰光泽",
    caption: "铁在潮湿空气中生锈",
  },
  // 磷化钙遇水：灰褐色固体 + 水 → 大量 PH₃ 气泡（大蒜味，剧毒），溶液变白浊
  "ca3p2-h2o-caph2": {
    reagent: "水", reagentColor: "#cfe0f3", solid: "磷化钙", form: "powder",
    solidAfter: "#6b6f74", dissolve: 0.92, heat: "none",
    gas: { label: "PH₃（有大蒜味，剧毒）", color: null },
    after: "#e6eef6", afterName: "白色浑浊",
    precipitate: { label: "Ca(OH)₂", color: "#f4f7fa" },
    intense: true,
    note: "固体迅速消解，剧烈冒出 PH₃ 气泡，溶液变白浊（生成 Ca(OH)₂）",
    caption: "磷化钙水解",
  },
  // 碳化铝遇水：灰绿色固体 + 水 → 甲烷气泡 + 白色胶状 Al(OH)₃
  "hydrolysis-al4c3": {
    reagent: "水", reagentColor: "#cfe0f3", solid: "碳化铝", form: "powder",
    solidAfter: "#7d8b7a", dissolve: 0.95, heat: "none",
    gas: { label: "CH₄（无色）", color: null },
    after: "#eef3f8", afterName: "白色胶状",
    precipitate: { label: "Al(OH)₃ 胶状", color: "#f4f7fa" },
    note: "固体逐渐消失，冒出甲烷气泡，同时析出白色胶状 Al(OH)₃",
    caption: "碳化铝水解",
  },
  // 冰晶石生成：白色 Al(OH)₃ 溶于氢氟酸，得到无色 Na₃[AlF₆] 溶液
  "complex-al-f-cryolite": {
    reagent: "氢氟酸 + NaOH", reagentColor: "#dbe7f4", solid: "Al(OH)₃", form: "powder",
    solidAfter: "#f4f7fa", dissolve: 1, heat: "none",
    after: "#a6cde8", afterName: "无色",
    status: "白色沉淀溶解 → 无色溶液，随后析出冰晶石晶体",
    note: "白色 Al(OH)₃ 逐渐溶解，得到无色溶液；引入 Na⁺ 后析出白色冰晶石晶体",
    precipitate: { label: "Na₃[AlF₆] 白色晶体", color: "#f4f7fa" },
    caption: "氢氧化铝溶于氢氟酸生成冰晶石",
  },
  // 氮化镁水解：白色 Mg(OH)₂ 沉淀 + 氨气
  "mg3n2-h2o-mgoh2-nh3": {
    reagent: "水", reagentColor: "#cfe0f3", solid: "氮化镁", form: "powder",
    dissolve: 0.6, gas: { label: "NH₃（无色，有刺激性气味）", color: null },
    after: "#a6cde8", afterName: "无色",
    precipitate: { label: "Mg(OH)₂", color: "#f4f7fa" }, heat: "none",
    note: "生成白色 Mg(OH)₂ 沉淀，同时放出氨气", caption: "氮化镁遇水剧烈水解",
  },
  // 氧化铅与盐酸：白色 PbCl₂ 沉淀
  "pbo-hcl-pbcl2": {
    reagent: "稀盐酸", reagentColor: "#cfe0f3", solid: "氧化铅", form: "powder",
    dissolve: 0.55, heat: "none",
    precipitate: { label: "PbCl₂", color: "#f4f7fa" },
    note: "生成白色 PbCl₂ 沉淀（微溶于冷水，加热可溶）", caption: "氧化铅与盐酸反应",
  },
  // 红磷与硫酸铜：黑色 Cu₃P 沉淀，蓝色变浅
  "cu-p": {
    reagent: "硫酸铜溶液", reagentColor: "#2a6fd0", solid: "红磷", form: "powder",
    dissolve: 0.85, heat: "none",
    precipitate: { label: "Cu₃P", color: "#1b1f26" },
    after: "#a6cde8", afterName: "蓝色变浅",
    note: "生成黑色 Cu₃P 沉淀，溶液蓝色逐渐变浅", caption: "红磷与硫酸铜溶液反应",
  },
  // 钠投入硫酸铜溶液：先与水反应放氢，再生成蓝色 Cu(OH)₂ 絮状沉淀
  "na-cuso4-solution": {
    reagent: "硫酸铜溶液", reagentColor: "#2a6fd0", solid: "钠块", form: "strip",
    dissolve: 0.9, heat: "none", gas: { label: "H₂（无色）", color: null },
    after: "#5a9bd8", afterName: "蓝色变浅",
    precipitate: { label: "Cu(OH)₂", color: "#3f8fd8" },
    note: "钠熔成小球游动，生成蓝色 Cu(OH)₂ 絮状沉淀", caption: "钠投入硫酸铜溶液",
  },
  // 砷化氢：大蒜味剧毒气体
  "as-h": {
    reagent: "盐酸", reagentColor: "#cfe0f3", solid: "三氧化二砷与锌粉", form: "powder",
    dissolve: 1, heat: "none", gas: { label: "AsH₃（大蒜味，剧毒）", color: null },
    note: "产生有大蒜臭味的剧毒 AsH₃ 气体", caption: "砷的检验（马氏试砷法原理）",
  },
  // 铁与浓硫酸共热：溶液变黄，放出 SO₂
  "fe-o-s": {
    reagent: "浓硫酸", reagentColor: "#dfe8ef", solid: "铁片", form: "strip",
    dissolve: 0.9, heat: "lamp", gas: { label: "SO₂（无色，有刺激性气味）", color: null },
    after: "#c8912f", afterName: "黄色",
    note: "加热后铁片逐渐溶解，放出 SO₂，溶液变黄", caption: "铁片与浓硫酸共热",
  },
  // 钠与水：熔成小球、放氢，滴酚酞变红
  "edu-na-h2o": {
    reagent: "水（滴有酚酞）", reagentColor: "#cfe0f3", solid: "钠块", form: "strip",
    dissolve: 1, heat: "none", gas: { label: "H₂（无色）", color: null },
    after: "#d98a9e", afterName: "红色（酚酞）",
    note: "钠浮在水面熔成小球游动，溶液遇酚酞变红", caption: "钠与水反应",
  },
  // 银器表面生成 AgI 膜：银片本身不溶解，只有表面变黄
  "ag-i": {
    reagent: "碘蒸气", reagentColor: "#7a5aa8", solid: "银器", form: "strip",
    solidAfter: "#e8d36a", dissolve: 0, heat: "lamp",
    status: "银器表面 → 黄色 AgI",
    note: "银器表面生成一层黄色 AgI",
    caption: "银器在碘蒸气中表面变黄",
  },
  // 氧化铁（铁锈）与盐酸：红棕色粉末溶解，溶液变黄
  "fe2o3-hcl-fecl3": {
    reagent: "稀盐酸", reagentColor: "#cfe0f3", solid: "氧化铁粉末", form: "powder",
    dissolve: 1, heat: "none",
    after: "#c8912f", afterName: "黄色",
    note: "红棕色铁锈逐渐溶解，溶液变为黄色",
    caption: "铁锈与盐酸反应",
  },
  // 氧化铜与稀盐酸：黑色粉末溶解，溶液变蓝绿
  "cuo-hcl-cucl2": {
    reagent: "稀盐酸", reagentColor: "#cfe0f3", solid: "氧化铜粉末", form: "powder",
    dissolve: 1, heat: "none",
    after: "#3f8f8a", afterName: "蓝绿色",
    note: "黑色 CuO 逐渐溶解，溶液变为蓝绿色",
    caption: "氧化铜与稀盐酸反应",
  },
  // 氧化铜与稀硫酸：黑色粉末溶解，溶液变蓝
  "cuo-h2so4-cuso4": {
    reagent: "稀硫酸", reagentColor: "#cfe0f3", solid: "氧化铜粉末", form: "powder",
    dissolve: 1, heat: "none",
    after: "#2a6fd0", afterName: "蓝色",
    note: "黑色 CuO 逐渐溶解，溶液变为蓝色",
    caption: "氧化铜与稀硫酸反应",
  },
  // 钠与液氨生成白色氨基钠固体，不能整块溶掉
  "h-n-na": {
    reagent: "液氨", reagentColor: "#cfe3f2", solid: "钠块", form: "strip",
    solidAfter: "#f4f7fa", dissolve: 0.45, heat: "none",
    status: "蓝色溶液 → 褪色，析出白色固体",
    note: "溶液变蓝后褪色，析出白色 NaNH₂",
    caption: "钠与液氨反应生成氨基钠",
  },
  "redox-cu-h2so4": {
    reagent: "浓硫酸", reagentColor: "#dfe8ef", solid: "铜片", form: "strip",
    gas: { label: "SO₂（无色，有刺激性气味）", color: null },
    after: "#2a6fd0", afterName: "蓝色", heat: "lamp", dissolve: 1,
    note: "加热后铜片逐渐溶解，溶液变蓝",
    caption: "铜片与浓硫酸共热",
  },
  "redox-cu-hno3": {
    reagent: "浓硝酸", reagentColor: "#e8ddc9", solid: "铜片", form: "strip",
    gas: { label: "NO₂（红棕色）", color: "#a8432a" },
    after: "#3f8f7a", afterName: "蓝绿色", heat: "none", intense: true, exothermic: true, dissolve: 1,
    note: "反应剧烈，红棕色气体充满试管",
    caption: "铜片与浓硝酸剧烈反应",
  },
  "redox-c-hno3-dilute": {
    reagent: "稀硝酸", reagentColor: "#dfe8ef", solid: "碳粉", form: "powder",
    gas: { label: "CO₂、NO（无色）", color: null },
    after: "#a6cde8", afterName: "无色", heat: "lamp", dissolve: 1,
    note: "无色气体逸出后遇空气变红棕",
    caption: "碳粉与稀硝酸共热",
  },
  "redox-mno2-hcl": {
    reagent: "浓盐酸", reagentColor: "#e8eff4", solid: "二氧化锰", form: "powder",
    gas: { label: "Cl₂（黄绿色）", color: "#b9d356" },
    after: "#e8d8e2", afterName: "浅粉色", heat: "lamp", dissolve: 1,
    note: "黑色粉末溶解，放出黄绿色氯气",
    caption: "二氧化锰与浓盐酸共热制氯气",
  },
  "na2o-h2o-naoh": {
    reagent: "水", reagentColor: "#a6cde8", solid: "氧化钠", form: "powder",
    gas: null, after: "#a6cde8", afterName: "无色", heat: "none", dissolve: 1, exothermic: true,
    note: "固体溶解，放出大量热",
    caption: "氧化钠溶于水生成氢氧化钠",
  },
  "na2o2-h2o-o2": {
    reagent: "水", reagentColor: "#a6cde8", solid: "过氧化钠", form: "powder",
    gas: { label: "O₂（无色）", color: null }, after: "#a6cde8", afterName: "无色",
    heat: "none", intense: true, exothermic: true, dissolve: 1,
    note: "剧烈放出氧气，溶液显碱性",
    caption: "过氧化钠与水剧烈反应",
  },
  "al-naoh-h2o-naalo2-h2": {
    reagent: "氢氧化钠溶液", reagentColor: "#a6cde8", solid: "铝片", form: "strip",
    gas: { label: "H₂（无色）", color: null }, after: "#a6cde8", afterName: "无色",
    heat: "none", intense: true, dissolve: 0.9,
    note: "氧化膜溶解后铝持续反应，放出氢气",
    caption: "铝与氢氧化钠溶液反应",
  },
  "al2o3-naoh-naalo2": {
    reagent: "氢氧化钠溶液", reagentColor: "#a6cde8", solid: "氧化铝", form: "powder",
    gas: null, after: "#a6cde8", afterName: "无色", heat: "none", dissolve: 1,
    note: "白色粉末逐渐溶解，体现两性",
    caption: "氧化铝溶于氢氧化钠溶液",
  },
  "aloh3-naoh-naalo2": {
    reagent: "氢氧化钠溶液", reagentColor: "#a6cde8", solid: "氢氧化铝", form: "powder",
    gas: null, after: "#a6cde8", afterName: "无色", heat: "none", dissolve: 1,
    note: "白色沉淀溶解，体现两性",
    caption: "氢氧化铝溶于氢氧化钠溶液",
  },
  "aloh3-hcl-alcl3": {
    reagent: "盐酸", reagentColor: "#e8eff4", solid: "氢氧化铝", form: "powder",
    gas: null, after: "#a6cde8", afterName: "无色", heat: "none", dissolve: 1,
    note: "白色沉淀溶解，得到无色溶液",
    caption: "氢氧化铝溶于盐酸",
  },
  "al2o3-hcl-alcl3": {
    reagent: "盐酸", reagentColor: "#e8eff4", solid: "氧化铝", form: "powder",
    gas: null, after: "#a6cde8", afterName: "无色", heat: "none", dissolve: 1,
    note: "白色粉末溶解，得到无色溶液",
    caption: "氧化铝溶于盐酸",
  },
  "feo-hcl-fecl2": {
    reagent: "盐酸", reagentColor: "#e8eff4", solid: "氧化亚铁", form: "powder",
    gas: null, after: "#9ed6b8", afterName: "浅绿色", heat: "none", dissolve: 1,
    note: "黑色粉末溶解，溶液变浅绿色",
    caption: "氧化亚铁溶于盐酸",
  },
  "fe3o4-hcl-fecl2-fecl3": {
    reagent: "盐酸", reagentColor: "#e8eff4", solid: "四氧化三铁", form: "powder",
    gas: null, after: "#b9c98f", afterName: "黄绿色", heat: "none", dissolve: 1,
    note: "黑色粉末溶解，得到黄绿色混合溶液",
    caption: "四氧化三铁溶于盐酸",
  },
  "cu-hno3-dilute": {
    reagent: "稀硝酸", reagentColor: "#dfe8ef", solid: "铜片", form: "strip",
    gas: { label: "NO（无色，遇空气变红棕）", color: null },
    after: "#2f74c9", afterName: "蓝色", heat: "none", intense: true, dissolve: 0.85,
    note: "无色气体在管口遇空气变红棕色",
    caption: "铜片与稀硝酸反应",
  },
  "fecl3-fe-fecl2": {
    reagent: "氯化铁溶液", reagentColor: "#c8912f", solid: "铁粉", form: "powder",
    gas: null, after: "#9ed6b8", afterName: "浅绿色", heat: "none", dissolve: 1,
    note: "黄色溶液逐渐变为浅绿色",
    caption: "铁粉加入氯化铁溶液",
  },
  "fecl3-cu-fecl2-cucl2": {
    reagent: "氯化铁溶液", reagentColor: "#c8912f", solid: "铜片", form: "strip",
    gas: null, after: "#2f8f8a", afterName: "蓝绿色", heat: "none", dissolve: 0.7,
    note: "铜片溶解，溶液由黄色变为蓝绿色",
    caption: "铜片加入氯化铁溶液",
  },
  "c-h2so4-concentrated": {
    reagent: "浓硫酸", reagentColor: "#dfe8ef", solid: "碳粉", form: "powder",
    gas: { label: "CO₂、SO₂（无色）", color: null },
    after: "#8a7a4a", afterName: "棕黄", heat: "lamp", dissolve: 1, exothermic: true,
    note: "混合物体积剧烈膨胀，放出大量气体",
    caption: "浓硫酸使蔗糖脱水炭化（黑面包实验）",
  },
  "si-naoh-h2o-na2sio3-h2": {
    reagent: "氢氧化钠溶液", reagentColor: "#a6cde8", solid: "硅粉", form: "powder",
    gas: { label: "H₂（无色）", color: null }, after: "#a6cde8", afterName: "无色",
    heat: "none", intense: true, dissolve: 1,
    note: "硅粉逐渐溶解，放出氢气",
    caption: "硅与氢氧化钠溶液反应",
  },
};

/** 液体试剂的中文名：浓度按方程式里的标注区分 */
function reagentNameOf(formula: string, equation: string): string {
  const conc = /浓/.test(equation);
  if (/^H₂O$/.test(formula)) return "水";
  if (/H₂SO₄/.test(formula)) return conc ? "浓硫酸" : "稀硫酸";
  if (/HNO₃/.test(formula)) return conc ? "浓硝酸" : "稀硝酸";
  if (/HCl/.test(formula)) return conc ? "浓盐酸" : "盐酸";
  if (/HBr/.test(formula)) return "氢溴酸";
  if (/HI/.test(formula)) return "氢碘酸";
  if (/H₃PO₄/.test(formula)) return "磷酸";
  if (/NaOH/.test(formula)) return "氢氧化钠溶液";
  if (/KOH/.test(formula)) return "氢氧化钾溶液";
  if (/NH₃·H₂O/.test(formula)) return "氨水";
  if (/Ca\(OH\)₂/.test(formula)) return "石灰水";
  return `${formula} 溶液`;
}

function buildReagent(r: ChemicalReaction, base: Base): ReagentPlan {
  const spec = REAGENT_SPEC[r.id];
  const reactants = species(leftSide(r));
  const liquidGuess = reactants.find((x) => /^(H₂O|H₂SO₄|HNO₃|HCl|HBr|HI|H₃PO₄|NaOH|KOH|NH₃·H₂O)$/.test(x)) ?? reactants.find((x) => !SOLID_ELEMENT_RE.test(x) && !SOLID_OXIDE_RE.test(x) && !INSOLUBLE_RE.test(x)) ?? "";
  const solidGuess = reactants.find((x) => x !== liquidGuess) ?? reactants[0] ?? "";
  const solidName = spec?.solid ?? displayName(solidGuess);
  const prodGases = species(rightSide(r)).filter((x) => GAS_SET.has(x));
  const gas =
    spec?.gas ??
    (prodGases.length > 0
      ? {
          label: prodGases.map((g) => `${g}（${gasColorName(g)}）`).join("、"),
          color: prodGases.find((g) => GAS_COLORS.some(([re]) => re.test(g) && !/无色/.test(gasColorName(g))))
            ? gasColor(prodGases.find((g) => gasColorName(g) !== "无色") ?? prodGases[0])
            : null,
        }
      : null);
  const saltProducts = species(rightSide(r)).filter((x) => !GAS_SET.has(x) && !/(^|\+)H₂O(g)?$/.test(x));
  const saltOut =
    saltProducts.find((x) => solutionColorName(x) !== "无色") ?? saltProducts[0] ?? "";
  // 产物全部可溶（无沉淀、无残留固体）时，固体应该溶完，不能留一块灰渣
  const leavesSolid = saltProducts.some((x) => INSOLUBLE_RE.test(x)) || /↓/.test(r.equation);

  return {
    ...base,
    kind: "reagent",
    reagentLabel:
      spec?.reagent ??
      (liquidGuess ? reagentNameOf(liquidGuess, r.equation) : displayName(reactants.find((x) => x !== solidGuess) ?? "试剂")),
    caption: captionOf(
      r,
      spec?.caption ??
        `${solidName}与${(spec?.reagent ?? (liquidGuess ? reagentNameOf(liquidGuess, r.equation) : "试剂")).replace(/（.*?）/g, "")}反应`
    ),
    reagentColor: spec?.reagentColor ?? CLEAR,
    afterColor: spec?.after ?? solutionColor(saltOut),
    afterColorName: spec?.afterName ?? solutionColorName(saltOut),
    solidLabel: solidName,
    solidBefore: solidColor(solidGuess),
    solidAfter: spec?.solidAfter ?? solidColor(species(rightSide(r))[0] ?? ""),
    solidForm: spec?.form ?? (/片|丝|块/.test(solidName) ? "strip" : "powder"),
    dissolve: spec?.dissolve ?? (leavesSolid ? 0.3 : 1),
    gas,
    intense: Boolean(spec?.intense),
    heat: spec?.heat ?? (/加热|高温/.test(r.condition) ? "lamp" : "none"),
    exothermic: Boolean(spec?.exothermic) || (/放热|大量热|温度升高|发烫|放热反应/.test(r.phenomenon) && !/吸热/.test(r.phenomenon)),
    precipitate: spec?.precipitate ?? null,
    status: spec?.status ?? null,
    note: spec?.note ?? "",
    steps: composeSteps(
      `试管中加入${spec?.reagent ?? "试剂"}，放入${solidName}`,
      spec?.heat === "lamp" ? "用酒精灯加热试管" : "常温下反应开始",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* ---------------------------- 有机反应 ---------------------------- */

/** 有机物的外观色：多数无色，硝基苯、苯酚氧化产物偏黄 */
const ORGANIC_COLORS: Array<[RegExp, string, string]> = [
  [/C₆H₅NO₂|硝基苯/, "#e8dca8", "淡黄色油状"],
  [/C₆H₅Br|溴苯/, "#e6edf5", "无色油状"],
  [/CH₃COOC₂H₅|乙酸乙酯/, "#e6edf5", "无色油状"],
  [/C₆H₅OH|苯酚/, "#e6edf5", "无色"],
  [/C₂H₅Br|溴乙烷/, "#e6edf5", "无色"],
  [/C₆H₃N₃O₇|苦味酸|C₇H₅N₃O₆|TNT/, "#e8dca8", "淡黄色"],
];

function organicColor(text: string): { color: string; name: string } {
  for (const [re, color, name] of ORGANIC_COLORS) if (re.test(text)) return { color, name };
  return { color: "#dfe6ef", name: "无色" };
}

/** 少数有机反应的颜色变化与状态说明要按实验现象单独钉死 */
const ORGANIC_SPEC: Record<string, { from?: string; to?: string; change?: string; precipitate?: { label: string; color: string }; deposit?: { label: string; color: string } }> = {
  "phenol-fecl3": { from: CLEAR, to: "#6a3f9e", change: "溶液立即显紫色" },
  "phenol-na-co2-h2o": { from: CLEAR, to: "#d7e3e6", change: "溶液变浑浊，析出苯酚" },
  "c2h4-kmno4": { from: "#6a2f8f", to: "#a6cde8", change: "紫红色褪去" },
  "organic-c2h2-h2o": { from: CLEAR, to: "#cfe3f0", change: "生成乙醛" },
  "ch4-cl2-ch3cl-hcl": { from: "#d6e79b", to: "#cfe0f3", change: "黄绿色变浅，管壁出现油状液滴" },
  "ch3cl-cl2-ch2cl2": { from: "#d6e79b", to: "#cfe0f3", change: "黄绿色继续变浅" },
  "ch2cl2-cl2-chcl3": { from: "#d6e79b", to: "#cfe0f3", change: "黄绿色继续变浅，出现油状物" },
  "chcl3-cl2-ccl4": { from: "#d6e79b", to: "#cfe0f3", change: "黄绿色变浅，生成油状 CCl₄" },
  // 甲苯硝化：生成黄色针状 TNT 晶体
  "organic-c7h8-hno3-tnt": { to: "#eef4fa", change: "生成黄色针状 TNT 晶体", precipitate: { label: "黄色 TNT 晶体", color: "#e8d489" } },
  // 苯酚硝化：生成黄色苦味酸晶体
  "c6h5oh-nitration": { to: "#eef4fa", change: "生成黄色苦味酸晶体沉淀", precipitate: { label: "黄色苦味酸晶体", color: "#e8d489" } },
  // 苯酚与浓溴水：立即产生白色三溴苯酚沉淀
  "c6h5oh-br2-c6h3br3oh": { to: "#eef4fa", change: "立即产生白色三溴苯酚沉淀", precipitate: { label: "白色三溴苯酚沉淀", color: "#f2f5f8" } },
  // 乙烯使酸性高锰酸钾褪色并析出棕黑色 MnO₂
  "organic-c2h4-kmno4": { from: "#6a2f8f", to: "#cfe0f3", change: "紫色褪去，析出棕黑色 MnO₂，溶液变浑浊", precipitate: { label: "棕黑色 MnO₂", color: "#20242b" } },
  // 甲烷高温裂解：管内壁沉积黑色炭黑
  "organic-ch4-pyrolysis": { change: "高温裂解，内壁沉积黑色炭黑", deposit: { label: "黑色炭黑", color: "#14171c" } },
  // 苯与氯气紫外光加成：白色六六六晶体
  "organic-c6h6-cl2-light": { from: "#d6e79b", to: "#dfe6ef", change: "生成白色六六六晶体", precipitate: { label: "白色六六六晶体", color: "#eef2f7" } },
  // 乙醇还原氧化铜：黑色粉末变红
  "c2h5oh-cuo-ch3cho": { change: "黑色 CuO 逐渐变红，生成乙醛" },
  // 乙烷光照取代：黄绿变浅 + 油状液滴
  "phet-c2h6-cl2-sub": { from: "#d6e79b", to: "#a6cde8", change: "黄绿色变浅，瓶壁出现油状液滴" },
  // 乙炔与氯化氢加成：无明显可见现象
  "c2h2-hcl-c2h3cl": { change: "气体被吸收，无明显可见现象" },
  // 乙烯水化：气体被吸收，无明显颜色变化
  "c2h4-h2o-c2h5oh": { change: "气体被吸收，无明显颜色变化" },
  // 乙醇催化氧化：红热铜丝变黑，插入乙醇后恢复红色
  "c2h5oh-cu-o2-ch3cho": { change: "红热铜丝先变黑，插入乙醇后恢复红色，生成乙醛" },
  // 苯与溴（FeBr₃ 催化）：溴色褪去并产生 HBr 白雾
  "c6h6-br2-c6h5br": { from: "#d98324", to: "#a6cde8", change: "溴的颜色褪去，产生白雾（HBr）" },
  // 硝基苯还原：黄色 → 无色油状苯胺
  "c6h5no2-fe-c6h5nh2": { from: "#e8d489", to: "#eef2f7", change: "黄色硝基苯褪色 → 无色油状苯胺" },
};

function buildOrganic(r: ChemicalReaction, base: Base): OrganicPlan {
  const items = species(leftSide(r));
  const products = species(rightSide(r));
  const inorg = (arr: string[]) =>
    arr.find((x) => !ORGANIC_RE.test(x) && !/H₂O|H⁺|OH⁻|NH₃/.test(x)) ?? "";
  const fromInorg = inorg(items);
  const toColored = products.find(
    (x) => !ORGANIC_RE.test(x) && !/H₂O|H⁺|OH⁻|NH₃/.test(x) && solutionColorName(x) !== "无色"
  );
  const toInorg = toColored ?? inorg(products);
  const from = fromInorg
    ? { color: solutionColor(fromInorg), name: solutionColorName(fromInorg) }
    : organicColor(items[items.length - 1] ?? "");
  const to = toInorg
    ? { color: solutionColor(toInorg), name: solutionColorName(toInorg) }
    : organicColor(products[0] ?? "");
  const gasProduct = products.find((p) => GAS_SET.has(p)) ?? null;
  const ester = /酯|C₂H₅Br|C₆H₅Br|C₆H₅NO₂|CHCl₃|CCl₄/.test(r.equation + r.productName);
  const organicSpec = ORGANIC_SPEC[r.id];
  const heat: OrganicPlan["heat"] = /水浴/.test(r.condition)
    ? "bath"
    : /加热|170|140|浓硫酸|回流/.test(r.condition)
      ? "lamp"
      : "none";

  return {
    ...base,
    kind: "organic",
    caption: captionOf(r, `${displayName(items[0] ?? "有机物")}${r.condition && r.condition !== "常温" ? `（${r.condition}）` : ""}的${
      ({ 化合: "加成", 分解: "分解", 复分解: "取代", 置换: "置换", 氧化还原: "氧化", 取代: "取代", 消去: "消去", 酯化: "酯化", 水解: "水解", 加聚: "加聚", 缩聚: "缩聚" } as Record<string, string>)[r.type ?? ""] ?? "有机"
    }反应`),
    reactantLabel: items.map((x) => displayName(x)).join(" + "),
    liquidFrom: organicSpec?.from ?? from.color,
    liquidTo: organicSpec?.to ?? to.color,
    heat,
    reflux: heat !== "none" && /加热|浓硫酸|水浴/.test(r.condition),
    gas: gasProduct ? { label: `${gasProduct}（无色）`, color: GAS_COLORS.find(([re]) => re.test(gasProduct))?.[1] ?? null } : null,
    layers: (ester && !/水解|皂化/.test(r.type ?? "")) || r.id === "c6h5no2-fe-c6h5nh2",
    layerSide: r.id === "c6h5no2-fe-c6h5nh2" ? "bottom" : "top",
    layerLabel: to.name === "无色" ? "油状产物" : to.name,
    productLabel: r.productName,
    note: splitPhenomenon(r.phenomenon)[0] ?? "",
    light: /光照|紫外光/.test(r.condition),
    changeLabel: organicSpec?.change ?? null,
    precipitate: organicSpec?.precipitate ?? null,
    deposit: organicSpec?.deposit ?? null,
    steps: composeSteps(
      `烧瓶中依次加入${items.map((x) => displayName(x)).join("、")}`,
      heat === "bath" ? "水浴加热，控制温度" : heat === "lamp" ? "小火加热并冷凝回流" : "常温下混合",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* ---------------------------- 加聚 / 缩聚 ---------------------------- */

const POLYMER_COLORS: Record<string, string> = {
  // 聚乙炔：黑色带金属光泽的薄膜
  "organic-acetylene-polymerization": "#2a2d33",
  // 酚醛树脂：粉红色到棕褐色
  "organic-phenol-formaldehyde": "#c08a76",
  // 聚苯乙烯：无色透明
  "organic-styrene-polymerization": "#e4edf7",
  // 尼龙-66 / PET：白色（半透明）
  "organic-nylon66": "#f0f4f9",
  "organic-pet": "#eef3f8",
  // 聚乙烯 / 聚氯乙烯 / 聚丙烯 / 聚四氟乙烯：白色蜡状或粉末固体
  "organic-ethylene-polymerization": "#f0f4f9",
  "organic-vinyl-chloride-polymerization": "#f0f4f9",
  "organic-propylene-polymerization": "#f0f4f9",
  "organic-tetrafluoroethylene-polymerization": "#f0f4f9",
};

function buildPolymer(r: ChemicalReaction, base: Base): PolymerPlan {
  const items = species(leftSide(r));
  const monomer = items.find((x) => /^n?(CH₂|C₆H₅CH)/.test(x)) ?? items[0] ?? "";
  const mode: PolymerPlan["mode"] = /缩聚/.test(r.type ?? "") ? "condense" : "add";
  const agent = /引发剂/.test(r.condition) ? "引发剂引发" : "催化剂作用下";

  return {
    ...base,
    kind: "polymer",
    caption: captionOf(r, `${monomer.replace(/^n/, "")} 发生${mode === "add" ? "加聚" : "缩聚"}反应`),
    monomerLabel: monomer.replace(/^n/, ""),
    polymerLabel: (r.productName || "高分子化合物").replace(/和[^和]*$/, ""),
    mode,
    byproduct: mode === "condense" ? "H₂O" : null,
    polymerColor: POLYMER_COLORS[r.id] ?? "#dfe9f2",
    steps: composeSteps(
      `单体 ${monomer.replace(/^n/, "")} 在${agent}打开双键`,
      mode === "add" ? "单体分子相互加成，连成长链" : "单体之间脱去小分子，缩合成高分子",
      r.phenomenon,
      `生成 ${r.productName || "高分子化合物"}`
    ),
  };
}

/* ---------------------------- 催化制气 ---------------------------- */

function buildCatalysis(r: ChemicalReaction, base: Base): CatalysisPlan {
  const heating = /加热|高温/.test(r.condition);
  return {
    ...base,
    kind: "catalysis",
    caption: heating ? "加热固体制取气体" : "过氧化氢分解制氧气",
    catalyst: "MnO₂",
    liquid: /KClO₃/.test(r.equation) ? "#e8eef6" : "#d9eefb",
    gasLabel: rightSide(r).includes("O₂") ? "O₂" : "气体",
    testLabel: /木条复燃/.test(r.phenomenon) ? "带火星木条复燃" : "收集气体",
    heating,
    solidMode: /KClO₃/.test(r.equation),
    solidColor: /KClO₃/.test(r.equation) ? "#eef3f9" : undefined,
    steps: composeSteps(
      /KClO₃/.test(r.equation)
        ? "试管中装入氯酸钾与二氧化锰的混合物"
        : "试管中加入过氧化氢溶液，再放入少量二氧化锰",
      heating ? "用酒精灯加热试管" : "常温下二氧化锰催化分解",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* ---------------------------- 金属 + 酸 ---------------------------- */

function buildMetalAcid(r: ChemicalReaction, base: Base): MetalAcidPlan {
  const left = leftSide(r);
  const metal = species(left).find((s) => METAL_ELEMENT.test(s)) ?? mainReactant(r, /HCl|H₂SO₄|HNO₃/);
  const strong = /Mg|Na|K|Al/.test(metal);
  const saltOut = species(rightSide(r)).find((x) => !GAS_SET.has(x) && !/(^|\+)H₂O(g)?$/.test(x)) ?? "";
  const tint = solutionColor(saltOut);
  const acidLabel = /H₂SO₄/.test(left) ? "稀硫酸" : "稀盐酸";

  return {
    ...base,
    kind: "metalAcid",
    caption: captionOf(r, `${metal}与${acidLabel}反应放出氢气`),
    metalLabel: metal,
    metalColor: solidColor(metal),
    acidLabel,
    solution: CLEAR,
    solutionAfter: tint,
    intensity: strong ? 3 : 2,
    coat: metal === "Pb" ? { color: "#eef3f9", label: "PbCl₂ 附着" } : undefined,
    floating: metal === "Na",
    steps: composeSteps(
      `试管中加入${acidLabel}，放入${metal}`,
      "金属表面开始冒出气泡",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* ---------------------------- 金属 + 盐 ---------------------------- */

function buildMetalSalt(r: ChemicalReaction, base: Base): MetalSaltPlan {
  const reactants = species(leftSide(r));
  const metal = reactants.find((s) => METAL_ELEMENT.test(s)) ?? reactants[0] ?? "";
  const salt = reactants.find((s) => s !== metal) ?? "";
  const products = species(rightSide(r));
  const depositFormula = products.find((p) => METAL_ELEMENT.test(p)) ?? "";
  const newSalt = products.find((p) => p !== depositFormula) ?? "";
  const liquidDeposit = /Hg|汞/.test(depositFormula) || /汞珠|液态/.test(r.phenomenon);

  return {
    ...base,
    kind: "metalSalt",
    caption: captionOf(r, `${metal}放入${salt}溶液中，置换出${species(rightSide(r)).find((x) => !/Cl|SO₄|NO₃|SO₃|CO₃|OH|H₂O|PO₄/.test(x)) ?? "金属"}`),
    metalLabel: metal,
    metalColor: solidColor(metal),
    saltLabel: salt,
    solutionFrom: solutionColor(salt),
    solutionTo: solutionColor(newSalt),
    fromColorName: solutionColorName(salt),
    toColorName: solutionColorName(newSalt),
    deposit: solidColor(depositFormula),
    depositLabel: `${depositFormula} 析出`,
    liquidDeposit,
    steps: composeSteps(
      `试管中加入${salt}溶液，把${metal}浸入其中`,
      "金属表面开始发生变化",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* ---------------------------- 高温还原 ---------------------------- */

function buildReduction(r: ChemicalReaction, base: Base): ReductionPlan {
  const reactants = species(leftSide(r));
  const powder = reactants.find((s) => /Fe₂O₃|Fe₃O₄|CuO|PbO|ZnO/.test(s)) ?? reactants[0] ?? "";
  const gas = reactants.includes("CO") ? "CO" : reactants.includes("H₂") ? "H₂" : "C";
  const metal = species(rightSide(r)).find((s) => METAL_ELEMENT.test(s)) ?? "";
  const products = species(rightSide(r));
  // 碳还原氧化铅等生成的是 CO，不能一律标成 CO₂
  const tailLabel =
    gas === "H₂" ? "H₂O" : products.some((s) => /^CO$/.test(s)) ? "CO" : "CO₂";

  return {
    ...base,
    kind: "oxideReduction",
    caption: captionOf(r, `${gas} 在${r.condition}条件下还原 ${powder}`),
    powderLabel: powder,
    powderFrom: solidColor(powder),
    powderTo: solidColor(metal),
    gasLabel: gas,
    productLabel: `${metal} 生成`,
    tailLabel,
    steps: composeSteps(
      `硬质玻璃管中装入${powder}，先通一会儿${gas}排尽空气`,
      "高温加热玻璃管中段",
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* --------------------------- 气体通入溶液 --------------------------- */

interface GasInSpec {
  effect?: GasInPlan["effect"];
  /** 溶液中析出的固体沉淀 */
  precipitate?: { label: string; color: string } | null;
  tint?: string;
  tintName?: string;
  solutionCol?: string;
  resultColor?: string;
  /** 覆盖试管里的液体名称（如 OF₂ 通入水中，不能写成“OF₂ 溶液”） */
  solutionLabel?: string;
  /** 覆盖左下角状态文案 */
  status?: string;
  note?: string;
  /** 顺序通入的气体（按先后） */
  sequence?: string[];
  /** 同时通入的气体 */
  dual?: string[];
}

const GASIN_SPEC: Record<string, GasInSpec> = {
  "cl2-h2o-hcl-hclo": { effect: "tint", tint: "#cfe09a", tintName: "浅黄绿色", note: "氯水呈浅黄绿色，见光会褪色" },
  // 氟气通入水：剧烈反应，浅黄绿色迅速褪去，生成 HF（酸性）与 OF₂
  "phet-f2-h2o-of2": { effect: "absorb", solutionCol: "#eef4fa", note: "浅黄绿色迅速褪去，生成 HF 与 OF₂" },
  // 氟气与水剧烈反应：放出氧气，生成 HF，气体颜色迅速褪去
  "f2-h2o-hf-o2": { effect: "absorb", solutionCol: "#eef4fa", note: "浅黄绿色迅速褪去，放出氧气并生成 HF" },
  // 二氟化氧通入水：缓慢反应，冒出氧气
  "phet-of2-h2o": {
    effect: "absorb", solutionCol: "#eef4fa", solutionLabel: "水",
    status: "缓慢逸出氧气（O₂）", note: "缓慢冒出氧气，溶液呈酸性（HF）",
  },
  "cl2-naoh-nacl-naclo": { effect: "absorb", note: "黄绿色褪去，得到无色漂白液" },
  "cl2-caoh2-cacl2-ca(clo)2": {
    effect: "turbid",
    solutionCol: "#eef1f4",
    resultColor: "#f4f7fa",
    note: "黄绿色褪去，得到白色悬浊液（漂白粉）",
  },
  "so2-h2o-h2so3": { effect: "absorb", note: "溶液显酸性" },
  "so3-h2o-h2so4": { effect: "absorb", note: "剧烈放热，并产生酸雾" },
  "so2-naoh-na2so3": { effect: "absorb", note: "气体被吸收，溶液仍无色" },
  "so2-naoh-nahso3": { effect: "absorb", note: "继续通入 SO₂，生成亚硫酸氢钠" },
  "so2-caoh2-caso3": { effect: "turbid", note: "出现白色亚硫酸钙沉淀" },
  "nh3-h2o-nh3h2o": { effect: "absorb", note: "氨气溶于水形成无色氨水（呈碱性）" },
  "fecl2-cl2-fecl3": { effect: "tint", tint: "#c8912f", tintName: "黄色", solutionCol: "#9ed6b8", note: "浅绿色逐渐变为黄色" },
  "naalo2-co2-aloh3": { effect: "turbid", note: "溶液由澄清变浑浊" },
  // Fe³⁺/KMnO₄/重铬酸钾 被 H₂S/SO₂ 还原，析出淡黄色硫
  "fecl3-h2s-fecl2-s": {
    effect: "tint", tint: "#9ed6b8", tintName: "浅绿色", solutionCol: "#c8912f",
    precipitate: { label: "S 淡黄色沉淀", color: "#e3cd5e" },
  },
  "mn-o-s": {
    effect: "tint", tint: "#e8d8e2", tintName: "浅粉色", solutionCol: "#6a2f8f",
    precipitate: { label: "S 淡黄色沉淀", color: "#e3cd5e" },
  },
  "cr-o-s": {
    effect: "tint", tint: "#6fae7e", tintName: "绿色", solutionCol: "#e8963a",
    precipitate: { label: "S 淡黄色沉淀", color: "#e3cd5e" },
  },
  "fe3-so2": { effect: "tint", tint: "#9ed6b8", tintName: "浅绿色", solutionCol: "#c8912f" },
  "hg-s": { effect: "turbid", resultColor: "#2a2d33", note: "生成黑色硫化汞沉淀" },
  // 吸氧腐蚀 / 铁生锈：先白后灰绿，最终红棕色铁锈
  "electrochem-iron-corrosion": {
    effect: "turbid", resultColor: "#a0522d", solutionCol: "#e8e0d6",
    note: "表面先出现白色 Fe(OH)₂，随后变为红棕色铁锈",
    precipitate: { label: "Fe₂O₃·xH₂O（铁锈）", color: "#a0522d" },
  },
  "electrochem-oxygen-corrosion": {
    effect: "turbid", resultColor: "#a0522d", solutionCol: "#e8e0d6",
    note: "白色 Fe(OH)₂ → 灰绿 → 红棕色铁锈",
    precipitate: { label: "Fe₂O₃·xH₂O（铁锈）", color: "#a0522d" },
  },
  "industrial-hou-soda": {
    effect: "turbid",
    resultColor: "#f4f7fa",
    sequence: ["NH₃", "CO₂"],
    precipitate: { label: "NaHCO₃ 白色晶体", color: "#ffffff" },
    note: "先通 NH₃ 使溶液呈碱性，再通 CO₂，析出白色 NaHCO₃ 晶体",
  },
  // NO + NO₂ 一并被 NaOH 吸收；Br₂ + SO₂ 同时通入水中反应
  "no-no2-naoh-nano2": { effect: "absorb", dual: ["NO", "NO₂"], note: "两种氮氧化物一同被碱液吸收" },
  "br2-so2-h2o": { effect: "absorb", dual: ["Br₂", "SO₂"], solutionCol: "#d98324", note: "溴与二氧化硫同时通入水中，橙色褪去" },
};

function buildGasIn(r: ChemicalReaction, base: Base): GasInPlan {
  const reactants = species(leftSide(r));
  const GAS_TOKENS = new Set(["CO₂", "SO₂", "SO₃", "NH₃", "Cl₂", "Br₂", "H₂S", "NO₂", "NO", "F₂", "O₂", "HCl"]);
  // 只接受“整种物质就是气体”，避免 FeCl₂ 里的 Cl₂ 被误当成氯气
  let gas = "";
  for (const token of GAS_TOKENS) {
    const hit = reactants.find((s) => s === token);
    if (hit) {
      gas = hit;
      break;
    }
  }
  if (!gas) {
    const ascii: Record<string, string> = { CO2: "CO₂", SO2: "SO₂", SO3: "SO₃", NH3: "NH₃", Cl2: "Cl₂", Br2: "Br₂", H2S: "H₂S", NO2: "NO₂", F2: "F₂", O2: "O₂", HCl: "HCl" };
    const hit = reactants.find((s) => ascii[s] !== undefined);
    if (hit) gas = ascii[hit];
  }
  if (!gas) gas = reactants.find((s) => GAS_SET.has(s)) ?? reactants[0] ?? "";
  // 溶液/试剂取非气体反应物，避免多气体时把另一根导管里的气体当成溶液
  const solution = reactants.find((s) => !GAS_TOKENS.has(s) && !GAS_SET.has(s)) ?? "";
  const solidSuspension = /CaCO₃|BaCO₃/.test(solution);
  const precipitate = /浑浊|沉淀/.test(r.phenomenon);
  const clarify = solidSuspension || /变澄清/.test(r.phenomenon);
  const tint = /变(为)?[^，。]{0,4}?(橙黄|棕黄|黄褐|黄色|黄|蓝)/.test(r.phenomenon) && !precipitate;
  const tintTarget = /Br₂|溴/.test(rightSide(r)) ? "#d98324" : /I₂|碘/.test(rightSide(r)) ? "#8a6a2a" : null;

  const spec = GASIN_SPEC[r.id];
  const effect: GasInPlan["effect"] =
    spec?.effect ?? (tint ? "tint" : clarify ? "clear" : precipitate ? "turbid" : "absorb");
  const product = species(rightSide(r)).find((p) => !GAS_SPECIES.test(p)) ?? "";
  const solutionLabel = spec?.solutionLabel ?? (/Ca\(OH\)₂/.test(solution)
    ? "澄清石灰水"
    : /Ba\(OH\)₂/.test(solution)
      ? "Ba(OH)₂ 溶液"
      : /NaOH/.test(solution)
        ? "NaOH 溶液"
        : /KOH/.test(solution)
          ? "KOH 溶液"
          : /NaBr/.test(solution)
            ? "NaBr 溶液"
            : /KI/.test(solution)
              ? "KI 溶液"
              : /H₂O$/.test(solution)
                ? "水"
                : /H₂S/.test(solution)
                  ? "氢硫酸"
                  : /[⁺⁻]/.test(solution) && !/[A-Z][a-z]$/.test(solution)
                    ? `含 ${solution} 的溶液`
                    : `${solution}溶液`);

  return {
    ...base,
    kind: "gasIntoSolution",
    caption: captionOf(r, `向${solutionLabel}中通入${gas}`),
    gasLabel: gas,
    solutionLabel,
    solutionColor: spec?.solutionCol ?? (effect === "clear" ? "#eef4fa" : CLEAR),
    effect,
    resultColor: tintTarget ?? spec?.resultColor ?? solidColor(product),
    tintColor: effect === "tint" ? (spec?.tint ?? tintTarget) : null,
    tintName: effect === "tint"
      ? (spec?.tintName ?? (/Br₂|溴/.test(rightSide(r)) ? "橙黄色" : /I₂|碘/.test(rightSide(r)) ? "棕黄色" : "有色"))
      : null,
    gasColor: gasColor(gas),
    status: spec?.status ?? null,
    gasSequence: spec?.sequence?.map((tok) => ({ label: tok, color: gasColor(tok) })),
    gasDual: spec?.dual?.map((tok) => ({ label: tok, color: gasColor(tok) })),
    testNote: /淀粉/.test(r.phenomenon) ? "滴入淀粉溶液后变蓝" : (spec?.note ?? null),
    precipitate: spec?.precipitate ?? null,
    steps: composeSteps(
      `试管中取${solutionLabel}${solidSuspension ? "（悬浊液）" : ""}`,
      `用导管向其中通入${gas}`,
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/* --------------------------- 两种溶液混合 --------------------------- */

function buildSilverMirror(r: ChemicalReaction, base: Base): SilverMirrorPlan {
  const aldehydeName = r.productName ?? "醛";
  return {
    ...base,
    kind: "silverMirror",
    liquidLabel: "银氨溶液 + 醛（葡萄糖 / 甲醛等）",
    productLabel: "Ag 银镜",
    status: "洁净试管内壁逐渐形成光亮银镜",
    caption: captionOf(r, `${aldehydeName} 与银氨溶液水浴加热生成银镜`),
    steps: composeSteps(
      "洁净试管中先加入银氨溶液，再加入醛溶液",
      "水浴加热，管壁上逐渐析出银",
      r.phenomenon,
      "银镜附着在试管内壁，而不是沉在管底"
    ),
  };
}

function buildMix(r: ChemicalReaction, base: Base): MixPlan {
  const reactants = species(leftSide(r));
  const a = reactants[0] ?? "溶液 A";
  const b = reactants[1] ?? "水";
  const products = species(rightSide(r));

  // 只看第一句主现象：“生成的气体通入石灰水变浑浊”这类后续检验不能当成这个反应生成沉淀
  const phen = (r.phenomenon.split(/[。；]/)[0] ?? "")
    .replace(/无(明显)?(沉淀|气体)|不产生沉淀|没有沉淀/g, "");
  const hasPrecipitate = /沉淀|浑浊/.test(phen) || r.equation.includes("↓");
  // “无明显气体”“气体颜色变浅”都不该画成冒气泡
  const hasBubble =
    (/气泡|放出气体|产生气体|逸出气体|气体逸出/.test(phen) ||
      /(产生|放出|生成)(大量)?[^，。]{0,8}(氯气|氧气|氢气|二氧化碳|氨气|二氧化硫|硫化氢|甲烷|Cl₂|O₂|H₂|CO₂|NH₃|SO₂)/.test(phen) ||
      r.equation.includes("↑")) &&
    !/气体颜色/.test(phen);
  const effect: MixPlan["effect"] = hasPrecipitate
    ? "precipitate"
    : hasBubble
      ? "bubble"
      : /变(为|成|黄|蓝|绿|红|紫)/.test(r.phenomenon)
        ? "colorChange"
        : "none";

  const gasProduct = products.find((p) => GAS_SPECIES.test(p) && p !== "CO");
  const precipProduct =
    products.find((p) => /OH|CO₃|SO₄|CO₃|SO₃|S|PO₄|Cl|Br|I/.test(p) && !/^(Na|K|NH₄)/.test(p)) ?? products[0] ?? "";
  const chosen = hasBubble
    ? (gasProduct ?? products[products.length - 1] ?? "")
    : hasPrecipitate
      ? precipProduct
      : (products[0] ?? "");
  const afterSalt = products.find((x) => !GAS_SPECIES.test(x) && !/H₂O/.test(x) && x !== chosen) ?? chosen;
  const mixSpec = MIX_SPEC[r.id];

  return {
    ...base,
    kind: "solutionMix",
    caption: captionOf(
      r,
      /[⁺⁻]/.test(a) || /[⁺⁻]/.test(b)
        ? `向含 ${displayName(a)} 的溶液中加入含 ${displayName(b)} 的溶液`
        : `${displayName(a)} 与 ${displayName(b)} 混合`
    ),
    solutionALabel: displayName(a),
    solutionBLabel: displayName(b),
    colorA: mixSpec?.colorA ?? solutionColor(a),
    colorB: mixSpec?.colorB ?? solutionColor(b),
    effect: mixSpec?.effect ?? effect,
    resultColor: mixSpec?.resultColor ?? solidColor(chosen),
    solutionAfter: mixSpec?.solutionAfter ?? solutionColor(afterSalt),
    afterColorName: mixSpec?.afterColorName ?? solutionColorName(afterSalt),
    resultLabel:
      mixSpec?.label ?? (hasPrecipitate ? `${chosen} 沉淀` : hasBubble ? `${chosen} 气体` : chosen),
    intermediate: mixSpec?.intermediate ?? null,
    heat: /加热|共热/.test(r.condition),
    exothermic: /放热|温度升高|发烫/.test(r.phenomenon),
    testPaper: /石蕊/.test(r.phenomenon)
      ? /变红/.test(r.phenomenon)
        ? { from: "#8a5fbf", to: "#d9584f", label: "紫色石蕊变红" }
        : { from: "#d9584f", to: "#4f7fe0", label: "湿润红色石蕊试纸变蓝" }
      : null,
    // 白色 Fe(OH)₂ 迅速氧化：白 → 灰绿 → 红褐
    colorRamp: /灰绿/.test(r.phenomenon)
      ? ["#f4f7fa", "#7d9b86", "#8c4a24"]
      : null,
    bubbles: hasBubble,
    steps: composeSteps(
      `试管中先加入${a}`,
      `再${hasBubble ? "加入" : "滴加"}${b}${/加热|共热/.test(r.condition) ? "，并加热" : ""}`,
      r.phenomenon,
      `生成 ${r.productName}`
    ),
  };
}

/** 该反应是否有动画：初中、高中、大学全部 */
export function hasAnimation(r: ChemicalReaction): boolean {
  const grades = r.grades ?? [];
  return grades.includes("初中") || grades.includes("高中") || grades.includes("大学");
}
