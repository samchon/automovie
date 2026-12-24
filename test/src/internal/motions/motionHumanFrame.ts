import type { IAutoMovieResolvedBones } from "@automovie/interface";

/**
 * How far the norm of a rotation computed in double precision may lie from
 * one: 16 rounding steps, for the products and sums of one composition.
 */
const UNIT_ROUNDING: number = 16 * Number.EPSILON;

/**
 * Check that a displayed frame has bones with finite positions and unit
 * rotations.
 *
 * @param bones Displayed bones with world positions and local and world
 *   rotations.
 * @param label Subject and film second to report on failure.
 * @throws If the frame is empty, a world coordinate is nonfinite, or either
 *   quaternion's Euclidean norm differs from one by more than the rounding of
 *   double precision or is nonfinite.
 */
export function motionHumanFrame(
  bones: IAutoMovieResolvedBones,
  label: string,
): void {
  let found: boolean = false;
  for (const shown of bones) {
    if (shown === undefined) continue;
    found = true;
    const { bone } = shown;
    const position = shown.worldPosition;
    for (const axis of ["x", "y", "z"] as const)
      if (!Number.isFinite(position[axis]))
        throw new Error(`${label} ${bone}: a nonfinite world position ${axis}`);
    for (const [channel, rotation] of [
      ["local", shown.localRotation],
      ["world", shown.worldRotation],
    ] as const)
      if (
        !(Math.abs(Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w) - 1) <=
        UNIT_ROUNDING)
      )
        throw new Error(
          `${label} ${bone}: a nonfinite or nonunit ${channel} rotation`,
        );
  }
  if (!found) throw new Error(`${label}: no displayed bones`);
}
