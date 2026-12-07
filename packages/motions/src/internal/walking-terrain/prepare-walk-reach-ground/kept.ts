import type { ISide } from "./ISide";

/**
 * Whether a leg shares in each of the lowerings solved: a fading foot's is
 * solved without it and with it.
 */
export function kept({ bearing, weight }: ISide): readonly boolean[] {
  return bearing && weight < 1 ? [false, true] : [bearing];
}
