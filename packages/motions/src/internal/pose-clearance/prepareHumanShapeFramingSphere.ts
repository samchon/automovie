import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderBound } from "../../internal/collider-placement/bounds/HumanColliderBound";
import type { IHumanBall } from "../ball-play/IHumanBall";

/*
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
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    shape.transform.position,
    AutoMovieEngineQuaternion.rotateVector(
      shape.transform.rotation,
      local.centre,
    ),
  );
  const radius: number = local.radius;
  return (pose: IAutoMovieMotionHumanColliders.IPlaced["pose"]): IHumanBall => ({
    centre: AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, centre),
    ),
    radius,
  });
}
