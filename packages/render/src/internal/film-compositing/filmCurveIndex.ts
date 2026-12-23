import type { AutoMovieToneMapping } from "@automovie/interface";

import { TONE_CURVES } from "../environment-lighting/TONE_CURVES";

/** The film final pass's `uCurve` for a tone curve: its place in `TONE_CURVES`. */
export function filmCurveIndex(curve: AutoMovieToneMapping): number {
  return Object.keys(TONE_CURVES).indexOf(curve);
}
