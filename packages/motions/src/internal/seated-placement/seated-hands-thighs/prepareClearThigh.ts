import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHandReach } from "../../body-kinematics/prepareHandReach";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { listResolvedBones } from "../../prop-interception/listResolvedBones";

/*
 * Seated palms on the thighs (`seatedHands`): each palm's goal laid on its own
 * front thigh, fingers along the thigh within the wrist's deviation of the
 * arm's line, met on the thigh's own collider and kept clear of it by the flat
 * hand's reach and the thigh's curve, and a moving hand separated from the
 * thigh along the wrist's radial direction.
 */

/**
 * Separate the moving hand from the current thigh along the wrist's radial
 * direction. The two convex support extents give the least outward
 * translation on that ray, in metres.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: From the posture the hand is shaped on, its resolved bones, the
 * point and the rotation, the point moved clear.
 */
export function prepareClearThigh(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  shaped: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  const upperLeg: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperLeg
      : AutoMovieEngineBoneIndex.rightUpperLeg;
  const lowerLeg: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftLowerLeg
      : AutoMovieEngineBoneIndex.rightLowerLeg;
  // The thigh's collider with the span of each of its shapes.
  const place: ReturnType<
    typeof prepareHumanCollidersPlaced<
      ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>[]
    >
  > = prepareHumanCollidersPlaced(
    body,
    [side === "left" ? "leftUpperLeg" : "rightUpperLeg"],
    (
      segment: IAutoMovieMotionHumanColliders.ISegment,
    ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>[] =>
      segment.shapes.map(
        (shape: IAutoMoviePhysicalShape): ReturnType<
          typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan
        > => AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape),
      ),
  );
  const wrist: ReturnType<typeof prepareHandReach> = prepareHandReach(
    body,
    side,
    "wrist",
  );
  return (
    shaped: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 => {
    const thigh: IAutoMovieResolvedBone = bones[upperLeg]!;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        bones[lowerLeg]!.worldPosition,
        thigh.worldPosition,
      ),
    );
    const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      thigh.worldPosition,
    );
    const radial: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      arm,
      axis,
      -AutoMovieEngineVector3.dot(arm, axis),
    );
    if (AutoMovieEngineVector3.length(radial) <= 1e-12) return point;
    const normal: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(radial);
    const only: IAutoMovieResolvedBones = listResolvedBones([thigh]);
    let surface: number = -Infinity;
    for (const placed of place(only))
      for (const span of placed.prepared)
        surface = Math.max(surface, span(placed.pose, normal)[1]);
    if (surface === -Infinity) return point;
    const depth: number = wrist({ ...shaped, limbs: {} })(
      rotation,
      AutoMovieEngineVector3.scale(normal, -1),
    );
    return AutoMovieEngineVector3.addScaled(
      point,
      normal,
      Math.max(0, surface + depth - AutoMovieEngineVector3.dot(point, normal)),
    );
  };
}
