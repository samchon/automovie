import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import {
  SEATED_ANKLE_CROSS_SURFACE_PRECISION,
} from "../SEATED_ANKLE_CROSS_SURFACE_PRECISION";
import type { IUpperSurfaceResult } from "./IUpperSurfaceResult";

export function upperSurface(
  rows: readonly ISeatedAnkleCrossShape[],
  station: IAutoMovieVector3,
): IUpperSurfaceResult | undefined {
  let top: ReturnType<typeof upperSurface>;
  for (const { pose, shape, bounds } of rows) {
    const { min, max } = bounds;
    if (
      min.x > station.x ||
      station.x > max.x ||
      min.z > station.z ||
      station.z > max.z
    )
      continue;
    const nearest: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
    > = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape);
    for (
      let y = max.y + SEATED_ANKLE_CROSS_SURFACE_PRECISION;
      y >= min.y;
    ) {
      const point = { ...station, y };
      const result = nearest(pose, point, point);
      if (result.distance <= SEATED_ANKLE_CROSS_SURFACE_PRECISION) {
        if (result.normal.y > 0 && (top === undefined || y > top.y))
          top = { y, normal: result.normal };
        break;
      }
      y -= result.distance;
    }
  }
  return top;
}
