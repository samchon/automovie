import type { Span } from "./Span";

/**
 * Remove the interior of the remaining obstructed interval.
 */
export function without(range: Span, from: number, to: number): Span[] {
  if (from >= range[1] || to <= range[0]) return [range];
  const kept: Span[] = [];
  if (from > range[0]) kept.push([range[0], from]);
  if (to < range[1]) kept.push([to, range[1]]);
  return kept;
}
