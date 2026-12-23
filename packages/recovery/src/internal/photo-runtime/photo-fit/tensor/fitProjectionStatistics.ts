import "@tensorflow/tfjs-backend-cpu";
import {
  matMul,
  ready,
  tensor2d,
  tidy,
  type Tensor2D,
} from "@tensorflow/tfjs-core";

/** Center positive projected spans and unit-interval responses for ridge regression. */
export async function fitProjectionStatistics(
  inputs: number[][], targets: number[][], features: number, outputs: number,
) {
  if (inputs.length < 2 || inputs.length !== targets.length)
    throw new Error("Supply at least two paired projection and target rows.");
  const mean: number[] = new Array(features).fill(0);
  const scale: number[] = new Array(features).fill(0);
  const intercept: number[] = new Array(outputs).fill(0);
  for (let i = 0; i < inputs.length; ++i) {
    const widths: number[] = inputs[i];
    const controls: number[] = targets[i];
    if (widths.length !== features || controls.length !== outputs)
      throw new Error(`Expected ${features} widths and ${outputs} controls at row ${i}.`);
    // Welford (1962), Corrected Sums of Squares and Products.
    for (let j = 0; j < features; ++j) {
      const x: number = widths[j];
      const width: number = Math.fround(x);
      // Detects float32 conversion overflow.
      if (width <= 0 || width === Infinity)
        throw new Error(`Invalid projection width at row ${i}, column ${j}.`);
      const delta: number = x - mean[j];
      mean[j] += delta / (i + 1);
      scale[j] += delta * (x - mean[j]);
    }
    for (let j = 0; j < outputs; ++j) {
      const y: number = controls[j];
      if (y < 0 || y > 1)
        throw new Error(`Invalid MPFB control at row ${i}, column ${j}.`);
      intercept[j] += (y - intercept[j]) / (i + 1);
    }
  }
  for (let j = 0; j < features; ++j)
    scale[j] = scale[j] === 0 ? 1 : Math.sqrt(scale[j] / inputs.length);

  await ready();
  const statistics = tidy(() => {
    const x: Tensor2D = tensor2d(
      inputs.map((row: number[]): number[] =>
        row.map((v: number, j: number): number => (v - mean[j]) / scale[j]),
      ),
    );
    const y: Tensor2D = tensor2d(
      targets.map((row: number[]): number[] =>
        row.map((v: number, j: number): number => v - intercept[j]),
      ),
    );
    return {
      gram: matMul<Tensor2D>(x, x, true).arraySync(),
      cross: matMul<Tensor2D>(y, x, true).arraySync(),
    };
  });
  return { mean, scale, intercept, ...statistics };
}
