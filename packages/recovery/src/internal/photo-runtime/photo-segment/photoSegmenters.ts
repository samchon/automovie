import type { IPhotoModelSet } from "../../../photo/runtime/structures/IPhotoModelSet";
import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";
import { PHOTO_MODEL_SET } from "../photo-model/PHOTO_MODEL_SET";

/** The segmenters a set states, or the packaged ones when it does not speak of any. */
export function photoSegmenters(set: IPhotoModelSet): IPhotoSegmenterSpec[] {
  return set.segmenters ?? PHOTO_MODEL_SET.segmenters ?? [];
}
