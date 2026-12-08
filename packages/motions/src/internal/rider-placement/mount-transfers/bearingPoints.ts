import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const normal = AutoMovieEngineQuaternion.rotateVector(site.rotation, DOWN);
  const points: IAutoMovieVector3[] = [];
  for (const actor of actors)
    for (const shape of actor.shapes)
      for (const {
        pointA,
        pointB,
      } of AutoMovieEnginePhysics.preparePhysicalShapeContactManifold(
        shape,
        surface,
        band,
      )(actor.pose, owner, normal))
        if (
          AutoMovieEngineVector3.distance(pointA, pointB) <= band &&
          Math.abs(
            AutoMovieEngineVector3.dot(
              normal,
              AutoMovieEngineVector3.subtract(pointB, site.position),
            ),
          ) <= HUMAN_BODY_FIT_TOLERANCE
        )
          points.push(pointB);
  return points;
}
