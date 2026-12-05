import { HUMAN_TRUNK_POSE_RHYTHM } from "../compose/HUMAN_TRUNK_POSE_RHYTHM";

/**
 * The pelvis's share of a trunk inclination, in degrees.
 */
export function prepareHumanTrunkPosePelvisPitch(): (
  inclination: number,
  pelvisLimit?: number,
) => number {
  return (inclination: number, pelvisLimit: number = Infinity): number =>
    inclination <= 0
      ? inclination
      : Math.max(
          0,
          Math.min(HUMAN_TRUNK_POSE_RHYTHM.pelvis * inclination, pelvisLimit),
        );
}
