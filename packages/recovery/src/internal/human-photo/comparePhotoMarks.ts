import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoView,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoComparison } from "../../photo/IPhotoComparison";
import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { isRecoveryHumanPhotoRepresentable } from "./isRecoveryHumanPhotoRepresentable";
import { photoView } from "./photoView";
import { prepareRecoveryHumanPhotoView } from "./prepareRecoveryHumanPhotoView";
import { refuseRecoveryHumanPhotoOverflow } from "./refuseRecoveryHumanPhotoOverflow";

export function comparePhotoMarks(
  views: readonly IPhotoMarks[],
  measures: Pick<IAutoMovieHumanBodyAnatomy, AutoMovieRecoveryHumanPhotoField>,
  observedStature?: number,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const rows: IPhotoComparison[] = [];
  if (observedStature !== undefined && !isRecoveryHumanPhotoRepresentable(observedStature))
    errors.push(refuseRecoveryHumanPhotoOverflow("$input.observedStature", observedStature));
  for (const [view, marks] of views.entries()) {
    const path: string = `$input.views[${view}]`;
    const bounds: Map<AutoMovieRecoveryHumanPhotoField, number> = new Map();
    const input: IAutoMovieRecoveryHumanPhotoView = photoView(marks, view, errors, bounds);
    const prepared = prepareRecoveryHumanPhotoView(input, path);
    if (!prepared.success) {
      errors.push(...prepared.errors);
      continue;
    }
    const { span } = prepared.value;
    const length: number | undefined = input.reference?.length ?? observedStature ?? measures.stature;
    const pixels: number | undefined = input.reference?.pixels ?? span?.pixels;
    if (length === undefined || pixels === undefined) continue;
    if (!isRecoveryHumanPhotoRepresentable(length)) {
      if (observedStature === undefined) errors.push(refuseRecoveryHumanPhotoOverflow("$input.measures.stature", length));
      continue;
    }
    const scale: IPhotoComparison["scale"] = input.reference !== undefined ? "reference"
      : observedStature === undefined ? "relative" : "stature";
    for (const mark of prepared.value.marks) {
      // A span cannot measure the scale that it establishes.
      if (mark === span && !input.reference) continue;
      const value: number | undefined = measures[mark.field];
      if (value === undefined) continue;
      const ratio: number = value / length;
      const projected: number = pixels * ratio;
      if (!isRecoveryHumanPhotoRepresentable(projected)) {
        errors.push(refuseRecoveryHumanPhotoOverflow(`$input.measures.${mark.field}`, projected));
        continue;
      }
      const upperBound: number | null = bounds.get(mark.field) ?? null;
      const residual: number = upperBound === null
        ? projected - mark.pixels : Math.max(0, projected - upperBound);
      // |a - r b| divided by the L1 norm of the endpoint coefficients is
      // the least uniform endpoint shift. Independent spans have coefficients
      // (1, -1, -r, r). With a common floor they become (1-r, -1, r).
      const common: boolean = !input.reference && input.heights.some((height) => height.field === mark.field);
      const minimumShift: number = Math.abs(residual) / (common ? Math.max(1, ratio) : 1 + ratio) / 2;
      if (residual !== 0 && minimumShift === 0) {
        errors.push(refuseRecoveryHumanPhotoOverflow(mark.path, minimumShift));
        continue;
      }
      rows.push({ view, field: mark.field, scale, observed: mark.pixels, projected, upperBound, residual, minimumShift });
    }
  }
  return errors.length ? { success: false, errors, value: null } : { success: true, value: rows };
}
