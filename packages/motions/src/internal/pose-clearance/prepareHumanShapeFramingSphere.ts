import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBall } from "../ball-play/IHumanBall";
import { HumanColliderBound } from "../collider-placement/bounds/HumanColliderBound";

/**
 * A sphere a placed shape lies inside: a hull's own about the mean of its
 * vertices, a sphere itself, a capsule's about its middle reaching its caps,
 * a box's about its centre reaching its corners. A point's signed distance to
 * the shape is never less than its distance from this sphere, inside the
 * shape too, where the ray from the centre through the point meets the
 * surface within the sphere.
 */
export function prepareHumanShapeFramingSphere(
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
): (pose: IAutoMovieMotionHumanColliders.IPlaced["pose"]) => IHumanBall {
  const local: IAutoMovieMotionHumanColliders.IBall =
    HumanColliderBound(shape);
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    shape.transform.position,
    AutoMovieCoreQuaternion.rotateVector(
      shape.transform.rotation,
      local.centre,
    ),
  );
  const radius: number = local.radius;
  return (pose: IAutoMovieMotionHumanColliders.IPlaced["pose"]): IHumanBall => ({
    centre: AutoMovieCoreVector3.add(
      pose.position,
      AutoMovieCoreQuaternion.rotateVector(pose.rotation, centre),
    ),
    radius,
  });
}
