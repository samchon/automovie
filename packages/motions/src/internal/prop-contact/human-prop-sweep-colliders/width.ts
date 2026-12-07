import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN as HUMAN_PROP_SWEEP_COLLIDERS_ORIGIN } from "../../reference-frames/ORIGIN";

/**
 * A hull's least width bound, metres: twice its vertices' centroid's depth
 * inside it, the diameter of the largest ball about that point within the
 * hull, which no width of the hull is less than. A flat hull, whose centroid
 * lies on its surface, is not counted, as a finger is not. Read once per
 * sweep (`thinnest`).
 */
export function width(shape: IAutoMoviePhysicalShape): number {
  let found: number = Infinity;
  if (shape.kind === "hull" && shape.points.length !== 0) {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const point of shape.points)
      sum = AutoMovieEngineVector3.add(sum, point);
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shape.transform.position,
      AutoMovieEngineQuaternion.rotateVector(
        shape.transform.rotation,
        AutoMovieEngineVector3.scale(sum, 1 / shape.points.length),
      ),
    );
    const depth: number = -AutoMovieEnginePhysics.preparePhysicalShapeNearest(
      shape,
    )(HUMAN_PROP_SWEEP_COLLIDERS_ORIGIN, centre, centre).distance;
    if (depth > 0) found = 2 * depth;
  }
  return found;
}
