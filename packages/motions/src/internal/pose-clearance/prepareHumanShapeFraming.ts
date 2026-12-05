import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShapeHull,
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
  const faces: Float64Array = planes(shape);
  const { position, rotation } = shape.transform;
  return (
    pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
  ): IHumanShapeFramingFramed => ({
    ...sphere(pose),
    faces,
    origin: AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, position),
    ),
    inverse: AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(pose.rotation, rotation),
    ),
  });
}

/**
 * A hull's face planes packed four numbers each, the normal then the offset, in
 * the hull's own frame: the same for every posed frame of the same hull (a fit
 * frames a fresh pose's colliders, the planes do not move with it).
 */
function planes(shape: IAutoMoviePhysicalShapeHull): Float64Array {
  const faces: IAutoMoviePhysicalHullFaces.IHull["faces"] =
    AutoMovieEnginePhysics.physicalShapeHull(shape).faces;
  const packed: Float64Array = new Float64Array(4 * faces.length);
  faces.forEach(
    (face: IAutoMoviePhysicalHullFaces.IFace, index: number): void => {
      packed[4 * index] = face.normal.x;
      packed[4 * index + 1] = face.normal.y;
      packed[4 * index + 2] = face.normal.z;
      packed[4 * index + 3] = face.offset;
    },
  );
  return packed;
}
