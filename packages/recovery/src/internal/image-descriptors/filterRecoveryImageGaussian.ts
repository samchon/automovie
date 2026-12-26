import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Filter a borrowed finite row-major grayscale raster with sigma in pixels.
 *
 * The kernels are separable sampled Gaussians, truncated at four sigma with
 * half-sample reflection at the edges, as `scipy.ndimage.gaussian_filter`
 * documents. A first derivative uses the Gaussian's own derivative, not a
 * finite difference of a blur.
 *
 * @reference [SciPy](https://github.com/scipy/scipy): the width and the edges of its
 * filter
 * @param source The raster; it is only read.
 * @param width The raster's width in pixels.
 * @param height The raster's height in pixels.
 * @param sigma The Gaussian's standard deviation in pixels.
 * @param derivative The axis to differentiate along, or `none`.
 * @returns A new filtered raster of the same size.
 * @see https://docs.scipy.org/doc/scipy/reference/generated/scipy.ndimage.gaussian_filter.html
 */
export function filterRecoveryImageGaussian(
  source: Float64Array,
  width: number,
  height: number,
  sigma: number,
  derivative: "none" | "x" | "y" = "none",
): Float64Array {
  const radius: number = Math.round(4 * sigma);
  const kernelSize: number = 2 * radius + 1;
  const gaussian: Float64Array = new Float64Array(kernelSize);
  let total: number = 0;
  for (let offset: number = -radius; offset <= radius; offset++) {
    const scaled: number = offset / sigma;
    const value: number = AutoMovieGeometryMath.exp(-0.5 * scaled * scaled);
    gaussian[offset + radius] = value;
    total += value;
  }
  for (let at: number = 0; at < kernelSize; at++)
    gaussian[at] = gaussian[at]! / total;
  let differentiated: Float64Array = gaussian;
  if (derivative !== "none") {
    differentiated = new Float64Array(kernelSize);
    const invSigma2: number = 1 / (sigma * sigma);
    for (let at: number = 0; at < kernelSize; at++)
      differentiated[at] = gaussian[at]! * ((at - radius) * invSigma2);
  }
  const verticalWeights: Float64Array =
    derivative === "y" ? differentiated : gaussian;
  const horizontalWeights: Float64Array =
    derivative === "x" ? differentiated : gaussian;
  function reflected(at: number, length: number): number {
    const period: number = 2 * length;
    const wrapped: number = ((at % period) + period) % period;
    return wrapped < length ? wrapped : period - wrapped - 1;
  }
  // Apply vertical then horizontal, matching the numerical observation chart.
  const intermediate: Float64Array = new Float64Array(source.length);
  const result: Float64Array = new Float64Array(source.length);
  const rowBases: Int32Array = new Int32Array(kernelSize);
  const topEnd: number = radius < height ? radius : height;
  const botStart: number = height - radius > topEnd ? height - radius : topEnd;
  for (let y: number = 0; y < height; y++) {
    if (y >= topEnd && y < botStart) {
      let baseRow: number = (y - radius) * width;
      for (let k: number = 0; k < kernelSize; k++, baseRow += width)
        rowBases[k] = baseRow;
    } else {
      for (let k: number = 0; k < kernelSize; k++)
        rowBases[k] = reflected(y + k - radius, height) * width;
    }
    const outRow: number = y * width;
    const w0: number = verticalWeights[0]!;
    const r0: number = rowBases[0]!;
    for (let x: number = 0; x < width; x++)
      intermediate[outRow + x] = source[r0 + x]! * w0;
    for (let k: number = 1; k < kernelSize; k++) {
      const wk: number = verticalWeights[k]!;
      const rk: number = rowBases[k]!;
      for (let x: number = 0; x < width; x++)
        intermediate[outRow + x] =
          intermediate[outRow + x]! + source[rk + x]! * wk;
    }
  }
  const leftEnd: number = radius < width ? radius : width;
  const rightStart: number = width - radius > leftEnd
    ? width - radius
    : leftEnd;
  for (let y: number = 0; y < height; y++) {
    const rowOff: number = y * width;
    for (let x: number = 0; x < leftEnd; x++) {
      let value: number = 0;
      for (let offset: number = -radius; offset <= radius; offset++)
        value +=
          intermediate[rowOff + reflected(x + offset, width)]! *
          horizontalWeights[offset + radius]!;
      result[rowOff + x] = value;
    }
    for (let x: number = leftEnd; x < rightStart; x++) {
      let value: number = 0;
      const base: number = rowOff + x - radius;
      for (let k: number = 0; k < kernelSize; k++)
        value += intermediate[base + k]! * horizontalWeights[k]!;
      result[rowOff + x] = value;
    }
    for (let x: number = rightStart; x < width; x++) {
      let value: number = 0;
      for (let offset: number = -radius; offset <= radius; offset++)
        value +=
          intermediate[rowOff + reflected(x + offset, width)]! *
          horizontalWeights[offset + radius]!;
      result[rowOff + x] = value;
    }
  }
  return result;
}
