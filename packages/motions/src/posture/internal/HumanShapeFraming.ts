import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders, IAutoMoviePhysicalHullFaces, IAutoMoviePhysicalShapeHull, IAutoMovieVector3 } from "@automovie/interface";

import { HumanColliderBound } from "./HumanColliderBound";
import type { IHumanShapeFramingFramed } from "./IHumanShapeFramingFramed";

/*
 * A placed shape's bounding sphere (`sphere`) and, for a hull, its face planes,
 * the world point its frame is centred on and the rotation into that frame. A
 * sweep frames its colliders once, when it prepares its room
 * (`HumanArmOvershootRoom.of`), and reads them at every candidate.
 */
export function HumanShapeFraming(
  pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
): IHumanShapeFramingFramed {
  return {
    ...humanShapeFramingSphere(pose, shape),
    lead: 0,
    ...(shape.kind === "hull"
      ? {
          faces: planes(shape),
          origin: AutoMovieEngineVector3.add(
            pose.position,
            AutoMovieEngineQuaternion.rotateVector(
              pose.rotation,
              shape.transform.position,
            ),
          ),
          inverse: AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              pose.rotation,
              shape.transform.rotation,
            ),
          ),
        }
      : {}),
  };
}

/*
 * A sphere a placed shape lies inside: a hull's own about the mean of its
 * vertices, a sphere itself, a capsule's about its middle reaching its caps,
 * a box's about its centre reaching its corners. A point's signed distance to
 * the shape is never less than its distance from this sphere, inside the
 * shape too, where the ray from the centre through the point meets the
 * surface within the sphere.
 */
export function humanShapeFramingSphere(
  pose: IAutoMovieMotionHumanColliders.IPlaced["pose"],
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
): ISphereResult {
  const local: IAutoMovieMotionHumanColliders.IBall =
    HumanColliderBound(shape);
  return {
    centre: AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        AutoMovieEngineVector3.add(
          shape.transform.position,
          AutoMovieEngineQuaternion.rotateVector(
            shape.transform.rotation,
            local.centre,
          ),
        ),
      ),
    ),
    radius: local.radius,
  };
}

/*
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

/*
 * The record of `ISphereResult`'s site.
 */
type ISphereResult = { centre: IAutoMovieVector3; radius: number };
