import type { IAutoMovieRecoveryPhotoView } from "@automovie/interface";

import { HUMAN_PHOTO_SUBJECT } from "../../photo/HUMAN_PHOTO_SUBJECT";
import { findPhotoRotation } from "../photo-measure/findPhotoRotation";
import { PHOTO_ROTATION_ERROR } from "../photo-measure/PHOTO_ROTATION_ERROR";

/** Whether a camera looks at the side of the head that carries the face, which points along X. */
export function seesPhotoFace(type: IAutoMovieRecoveryPhotoView["type"] | undefined): boolean {
  const rotation: readonly number[] | null = type === undefined ? null : findPhotoRotation(type, HUMAN_PHOTO_SUBJECT);
  return rotation !== null && rotation[6]! < -PHOTO_ROTATION_ERROR;
}
