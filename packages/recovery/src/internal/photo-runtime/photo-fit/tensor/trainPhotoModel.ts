import type { IPhotoModel } from "./IPhotoModel";
import { CONTROLS, FEATURES } from "./dimensions";
import { fitProjectionStatistics } from "./fitProjectionStatistics";
import { isPhotoModel } from "./isPhotoModel";

/**
 * Fit all six synthetic controls to complete training silhouettes.
 *
 * Store XᵀX and YᵀX so an absent view can be excluded exactly at prediction.
 * Center in double precision before narrowing to TensorFlow's float32. A
 * constant feature thus contributes zero even for non-binary fractions.
 * Reserve evaluation examples outside this call.
 */
export async function trainPhotoModel(
  inputs: number[][],
  targets: number[][],
): Promise<IPhotoModel> {
  const model = await fitProjectionStatistics(
    inputs,
    targets,
    FEATURES,
    CONTROLS,
  );
  if (!isPhotoModel(model))
    throw new Error("Unrepresentable silhouette training statistics.");
  return model;
}
