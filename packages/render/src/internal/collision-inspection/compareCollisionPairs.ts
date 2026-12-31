import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";

/** Order the work by the same two part paths as the reported findings. */
export function compareCollisionPairs(
  a: IPersistentBroadphasePair,
  b: IPersistentBroadphasePair,
): number {
  return (
    AutoMovieGeometryText.compareCodeUnits(a.first.id, b.first.id) ||
    AutoMovieGeometryText.compareCodeUnits(a.second.id, b.second.id)
  );
}
