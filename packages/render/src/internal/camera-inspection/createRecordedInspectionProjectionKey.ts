import type {
  IAutoMovieInspectionCamera,
  IAutoMovieResult,
} from "@automovie/interface";

import { createInspectionProjectionKey } from "./createInspectionProjectionKey";
import { decodeRecordedInspectionCamera } from "./decodeRecordedInspectionCamera";

/**
 * Key the projection identity in a stored camera.
 *
 * Return null if the text or its projection identity is missing or unreadable.
 */
export function createRecordedInspectionProjectionKey(camera: string | null): string | null {
  if (camera === null) return null;
  const decoded: IAutoMovieResult<IAutoMovieInspectionCamera> =
    decodeRecordedInspectionCamera(camera);
  return decoded.success
    ? createInspectionProjectionKey(decoded.value.projectionIdentity)
    : null;
}
