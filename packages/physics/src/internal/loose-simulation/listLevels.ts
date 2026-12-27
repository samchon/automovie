import type { ILooseLayer } from "./ILooseLayer";
import { prepareLayers } from "./prepareLayers";

/** List the depths of a pair, rising, at which the pressure of its layers stops growing as it did. */
export function listLevels(layers: readonly ILooseLayer[]): readonly number[] {
  const { leastSum, mostSum } = prepareLayers(layers);
  const depths: Set<number> = new Set();
  for (let i: number = 0; i < leastSum.length; ++i) {
    if (leastSum[i]! > 0) depths.add(leastSum[i]!);
    if (mostSum[i]! > 0) depths.add(mostSum[i]!);
  }
  return [...depths].sort((a, b) => a - b);
}
