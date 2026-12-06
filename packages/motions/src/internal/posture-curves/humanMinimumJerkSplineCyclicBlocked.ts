import type { HumanMinimumJerkSplineCyclicPair as Pair } from "./HumanMinimumJerkSplineCyclicPair";

/**
 * A row of zeros with each point's block added in turn.
 */
export function humanMinimumJerkSplineCyclicBlocked(
  size: number,
  blocks: readonly (readonly [number, Pair])[],
): number[] {
  return Array.from({ length: size }, (_: unknown, column: number): number =>
    blocks.reduce(
      (sum: number, [point, block]): number =>
        column === 2 * point
          ? sum + block[0]
          : column === 2 * point + 1
            ? sum + block[1]
            : sum,
      0,
    ),
  );
}
