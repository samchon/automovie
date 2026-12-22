import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoView,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoComparison } from "../../photo/IPhotoComparison";
import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import type { Span } from "../../photo/Span";
import type { IRecoveryHumanPhotoPreparedView } from "./IRecoveryHumanPhotoPreparedView";
import { isRecoveryHumanPhotoRepresentable } from "./isRecoveryHumanPhotoRepresentable";
import { photoView } from "./photoView";
import { prepareRecoveryHumanPhotoView } from "./prepareRecoveryHumanPhotoView";
import { readPhotoStatures } from "./readPhotoStatures";
import { refuseRecoveryHumanPhotoOverflow } from "./refuseRecoveryHumanPhotoOverflow";

export function comparePhotoMarks(
  views: readonly IPhotoMarks[],
  measures: Pick<IAutoMovieHumanBodyAnatomy, AutoMovieRecoveryHumanPhotoField>,
  observedStature?: number,
  section?: (
    height: number,
    view: IPhotoMarks["type"],
    span: Span,
  ) => number | undefined,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const rows: IPhotoComparison[] = [];
  if (
    observedStature !== undefined &&
    !isRecoveryHumanPhotoRepresentable(observedStature)
  )
    errors.push(refuseRecoveryHumanPhotoOverflow("$input.observedStature", observedStature));
  const photos: (IRecoveryHumanPhotoPreparedView & {
    input: IAutoMovieRecoveryHumanPhotoView;
    bounds: Map<AutoMovieRecoveryHumanPhotoField, number>;
  })[] = [];
  for (const [view, marks] of views.entries()) {
    const path: string = `$input.views[${view}]`;
    const bounds: Map<AutoMovieRecoveryHumanPhotoField, number> = new Map();
    const input: IAutoMovieRecoveryHumanPhotoView = photoView(
      marks,
      view,
      errors,
      bounds,
    );
    const prepared = prepareRecoveryHumanPhotoView(input, path);
    if (!prepared.success) {
      errors.push(...prepared.errors);
      continue;
    }
    photos.push({ ...prepared.value, input, bounds });
  }
  if (errors.length) return { success: false, errors, value: null };
  const { stature } = readPhotoStatures(photos, observedStature, errors);
  if (errors.length) return { success: false, errors, value: null };
  for (const [view, photo] of photos.entries()) {
    const { span, input, bounds } = photo;
    const length: number | undefined = input.reference?.length ??
      stature ??
      measures.stature;
    const pixels: number | undefined = input.reference?.pixels ?? span?.pixels;
    if (length === undefined || pixels === undefined) continue;
    if (!isRecoveryHumanPhotoRepresentable(length)) {
      if (observedStature === undefined)
        errors.push(refuseRecoveryHumanPhotoOverflow("$input.measures.stature", length));
      continue;
    }
    const scale: IPhotoComparison["scale"] = input.reference !== undefined
      ? "reference"
      : stature === null
        ? "relative"
        : "stature";
    const statureSource: IPhotoComparison["statureSource"] =
      observedStature === undefined ? "measured" : "provided";
    // Reuse the same millimetres-per-pixel factor as the measurement
    // reader. Forming each ratio separately can perturb integral rows.
    const mmPerPixel: number = photo.reference ?? length / pixels;
    if (!isRecoveryHumanPhotoRepresentable(mmPerPixel)) {
      errors.push(
        refuseRecoveryHumanPhotoOverflow(`$input.views[${view}]`, mmPerPixel),
      );
      continue;
    }
    for (const mark of photo.marks) {
      // A span cannot measure the scale that it establishes.
      if (mark === span && !input.reference) continue;
      let value: number | undefined = measures[mark.field];
      if (
        section &&
        input.floor &&
        input.widths.some((width) => width.field === mark.field)
      ) {
        const row = views[view]!.marks.spans[mark.field as Span]!.y!;
        const height: number = (input.floor.y - row) * mmPerPixel;
        // Detects arithmetic overflow in the scaled landmark height.
        if (Math.abs(height) === Infinity) {
          errors.push(refuseRecoveryHumanPhotoOverflow(mark.path, height));
          continue;
        }
        value = section(height, input.type, mark.field as Span);
      }
      if (value === undefined) continue;
      const ratio: number = value / length;
      const projected: number = value / mmPerPixel;
      if (!isRecoveryHumanPhotoRepresentable(projected)) {
        errors.push(
          refuseRecoveryHumanPhotoOverflow(
            `$input.measures.${mark.field}`,
            projected,
          ),
        );
        continue;
      }
      const upperBound: number | null = bounds.get(mark.field) ?? null;
      const residual: number = upperBound === null
        ? projected - mark.pixels
        : Math.max(0, projected - upperBound);
      // Only the natural waist has a matching anatomical height in the
      // photo contract. A chest or hip caliper is not a height landmark.
      let rowResidual: number | null = null;
      if ((mark.field === "waistBreadth" || mark.field === "waistDepth") &&
        measures.waistHeight !== undefined && input.floor !== undefined) {
        const row: number = views[view]!.marks.spans[mark.field]!.y!;
        const height: number = measures.waistHeight / mmPerPixel;
        rowResidual = (input.floor.y - row) - height;
        // Detects arithmetic overflow in the waist row residual.
        if (
          !isRecoveryHumanPhotoRepresentable(height) ||
          Math.abs(rowResidual) === Infinity
        ) {
          errors.push(
            refuseRecoveryHumanPhotoOverflow(
              "$input.measures.waistHeight",
              height,
            ),
          );
          continue;
        }
      }
      // |a - r b| divided by the L1 norm of the endpoint coefficients is
      // the least uniform endpoint shift. Independent spans have coefficients
      // (1, -1, -r, r). With a common floor they become (1-r, -1, r).
      const common: boolean = !input.reference &&
        input.heights.some((height) => height.field === mark.field);
      const minimumShift: number = Math.abs(residual) /
        (common ? Math.max(1, ratio) : 1 + ratio) /
        2;
      if (residual !== 0 && minimumShift === 0) {
        errors.push(refuseRecoveryHumanPhotoOverflow(mark.path, minimumShift));
        continue;
      }
      rows.push({
        view,
        field: mark.field,
        scale,
        observed: mark.pixels,
        projected,
        ...(scale === "stature" ? { statureSource } : {}),
        upperBound,
        residual,
        rowResidual,
        minimumShift,
      });
    }
  }
  return errors.length
    ? { success: false, errors, value: null }
    : { success: true, value: rows };
}
