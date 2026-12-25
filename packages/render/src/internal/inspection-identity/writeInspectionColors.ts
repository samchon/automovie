import type { IAutoMovieInspectionColorAssignment } from "@automovie/interface";

import { hex } from "../diagnostic-overlays/hex";
import { escapeInspectionText } from "./escapeInspectionText";

/** Write colours as `pattern=rrggbb` pairs joined by commas. */
export function writeInspectionColors(
  entries: readonly IAutoMovieInspectionColorAssignment[],
): string {
  return entries
    .map(
      (entry: IAutoMovieInspectionColorAssignment): string =>
        `${escapeInspectionText(entry.pattern, ",")}=${hex(entry.color)}`,
    )
    .join(",");
}
