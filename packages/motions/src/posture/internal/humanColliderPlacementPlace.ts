import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";

/*
 * One ordered numerical placement serves both full and fixed-demand readers.
 */
export function humanColliderPlacementPlace(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
  bones: IAutoMovieResolvedBones,
): IHumanColliderPlacementPlaced[] {
  const out: IHumanColliderPlacementPlaced[] = [];
  for (const segment of segments) {
    const posed: IAutoMovieResolvedBone | undefined =
      bones[AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone]];
    if (posed === undefined) continue;

    // The rotated offset is fresh; keep the original origin-plus-offset order.
    const bone: AutoMovieHumanoidBone = posed.bone;
    const origin: IAutoMovieVector3 = posed.worldPosition;
    const position: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      posed.worldRotation,
      segment.offset,
    );
    position.x = origin.x + position.x;
    position.y = origin.y + position.y;
    position.z = origin.z + position.z;

    out.push({
      bone,
      pose: {
        position,
        rotation: AutoMovieEngineQuaternion.multiply(
          posed.worldRotation,
          segment.rotation,
        ),
      },
      shapes: segment.shapes,
    });
  }
  return out;
}
