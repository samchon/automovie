import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoMeasurement,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "../contracts";

import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { measurePhotoSubject } from "./measurePhotoSubject";
import { readPhotoMarks } from "./readPhotoMarks";

/** Measure a subject from marks or views, with the findings of both. */
export function measurePhotoMarks<Field extends string>(
  subject: IAutoMovieRecoveryPhotoSubject<Field>,
  views: readonly (IPhotoMarks | IAutoMovieRecoveryPhotoView)[],
  known: Readonly<Partial<Record<Field, number>>> | undefined,
  locate: (field: string) => string,
): IAutoMovieResult<IAutoMovieRecoveryPhotoMeasurement<Field>, IAutoMovieRecoveryError.IAdmission> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const result: ReturnType<typeof measurePhotoSubject<Field>> = measurePhotoSubject(
    subject,
    views.map((view: IPhotoMarks | IAutoMovieRecoveryPhotoView, i: number) =>
      readPhotoMarks(view, i, errors),
    ),
    known,
    locate,
  );
  if (errors.length === 0) return result;
  if (!result.success) errors.push(...result.errors);
  return { success: false, errors, value: result.value };
}
