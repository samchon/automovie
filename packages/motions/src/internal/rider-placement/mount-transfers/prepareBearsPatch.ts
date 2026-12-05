import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import { PREPARE_MOUNT_SEAT_DATA_DOWN } from "./PrepareMountSeatData";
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
    manifold: AutoMovieEnginePhysics.preparePhysicalShapeContactManifold(
      body.shape,
      deck.shape,
      tolerance,
    ),
  }));
  const hull = AutoMovieEngineMath.prepareConvexHull2D();
  return (point: IAutoMovieVector3): boolean => {
    const patch: IAutoMovieVector3[] = [];
    for (const { pose, manifold } of patches)
      for (const witness of manifold(
        { ...pose, position: AutoMovieEngineVector3.add(pose.position, point) },
        deck.pose,
        PREPARE_MOUNT_SEAT_DATA_DOWN,
      ))
        if (
          Math.abs(witness.pointA.y - height) <= tolerance &&
          AutoMovieEngineVector3.distance(witness.pointA, witness.pointB) <= tolerance
        )
          patch.push(witness.pointA);
    const polygon: IAutoMoviePlanarPoint[] = hull(patch).map(
      (p: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x: p.x, y: p.z }),
    );
    return (
      polygon.length >= 3 &&
      AutoMovieEnginePlanarGeometry.pointInPolygon({ x: point.x, y: point.z }, polygon)
    );
  };
}
