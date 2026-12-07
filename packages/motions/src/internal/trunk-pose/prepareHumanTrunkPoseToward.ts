import type { HumanTrunkPoseLimits } from "./HumanTrunkPoseLimits";

/**
 * An angle moved a ratio of the way to its range's end on the side `sign *
 * ratio` points to.
 */
export function prepareHumanTrunkPoseToward(
  limits: HumanTrunkPoseLimits | undefined,
  sign: number,
): (was: number, ratio: number) => number {
  if (limits === null || limits === undefined)
    return (was: number): number => was;
  const { min, max }: NonNullable<HumanTrunkPoseLimits> = limits;
  return (was: number, ratio: number): number =>
    was + Math.abs(ratio) * ((sign * ratio > 0 ? max : min) - was);
}
