import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/**
 * A place above and ahead of one hip joint, in the performer's own lengths. The
 * yaw turns the line ahead to the performer's left.
 */
export function placeByHip(props: {
  side: AutoMovieHumanSide;
  up?: IAutoMovieMotionFrameTargetProportional.IDistance["shares"];
  ahead: IAutoMovieMotionFrameTargetProportional.IDistance["shares"];
  yaw?: number;
}): IAutoMovieMotionFrameTarget {
  const joint: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${props.side}UpperLeg`,
  };
  return {
    type: "proportional",
    of: {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from: joint },
      y: { from: joint },
      z: { from: joint },
      ...(props.yaw === undefined ? {} : { yaw: props.yaw }),
    },
    ...(props.up === undefined ? {} : { y: { shares: props.up } }),
    z: { shares: props.ahead },
  };
}
