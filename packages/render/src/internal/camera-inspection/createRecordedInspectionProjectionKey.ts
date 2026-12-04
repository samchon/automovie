import type { IAutoMovieInspectionCamera, IAutoMovieResult } from "@automovie/interface";
import { decodeRecordedInspectionCamera } from "./decodeRecordedInspectionCamera";
import { createInspectionProjectionKey } from "./createInspectionProjectionKey";

/**
 * Calculate the equality key of a capture row's recorded camera: its text
 * read by `decodeRecorded`, then keyed by `projectionKey` of its projection
 * identity.
 *
 * @param camera A drawn cell's recorded `camera`, or null when the row
 *   records none.
 * @returns The canonical key, or null when the row records no camera, its
 *   text is not a camera, or the camera predates its projection identity.
 */
export function createRecordedInspectionProjectionKey(camera: string | null): string | null {
  if (camera === null) return null;
  const decoded: IAutoMovieResult<IAutoMovieInspectionCamera> =
    decodeRecordedInspectionCamera(camera);
  return decoded.success
    ? createInspectionProjectionKey(
        decoded.value.projectionIdentity,
      )
    : null;
}
