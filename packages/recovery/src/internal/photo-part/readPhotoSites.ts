import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import type { IFaceSiteTable } from "../photo-runtime/face-fit/IFaceSiteTable";

/** Place every name whose points the detector saw. Several points are averaged. */
export function readPhotoSites(
  sites: IFaceSiteTable,
  points: readonly IPhotoFacePoint[],
): ReadonlyMap<string, IPhotoFacePoint> {
  const places: Map<string, IPhotoFacePoint> = new Map();
  for (const [name, indices] of Object.entries(sites)) {
    let x: number = 0;
    let y: number = 0;
    for (const index of indices) {
      const point: IPhotoFacePoint | undefined = points[index];
      x += (point?.x ?? NaN) / indices.length;
      y += (point?.y ?? NaN) / indices.length;
    }
    if (indices.length > 0 && Number.isFinite(x) && Number.isFinite(y))
      places.set(name, { x, y });
  }
  return places;
}
