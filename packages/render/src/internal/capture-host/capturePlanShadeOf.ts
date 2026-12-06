import type { AutoMovieInspectionShade } from "@automovie/interface";

import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";

/**
 * A shade, read by the inspection core so the shade list has one owner.
 */
export function capturePlanShadeOf(text: string): AutoMovieInspectionShade {
  try {
    return parseInspectionRequest((key: string): string | undefined =>
      key === "shade" ? text : undefined,
    ).shade;
  } catch (error) {
    throw new Error(
      `Capture passes "${text}" is not a shade: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}
