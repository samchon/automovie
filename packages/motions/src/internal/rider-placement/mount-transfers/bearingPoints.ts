import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_TOLERANCE } from "../../body-fit/HUMAN_BODY_FIT_TOLERANCE";
import { DOWN } from "../../reference-frames/DOWN";

/**
 * Read actual pairs on the exposing face, excluding contacts on its rim.
 */
export function bearingPoints(
  actors: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  site: IAutoMovieRigidTransform,
  owner: IAutoMovieRigidTransform,
  surface: IAutoMoviePhysicalShape,
  band: number,
): IAutoMovieVector3[] {
  const normal = AutoMovieCoreQuaternion.rotateVector(site.rotation, DOWN);
  const points: IAutoMovieVector3[] = [];
  for (const actor of actors)
    for (const shape of actor.shapes)
      for (const {
        pointA,
        pointB,
      } of AutoMovieCorePhysics.preparePhysicalShapeContactManifold(
        shape,
        surface,
        band,
      )(actor.pose, owner, normal))
        if (
          AutoMovieCoreVector3.distance(pointA, pointB) <= band &&
          Math.abs(
            AutoMovieCoreVector3.dot(
              normal,
              AutoMovieCoreVector3.subtract(pointB, site.position),
            ),
          ) <= HUMAN_BODY_FIT_TOLERANCE
        )
          points.push(pointB);
  return points;
}
