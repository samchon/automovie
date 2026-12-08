import { AutoMovieEngineGeometry } from "@automovie/engine";

import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";
import { isRigidPairSeparatedOverSpan } from "../collision-inspection/isRigidPairSeparatedOverSpan";
import { measureCollisionDisplacement } from "../collision-inspection/measureCollisionDisplacement";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { INeedsSplitPair } from "./INeedsSplitPair";

/**
 * Whether the pair's motion over a span can still hide a crossing.
 */
export function needsSplit(
  pair: INeedsSplitPair,
  begin: ICollisionMotionInstant,
  end: ICollisionMotionInstant,
  useSurfaceCheck: boolean = false,
): boolean {
  const first: ILayerState | undefined = begin.layers.get(pair.id);
  const last: ILayerState | undefined = end.layers.get(pair.id);
  const a0 = first?.motion.get(pair.a);
  const a1 = last?.motion.get(pair.a);
  const b0 = first?.motion.get(pair.b);
  const b1 = last?.motion.get(pair.b);
  if (!a0 || !a1 || !b0 || !b1) return false;
  const aMoved: number = measureCollisionDisplacement(a0, a1);
  const bMoved: number = measureCollisionDisplacement(b0, b1);
  if (
    aMoved + bMoved < Math.min(a1.thickness, b1.thickness) / 2 ||
    !AutoMovieEngineGeometry.subjectBoxesOverlap(
      boundSweptCollision(a0, a1, aMoved),
      boundSweptCollision(b0, b1, bMoved),
    )
  )
    return false;
  if (
    isRigidPairSeparatedOverSpan(
      first!.collected.surfaces.get(pair.a),
      last!.collected.surfaces.get(pair.a),
      first!.collected.surfaces.get(pair.b),
      last!.collected.surfaces.get(pair.b),
      useSurfaceCheck,
    )
  )
    return false;
  return true;
}
