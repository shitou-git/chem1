import { describe, expect, it } from "vitest";
import { REACTIONS, loadExplanation, dedupeReactions, reactionKey } from "./reactions";
import explanations from "./explanations.json";
import { HIGH_ANIMATED_IDS, buildPlan, hasAnimation, type SceneKind } from "./animation/plan";

/* ------------------------------ 元素守恒 ------------------------------ */

const SUB_DIGITS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

const normalize = (s: string) =>
  s
    .replace(/[₀-₉]/g, (d) => SUB_DIGITS[d] ?? d)
    .replace(/[↑↓]/g, "")
    .replace(/[（(](浓|稀|熔融|固|液|气|aq)[）)]/g, "")
    .replace(/\s+/g, "");

function countFormula(formula: string): Record<string, number> | null {
  const stack: Record<string, number>[] = [{}];
  let i = 0;
  const readNumber = () => {
    let n = "";
    while (i < formula.length && /[0-9]/.test(formula[i])) n += formula[i++];
    return n ? Number(n) : 1;
  };
  while (i < formula.length) {
    const c = formula[i];
    if (c === "(" || c === "（") {
      stack.push({});
      i += 1;
    } else if (c === ")" || c === "）") {
      i += 1;
      const mult = readNumber();
      const top = stack.pop();
      const parent = stack[stack.length - 1];
      if (!top || !parent) return null;
      for (const [k, v] of Object.entries(top)) parent[k] = (parent[k] ?? 0) + v * mult;
    } else if (/[A-Z]/.test(c)) {
      let sym = c;
      i += 1;
      while (i < formula.length && /[a-z]/.test(formula[i])) sym += formula[i++];
      const n = readNumber();
      const top = stack[stack.length - 1];
      top[sym] = (top[sym] ?? 0) + n;
    } else {
      return null;
    }
  }
  return stack.length === 1 ? stack[0] : null;
}

/** 支持 CuSO4·5H2O 这类结晶水 */
function countSpecies(spec: string): Record<string, number> | null {
  const total: Record<string, number> = {};
  for (const segment of spec.split(/[·*]/)) {
    if (!segment) return null;
    const m = segment.match(/^(\d*)(.*)$/);
    if (!m) return null;
    const coef = m[1] ? Number(m[1]) : 1;
    const counted = countFormula(m[2]);
    if (!counted) return null;
    for (const [k, v] of Object.entries(counted)) total[k] = (total[k] ?? 0) + v * coef;
  }
  return total;
}

function balanceOf(equation: string): { ok: boolean; reason?: string } {
  const sep = equation.includes("→") ? "→" : equation.includes("⇌") ? "⇌" : null;
  if (!sep) return { ok: true, reason: "无法识别箭头" };
  const [left, right] = equation.split(sep);

  const parseSide = (side: string): Record<string, number> | null => {
    const total: Record<string, number> = {};
    for (const raw of side.split("+")) {
      const spec = normalize(raw);
      if (!spec) return null;
      const m = spec.match(/^(\d*)(.*)$/);
      if (!m) return null;
      const coef = m[1] ? Number(m[1]) : 1;
      const counted = countSpecies(m[2]);
      if (!counted) return null;
      for (const [k, v] of Object.entries(counted)) total[k] = (total[k] ?? 0) + v * coef;
    }
    return total;
  };

  const l = parseSide(left);
  const r = parseSide(right);
  if (!l || !r) return { ok: true, reason: "无法解析（聚合物/缩写/电荷）" };

  const keys = new Set([...Object.keys(l), ...Object.keys(r)]);
  for (const k of keys) {
    if ((l[k] ?? 0) !== (r[k] ?? 0)) {
      return { ok: false, reason: `${k}: 左 ${l[k] ?? 0} / 右 ${r[k] ?? 0}` };
    }
  }
  return { ok: true };
}

