import type { AutoMovieInspectionShade } from "@automovie/interface";

import { SHADE_NAMES } from "./SHADE_NAMES";

/**
 * Whether a text names a shade, narrowing it to the shade it names.
 */
export function isShade(text: string): text is AutoMovieInspectionShade {
  return SHADE_NAMES.has(text);
}
