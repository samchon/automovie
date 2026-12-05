import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingTarget,
  IAutoMovieMotionTargetShadow,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the authored point from its declared height, range and stance frame. */
export function readUnaimedStrikingTarget(
  m: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "hipHeight" | "thigh" | "headHeight" | "headRadius" | "chestHeight"
  >,
  target: IAutoMovieMotionTargetShadow,
  from: IAutoMovieMotionHumanStrikingTarget.IStance,
  range: (height: number) => number,
): IAutoMovieVector3 {
  const height: number =
    target.line === "low"
      ? m.hipHeight - 0.3 * m.thigh
      : target.line === "high"
        ? m.headHeight - 0.5 * m.headRadius
        : m.chestHeight;
  const distance: number = target.range ?? range(height);
  return {
    x: from.centre.x + from.forward.x * distance,
    y: height,
    z: from.centre.z + from.forward.z * distance,
  };
}
