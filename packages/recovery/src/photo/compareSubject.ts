import type { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "../internal/contracts";

import { comparePhotoMarks } from "../internal/photo-measure/comparePhotoMarks";
import type { IPhotoComparison } from "./IPhotoComparison";
import type { IPhotoMarks } from "./IPhotoMarks";

/**
 * Project an edited model of any subject into its marked photos.
 *
 * Give either its measures in millimetres or its upright surface in metres with
 * Y up. A surface is cut at each marked row, and its extent across the photo is
 * exact for every direction of a level camera. Measures combine by the
 * section's outline where the camera is oblique.
 *
 * What cannot be compared is left out and named. Null for a broken surface.
 *
 * @param known Observed lengths by measure, millimetres. They keep the scale
 *   fixed while the model changes. Without a scale only proportions are
 *   compared.
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function compareSubject(
  subject: IAutoMovieRecoveryPhotoSubject,
  views: readonly (IPhotoMarks | IAutoMovieRecoveryPhotoView)[],
  model:
    | { readonly measures: Readonly<Partial<Record<string, number>>> }
    | { readonly mesh: AutoMovieGeometryMeshExtract.IUpright | Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
      Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">> },
  known: Readonly<Record<string, number>> = {},
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, IPhotoComparison[] | null> {
  return comparePhotoMarks(
    subject,
    views,
    model,
    known,
    (field: string): string => `$input.known.${field}`,
  );
}
