import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhasesEffectorTravel,
} from "@automovie/interface";

/** State how far a hand carries a held prop's site to where it is laid. */
export function declareHeldTravel(
  side: AutoMovieHumanSide,
  prop: string,
  target: IAutoMovieMotionFrameTarget,
  site?: string,
): IAutoMovieMotionHumanPhasesEffectorTravel {
  return {
    type: "effector",
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target,
    effector: {
      type: "held",
      prop,
      ...(site === undefined ? {} : { site }),
    },
  };
}
