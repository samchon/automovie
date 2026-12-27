import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import type { IFaceSiteTable } from "../photo-runtime/face-fit/IFaceSiteTable";

/** Place every name whose points the detector saw. Several points are averaged. */
export function readPhotoSites(
  sites: IFaceSiteTable,
  points: readonly IPhotoFacePoint[],
): ReadonlyMap<string, IPhotoFacePoint> {
  const places: Map<string, IPhotoFacePoint> = new Map();
  site: for (const [name, indices] of Object.entries(sites)) {
    let x: number = 0;
    let y: number = 0;
    for (const index of indices) {
      const point: IPhotoFacePoint | undefined = points[index];
      if (!point) continue site;
      x += point.x / indices.length;
      y += point.y / indices.length;
      // Detect overflow of the running mean before adding the next term.
      if (
        AutoMovieGeometryMath.overflowsBinary64(x) ||
        AutoMovieGeometryMath.overflowsBinary64(y)
      )
        continue site;
    }
    if (indices.length > 0) places.set(name, { x, y });
  }
  return places;
}
