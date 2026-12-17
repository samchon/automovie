import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The level gait starts its floor path at the standing ankle midpoint. */
export function walkOrigin(
  entry: IAutoMovieMotionHumanEntryState,
): IAutoMovieVector3 {
  const { left, right }: IAutoMovieMotionHumanEntryState["feet"] = entry.feet;
  return {
    x: (left.ankle.x + right.ankle.x) / 2,
    y: 0,
    z: (left.ankle.z + right.ankle.z) / 2,
  };
}
