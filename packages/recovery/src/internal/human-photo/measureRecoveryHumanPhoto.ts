import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoFieldEstimate,
  IAutoMovieRecoveryHumanPhotoInput,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieRecoveryHumanPhotoRatio,
  IAutoMovieRecoveryHumanPhotoReading,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRecoveryHumanPhotoPreparedView } from "./IRecoveryHumanPhotoPreparedView";
import type { IRecoveryHumanPhotoValue } from "./IRecoveryHumanPhotoValue";
import { RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS } from "./RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS";
import { RECOVERY_HUMAN_PHOTO_FIELDS } from "./RECOVERY_HUMAN_PHOTO_FIELDS";
import { centerRecoveryHumanPhotoReadings } from "./centerRecoveryHumanPhotoReadings";
import { combineRecoveryHumanPhotoSource } from "./combineRecoveryHumanPhotoSource";
import { isRecoveryHumanPhotoRepresentable } from "./isRecoveryHumanPhotoRepresentable";
import { meanRecoveryHumanPhotoReadings } from "./meanRecoveryHumanPhotoReadings";
import { prepareRecoveryHumanPhotoView } from "./prepareRecoveryHumanPhotoView";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";
import { refuseRecoveryHumanPhotoOverflow } from "./refuseRecoveryHumanPhotoOverflow";

/**
 * Reads editable body measures from photos, each photo at its own scale.
 *
 * A photo with a reference takes the reference's millimetres per pixel and
 * measures the stature from its vertex and floor. The stature is the caller's,
 * else the mean of those measurements. A photo without a reference takes the
 * stature over its own vertex-to-floor span, so it cannot measure the stature
 * it is scaled by. A photo with neither gives each measure as a ratio to its
 * own span. A measure takes its scaled readings when any exist, else its
 * ratios.
 *
 * Refusals come in stages, each run only when the previous one found none:
 * the supplied stature and every photo's admission and pixel lengths; then
 * stature readings that overflow; then stature scales, readings and ratios
 * that overflow or underflow, in photo and mark order.
 */
export function measureRecoveryHumanPhoto(
  input: IAutoMovieRecoveryHumanPhotoInput,
): IAutoMovieResult<
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieRecoveryError.IAdmission,
  null
> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  if (
    input.stature !== undefined &&
    (!Number.isFinite(input.stature) || input.stature <= 0)
  )
    errors.push(refuseRecoveryHumanPhoto(
      "$input.stature", input.stature,
      "a finite positive stature in millimetres",
      "Enter the person's height or omit it.",
    ));
  const photos: IRecoveryHumanPhotoPreparedView[] = [];
  for (const [index, view] of input.views.entries()) {
    const prepared: IAutoMovieResult<
      IRecoveryHumanPhotoPreparedView,
      IAutoMovieRecoveryError.IAdmission,
      null
    > = prepareRecoveryHumanPhotoView(view, "$input.views[" + index + "]");
    if (prepared.success) photos.push(prepared.value);
    else errors.push(...prepared.errors);
  }
  if (errors.length !== 0) return { success: false, value: null, errors };

  const statures: IRecoveryHumanPhotoValue[] = [];
  for (const [view, photo] of photos.entries()) {
    if (photo.reference === null || photo.span === null) continue;
    const value: number = photo.span.pixels * photo.reference;
    if (isRecoveryHumanPhotoRepresentable(value))
      statures.push({ view, value, source: photo.span.source });
    else errors.push(refuseRecoveryHumanPhotoOverflow(photo.span.path, value));
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  const stature: number | null =
    input.stature ??
    (statures.length === 0 ? null : meanRecoveryHumanPhotoReadings(statures));

  const values: Map<AutoMovieRecoveryHumanPhotoField, IRecoveryHumanPhotoValue[]> =
    new Map();
  const ratios: Map<
    AutoMovieRecoveryHumanPhotoField,
    IAutoMovieRecoveryHumanPhotoRatio[]
  > = new Map();
  const unscaled: Set<AutoMovieRecoveryHumanPhotoField> = new Set();
  for (const [view, photo] of photos.entries()) {
    let scale: number | null = photo.reference;
    if (scale === null && stature !== null && photo.span !== null) {
      scale = stature / photo.span.pixels;
      if (!isRecoveryHumanPhotoRepresentable(scale)) {
        errors.push(refuseRecoveryHumanPhotoOverflow(photo.span.path, scale));
        continue;
      }
    }
    for (const mark of photo.marks) {
      if (mark.field === "stature") {
        if (scale === null) unscaled.add(mark.field);
      } else if (scale !== null) {
        const value: number = mark.pixels * scale;
        if (!isRecoveryHumanPhotoRepresentable(value)) {
          errors.push(refuseRecoveryHumanPhotoOverflow(mark.path, value));
          continue;
        }
        const reading: IRecoveryHumanPhotoValue = {
          view,
          value,
          source: mark.source,
        };
        const known: IRecoveryHumanPhotoValue[] | undefined = values.get(mark.field);
        if (known === undefined) values.set(mark.field, [reading]);
        else known.push(reading);
      } else if (photo.span !== null) {
        const ratio: number = mark.pixels / photo.span.pixels;
        if (!isRecoveryHumanPhotoRepresentable(ratio)) {
          errors.push(refuseRecoveryHumanPhotoOverflow(mark.path, ratio));
          continue;
        }
        const entry: IAutoMovieRecoveryHumanPhotoRatio = {
          view,
          ratio,
          source: combineRecoveryHumanPhotoSource(mark.source, photo.span.source),
        };
        const known: IAutoMovieRecoveryHumanPhotoRatio[] | undefined =
          ratios.get(mark.field);
        if (known === undefined) ratios.set(mark.field, [entry]);
        else known.push(entry);
      } else unscaled.add(mark.field);
    }
  }
  if (errors.length !== 0) return { success: false, value: null, errors };

  const anatomy: IAutoMovieHumanBodyAnatomy = {};
  const fields: IAutoMovieRecoveryHumanPhotoFieldEstimate[] =
    RECOVERY_HUMAN_PHOTO_FIELDS.map(
      (
        field: AutoMovieRecoveryHumanPhotoField,
      ): IAutoMovieRecoveryHumanPhotoFieldEstimate => {
        if (field === "stature" && stature !== null) {
          anatomy.stature = stature;
          const readings: IAutoMovieRecoveryHumanPhotoReading[] =
            centerRecoveryHumanPhotoReadings(statures, stature);
          return input.stature === undefined
            ? { type: "measured", field, value: stature, readings }
            : { type: "supplied", field, value: stature, readings };
        }
        if (field !== "stature") {
          const known: IRecoveryHumanPhotoValue[] | undefined = values.get(field);
          if (known !== undefined) {
            const value: number = meanRecoveryHumanPhotoReadings(known);
            anatomy[field] = value;
            return {
              type: "measured",
              field,
              value,
              readings: centerRecoveryHumanPhotoReadings(known, value),
            };
          }
          const relative: IAutoMovieRecoveryHumanPhotoRatio[] | undefined =
            ratios.get(field);
          if (relative !== undefined)
            return { type: "relative", field, ratios: relative };
        }
        return {
          type: "unresolved",
          field,
          reason: unscaled.has(field) ? "unscaled" : "unobserved",
        };
      },
    );
  return {
    success: true,
    value: {
      anatomy,
      fields,
      defaulted: RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS.filter(
        (field: keyof IAutoMovieHumanBodyAnatomy): boolean =>
          anatomy[field] === undefined,
      ),
    },
  };
}
