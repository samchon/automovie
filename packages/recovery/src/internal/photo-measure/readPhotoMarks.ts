import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoView,
} from "@automovie/interface";

import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";

/** Only confirmed marks are observations. Unfinished widths stay out. */
export function readPhotoMarks(
  view: IPhotoMarks | IAutoMovieRecoveryPhotoView,
  index: number,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IAutoMovieRecoveryPhotoView {
  if (!("marks" in view)) return view;
  const { type, marks: { levels, points, spans, length, pixels } } = view;
  if ((length === undefined) !== (pixels === undefined))
    errors.push(refuseRecoveryHumanPhoto(
      `$input.views[${index}].reference`, { length, pixels }, "a complete reference",
      "Enter both millimetres and pixels or omit both.",
    ));
  const result: IAutoMovieRecoveryPhotoView = { type, levels: [], widths: [] };
  for (const [landmark, y] of Object.entries(levels))
    if (y !== undefined)
      result.levels.push({ landmark, y, source: "corrected" });
  for (const [landmark, point] of Object.entries(points ?? {}))
    if (point !== undefined)
      result.levels.push({ landmark, x: point[0], y: point[1], source: "corrected" });
  for (const [field, edges] of Object.entries(spans)) {
    if (
      edges?.left === undefined ||
      edges.right === undefined ||
      edges.y === undefined
    )
      continue;
    const { left, right, y, evidence, edgeError } = edges;
    result.widths.push({
      field,
      left,
      right,
      y,
      source: "corrected",
      ...(evidence === undefined ? {} : { evidence }),
      ...(edgeError === undefined ? {} : { edgeError }),
    });
  }
  if (length !== undefined && pixels !== undefined)
    result.reference = { length, pixels };
  return result;
}
