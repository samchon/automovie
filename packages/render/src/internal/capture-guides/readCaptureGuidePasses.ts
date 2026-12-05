import type { AutoMovieGuidePass } from "@automovie/interface";
import { AUTOMOVIE_GUIDE_PASSES } from "./AUTOMOVIE_GUIDE_PASSES";

/** The ordered runtime registry of admitted guide passes. */
export function readCaptureGuidePasses(): readonly AutoMovieGuidePass[] {
  return AUTOMOVIE_GUIDE_PASSES;
}
