import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";
import { cellAllowance } from "../collision-inspection/cellAllowance";
import { isDeformingPairSeparatedOverSpan } from "../collision-inspection/isDeformingPairSeparatedOverSpan";
import { isPairKeptApartByPlane } from "../collision-inspection/isPairKeptApartByPlane";
import { isRigidPairSeparatedOverSpan } from "../collision-inspection/isRigidPairSeparatedOverSpan";
import { readCollisionAllowance } from "../collision-inspection/readCollisionAllowance";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { INeedsSplitPair } from "./INeedsSplitPair";
import { isPosedAt } from "./isPosedAt";
import { measurePartDisplacement } from "./measurePartDisplacement";

/**
 * Whether the pair's motion over a span can still hide a crossing.
 *
 * Parts that touch at an end of the span are never proven apart. For them it is
 * enough that they do not sink into each other more than the pair may.
 */
export function needsSplit(
  pair: INeedsSplitPair,
  begin: ICollisionMotionInstant,
  end: ICollisionMotionInstant,
): boolean {
  const first: ILayerState | undefined = begin.layers.get(pair.id);
  const last: ILayerState | undefined = end.layers.get(pair.id);
  const a0: ICollisionMotionPose | undefined = first?.motion.get(pair.a);
  const a1: ICollisionMotionPose | undefined = last?.motion.get(pair.a);
  const b0: ICollisionMotionPose | undefined = first?.motion.get(pair.b);
  const b1: ICollisionMotionPose | undefined = last?.motion.get(pair.b);
  if (!a0 || !a1 || !b0 || !b1) return false;
  const aMoved: number = measurePartDisplacement(first!, last!, pair.a)!;
  const bMoved: number = measurePartDisplacement(first!, last!, pair.b)!;
  if (
    (aMoved === 0 && bMoved === 0) ||
    !AutoMovieGeometryMeshInspectionOperations.subjectBoxesOverlap(
      boundSweptCollision(a0, a1, aMoved),
      boundSweptCollision(b0, b1, bMoved),
    )
  )
    return false;
  const surfA0: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
    first!.collected.surfaces.get(pair.a);
  const surfA1: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
    last!.collected.surfaces.get(pair.a);
  const surfB0: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
    first!.collected.surfaces.get(pair.b);
  const surfB1: AutoMovieRenderInspectionGeometry.IPartSurface | undefined =
    last!.collected.surfaces.get(pair.b);
  if (
    isRigidPairSeparatedOverSpan(surfA0, surfA1, surfB0, surfB1, true)
  )
    return false;
  if (
    !isPosedAt(first!, pair.a) ||
    !isPosedAt(last!, pair.a) ||
    !isPosedAt(first!, pair.b) ||
    !isPosedAt(last!, pair.b)
  )
    return true;
  const allowed: number | "split" = cellAllowance(
    first!.allowances ?? [],
    [pair.a, pair.b],
    first!.localSeconds,
    last!.localSeconds,
  );
  if (
    isPairKeptApartByPlane(
      [surfA0, surfA1],
      [surfB0, surfB1],
      Math.max(
        allowed === "split" ? 0 : allowed,
        readCollisionAllowance(first!.collected, pair.a, pair.b),
      ),
    )
  )
    return false;
  // Tight-Inclusion CCD for the pairs that conservative advancement of rigid
  // parts cannot read.
  return !(
    (surfA0!.rigidSnapshot === undefined ||
      surfB0!.rigidSnapshot === undefined) &&
    isDeformingPairSeparatedOverSpan(surfA0, surfA1, surfB0, surfB1, 0)
  );
}
