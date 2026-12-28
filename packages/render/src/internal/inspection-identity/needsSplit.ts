import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";
import { cellAllowance } from "../collision-inspection/cellAllowance";
import { placeRigidSurface } from "../collision-inspection/placeRigidSurface";
import { readCollisionAllowance } from "../collision-inspection/readCollisionAllowance";
import { readWholeSurface } from "../collision-inspection/readWholeSurface";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { INeedsSplitPair } from "./INeedsSplitPair";
import { isPosedAt } from "./isPosedAt";
import { measurePartDisplacement } from "./measurePartDisplacement";
import { readPairTravel } from "./readPairTravel";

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
  const parts: readonly [string, string] = [pair.a, pair.b];
  const rigid: AutoMoviePhysicsSurfaceGap.ITravel | null =
    readPairTravel(first!, last!, parts, placeRigidSurface);
  if (rigid !== null && AutoMoviePhysicsSurfaceGap.staysApart(rigid)) return false;
  // A surface that deforms is read only where it was posed at its instant.
  if (parts.some((id: string): boolean => !isPosedAt(first!, id) || !isPosedAt(last!, id)))
    return true;
  const travel: AutoMoviePhysicsSurfaceGap.ITravel | null =
    rigid ?? readPairTravel(first!, last!, parts, readWholeSurface);
  if (travel === null) return true;
  const allowed: number | "split" = cellAllowance(
    first!.allowances ?? [],
    [pair.a, pair.b],
    first!.localSeconds,
    last!.localSeconds,
  );
  const depth: number = Math.max(
    allowed === "split" ? 0 : allowed,
    readCollisionAllowance(first!.collected, pair.a, pair.b),
  );
  if (AutoMoviePhysicsSurfaceGap.sinksNoDeeper({ ...travel, depth })) return false;
  return rigid !== null || !AutoMoviePhysicsSurfaceGap.staysApart(travel);
}
