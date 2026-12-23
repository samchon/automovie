import "@tensorflow/tfjs-backend-cpu";
import {
  matMul,
  ready,
  tensor2d,
  tidy,
  type Tensor2D,
} from "@tensorflow/tfjs-core";

import type { IPhotoModel } from "./IPhotoModel";

/**
 * Center positive projected spans and their responses for ridge regression.
 *
 * The first row fixes how many spans and responses every row has.
 */
export async function fitProjectionStatistics(
  inputs: number[][],
  targets: number[][],
): Promise<IPhotoModel> {
  if (inputs.length < 2 || inputs.length !== targets.length)
    throw new Error("Supply at least two paired projection and target rows.");
  const features: number = inputs[0]!.length;
  const outputs: number = targets[0]!.length;
  if (features === 0 || outputs === 0)
    throw new Error("Expected projections and responses at row 0.");
  const mean: number[] = new Array<number>(features).fill(0);
  const scale: number[] = new Array<number>(features).fill(0);
  const intercept: number[] = new Array<number>(outputs).fill(0);
  for (let i: number = 0; i < inputs.length; ++i) {
    const widths: number[] = inputs[i]!;
    const responses: number[] = targets[i]!;
    if (widths.length !== features || responses.length !== outputs)
      throw new Error(`Expected ${features} widths and ${outputs} responses at row ${i}.`);
    // Welford (1962), Corrected Sums of Squares and Products.
    for (let j: number = 0; j < features; ++j) {
      const x: number = widths[j]!;
      const width: number = Math.fround(x);
      // Detects float32 conversion overflow.
      if (width <= 0 || width === Infinity)
        throw new Error(`Invalid projection width at row ${i}, column ${j}.`);
      const delta: number = x - mean[j]!;
      mean[j]! += delta / (i + 1);
      scale[j]! += delta * (x - mean[j]!);
    }
    for (let j: number = 0; j < outputs; ++j) {
      const y: number = responses[j]!;
      // Detects float32 conversion overflow.
      if (!(Math.abs(Math.fround(y)) < Infinity))
        throw new Error(`Invalid response at row ${i}, column ${j}.`);
      intercept[j]! += (y - intercept[j]!) / (i + 1);
    }
  }
  for (let j: number = 0; j < features; ++j)
    scale[j] = scale[j] === 0 ? 1 : Math.sqrt(scale[j]! / inputs.length);

  await ready();
  const statistics: Pick<IPhotoModel, "gram" | "cross"> = tidy(
    (): Pick<IPhotoModel, "gram" | "cross"> => {
      const x: Tensor2D = tensor2d(
        inputs.map((row: number[]): number[] =>
          row.map((v: number, j: number): number => (v - mean[j]!) / scale[j]!),
        ),
      );
      const y: Tensor2D = tensor2d(
        targets.map((row: number[]): number[] =>
          row.map((v: number, j: number): number => v - intercept[j]!),
        ),
      );
      return {
        gram: matMul<Tensor2D>(x, x, true).arraySync(),
        cross: matMul<Tensor2D>(y, x, true).arraySync(),
      };
    },
  );
  return { mean, scale, intercept, ...statistics };
}
