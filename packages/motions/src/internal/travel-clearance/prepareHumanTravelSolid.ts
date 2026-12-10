import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanObstacle, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTravelObstacle } from "./IHumanTravelObstacle";

/** Bind a closed scene footprint to the same distance and steering geometry. */
export function prepareHumanTravelSolid(
  source: IAutoMovieMotionHumanObstacle,
): IHumanTravelObstacle {
  const points: readonly IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D()(source.footprint);
  const center: IAutoMovieVector3 = {
    x: points.reduce((sum: number, point: IAutoMovieVector3): number => sum + point.x, 0) / points.length,
    y: 0,
    z: points.reduce((sum: number, point: IAutoMovieVector3): number => sum + point.z, 0) / points.length,
  };
  return {
    subject: source.subject,
    obstacle: { footprint: points },
    radius: Math.max(...points.map((point): number => Math.hypot(point.x - center.x, point.z - center.z))),
    center: (): IAutoMovieVector3 => center,
    distance: AutoMovieEngineMath.preparePointHullDistance(points),
  };
}
