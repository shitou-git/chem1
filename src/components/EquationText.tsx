import { cn } from "@/lib/utils";

const SUBSCRIPT = "₀₁₂₃₄₅₆₇₈₉";
const SUPERSCRIPT = "⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹";

interface Props {
  equation: string;
  /** molecular=化学方程式（下标） ionic=离子方程式（上标电荷） */
  mode?: "molecular" | "ionic";
}

/** 方程式逐字排版：下标、上标电荷、系数、箭头、气体/沉淀符号各走各的样式 */
export default function EquationText({ equation, mode = "molecular" }: Props) {
  const ionic = mode === "ionic";
  return (
    <>
      {equation.split("").map((char, i) => {
        const isSub = !ionic && SUBSCRIPT.includes(char);
        const isSup = ionic && SUPERSCRIPT.includes(char);
        const isArrow = "→⇌=".includes(char);
        const isNumber = /[0-9]/.test(char);
        const isGas = char === "↑";
        const isPrecipitate = char === "↓";
        return (
          <span
            key={i}
            className={cn(
              "inline-block",
              isSub && "eq-sub",
              isSup && "text-accent align-super text-xs",
              isArrow && "eq-arrow",
              isNumber && !isSub && !isSup && "eq-coef",
              isGas && "eq-gas align-super",
              isPrecipitate && "eq-precipitate align-super",
              (isGas || isPrecipitate) && (ionic ? "text-xs" : "text-sm")
            )}
          >
            {char}
          </span>
        );
      })}
    </>
  );
}