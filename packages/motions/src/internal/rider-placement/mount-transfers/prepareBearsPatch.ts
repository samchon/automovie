import {
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCorePlanarGeometry,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DOWN } from "../../reference-frames/DOWN";
import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";

/**
 * The real contact patch and its supported socket projection at one pose.
 */
export function prepareBearsPatch(
  deck: IPrepareMountSeatSolid,
  pelvis: readonly IPrepareMountSeatSolid[],
  height: number,
  tolerance: number,
): (point: IAutoMovieVector3) => boolean {
  const patches = pelvis.map((body: IPrepareMountSeatSolid) => ({
    pose: body.pose,
    manifold: AutoMovieCorePhysics.preparePhysicalShapeContactManifold(
      body.shape,
      deck.shape,
      tolerance,
    ),
  }));
  const hull = AutoMovieCoreMath.prepareConvexHull2D();
  return (point: IAutoMovieVector3): boolean => {
    const patch: IAutoMovieVector3[] = [];
    for (const { pose, manifold } of patches)
      for (const witness of manifold(
        { ...pose, position: AutoMovieCoreVector3.add(pose.position, point) },
        deck.pose,
        DOWN,
      ))
        if (
          Math.abs(witness.pointA.y - height) <= tolerance &&
          AutoMovieCoreVector3.distance(witness.pointA, witness.pointB) <= tolerance
        )
          patch.push(witness.pointA);
    const polygon: IAutoMoviePlanarPoint[] = hull(patch).map(
      (p: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x: p.x, y: p.z }),
    );
    return (
      polygon.length >= 3 &&
      AutoMovieCorePlanarGeometry.pointInPolygon({ x: point.x, y: point.z }, polygon)
    );
  };
}
