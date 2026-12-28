import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";

/** Read a closed distance at a pose, once however often it is asked. */
export function readClosedDistance(
  closed: readonly IClearancePair[],
  { loops, places }: IClearancePose,
  index: number,
): number {
  return (loops[index] ??= closed[index]!.read!(places));
}
