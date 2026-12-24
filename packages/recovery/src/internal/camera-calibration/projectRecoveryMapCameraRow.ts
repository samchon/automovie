import type { IRecoveryMapCameraBlock } from "./IRecoveryMapCameraBlock";

/**
 * Express the six pose derivatives of one residual by the unknowns of its
 * camera.
 *
 * @param block Place of the camera.
 * @param tangent Derivative of its position, when only a direction is unknown.
 * @param local Derivatives by the three turns and the three translations.
 */
export function projectRecoveryMapCameraRow(
  block: IRecoveryMapCameraBlock,
  tangent: readonly (readonly [number, number, number])[] | null,
  local: readonly number[],
): number[] {
  if (block.freedom === "fixed") return [];
  if (tangent === null) return local.slice(0, block.size);
  return [
    ...local.slice(0, 3),
    ...tangent.map(
      (axis: readonly [number, number, number]): number =>
        axis[0] * local[3]! + axis[1] * local[4]! + axis[2] * local[5]!,
    ),
  ];
}
