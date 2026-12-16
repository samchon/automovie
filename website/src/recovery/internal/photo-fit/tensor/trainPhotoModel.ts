import "@tensorflow/tfjs-backend-cpu";
import { matMul, ready, tensor2d, tidy, type Tensor2D } from "@tensorflow/tfjs-core";

import type { IPhotoModel } from "./IPhotoModel";
import { CONTROLS, FEATURES } from "./dimensions";
import { isPhotoModel } from "./isPhotoModel";

/**
 * Fit all six synthetic controls to complete training silhouettes.
 *
 * Store XᵀX and YᵀX so an absent view can be excluded exactly at prediction.
 * Center in double precision before narrowing to TensorFlow's float32. A
 * constant feature thus contributes zero even for non-binary fractions.
 * Reserve evaluation examples outside this call.
 */
export async function trainPhotoModel(inputs: number[][], targets: number[][]): Promise<IPhotoModel> {
  if (inputs.length < 2 || inputs.length !== targets.length)
    throw new Error("Supply at least two paired silhouettes and MPFB controls.");
  const mean: number[] = Array(FEATURES).fill(0);
  const scale: number[] = Array(FEATURES).fill(0);
  const intercept: number[] = Array(CONTROLS).fill(0);
  for (let i = 0; i < inputs.length; ++i) {
    const widths: number[] = inputs[i];
    const controls: number[] = targets[i];
    if (widths.length !== FEATURES || controls.length !== CONTROLS)
      throw new Error(`Expected ${FEATURES} widths and ${CONTROLS} controls at row ${i}.`);
    // Welford (1962), Corrected Sums of Squares and Products.
    for (let j = 0; j < FEATURES; ++j) {
      const x: number = widths[j];
      const width: number = Math.fround(x);
      if (!(width > 0 && Number.isFinite(width)))
        throw new Error(`Invalid silhouette width at row ${i}, column ${j}.`);
      const delta: number = x - mean[j];
      mean[j] += delta / (i + 1);
      scale[j] += delta * (x - mean[j]);
    }
    for (let j = 0; j < CONTROLS; ++j) {
      const y: number = controls[j];
      if (!(y >= 0 && y <= 1)) throw new Error(`Invalid MPFB control at row ${i}, column ${j}.`);
      intercept[j] += (y - intercept[j]) / (i + 1);
    }
  }
  for (let j = 0; j < FEATURES; ++j)
    scale[j] = scale[j] === 0 ? 1 : Math.sqrt(scale[j] / inputs.length);

  await ready();
  const statistics = tidy(() => {
    const x: Tensor2D = tensor2d(inputs.map((row: number[]): number[] =>
      row.map((v: number, j: number): number => (v - mean[j]) / scale[j])));
    const y: Tensor2D = tensor2d(targets.map((row: number[]): number[] =>
      row.map((v: number, j: number): number => v - intercept[j])));
    return {
      gram: matMul<Tensor2D>(x, x, true).arraySync(),
      cross: matMul<Tensor2D>(y, x, true).arraySync(),
    };
  });
  const model: IPhotoModel = { mean, scale, intercept, ...statistics };
  if (!isPhotoModel(model)) throw new Error("Unrepresentable silhouette training statistics.");
  return model;
}
