import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoHeight,
  IAutoMovieRecoveryHumanPhotoView,
} from "@automovie/interface";

import { admitRecoveryHumanPhotoCoordinate } from "./admitRecoveryHumanPhotoCoordinate";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

/**
 * Refuses every observation of one photo that is not a finite pixel
 * coordinate, contradicts the body's vertical order or names a measure twice,
 * in order: the reference, the floor, heights, the inseam, then widths, each
 * in input order.
 *
 * The reference's length and pixels are finite and positive. Every height lies
 * above the floor, and every height other than the stature lies below the
 * vertex; the vertex check needs exactly one stature level. The crotch lies
 * above the outer ankle point, and each width's right edge right of its left
 * edge. A comparison whose coordinate was refused is skipped.
 */
export function admitRecoveryHumanPhotoView(
  view: IAutoMovieRecoveryHumanPhotoView,
  path: string,
): IAutoMovieRecoveryError.IAdmission[] {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  if (view.reference !== undefined) {
    if (!Number.isFinite(view.reference.length) || view.reference.length <= 0)
      errors.push(refuseRecoveryHumanPhoto(
        path + ".reference.length", view.reference.length,
        "a finite positive reference length in millimetres",
        "Enter the reference object's true length.",
      ));
    if (!Number.isFinite(view.reference.pixels) || view.reference.pixels <= 0)
      errors.push(refuseRecoveryHumanPhoto(
        path + ".reference.pixels", view.reference.pixels,
        "a finite positive reference length in pixels",
        "Mark both ends of the reference object on the photo.",
      ));
  }
  const floor: number | null =
    view.floor === undefined
      ? null
      : admitRecoveryHumanPhotoCoordinate(
          view.floor.y,
          path + ".floor.y",
          errors,
        );
  const statures: IAutoMovieRecoveryHumanPhotoHeight[] = view.heights.filter(
    (height: IAutoMovieRecoveryHumanPhotoHeight): boolean =>
      height.field === "stature",
  );
  const vertex: IAutoMovieRecoveryHumanPhotoHeight | null =
    statures.length === 1 && Number.isFinite(statures[0]!.y)
      ? statures[0]!
      : null;
  const heights: Set<AutoMovieRecoveryHumanPhotoField> = new Set();
  for (const [index, height] of view.heights.entries()) {
    const at: string = path + ".heights[" + index + "]";
    if (heights.has(height.field))
      errors.push(refuseRecoveryHumanPhoto(
        at + ".field", height.field,
        "one level per height measure in a photo",
        "Remove the repeated level or name its own measure.",
      ));
    heights.add(height.field);
    if (admitRecoveryHumanPhotoCoordinate(height.y, at + ".y", errors) === null)
      continue;
    if (floor !== null && height.y >= floor)
      errors.push(refuseRecoveryHumanPhoto(
        at + ".y", height.y,
        "a height level above the photo's floor level",
        "Move the level or the floor so the landmark stands above the floor.",
      ));
    if (vertex !== null && height !== vertex && height.y <= vertex.y)
      errors.push(refuseRecoveryHumanPhoto(
        at + ".y", height.y,
        "a landmark level below the photo's vertex level",
        "Move the level or the vertex so the landmark lies below the top of the head.",
      ));
  }
  if (view.inseam !== undefined) {
    const crotch: number | null = admitRecoveryHumanPhotoCoordinate(
      view.inseam.crotch.y,
      path + ".inseam.crotch.y",
      errors,
    );
    const malleolus: number | null = admitRecoveryHumanPhotoCoordinate(
      view.inseam.malleolus.y,
      path + ".inseam.malleolus.y",
      errors,
    );
    if (crotch !== null && malleolus !== null && crotch >= malleolus)
      errors.push(refuseRecoveryHumanPhoto(
        path + ".inseam.crotch.y", crotch,
        "a crotch level above the outer ankle point's level",
        "Move the crotch or the outer ankle point to its landmark.",
      ));
  }
  const widths: Set<AutoMovieRecoveryHumanPhotoField> = new Set();
  for (const [index, width] of view.widths.entries()) {
    const at: string = path + ".widths[" + index + "]";
    if (widths.has(width.field))
      errors.push(refuseRecoveryHumanPhoto(
        at + ".field", width.field,
        "one width per breadth or depth measure in a photo",
        "Remove the repeated width or name its own measure.",
      ));
    widths.add(width.field);
    const left: number | null = admitRecoveryHumanPhotoCoordinate(
      width.left,
      at + ".left",
      errors,
    );
    const right: number | null = admitRecoveryHumanPhotoCoordinate(
      width.right,
      at + ".right",
      errors,
    );
    if (left !== null && right !== null && right <= left)
      errors.push(refuseRecoveryHumanPhoto(
        at + ".right", right,
        "a right edge right of the left edge",
        "Place each edge on its own side of the silhouette.",
      ));
  }
  return errors;
}
