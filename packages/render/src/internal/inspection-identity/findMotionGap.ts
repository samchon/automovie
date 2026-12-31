import type { ILayerState } from "./ILayerState";
import type { StrayingReader } from "./StrayingReader";

/**
 * Find what keeps a layer from being told as checked over a span although no pair of it is open.
 *
 * Its candidates come from the parts that have a pose at both ends, and only boxes that hold the
 * whole motion exclude a pair.
 *
 * @returns The reason, or `null` where every part stands at both ends and its straying is known.
 */
export function findMotionGap(
  first: ILayerState,
  last: ILayerState,
  strays: StrayingReader,
): string | null {
  if (first.parts.size !== last.parts.size) return "motion-part-unavailable";
  for (const id of last.parts.keys())
    if (!first.motion.has(id) || !last.motion.has(id))
      return "motion-part-unavailable";
  for (const id of last.parts.keys())
    if (strays(first, last, id) === Infinity) return "motion-unbounded";
  return null;
}
