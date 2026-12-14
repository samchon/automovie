import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalHullFaces,
} from "@automovie/interface";

import type { IHumanShapeFramingFramed } from "./IHumanShapeFramingFramed";
import { prepareHumanShapeFramingSphere } from "./prepareHumanShapeFramingSphere";

/**
 * A placed shape's bounding sphere (`sphere`) and, for a hull, its face planes,
 * the world point its frame is centred on and the rotation into that frame. A
 * sweep frames its colliders once, when it prepares its room
 * (`prepareHumanArmOvershootRoom`), and reads them at every candidate.
 * Parameter shape: The shape.
 * Returns: The reader of the framed shape from its segment's pose.
 */
export function prepareHumanShapeFraming(
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
): (
  pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
) => IHumanShapeFramingFramed {
  const sphere: ReturnType<typeof prepareHumanShapeFramingSphere> =
    prepareHumanShapeFramingSphere(shape);
  if (shape.kind !== "hull")
    return (
      pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
    ): IHumanShapeFramingFramed => ({ ...sphere(pose) });
  const hullFaces: readonly IAutoMoviePhysicalHullFaces.IFace[] =
    AutoMovieEnginePhysics.physicalShapeHull(shape).faces;
  const { position, rotation } = shape.transform;
  return (
    pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
  ): IHumanShapeFramingFramed => ({
    ...sphere(pose),
    hullFaces,
    origin: AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, position),
    ),
    inverse: AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(pose.rotation, rotation),
    ),
  });
}
