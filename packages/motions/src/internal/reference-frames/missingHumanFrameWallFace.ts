import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

/** A wall needs a finite face that has an upward direction. */
export function missingHumanFrameWallFace(wall: string): IAutoMovieMotionHumanRefusal.IProps {
  return {
    kind: "affordance",
    axis: "wall",
    value: wall,
    feasible: null,
    reason: `${wall} has no finite wall face named face`,
    fix: "give the wall a bounded surface named face",
  };
}
