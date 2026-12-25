import type { IPhotoControl } from "../IPhotoControl";
import type { IPhotoModel } from "./IPhotoModel";
import { fitProjectionStatistics } from "./fitProjectionStatistics";
import { isPhotoModel } from "./isPhotoModel";

/**
 * Fit every control to complete training silhouettes.
 *
 * Store XᵀX and YᵀX so an absent view can be excluded exactly at prediction.
 * Center in double precision before narrowing to TensorFlow's float32. A
 * constant feature thus contributes zero even for non-binary fractions.
 * Reserve evaluation examples outside this call.
 *
 * @param controls The names and ranges of the columns of `targets`.
 */
export async function trainPhotoModel(
  inputs: number[][],
  targets: number[][],
  controls: readonly IPhotoControl[],
): Promise<IPhotoModel> {
  for (const [i, row] of targets.entries())
    for (const [j, { name, minimum, maximum }] of controls.entries())
      if (
        row.length !== controls.length ||
        !(row[j]! >= minimum &&
        row[j]! <= maximum)
      )
        throw new Error(`Invalid control ${name} at row ${i}.`);
  const model: IPhotoModel = await fitProjectionStatistics(inputs, targets);
  if (!isPhotoModel(model))
    throw new Error("Unrepresentable silhouette training statistics.");
  return model;
}
