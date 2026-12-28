import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoMeasurement,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "../internal/contracts";

import { measurePhotoMarks } from "../internal/photo-measure/measurePhotoMarks";
import type { IPhotoMarks } from "./IPhotoMarks";

/**
 * Read the measures of any subject from marked photos of any direction.
 *
 * A photo's scale is its reference's. Another photo takes it from a known
 * length it shows, or from a scale measure read on the photos before. Oblique
 * photos of one section or landmark pair are solved together. A dimension they
 * do not separate stays `undetermined`. A mark, length or declaration that
 * cannot be used is left out and named, and the rest is measured.
 *
 * @param subject The landmarks, sections and measures of the subject.
 * @param views Marked photos.
 * @param known Lengths known beforehand by measure, millimetres.
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function measureSubject<Field extends string>(
  subject: IAutoMovieRecoveryPhotoSubject<Field>,
  views: readonly (IPhotoMarks | IAutoMovieRecoveryPhotoView)[],
  known?: Readonly<Partial<Record<Field, number>>>,
): IAutoMovieResult<IAutoMovieRecoveryPhotoMeasurement<Field>, IAutoMovieRecoveryError.IAdmission> {
  return measurePhotoMarks(
    subject,
    views,
    known,
    (field: string): string => `$input.known.${field}`,
  );
}
