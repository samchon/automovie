import type {
  AutoMovieHumanoidSocket,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorFoot,
} from "@automovie/interface";

/**
 * A foot point's sole socket name on a side.
 */
export function readHumanReachSocketName(
  point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]>,
  side: AutoMovieHumanSide,
): AutoMovieHumanoidSocket {
  return side === "left" ? `${point}Left` : `${point}Right`;
}
