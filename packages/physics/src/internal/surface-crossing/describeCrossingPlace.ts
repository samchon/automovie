import type { ICrossingDepth } from "./ICrossingDepth";
import type { ICrossingDirection } from "./ICrossingDirection";

/** State a measured place with its labels and what is admitted between them. */
export function describeCrossingPlace(
  { law, swapped }: Pick<ICrossingDirection, "law" | "swapped">,
  depth: number,
  point: readonly [number, number, number],
  label: number | null,
  held: number | null,
): ICrossingDepth {
  const [labelA, labelB] = swapped ? [held, label] : [label, held];
  return { depth, allowed: law.allow(labelA, labelB), point, labelA, labelB };
}
