import type { ICoverageMipmap } from "./ICoverageMipmap";
import { listAlphaScales } from "./listAlphaScales";

/**
 * Alpha scale that brings a cutout image to a wanted coverage.
 *
 * Ported from `EstimateAlphaScaleForCoverage` in DirectXTex at 95231b6e (MIT,
 * Copyright (c) Microsoft Corporation), DirectXTex/DirectXTexMipmaps.cpp: ten
 * bisections between zero and four, starting from one. The image is read once for the
 * scale at which each of its samples begins to pass, so a bisection only counts these.
 *
 * @reference [DirectXTex](https://github.com/microsoft/DirectXTex): the search of the
 * alpha scale
 */
export function estimateAlphaCoverageScale(
  image: ICoverageMipmap,
  cutoff: number,
  target: number,
): number {
  const passes: Float64Array = listAlphaScales(image, cutoff);
  let least: number = 0;
  let most: number = 4;
  let scale: number = 1;
  for (let step: number = 0; step < 10; ++step) {
    let count: number = 0;
    for (let at: number = 0; at < passes.length; ++at)
      if (passes[at]! < scale) ++count;
    const coverage: number = passes.length ? count / passes.length : 0;
    if (coverage < target) least = scale;
    else if (coverage > target) most = scale;
    else break;
    scale = (least + most) / 2;
  }
  return scale;
}
