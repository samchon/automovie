import type { CSSProperties } from "react";

import { formatInspectorColor } from "./formatInspectorColor";

/** A background divided evenly into the given colours, or none without one. */
export function divideInspectorColors(
  colors: readonly number[],
): CSSProperties | undefined {
  if (colors.length === 0) return undefined;
  if (colors.length === 1)
    return { background: formatInspectorColor(colors[0]!) };
  const parts: string[] = colors.map(
    (color: number, index: number): string =>
      `${formatInspectorColor(color)} ${(index / colors.length) * 100}% ${((index + 1) / colors.length) * 100}%`,
  );
  return { background: `linear-gradient(to right, ${parts.join(", ")})` };
}
