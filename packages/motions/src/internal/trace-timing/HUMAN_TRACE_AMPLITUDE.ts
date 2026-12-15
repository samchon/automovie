import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How much a traced path's size differs from pass to pass and from person to
 * person: nominal 1 at every skill, with a coefficient of variation of 10 %
 * for a novice and 5 % for an elite on the `path` axis.
 */
export const HUMAN_TRACE_AMPLITUDE: Readonly<IAutoMovieMotionHumanVariation.IRange> = {
  key: "trace.amplitude",
  novice: 1,
  elite: 1,
  unit: "",
  source: {
    type: "provisional",
    missing:
      "the pass-to-pass coefficient of variation of a traced path's size for novice and skilled adults (about 5 % for skilled adult handwriting, attributed to van Galen 1991; the novice's 10 % is unmeasured)",
  },
  axis: "path",
  scatter: [0.1, 0.05],
};
