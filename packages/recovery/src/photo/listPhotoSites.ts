import type { IAutoMovieRecoveryPhotoSubject } from "../internal/contracts";

import { listPhotoMarks } from "../internal/photo-measure/listPhotoMarks";
import type { Orientation } from "./Orientation";

/**
 * List what an editor can offer for a photo: the subject's landmarks and the
 * widths that this camera direction shows. An oblique camera shows whole
 * sections instead of single measures.
 */
export function listPhotoSites(
  subject: IAutoMovieRecoveryPhotoSubject,
  type: Orientation,
): { levels: string[]; widths: string[] } {
  return listPhotoMarks(subject, type);
}
