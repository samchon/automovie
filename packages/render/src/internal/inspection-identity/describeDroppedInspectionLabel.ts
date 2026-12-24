import type { IAutoMovieInspectionDroppedLabel } from "@automovie/interface";

/** Say why a requested label is not on the picture, for a list beside it. */
export function describeDroppedInspectionLabel(
  reason: IAutoMovieInspectionDroppedLabel.Reason,
): string {
  switch (reason) {
    case "overlap":
      return "overlaps a kept label";
    case "offscreen":
      return "outside the picture";
    case "behind-camera":
      return "behind the camera";
    case "depth-clipped":
      return "outside the camera's depth range";
  }
}