describe("反应数据库完整性", () => {
  it("数据量保持在 500 条以上，且 id 唯一", () => {
    expect(REACTIONS.length).toBeGreaterThan(500);
    const ids = new Set(REACTIONS.map((r) => r.id));
    expect(ids.size).toBe(REACTIONS.length);
  });

  it("每条反应的必需字段都不为空", () => {
    for (const r of REACTIONS) {
      for (const key of ["id", "equation", "condition", "productName", "phenomenon", "description"] as const) {
        expect(r[key]?.trim().length, `${r.id}.${key} 为空`).toBeGreaterThan(0);
      }
      expect(r.reactants.length, `${r.id} 没有反应物`).toBeGreaterThan(0);
    }
  });

  it("所有能解析的方程式都满足元素守恒，且覆盖面足够大", () => {
    const failures: string[] = [];
    let parsed = 0;
    for (const r of REACTIONS) {
      const result = balanceOf(r.equation);
      if (result.reason) continue; // 聚合物、缩写、带电荷的条目解析不了，跳过
      parsed += 1;
      if (!result.ok) failures.push(`${r.id}: ${r.equation} (${result.reason})`);
    }
    expect(parsed, "可校验的方程式太少，说明解析器退化了").toBeGreaterThan(400);
    expect(failures).toEqual([]);
  });
});

describe("四段解释数据", () => {
  const table = explanations as Record<string, Record<string, string>>;

  it("每个反应都有四段解释，且没有多余条目", () => {
    for (const r of REACTIONS) {
      const ex = table[r.id];
      expect(ex, `缺少解释: ${r.id}`).toBeDefined();
      for (const key of ["principle", "application", "safety", "extension"]) {
        expect(ex[key]?.trim().length, `${r.id}.${key} 为空`).toBeGreaterThan(0);
      }
    }
    expect(Object.keys(table).length).toBe(REACTIONS.length);
  });

  it("loadExplanation 能按 id 取到解释，未知 id 返回 undefined", async () => {
    const ex = await loadExplanation("organic-glucose-silver-mirror");
    expect(ex?.principle).toContain("葡萄糖");
    expect(await loadExplanation("__not_exist__")).toBeUndefined();
  });
});

describe("展示层去重口径", () => {
  it("同方程式 + 同条件才会被判为重复", () => {
    const a = REACTIONS.find((r) => r.id === "replace-zn-cu")!;
    const synthetic = { ...a, id: "synthetic-dup" };
    const deduped = dedupeReactions([a, synthetic]);
    expect(deduped).toHaveLength(1);
  });

  it("同方程式但条件不同的条目会保留（如置换实验 vs 原电池）", () => {
    const list = REACTIONS.filter((r) => reactionKey(r.equation) === reactionKey("Zn + CuSO₄ → ZnSO₄ + Cu"));
    expect(list.length).toBeGreaterThan(1);
    expect(dedupeReactions(list).length).toBe(new Set(list.map((r) => r.condition)).size);
  });
});

