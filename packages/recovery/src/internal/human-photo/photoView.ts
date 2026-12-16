import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoHeight,
  IAutoMovieRecoveryHumanPhotoLevel,
  IAutoMovieRecoveryHumanPhotoView,
  IAutoMovieRecoveryHumanPhotoWidth,
} from "@automovie/interface";

import { FRONT, LEVELS, SIDE, type IEdges, type IMarks, type IPhotoMarks, type Span } from "../../photo/photoMarks";
import { admitRecoveryHumanPhotoCoordinate } from "./admitRecoveryHumanPhotoCoordinate";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

/** Only confirmed points are observations. Detector guides never enter the fit on their own. */
export function photoView(
  { type, marks }: IPhotoMarks,
  index: number,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IAutoMovieRecoveryHumanPhotoView {
  const path: string = `$input.views[${index}]`;
  /** Never carry a partial or occluded span to the measurement API. */
  function widths<T extends Span>(marks: IMarks, fields: readonly T[]): IAutoMovieRecoveryHumanPhotoWidth<T>[] {
    const result: IAutoMovieRecoveryHumanPhotoWidth<T>[] = [];
    for (const field of fields) {
      const edges: IEdges | undefined = marks.spans[field];
      if (edges?.left !== undefined && edges.right !== undefined && edges.y !== undefined) {
        admitRecoveryHumanPhotoCoordinate(edges.y, `${path}.marks.spans.${field}.y`, errors);
        result.push({ field, left: edges.left, right: edges.right, source: "corrected" });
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
    if (field === "floor" || field === "crotch" || field === "malleolus") continue;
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
