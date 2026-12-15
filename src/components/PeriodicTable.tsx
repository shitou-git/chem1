import { useRef, useEffect } from "react";
import { ELEMENTS } from "@/data/elements";
import { ELEMENT_INFO } from "@/data/elementInfo";
import { useChemStore } from "@/store/chemStore";
import ElementCard from "./ElementCard";

interface PeriodicTableProps {
  highlightSymbol?: string | null;
  onElementClick?: (symbol: string) => void;
}

export default function PeriodicTable({ highlightSymbol, onElementClick }: PeriodicTableProps) {
  const { selectedElements, reactiveSymbols, currentReactions } = useChemStore();

  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const selectedSymbols = selectedElements.map((e) => e.symbol);
  const reactionReactantSymbols = new Set(
    currentReactions.flatMap((r) => r.reactants)
  );

  const maxRow = Math.max(...ELEMENTS.map((e) => e.row));
  // 选择多个元素时，只展示第一个元素的档案
  const activeElement = selectedElements[0];
  const activeInfo = activeElement ? ELEMENT_INFO[activeElement.symbol] : undefined;

  useEffect(() => {
    if (highlightSymbol && refs.current[highlightSymbol]) {
      refs.current[highlightSymbol]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [highlightSymbol]);

  return (
    <div className="w-full overflow-x-auto paper-card p-3 md:p-4">
      <div
        className="periodic-grid grid gap-1.5"
        style={{ gridTemplateColumns: "repeat(18, minmax(42px, 1fr))", minWidth: "840px" }}
      >
        {activeElement && activeInfo && (
          <div
            className="element-info-panel paper-card-inset"
            style={{ gridColumn: "3 / 13", gridRow: "1 / 4", zIndex: 1 }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-ink">
                {activeElement.name} · {activeElement.symbol}
              </span>
              <span className="font-mono text-[10px] text-ink-faint">
                No. {activeElement.atomicNumber}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              <span className="font-semibold text-accent">发现者：</span>
              {activeInfo.discoverer}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
              <span className="font-semibold text-teal">用途：</span>
              {activeInfo.uses}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
              <span className="font-semibold text-gold">危险性：</span>
              {activeInfo.hazard}
            </p>
          </div>
        )}
        {Array.from({ length: maxRow * 18 }, (_, i) => i).map((index) => {
          const row = Math.floor(index / 18) + 1;
          const col = (index % 18) + 1;
          const element = ELEMENTS.find((e) => e.row === row && e.col === col);

          if (!element) {
            return (
              <div
                key={`empty-${row}-${col}`}
                style={{ gridColumn: col, gridRow: row }}
              />
            );
          }

          const isSelected = selectedSymbols.includes(element.symbol);
          const isReactive = reactiveSymbols.includes(element.symbol);
          const isProduct = reactionReactantSymbols.has(element.symbol);
          const isHighlighted = highlightSymbol === element.symbol;
          const isDimmed =
            selectedSymbols.length > 0 && !isSelected && !isReactive && !isProduct;
          const isDisabled =
            selectedSymbols.length > 0 && !isSelected && !isReactive;

          return (
            <div
              key={element.symbol}
              className="relative flex items-center justify-center"
              style={{ gridColumn: col, gridRow: row }}
            >
              <ElementCard
                element={element}
                isSelected={isSelected || (currentReactions.length > 0 && isProduct) || isHighlighted}
                isReactive={isReactive}
                isDimmed={isDimmed}
                disabled={isDisabled}
                onClick={() => onElementClick?.(element.symbol)}
                size="md"
                ref={(el) => {
                  refs.current[element.symbol] = el;
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
