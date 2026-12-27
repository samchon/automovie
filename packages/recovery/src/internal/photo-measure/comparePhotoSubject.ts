import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "../contracts";

import type { IPhotoComparison } from "../../photo/IPhotoComparison";
import type { IPhotoPreparedSubject } from "./IPhotoPreparedSubject";
import type { IPhotoPreparedView } from "./IPhotoPreparedView";
import type { IPhotoRow } from "./IPhotoRow";
import type { IPhotoScale } from "./IPhotoScale";
import { PHOTO_ROTATION_ERROR } from "./PHOTO_ROTATION_ERROR";
import { findPhotoLink } from "./findPhotoLink";
import { isPhotoLength } from "./isPhotoLength";
import { preparePhotoFamilies } from "./preparePhotoFamilies";
import { preparePhotoView } from "./preparePhotoView";
import { refusePhotoOverflow } from "./refusePhotoOverflow";
import { scalePhotoViews } from "./scalePhotoViews";

/**
 * Project measures, or sections of a surface, into marked photos and compare
 * them with the marks. What cannot be compared is left out and named.
 *
 * @param measures Values of the model, millimetres.
 * @param known Observed lengths that fix the scale, millimetres.
 * @param locate Input path of a known length.
 * @param section Extent of the model's section at a height above its lowest
 *   point along a direction, millimetres. It replaces the measures of widths.
 */
