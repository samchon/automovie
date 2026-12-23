import type {
  AutoMovieRecoveryPhotoSource,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoEstimate,
  IAutoMovieRecoveryPhotoMeasurement,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";
import type { IPhotoFamily } from "./IPhotoFamily";
import type { IPhotoPreparedView } from "./IPhotoPreparedView";
import type { IPhotoRow } from "./IPhotoRow";
import type { IPhotoSolution } from "./IPhotoSolution";
import { isPhotoLength } from "./isPhotoLength";
import { findPhotoLink } from "./findPhotoLink";
import { preparePhotoFamilies } from "./preparePhotoFamilies";
import { preparePhotoView } from "./preparePhotoView";
import { refusePhotoOverflow } from "./refusePhotoOverflow";
import { scalePhotoViews } from "./scalePhotoViews";

/**
 * Read a subject's measures from marked photos, each photo at its own scale.
 *
 * A measure takes its scaled readings when any exist, else its ratios to the
 * first scale measure of each photo that has no scale.
 *
 * Refusals come in stages, each run only when the previous one found none: the
 * subject, the known lengths and every photo, then lengths, scales, readings
 * and ratios that overflow or underflow.
 *
 * @param known Lengths known beforehand, millimetres.
 * @param locate Input path of a known length.
 */
export function measurePhotoSubject<Field extends string>(
  subject: IAutoMovieRecoveryPhotoSubject<Field>,
  views: readonly IAutoMovieRecoveryPhotoView[],
  known: Readonly<Partial<Record<Field, number>>> | undefined,
  locate: (field: string) => string,
): IAutoMovieResult<IAutoMovieRecoveryPhotoMeasurement<Field>, IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const families: IPhotoFamily[] = preparePhotoFamilies(subject, errors);
  if (errors.length > 0) return { success: false, value: null, errors };
  const fields: Field[] = families.flatMap((family: IPhotoFamily): Field[] => family.fields as Field[]);
  const lengths: Record<string, number> = {};
  for (const [field, value] of Object.entries(known ?? {}) as [string, number | undefined][]) {
    if (value === undefined) continue;
    if (!fields.includes(field as Field))
      errors.push(refuseRecoveryHumanPhoto(locate(field), value, "a measure of the subject", "Correct the name or declare the measure."));
    else if (value <= 0)
      errors.push(refuseRecoveryHumanPhoto(locate(field), value, "a finite positive length in millimetres", "Enter the length or omit it."));
    lengths[field] = value;
  }
  const photos: IPhotoPreparedView[] = [];
  for (const [index, view] of views.entries()) {
    const photo: IPhotoPreparedView | null = preparePhotoView(view, subject, families, `$input.views[${index}]`, errors);
    if (photo !== null) photos.push(photo);
  }
  if (errors.length > 0) return { success: false, value: null, errors };

  const { scales, links, order, solve } = scalePhotoViews(photos, subject, lengths, errors);
  const ratios: Map<string, IAutoMovieRecoveryPhotoEstimate.IRatio<Field>[]> = new Map();
  const unscaled: Set<string> = new Set();
  for (const [view, { rows }] of photos.entries()) {
    if (scales[view] !== null) continue;
    const link: IPhotoRow | null = findPhotoLink(rows, order);
    for (const row of rows) {
      if (row.limit !== null) continue;
      for (const [k, field] of row.family.fields.entries()) {
        if (field === undefined || row.coefficients[k] === 0) continue;
        if (link === null || row === link || row.axis === null) {
          unscaled.add(field);
          continue;
        }
        const ratio: number = (row.pixels / link.pixels) * (link.coefficients[link.axis!]! / row.coefficients[k]!);
        if (!isPhotoLength(ratio)) {
          errors.push(refusePhotoOverflow(row.path, ratio));
          continue;
        }
        const source: AutoMovieRecoveryPhotoSource =
          row.source === "corrected" || link.source === "corrected" ? "corrected" : "detected";
        ratios.set(field, [
          ...(ratios.get(field) ?? []),
          { view, to: link.family.fields[link.axis!] as Field, ratio, source },
        ]);
      }
    }
  }

  const values: Partial<Record<Field, number>> = {};
  const estimates: IAutoMovieRecoveryPhotoEstimate<Field>[] = fields.map((field: Field): IAutoMovieRecoveryPhotoEstimate<Field> => {
    const link = links.get(field);
    const found: ReturnType<typeof solve> = link?.solution ?? solve(field, field);
    const solution: IPhotoSolution | null = found === null || typeof found === "string" ? null : found;
    if (link?.supplied) {
      values[field] = link.value;
      return { type: "supplied", field, value: link.value, readings: solution === null ? [] : centre(solution.readings, link.value) };
    }
    if (solution !== null) {
      values[field] = solution.value;
      return {
        type: "measured", field, value: solution.value, amplification: solution.amplification,
        readings: centre(solution.readings, solution.value),
      };
    }
    const relative: IAutoMovieRecoveryPhotoEstimate.IRatio<Field>[] | undefined = ratios.get(field);
    if (relative !== undefined) return { type: "relative", field, ratios: relative };
    return {
      type: "unresolved", field,
      reason: typeof found === "string" ? found : unscaled.has(field) ? "unscaled" : "unobserved",
    };
  });
  return errors.length > 0
    ? { success: false, value: null, errors }
    : { success: true, value: { values, fields: estimates } };
}

function centre(
  readings: IPhotoSolution["readings"],
  value: number,
): IAutoMovieRecoveryPhotoEstimate.IReading[] {
  return readings.map((reading: IPhotoSolution["readings"][number]): IAutoMovieRecoveryPhotoEstimate.IReading => ({
    ...reading, residual: reading.value - value,
  }));
}
