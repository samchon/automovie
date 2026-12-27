import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieDeliveryCropNdc } from "./IAutoMovieDeliveryCropNdc";
import type { ISphereSideScales } from "./ISphereSideScales";
import { deliveryCropNdc } from "./deliveryCropNdc";
import { sphereMeetsSidePlanes } from "./sphereMeetsSidePlanes";

export function prepareSphereSidePlanes(
  halfX: number,
  halfY: number,
  authored: IAutoMovieDeliveryCrop | undefined,
): (local: IAutoMovieVector3, depth: number, radius: number) => boolean {
  let crop: IAutoMovieDeliveryCropNdc;
  try {
    crop = deliveryCropNdc(authored);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
  const scales: ISphereSideScales = {
    right: AutoMovieGeometryMath.hypot(1, halfX * crop.right),
    left: AutoMovieGeometryMath.hypot(1, halfX * crop.left),
    top: AutoMovieGeometryMath.hypot(1, halfY * crop.top),
    bottom: AutoMovieGeometryMath.hypot(1, halfY * crop.bottom),
  };
  return (local, depth, radius): boolean =>
    sphereMeetsSidePlanes(local, depth, radius, halfX, halfY, crop, scales);
}
