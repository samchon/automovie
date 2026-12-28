import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";
import { cellAllowance } from "../collision-inspection/cellAllowance";
import { collisionPairKey } from "../collision-inspection/collisionPairKey";
import { placeRigidSurface } from "../collision-inspection/placeRigidSurface";
import { readCollisionAllowance } from "../collision-inspection/readCollisionAllowance";
import { readWholeSurface } from "../collision-inspection/readWholeSurface";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { IMeetingPair } from "./IMeetingPair";
import { isPosedAt } from "./isPosedAt";
import { measurePartDisplacement } from "./measurePartDisplacement";
import { readPairTravel } from "./readPairTravel";

/**
 * Bound the time in which the pair's motion over a span can still hide a crossing.
 *
 * Parts that touch at an end of the span are never proven apart. For them it is
 * enough that they do not sink into each other more than the pair may.
 *
 * @param known That time as physics gave it before, for the same span.
 * @returns `null` where nothing is hidden.
 */
export function boundPairMeeting(
  pair: Pick<IMeetingPair, "id" | "a" | "b" | "way">,
  begin: ICollisionMotionInstant,
  end: ICollisionMotionInstant,
  known?: AutoMoviePhysicsSurfaceGap.IMeeting,
): AutoMoviePhysicsSurfaceGap.IMeeting | null {
  const first: ILayerState | undefined = begin.layers.get(pair.id);
  const last: ILayerState | undefined = end.layers.get(pair.id);
  const a0: ICollisionMotionPose | undefined = first?.motion.get(pair.a);
  const a1: ICollisionMotionPose | undefined = last?.motion.get(pair.a);
  const b0: ICollisionMotionPose | undefined = first?.motion.get(pair.b);
  const b1: ICollisionMotionPose | undefined = last?.motion.get(pair.b);
  if (!a0 || !a1 || !b0 || !b1) return null;
  const aMoved: number = measurePartDisplacement(first!, last!, pair.a)!;
  const bMoved: number = measurePartDisplacement(first!, last!, pair.b)!;
  if (
    (aMoved === 0 && bMoved === 0) ||
    !AutoMovieGeometryMeshInspectionOperations.subjectBoxesOverlap(
      boundSweptCollision(a0, a1, aMoved),
      boundSweptCollision(b0, b1, bMoved),
    )
  )
    return null;
  const parts: readonly [string, string] = [pair.a, pair.b];
  const rigid: AutoMoviePhysicsSurfaceGap.ITravel | null =
    readPairTravel(first!, last!, parts, placeRigidSurface, pair.way);
  let meeting: AutoMoviePhysicsSurfaceGap.IMeeting | null | undefined =
    known ?? (rigid === null ? undefined : AutoMoviePhysicsSurfaceGap.boundMeeting(rigid));
  if (meeting === null) return null;
  // A surface that deforms is read only where it was posed at its instant.
  if (parts.some((id: string): boolean => !isPosedAt(first!, id) || !isPosedAt(last!, id)))
    return meeting ?? WHOLE;
  const travel: AutoMoviePhysicsSurfaceGap.ITravel | null =
    rigid ?? readPairTravel(first!, last!, parts, readWholeSurface, pair.way);
  if (travel === null) return meeting ?? WHOLE;
  const allowed: number | "split" = cellAllowance(
    first!.allowances.get(collisionPairKey(pair.a, pair.b)) ?? [],
    [pair.a, pair.b],
    first!.localSeconds,
    last!.localSeconds,
  );
  const depth: number = Math.max(
    allowed === "split" ? 0 : allowed,
    readCollisionAllowance(first!.collected, pair.a, pair.b),
  );
  if (AutoMoviePhysicsSurfaceGap.sinksNoDeeper({ ...travel, depth })) return null;
  meeting ??= AutoMoviePhysicsSurfaceGap.boundMeeting(travel);
  return meeting;
}

const WHOLE: AutoMoviePhysicsSurfaceGap.IMeeting = { from: 0, to: 1 };
