import type { IPhotoFacePoseModel } from "./IPhotoFacePoseModel";
import { PHOTO_FACE_POSE_BASIS } from "./PHOTO_FACE_POSE_BASIS";
import { preparePhotoFacePoseModel } from "./preparePhotoFacePoseModel";

/** MediaPipe's Procrustes basis, prepared once for every portrait. */
export const PHOTO_FACE_POSE_MODEL: IPhotoFacePoseModel = preparePhotoFacePoseModel(
  PHOTO_FACE_POSE_BASIS,
);
