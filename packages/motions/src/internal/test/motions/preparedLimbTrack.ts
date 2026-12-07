import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

/**
 * A prepared limb track that closes one limb over a span, its curves constant.
 */
export function preparedLimbTrack(
  limb: AutoMovieHumanLimb,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedLimb {
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [start, end],
    width: 1,
    degree: 0,
    coefficients: [0],
  };
  return {
    type: "limb",
    limb,
    start,
    end,
    position: { ...curve, width: 3, coefficients: [0, 0, 0] },
    rotation: {
      ...curve,
      width: 4,
      coefficients: [0, 0, 0],
      origins: [0, 0, 0, 1],
    },
    swivel: curve,
    twist: curve,
  };
}
