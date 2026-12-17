import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place the throwing wrist at the release beside the entered shoulder. */
export function releaseWrist(
  side: AutoMovieHumanSide,
  wrist: IAutoMovieVector3,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "link", link: `${side}UpperArm` },
    axes: "heading",
    x: armLengths(side === "left" ? wrist.x : -wrist.x),
    y: armLengths(wrist.y),
    z: armLengths(wrist.z),
  };
}

/** A distance in lengths of the performer's arm from shoulder to wrist. */
export function armLengths(
  share: number,
): IAutoMovieMotionFrameTargetProportional.IDistance {
  return { shares: { upperArm: share, forearm: share } };
}
