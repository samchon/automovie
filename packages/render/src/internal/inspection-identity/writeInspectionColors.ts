import type { IAutoMovieInspectionColorAssignment } from "@automovie/interface";

import { escapeInspectionText } from "./escapeInspectionText";

/** Write colours as `pattern=rrggbb` pairs joined by commas. */
export function writeInspectionColors(
  entries: readonly IAutoMovieInspectionColorAssignment[],
): string {
  return entries
    .map(
      (entry: IAutoMovieInspectionColorAssignment): string =>
        `${escapeInspectionText(entry.pattern, ",")}=${entry.color.toString(16).padStart(6, "0")}`,
    )
    .join(",");
}
