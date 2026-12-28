import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoMeasurement,
  IAutoMovieRecoveryPhotoView,
} from "../contracts";

import { HUMAN_PHOTO_SUBJECT } from "../../photo/HUMAN_PHOTO_SUBJECT";
import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { measurePhotoMarks } from "../photo-measure/measurePhotoMarks";
import { readPhotoKnown } from "../photo-measure/readPhotoKnown";
import { RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS } from "./RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS";

/** Read a person's measures and name the body fields that stay with the Human resolver. */
export function measureRecoveryHumanPhoto(
  views: readonly (IPhotoMarks | IAutoMovieRecoveryPhotoView)[],
  stature: number | undefined,
): IAutoMovieResult<IAutoMovieRecoveryHumanPhotoMeasurement, IAutoMovieRecoveryError.IAdmission> {
  const result: IAutoMovieResult<
    IAutoMovieRecoveryPhotoMeasurement<AutoMovieRecoveryHumanPhotoField>,
    IAutoMovieRecoveryError.IAdmission
  > = measurePhotoMarks(
    HUMAN_PHOTO_SUBJECT,
    views,
    readPhotoKnown(HUMAN_PHOTO_SUBJECT, stature),
    () => "$input.stature",
  );
  const anatomy: IAutoMovieHumanBodyAnatomy = result.value.values;
  return {
    ...result,
    value: {
      anatomy,
      fields: result.value.fields,
      defaulted: RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS.filter(
        (field: keyof IAutoMovieHumanBodyAnatomy): boolean => anatomy[field] === undefined,
      ),
    },
  };
}
