import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoHeight,
  IAutoMovieRecoveryHumanPhotoLevel,
  IAutoMovieRecoveryHumanPhotoView,
  IAutoMovieRecoveryHumanPhotoWidth,
} from "@automovie/interface";

import {
  FRONT,
  LEVELS,
  SIDE,
  type IEdges,
  type IMarks,
  type IPhotoMarks,
  type Span,
} from "../../photo/photoMarks";
import { admitRecoveryHumanPhotoCoordinate } from "./admitRecoveryHumanPhotoCoordinate";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

/** Only confirmed points are observations. Detector guides never enter the fit on their own. */
export function photoView(
  { type, marks }: IPhotoMarks,
  index: number,
  errors: IAutoMovieRecoveryError.IAdmission[],
  bounds?: Map<AutoMovieRecoveryHumanPhotoField, number>,
): IAutoMovieRecoveryHumanPhotoView {
  const path: string = `$input.views[${index}]`;
  /** Never carry a partial or occluded span to the measurement API. */
  function widths<T extends Span>(
    marks: IMarks,
    fields: readonly T[],
  ): IAutoMovieRecoveryHumanPhotoWidth<T>[] {
    const result: IAutoMovieRecoveryHumanPhotoWidth<T>[] = [];
    for (const field of fields) {
      const edges: IEdges | undefined = marks.spans[field];
      if (
        edges?.left !== undefined &&
        edges.right !== undefined &&
        edges.y !== undefined
      ) {
        if (edges.evidence === "unknown") continue;
        const at: string = `${path}.marks.spans.${field}`;
        if (edges.evidence === "envelope") {
          if (edges.edgeError === undefined) continue;
          if (!Number.isFinite(edges.y) || !(edges.left < edges.right)) {
            errors.push(
              refuseRecoveryHumanPhoto(
                at,
                edges,
                "ordered envelope edges at a finite row",
                "Place the left and right edges in order on the same row.",
              ),
            );
            continue;
          }
          const limit: number = edges.right - edges.left + 2 * edges.edgeError;
          if (
            !Number.isFinite(edges.edgeError) ||
            edges.edgeError < 0 ||
            !Number.isFinite(limit)
          ) {
            errors.push(
              refuseRecoveryHumanPhoto(
                at + ".edgeError",
                edges.edgeError,
                "a finite nonnegative allowance and finite envelope",
                "Check the outer edges and the uncertainty per edge in pixels.",
              ),
            );
            continue;
          }
          // A body can be narrower than its clothing. Never send this span
          // to the point estimator, even if no exposed width is available.
          if (!bounds) continue;
          bounds.set(field, limit);
        } else if (edges.evidence !== undefined && edges.evidence !== "surface") {
          errors.push(
            refuseRecoveryHumanPhoto(
              at + ".evidence",
              edges.evidence,
              "surface, envelope or unknown",
              "Identify the outline or leave it unconfirmed.",
            ),
          );
          continue;
        }
        admitRecoveryHumanPhotoCoordinate(edges.y, at + ".y", errors);
        result.push({
          field,
          left: edges.left,
          right: edges.right,
          source: "corrected",
        });
      }
    }
    return result;
  }

  function level(y: number): IAutoMovieRecoveryHumanPhotoLevel {
    return { y, source: "corrected" };
  }
  const { levels, length, pixels } = marks;
  if ((length === undefined) !== (pixels === undefined))
    errors.push(refuseRecoveryHumanPhoto(
      path + ".reference", { length, pixels }, "a complete reference",
      "Enter both millimetres and pixels or omit both.",
    ));
  const heights: IAutoMovieRecoveryHumanPhotoHeight[] = [];
  for (const field of LEVELS) {
    if (field === "floor" || field === "crotch" || field === "malleolus")
      continue;
    const y: number | undefined = levels[field];
    if (y !== undefined) heights.push({ field, ...level(y) });
  }
  const common = {
    heights,
    ...(levels.floor === undefined ? {} : { floor: level(levels.floor) }),
    ...(levels.crotch === undefined || levels.malleolus === undefined ? {} : {
      inseam: { crotch: level(levels.crotch), malleolus: level(levels.malleolus) },
    }),
    ...(length === undefined || pixels === undefined ? {} : { reference: { length, pixels } }),
  };
  return type === "front"
    ? { ...common, type, widths: widths(marks, FRONT) }
    : { ...common, type, widths: widths(marks, SIDE) };
}
