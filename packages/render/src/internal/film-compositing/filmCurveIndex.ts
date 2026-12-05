import type { AutoMovieToneMapping } from "@automovie/interface";

/**
 * The film final pass's `uCurve` for a tone curve. The numbers are the
 * branches of `AutoMovieRenderFilmResponseShaders.final`: 0 passes the value
 * on, and 1, 2 and 3 call three.js's `ACESFilmicToneMapping`,
 * `AgXToneMapping` and `NeutralToneMapping`. Change both together.
 */
export function filmCurveIndex(curve: AutoMovieToneMapping): number {
  switch (curve) {
    case "none":
      return 0;
    case "acesFilmic":
      return 1;
    case "agx":
      return 2;
    case "neutral":
      return 3;
  }
}
