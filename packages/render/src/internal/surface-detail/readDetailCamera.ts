import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
  IAutoMovieSurfaceDetail,
} from "@automovie/interface";

/**
 * Read a shot's resolved camera as the facts a surface detail plan projects with.
 *
 * A shifted lens has an asymmetric aperture. It is stated as a window of the
 * smallest centred gate that holds it, which is the form the plan takes.
 */
export function readDetailCamera(
  { camera, projection }: Pick<IAutoMovieFilmView, "camera" | "projection">,
  crop: IAutoMovieDeliveryCrop | undefined,
  height: number,
): IAutoMovieSurfaceDetail.ICamera {
  const { near, far } = projection;
  const width: number = projection.right - projection.left;
  const rise: number = projection.top - projection.bottom;
  const left: number = projection.left + (crop?.left ?? 0) * width;
  const right: number = projection.left + (crop?.right ?? 1) * width;
  const top: number = projection.top - (crop?.top ?? 0) * rise;
  const bottom: number = projection.top - (crop?.bottom ?? 1) * rise;
  const halfX: number = Math.max(Math.abs(left), Math.abs(right));
  const halfY: number = Math.max(Math.abs(top), Math.abs(bottom));
  return {
    camera,
    fovY: (AutoMovieGeometryMath.atan2(halfY / near, 1) * 360) / Math.PI,
    aspect: halfX / halfY,
    near,
    far,
    crop: {
      left: (left + halfX) / (2 * halfX),
      top: (halfY - top) / (2 * halfY),
      right: (right + halfX) / (2 * halfX),
      bottom: (halfY - bottom) / (2 * halfY),
    },
    height,
  };
}
