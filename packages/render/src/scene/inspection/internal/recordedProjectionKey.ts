import type {
  IAutoMovieInspectionCamera,
  IAutoMovieResult,
} from "@automovie/interface";

import { decodeRecordedCamera } from "./decodeRecordedCamera";
import { projectedRasterKey } from "./projectedRasterKey";

/*
 * The exact projection key of a capture row's recorded camera, or null when the
 * row records no camera, its text is not a camera, or the camera predates its
 * projection identity. The camera is read by its own decoder
 * (`decodeRecordedCamera`) and keyed by the projection key of its identity
 * (`projectedRasterKey`).
 * Parameter camera: A drawn cell's recorded `camera`, or null.
 * Returns: The canonical key, or null.
 */
export function recordedProjectionKey(camera: string | null): string | null {
  if (camera === null) return null;
  const decoded: IAutoMovieResult<IAutoMovieInspectionCamera> =
    decodeRecordedCamera(camera);
  return decoded.success
    ? projectedRasterKey(decoded.value.projectionIdentity)
    : null;
}
