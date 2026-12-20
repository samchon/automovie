import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { RIGID_SURFACE_SNAPSHOTS } from "../collision-inspection/RIGID_SURFACE_SNAPSHOTS";
import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";
import { isDeformingPairSeparatedOverSpan } from "../collision-inspection/isDeformingPairSeparatedOverSpan";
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
  const a0: ICollisionMotionPose | undefined = first?.motion.get(pair.a);
  const a1: ICollisionMotionPose | undefined = last?.motion.get(pair.a);
  const b0: ICollisionMotionPose | undefined = first?.motion.get(pair.b);
  const b1: ICollisionMotionPose | undefined = last?.motion.get(pair.b);
  if (!a0 || !a1 || !b0 || !b1) return false;
  const aMoved: number = measureCollisionDisplacement(a0, a1);
  const bMoved: number = measureCollisionDisplacement(b0, b1);
  if (
    aMoved + bMoved < Math.min(a1.thickness, b1.thickness) / 2 ||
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
    isRigidPairSeparatedOverSpan(surfA0, surfA1, surfB0, surfB1, useSurfaceCheck)
  )
    return false;
  // Tight-Inclusion CCD for snapshotted non-rigid (e.g. scaled/sheared) pairs
  // whose rigid conservative advancement could not apply.
  if (
    useSurfaceCheck &&
    surfA0?.snapshot === true &&
    surfA1?.snapshot === true &&
    surfB0?.snapshot === true &&
    surfB1?.snapshot === true &&
    (!RIGID_SURFACE_SNAPSHOTS.has(surfA0) ||
      !RIGID_SURFACE_SNAPSHOTS.has(surfB0)) &&
    isDeformingPairSeparatedOverSpan(surfA0, surfA1, surfB0, surfB1, 0)
  )
    return false;
  return true;
}
