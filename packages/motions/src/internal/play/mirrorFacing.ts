import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/** The attitude an author states for a left hand, or its mirror image for a right hand. */
export function mirrorFacing(
  side: AutoMovieHumanSide,
  left: IAutoMovieMotionFrameTargetProportional.IFacing,
): IAutoMovieMotionFrameTargetProportional.IFacing {
  if (side === "left") return left;
  return {
    ...left,
    y: { ...left.y, x: -left.y.x },
    z: { ...left.z, x: -left.z.x },
  };
}
