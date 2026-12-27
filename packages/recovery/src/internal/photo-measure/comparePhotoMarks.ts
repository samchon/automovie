import type { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "../contracts";

import type { IPhotoComparison } from "../../photo/IPhotoComparison";
import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { comparePhotoSubject } from "./comparePhotoSubject";
import { comparePhotoSurface } from "./comparePhotoSurface";
import { readPhotoMarks } from "./readPhotoMarks";

/** Compare marks or views with measures or a surface, with the findings of both. */
export function comparePhotoMarks(
  subject: IAutoMovieRecoveryPhotoSubject,
  views: readonly (IPhotoMarks | IAutoMovieRecoveryPhotoView)[],
  model:
    | { readonly measures: Readonly<Partial<Record<string, unknown>>> }
    | { readonly mesh: AutoMovieGeometryMeshExtract.IUpright | Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
      Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">> },
  known: Readonly<Record<string, number>>,
  locate: (field: string) => string,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, IPhotoComparison[] | null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const read: IAutoMovieRecoveryPhotoView[] = views.map(
    (
      view: IPhotoMarks | IAutoMovieRecoveryPhotoView,
      i: number,
    ): IAutoMovieRecoveryPhotoView =>
      readPhotoMarks(view, i, errors),
  );
  const result: ReturnType<typeof comparePhotoSurface> = "mesh" in model
    ? comparePhotoSurface(subject, read, model.mesh, known, locate)
    : comparePhotoSubject(subject, read, model.measures, known, locate);
  if (errors.length === 0) return result;
  if (!result.success) errors.push(...result.errors);
  return { success: false, errors, value: result.value };
}
