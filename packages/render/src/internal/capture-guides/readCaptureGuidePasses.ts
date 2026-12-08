import type { AutoMovieGuidePass } from "@automovie/interface";

import { GUIDE_PASSES } from "./GUIDE_PASSES";

/** The ordered runtime registry of admitted guide passes. */
export function readCaptureGuidePasses(): readonly AutoMovieGuidePass[] {
  return GUIDE_PASSES;
}