describe("演示动画方案", () => {
  const junior = REACTIONS.filter(hasAnimation);

  it("已支持动画的反应全部有方案", () => {
    expect(junior.length).toBeGreaterThan(120);
    for (const r of junior) {
      const plan = buildPlan(r);
      expect(plan.reactionId).toBe(r.id);
      expect(plan.caption.length).toBeGreaterThan(2);
      expect(plan.duration).toBeGreaterThan(3000);
      expect(plan.steps.length).toBeGreaterThanOrEqual(3);
      expect(plan.steps[0].at).toBe(0);
      expect(plan.steps.every((s) => s.text.length > 0)).toBe(true);
      expect(Math.max(...plan.steps.map((s) => s.at))).toBeLessThanOrEqual(1);
    }
  });

  it("场景分布合理：每个场景族都有反应落到上面", () => {
    const counts = new Map<SceneKind, number>();
    for (const r of junior) {
      const kind = buildPlan(r).kind;
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    const kinds: SceneKind[] = [
      "combustion",
      "thermal",
      "solutionMix",
      "metalAcid",
      "metalSalt",
      "oxideReduction",
      "gasIntoSolution",
      "catalysis",
    ];
    for (const k of kinds) expect(counts.get(k) ?? 0, `场景 ${k} 没有反应`).toBeGreaterThan(0);
  });

  it("按类型分到正确场景：燃烧类走 combustion，复分解走溶液混合", () => {
    const combustion = REACTIONS.filter(
      (r) => /点燃|燃烧/.test(r.condition) && !/高温/.test(r.condition) && !/铝热/.test(r.id + (r.description ?? "")) && hasAnimation(r)
    );
    expect(combustion.length).toBeGreaterThan(5);
    for (const r of combustion) expect(buildPlan(r).kind).toBe("combustion");

    const juniorOnly = REACTIONS.filter((r) => (r.grades ?? []).includes("初中"));
    const double = juniorOnly.filter((r) => r.type === "复分解" && !/CO₂|SO₂/.test(r.equation.split(/→/)[0] ?? ""));
    expect(double.length).toBeGreaterThan(20);
    // 固体金属氧化物 + 酸在试管里反应，用「固体溶解」场景更贴近真实装置
    for (const r of double) {
      const solidOxide = /^(CuO|Fe₂O₃|FeO|Fe₃O₄|ZnO|MgO|Al₂O₃|CaO|PbO|MnO₂)/.test((r.equation.split(/→/)[0] ?? "").trim());
      expect(solidOxide ? ["reagent", "solutionMix"] : ["solutionMix"]).toContain(buildPlan(r).kind);
    }

    const acid = juniorOnly.filter((r) => r.type === "置换" && /HCl|H₂SO₄/.test(r.equation.split(/→/)[0] ?? ""));
    expect(acid.length).toBeGreaterThan(3);
    for (const r of acid) expect(buildPlan(r).kind).toBe("metalAcid");
  });

  it("每个方案的颜色字段都是合法色值，不会把 undefined 塞进 SVG", () => {
    const isColor = (v: unknown) => typeof v === "string" && (/^#[0-9a-fA-F]{3,8}$/.test(v) || /^rgb\(/.test(v));
    const colorKeys = [
      "fuelColor", "flame", "core", "glow", "solidBefore", "solidAfter", "colorA", "colorB",
      "resultColor", "solutionAfter", "metalColor", "solution", "solutionFrom", "solutionTo",
      "deposit", "powderFrom", "powderTo", "solutionColor", "liquid",
    ];
    for (const r of junior) {
      const plan = buildPlan(r) as unknown as Record<string, unknown>;
      for (const key of colorKeys) {
        if (key in plan) {
          const v = plan[key];
          // deposit 可能是色值字符串、{label,color} 对象，或 null（无沉积）
          const ok =
            v == null
              ? true
              : typeof v === "string"
                ? isColor(v)
                : isColor((v as { color: string }).color);
          expect(ok, `${r.id} 的 ${key} 不是色值`).toBe(true);
        }
      }
    }
  });
});

describe("关键解释的化学正确性（回归）", () => {
  it("葡萄糖银镜反应：醛基被氧化、Ag⁺ 被还原，方向不说反", async () => {
    const ex = (await loadExplanation("organic-glucose-silver-mirror"))!;
    expect(ex.principle).toContain("氧化");
    expect(ex.principle).not.toContain("醛基处于最高氧化态");
  });

  it("氢氧燃烧：工业应用不把消耗氢气说成制取氢气", async () => {
    const ex = (await loadExplanation("h-o"))!;
    expect(ex.application).not.toContain("制取氢气");
    expect(ex.application).not.toContain("工业制氢");
  });

  it("高锰酸钾分解：延伸知识写明残留物为锰酸钾与二氧化锰", async () => {
    const ex = (await loadExplanation("decomp-kmno4"))!;
    expect(ex.extension).toContain("锰酸钾");
    expect(ex.extension).toContain("二氧化锰");
  });

  it("浓硝酸分解：原理写明浓硝酸不稳定", async () => {
    const ex = (await loadExplanation("decomp-hno3"))!;
    expect(ex.principle).toContain("浓硝酸不稳定");
  });

  it("碳还原氧化铁：不把高炉炼铁说成碳直接还原", async () => {
    const ex = (await loadExplanation("replace-c-fe2o3"))!;
    expect(JSON.stringify(ex)).toContain("一氧化碳");
  });
});
describe("高中动画（全量）", () => {
  const plan = (id: string) => buildPlan(REACTIONS.find((r) => r.id === id)!);

  it("高中分类下的反应全部有动画方案", () => {
    const senior = REACTIONS.filter((r) => (r.grades ?? []).includes("高中"));
    expect(senior.length).toBeGreaterThan(450);
    for (const r of senior) {
      const p = buildPlan(r);
      expect(p.kind, r.id).toBeTruthy();
      expect(p.steps.length, r.id).toBeGreaterThanOrEqual(3);
      expect(p.caption.length, r.id).toBeGreaterThan(4);
    }
    for (const id of HIGH_ANIMATED_IDS) {
      const r = REACTIONS.find((x) => x.id === id);
      expect(r, id).toBeTruthy();
      const p = buildPlan(r!);
      expect(p.kind).toBeTruthy();
      expect(p.steps.length).toBeGreaterThanOrEqual(3);
      expect(p.caption.length).toBeGreaterThan(4);
    }
  });

  it("高中反应按化学事实分到对应场景", () => {
    expect(plan("h-cl").kind).toBe("combustion");
    expect(plan("na-cl").kind).toBe("combustion");
    expect(plan("al-cl").kind).toBe("combustion");
    expect(plan("n-o").kind).toBe("gasJar");
    expect(plan("h-n").kind).toBe("gasJar");
    expect(plan("decomp-h2o").kind).toBe("electrolysis");
    expect(plan("h-c").kind).toBe("thermal");
    expect(plan("decomp-nh4cl").kind).toBe("thermal");
    expect(plan("replace-cu-ag").kind).toBe("metalSalt");
    expect(plan("replace-cl-br").kind).toBe("gasIntoSolution");
    expect(plan("replace-h2-cuo").kind).toBe("oxideReduction");
    expect(plan("double-nh4cl-naoh").kind).toBe("solutionMix");
  });

  it("氯气、溴蒸气的瓶内气氛与烟色符合实际", () => {
    const naCl = plan("na-cl") as Extract<ReturnType<typeof buildPlan>, { kind: "combustion" }>;
    expect(naCl.mediumLabel).toBe("氯气");
    expect(naCl.mediumColor).toBeTruthy();
    expect(naCl.mist).toBe(false);

    const feCl = plan("fe-cl") as typeof naCl;
    // 氯化铁是棕黄色烟，不能画成白烟
    expect(feCl.smoke).toBe(true);
    expect(feCl.smokeColor).not.toBe("#ffffff");

    // 氢气在氯气中燃烧是苍白色火焰 + 白雾
    const hCl = plan("h-cl") as typeof naCl;
    expect(hCl.mist).toBe(true);
    expect(hCl.jet).toBe(true);

    // 银器在常温下变黑：不点火、只表面转化
    const agS = plan("ag-s") as Extract<ReturnType<typeof buildPlan>, { kind: "thermal" }>;
    expect(agS.heat).toBe("none");
    expect(agS.surfaceOnly).toBe(true);
  });

  it("电解水：正极氧气、负极氢气，体积比 1:2", () => {
    const el = plan("decomp-h2o") as Extract<ReturnType<typeof buildPlan>, { kind: "electrolysis" }>;
    expect(el.left.label).toBe("O₂");
    expect(el.right.label).toBe("H₂");
    expect(el.right.ratio / el.left.ratio).toBe(2);
  });

  it("气体颜色变化与冷凝产物写对（NO₂ 红棕、液氨、碘晶体）", () => {
    const no2 = plan("n-o2") as Extract<ReturnType<typeof buildPlan>, { kind: "gasJar" }>;
    expect(no2.afterName).toContain("红棕");
    // NO 本身无色，只在逸出后遇空气变红棕
    const no = plan("n-o") as typeof no2;
    expect(no.colorAfter).toBeNull();
    expect(no.plume).toBe("brown");

    const nh3 = plan("h-n") as typeof no2;
    expect(nh3.condensateLabel).toContain("液氨");
    const hi = plan("h-i") as typeof no2;
    expect(hi.condensateLabel).toContain("碘");
  });

  it("氯气通入溴化物/碘化物溶液是溶液染色，不是置换金属", () => {
    const br = plan("replace-cl-br") as Extract<ReturnType<typeof buildPlan>, { kind: "gasIntoSolution" }>;
    expect(br.effect).toBe("tint");
    expect(br.tintName).toBe("橙黄色");
    const i = plan("replace-cl-i") as typeof br;
    expect(i.tintName).toBe("棕黄色");
    expect(i.testNote).toContain("淀粉");
  });

  it("铵盐与碱共热：加热 + 放出氨气 + 石蕊试纸变蓝", () => {
    const p = plan("double-nh4cl-naoh") as Extract<ReturnType<typeof buildPlan>, { kind: "solutionMix" }>;
    expect(p.heat).toBe(true);
    expect(p.effect).toBe("bubble");
    expect(p.testPaper?.label).toContain("石蕊");
  });
});
