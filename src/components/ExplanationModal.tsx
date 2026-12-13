import { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Database,
  Factory,
  FlaskConical,
  Lightbulb,
  LoaderCircle,
  Shield,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { loadExplanation, type ChemicalReaction, type ReactionExplanation } from "@/data/reactions";
import { hasAnimation } from "@/data/animation/plan";

/** 动画组件 + 方案生成器整体按需加载：只有真的打开带演示的反应时才会下载这一段 */
const ReactionAnimation = lazy(() => import("./animations/ReactionAnimation"));

interface Props {
  isOpen: boolean;
  onClose: () => void;
  reaction: ChemicalReaction;
}

/**
 * 反应详情弹窗：只保留两块内容——「动画演示」+「反应解释」。
 * 四段解释单独打包，弹窗打开时才按 id 拉取，主包不再背着 130KB 文案。
 */
export default function ExplanationModal({ isOpen, onClose, reaction }: Props) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [explanation, setExplanation] = useState<ReactionExplanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"animation" | "explanation">("animation");

  // 是否带演示动画：初中全部 + 高中已完成的首批 50 条（按 id 白名单）
  const withAnimation = hasAnimation(reaction);

  // 每次都从「动画示意」开始；没有动画的反应直接落在「反应解释」
  useEffect(() => {
    if (!isOpen) return;
    setTab(withAnimation ? "animation" : "explanation");
  }, [isOpen, reaction.id, withAnimation]);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    setLoading(true);
    setExplanation(null);
    loadExplanation(reaction.id)
      .then((result) => {
        if (alive) setExplanation(result ?? null);
      })
      .catch(() => {
        if (alive) setExplanation(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [isOpen, reaction.id]);

  useEffect(() => {
    if (!isOpen) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current = document.activeElement as HTMLElement;

    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handleFocusTrap = (e: FocusEvent) => {
      if (!modalRef.current) return;
      if (!modalRef.current.contains(e.target as Node)) {
        e.stopPropagation();
        closeButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("focus", handleFocusTrap, true);
    const focusTimer = setTimeout(() => closeButtonRef.current?.focus(), 50);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("focus", handleFocusTrap, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="explain-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-darkroom-700 bg-darkroom-900 shadow-2xl"
        tabIndex={-1}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-darkroom-700 p-4">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-teal-400" />
            <h3 id="explain-modal-title" className="text-base font-bold text-darkroom-100 sm:text-lg">
              反应详情
            </h3>
            {withAnimation && (
              <span className="rounded bg-teal-500/15 px-2 py-0.5 text-[11px] text-teal-300">带动画</span>
            )}
          </div>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            className="rounded-lg p-2 text-darkroom-400 transition hover:bg-darkroom-800 hover:text-darkroom-200"
            aria-label="关闭反应详情"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 border-b border-darkroom-800 bg-darkroom-950/50 px-4 py-3">
          <div className="font-mono text-lg leading-snug text-teal-400 sm:text-xl">{reaction.equation}</div>
          {reaction.ionicEquation && (
            <div className="mt-1 font-mono text-sm text-gold-300 sm:text-base">{reaction.ionicEquation}</div>
          )}
          <div className="mt-1.5 text-xs text-darkroom-400">
            {reaction.type ?? "其他"} · {reaction.condition} · 生成 {reaction.productName}
          </div>
        </div>

        {/* 标签栏：动画示意 / 反应解释 分开看 */}
        <div role="tablist" aria-label="反应详情内容" className="flex shrink-0 gap-1 border-b border-darkroom-800 px-3 pt-2">
          <TabButton active={tab === "animation"} onClick={() => setTab("animation")} controls="panel-animation">
            动画示意
          </TabButton>
          <TabButton active={tab === "explanation"} onClick={() => setTab("explanation")} controls="panel-explanation">
            反应解释
          </TabButton>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4">
          {tab === "animation" ? (
            <div id="panel-animation" role="tabpanel" aria-label="动画示意">
              {withAnimation ? (
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-darkroom-700 bg-darkroom-950/60 py-14 text-xs text-darkroom-500">
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      正在准备演示…
                    </div>
                  }
                >
                  <ReactionAnimation reaction={reaction} />
                </Suspense>
              ) : (
                <div className="rounded-xl border border-dashed border-darkroom-700 bg-darkroom-950/50 px-4 py-8 text-center text-xs leading-relaxed text-darkroom-500">
                  这个反应暂未制作动画（目前覆盖初中全部反应，高中、大学部分还在陆续补充）
                  <br />
                  可以切到「反应解释」查看完整的文字讲解
                </div>
              )}
            </div>
          ) : (
            <div id="panel-explanation" role="tabpanel" aria-label="反应解释">
              {reaction.phenomenon && (
                <>
                  <ExplanationSection icon={<FlaskConical className="h-4 w-4" />} title="实验现象" content={reaction.phenomenon} color="sky" />
                  <div className="border-t border-darkroom-700" />
                </>
              )}

              {loading && (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-darkroom-500">
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  正在加载解释…
                </div>
              )}

              {!loading && explanation && (
                <>
                  <ExplanationSection icon={<Lightbulb className="h-4 w-4" />} title="反应原理" content={explanation.principle} color="cyan" />
                  <div className="border-t border-darkroom-700" />
                  <ExplanationSection icon={<Factory className="h-4 w-4" />} title="工业应用" content={explanation.application} color="emerald" />
                  <div className="border-t border-darkroom-700" />
                  <ExplanationSection icon={<Shield className="h-4 w-4" />} title="安全提示" content={explanation.safety} color="orange" />
                  <div className="border-t border-darkroom-700" />
                  <ExplanationSection icon={<BookOpen className="h-4 w-4" />} title="延伸知识" content={explanation.extension} color="purple" />
                </>
              )}

              {!loading && !explanation && (
                <div className="py-8 text-center text-sm text-darkroom-500">暂无该反应的解释资料。</div>
              )}
            </div>
          )}

          <div className="mt-5 flex items-start gap-2 rounded-lg border border-teal-500/25 bg-teal-500/10 p-3 text-[11px] leading-relaxed text-teal-300">
            <Database className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>内容来自内置反应资料库，已人工核对；动画为示意演示，实验操作请以教材和教师指导为准。</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const sectionColorMap = {
  sky: "text-sky-400",
  cyan: "text-gold-400",
  emerald: "text-teal-400",
  orange: "text-orange-400",
  purple: "text-plum-400",
};

function TabButton({
  active,
  onClick,
  controls,
  children,
}: {
  active: boolean;
  onClick: () => void;
  controls: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={controls}
      onClick={onClick}
      className={cn(
        "relative -mb-px rounded-t-lg border-b-2 px-3 py-2 text-sm font-semibold transition",
        active
          ? "border-teal-400 text-teal-300"
          : "border-transparent text-darkroom-400 hover:border-darkroom-600 hover:text-darkroom-200",
      )}
    >
      {children}
    </button>
  );
}

function ExplanationSection({
  icon,
  title,
  content,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  content: string;
  color: "sky" | "cyan" | "emerald" | "orange" | "purple";
}) {
  return (
    <div className="py-3.5">
      <div className={cn("flex items-center gap-2 text-sm font-semibold", sectionColorMap[color])}>
        {icon}
        {title}
      </div>
      <p className="mt-1.5 whitespace-pre-wrap text-justify text-[13px] leading-relaxed text-darkroom-300">
        {content}
      </p>
    </div>
  );
}