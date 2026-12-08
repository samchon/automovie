import type { IAutoMovieMotionHumanMeasureFailure } from "@automovie/interface";

/** A wall needs a finite face that has an upward direction. */
export function missingHumanFrameWallFace(wall: string): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "affordance",
    axis: "wall",
    value: wall,
    feasible: null,
    reason: `${wall} has no finite wall face named face`,
    fix: "give the wall a bounded surface named face",
  };
}
