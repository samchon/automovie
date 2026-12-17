import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

/**
 * Turn a planted foot about its ball, where it stands. A positive yaw turns
 * the toes to the performer's left.
 */
export function pivotFoot<Instant extends string>(props: {
  side: AutoMovieHumanSide;
  yaw: IAutoMovieMotionFrameTargetProportional.Angle;
  heel?: IAutoMovieMotionFrameTargetProportional.Angle;
  leave: Instant;
  time: Instant;
}): IAutoMovieMotionHumanBase.IFootfall<Instant> {
  const ball: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: props.side === "left" ? "ballLeft" : "ballRight",
  };
  return {
    side: props.side,
    leave: props.leave,
    time: props.time,
    point: "ball",
    slide: true,
    target: {
      type: "proportional",
      of: { type: "link", link: `${props.side}Foot` },
      axes: "heading",
      x: { from: ball },
      y: { from: ball },
      z: { from: ball },
      yaw: props.yaw,
      ...(props.heel === undefined ? {} : { pitch: props.heel }),
    },
  };
}
