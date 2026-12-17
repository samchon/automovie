import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoView,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRecoveryHumanPhotoMark } from "./IRecoveryHumanPhotoMark";
import type { IRecoveryHumanPhotoPreparedView } from "./IRecoveryHumanPhotoPreparedView";
import { admitRecoveryHumanPhotoView } from "./admitRecoveryHumanPhotoView";
import { isRecoveryHumanPhotoRepresentable } from "./isRecoveryHumanPhotoRepresentable";
import { markRecoveryHumanPhotoView } from "./markRecoveryHumanPhotoView";
import { refuseRecoveryHumanPhotoOverflow } from "./refuseRecoveryHumanPhotoOverflow";

/**
 * Admits one photo, then reads its marks in pixels and its reference scale.
 * After admission, it refuses a reference scale that overflows or underflows,
 * then each pixel length that overflows, in mark order.
 */
export function prepareRecoveryHumanPhotoView(
  view: IAutoMovieRecoveryHumanPhotoView,
  path: string,
): IAutoMovieResult<
  IRecoveryHumanPhotoPreparedView,
  IAutoMovieRecoveryError.IAdmission,
  null
> {
  const errors: IAutoMovieRecoveryError.IAdmission[] =
    admitRecoveryHumanPhotoView(view, path);
  if (errors.length !== 0) return { success: false, value: null, errors };

  const reference: number | null =
    view.reference === undefined
      ? null
      : view.reference.length / view.reference.pixels;
  if (reference !== null && !isRecoveryHumanPhotoRepresentable(reference))
    errors.push(refuseRecoveryHumanPhotoOverflow(path + ".reference", reference));
  const marks: IRecoveryHumanPhotoMark[] = markRecoveryHumanPhotoView(
    view,
    path,
  );
  for (const mark of marks)
    if (!isRecoveryHumanPhotoRepresentable(mark.pixels))
      errors.push(refuseRecoveryHumanPhotoOverflow(mark.path, mark.pixels));
  if (errors.length !== 0) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      marks,
      span:
        marks.find(
          (mark: IRecoveryHumanPhotoMark): boolean => mark.field === "stature",
        ) ?? null,
      reference,
    },
  };
}
