import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";

/**
 * Lists the lens unknowns of a calibration.
 *
 * Every lens has the parameters fx, fy, skew, cx, cy and then the coefficients
 * of its model. A column of the solver is a group of parameters that move
 * together: one parameter, or both focal lengths by the same factor. A held
 * parameter has no column.
 *
 * @returns The names of all parameters and the groups, or null when the policy
 *   holds a name that the lens does not have or that has no starting value.
 */
export function listRecoveryPhotoLensColumns(
  policy: Pick<IRecoveryPhotoCalibrationPolicy, "focal" | "held">,
  model: IRecoveryPhotoLensModel,
): { names: readonly string[]; columns: readonly (readonly number[])[] } | null {
  const names: string[] = [
    "fx",
    "fy",
    "skew",
    "cx",
    "cy",
    ...model.coefficients,
  ];
  const held: readonly string[] = policy.held ?? [];
  if (held.some((name: string): boolean => names.indexOf(name) < 2))
    return null;
  return {
    names,
    columns: [
      ...(policy.focal === "shared" ? [[0, 1]] : [[0], [1]]),
      ...names.flatMap((name: string, k: number): number[][] => (k < 2 || held.includes(name) ? [] : [[k]])),
    ],
  };
}
