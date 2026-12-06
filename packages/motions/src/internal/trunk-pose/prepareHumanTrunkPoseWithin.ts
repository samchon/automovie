import type { HumanTrunkPoseLimits } from "./HumanTrunkPoseLimits";

/**
 * An angle clamped to its range; the present angle where there is none.
 */
export function prepareHumanTrunkPoseWithin(
  limits: HumanTrunkPoseLimits | undefined,
): (value: number, was: number) => number {
  if (limits === null || limits === undefined)
    return (_value: number, was: number): number => was;
  const { min, max }: NonNullable<HumanTrunkPoseLimits> = limits;
  return (value: number): number => Math.min(max, Math.max(min, value));
}