export function comparePhotoSubject(
  declared: IAutoMovieRecoveryPhotoSubject,
  views: readonly IAutoMovieRecoveryPhotoView[],
  measures: Readonly<Partial<Record<string, unknown>>>,
  known: Readonly<Record<string, number>>,
  locate: (field: string) => string,
  section?: (
    height: number,
    direction: AutoMovieVector3Tuple,
    section: IAutoMovieRecoveryPhotoSubject.ISection,
  ) => number | undefined,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const { families, subject }: IPhotoPreparedSubject = preparePhotoFamilies(
    declared,
    errors,
  );
  const lengths: Record<string, number> = {};
  for (const [field, value] of Object.entries(known))
    if (isPhotoLength(value)) lengths[field] = value;
    else errors.push(refusePhotoOverflow(locate(field), value));
  const photos: IPhotoPreparedView[] = views.map(
    (view: IAutoMovieRecoveryPhotoView, index: number): IPhotoPreparedView =>
      preparePhotoView(
        view,
        subject,
        families,
        `$input.views[${index}]`,
        errors,
      ),
  );
  const { scales, links, order } = scalePhotoViews(
    photos,
    subject,
    lengths,
    errors,
  );

  function measure(field: string | undefined): number | undefined {
    const value: unknown = field === undefined ? undefined : measures[field];
    return typeof value === "number" ? value : undefined;
  }
  /** The model's own measure as a last resort, which compares proportions only. */
  function relate({ rows }: IPhotoPreparedView): IPhotoScale | null {
    const row: IPhotoRow | null = findPhotoLink(
      rows,
      order.filter((field: string): boolean => measure(field) !== undefined),
    );
    if (row === null) return null;
    const by: string = row.family.fields[row.axis!]!;
    const length: number = measure(by)! * row.coefficients[row.axis!]!;
    if (!isPhotoLength(length)) {
      errors.push(refusePhotoOverflow(`$input.measures.${by}`, length));
      return null;
    }
    return {
      mmPerPixel: length / row.pixels,
      by,
      length,
      pixels: row.pixels,
      ends: row.ends,
      corrected: false,
    };
  }

  const rows: IPhotoComparison[] = [];
  for (const [view, photo] of photos.entries()) {
    const scale: IPhotoScale | null = scales[view] ?? relate(photo);
    if (scale === null) continue;
    const { mmPerPixel, by, length } = scale;
    if (!isPhotoLength(mmPerPixel)) {
      errors.push(refusePhotoOverflow(`$input.views[${view}]`, mmPerPixel));
      continue;
    }
    const base: IAutoMovieRecoveryPhotoView.ILevel | undefined =
      subject.base === undefined ? undefined : photo.levels.get(subject.base);
    const level: boolean =
      1 + AutoMovieGeometrySolidVector.dot(photo.down, [...subject.up]) <=
        PHOTO_ROTATION_ERROR;
    for (const row of photo.rows) {
      // A span cannot measure the scale that it establishes.
      if (row.ends === scale.ends) continue;
      let across: number | undefined;
      if (
        section !== undefined &&
        row.family.section !== null &&
        row.y !== null &&
        base !== undefined &&
        level
      ) {
        const height: number = (base.y - row.y) * mmPerPixel;
        // Detects arithmetic overflow in the scaled height.
        if (Math.abs(height) === Infinity) {
          errors.push(refusePhotoOverflow(row.path, height));
          continue;
        }
        across = section(height, row.right, row.family.section);
      } else across = combine(row, measure);
      if (across === undefined) continue;
      const ratio: number = across / length;
      const projected: number = across / mmPerPixel;
      if (
        row.axis === null && row.family.section === null
          ? Math.abs(projected) === Infinity
          : !isPhotoLength(projected)
      ) {
        errors.push(
          refusePhotoOverflow(`$input.measures.${row.field}`, projected),
        );
        continue;
      }
      const residual: number = row.limit === null
        ? projected - row.pixels
        : Math.max(0, projected - row.limit);
      let rowResidual: number | null = null;
      const site: IAutoMovieRecoveryPhotoSubject.IDistance | undefined = row.family.section?.level === undefined
        ? undefined
        : subject.distances.find((
          { field, from, to }: IAutoMovieRecoveryPhotoSubject.IDistance,
        ): boolean =>
          to === row.family.section!.level && photo.levels.has(from) && measure(field) !== undefined);
      if (site !== undefined && row.y !== null) {
        const rise: number = -AutoMovieGeometrySolidVector.dot(photo.down, [
          ...site.direction,
        ]);
        // Only a distance that runs along the image's rows places the section by itself.
        if (1 - Math.abs(rise) <= PHOTO_ROTATION_ERROR) {
          const height: number = measure(site.field)! / mmPerPixel;
          rowResidual =
            (photo.levels.get(site.from)!.y -
            row.y) - height * Math.sign(rise);
          // Detects arithmetic overflow in the row residual.
          if (!isPhotoLength(height) || Math.abs(rowResidual) === Infinity) {
            errors.push(
              refusePhotoOverflow(`$input.measures.${site.field}`, height),
            );
            continue;
          }
        }
      }
      // For the lengths a and b of the row and its scale, |a - r b| divided by the
      // sum of the endpoint coefficients is the least uniform shift of the
      // endpoints. An endpoint that both share counts once.
      let shares: number = 0;
      for (const end of new Set([...row.ends.keys(), ...scale.ends.keys()]))
        shares +=
          Math.abs((row.ends.get(end) ?? 0) - ratio * (scale.ends.get(end) ?? 0));
      const minimumShift: number = Math.abs(residual) / shares;
      if (residual !== 0 && minimumShift === 0) {
        errors.push(refusePhotoOverflow(row.path, minimumShift));
        continue;
      }
      const link = by === null || scales[view] === null
        ? undefined
        : links.get(by);
      rows.push({
        view,
        field: row.field,
        scale: by === null ? "reference" : link === undefined ? "relative" : by,
        observed: row.pixels,
        projected,
        ...(link === undefined ? {} : { scaleSource: link.supplied ? "provided" : "measured" }),
        upperBound: row.limit,
        residual,
        rowResidual,
        minimumShift,
      });
    }
  }
  return errors.length > 0
    ? { success: false, errors, value: rows }
    : { success: true, value: rows };
}

/** Length of a row for given measures, or undefined where one that it shows is missing. */
function combine(
  { axis, coefficients, family }: IPhotoRow,
  measure: (field: string | undefined) => number | undefined,
): number | undefined {
  let sum: number = 0;
  for (const [k, share] of coefficients.entries()) {
    if (share === 0) continue;
    const value: number | undefined = measure(family.fields[k]);
    if (value === undefined) return undefined;
    if (axis !== null) return value * share;
    sum +=
      family.power === 1 ? value * share : AutoMovieGeometryMath.pow(value * share, family.power);
  }
  return family.power === 1
    ? sum
    : AutoMovieGeometryMath.pow(sum, 1 / family.power);
}
