import { HUMAN_TRUNK_POSE_ZERO } from "../../compose/internal/HUMAN_TRUNK_POSE_ZERO";

/*
 * Add a share of the spine's flexion to one bone, keeping its abduction
 * and twist (incline).
 * Parameter part: The bone's share of the spine's flexion, 0 to 1.
 * Returns: The reader of the bone's joint from the joint it had, zero where
 * absent, and the spine's flexion, degrees.
 */
export function prepareHumanTrunkPoseAddInclination(
  part: number,
): (
  was: readonly [number, number, number] | undefined,
  spine: number,
) => readonly [number, number, number] {
  return (
    was: readonly [number, number, number] | undefined,
    spine: number,
  ): readonly [number, number, number] => {
    const [pitch, roll, yaw] = was ?? HUMAN_TRUNK_POSE_ZERO;
    return [pitch + part * spine, roll, yaw];
  };
}
