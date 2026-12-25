import type { ICoverageMipmap } from "./ICoverageMipmap";
import { estimateAlphaCoverageScale } from "./estimateAlphaCoverageScale";
import { halveCoverageMipmap } from "./halveCoverageMipmap";
import { measureAlphaCoverage } from "./measureAlphaCoverage";

/**
 * Build the mip chain of a cutout image so each level keeps the base coverage.
 *
 * Averaging alpha drops thin strands below the cutoff, so a cutout drawn from
 * generated mipmaps thins out with distance. Ported from
 * `ScaleMipMapsAlphaForCoverage` in DirectXTex at 95231b6e (MIT, Copyright (c)
 * Microsoft Corporation), DirectXTex/DirectXTexMipmaps.cpp. The chain averages
 * the unscaled alpha, as the source does by scaling a finished chain.
 *
 * @reference [DirectXTex](https://github.com/microsoft/DirectXTex): the coverage kept
 * in every mipmap
 * @param base The image itself; only read, and returned as the first level.
 * @param cutoff Alpha the test compares with.
 * @param srgb Whether the colour channels hold sRGB values.
 * @returns Every level down to one texel.
 */
export function createCoverageMipmaps(
  base: ICoverageMipmap,
  cutoff: number,
  srgb: boolean,
): ICoverageMipmap[] {
  const target: number = measureAlphaCoverage(base, cutoff, 1);
  const levels: ICoverageMipmap[] = [base];
  let source: ICoverageMipmap = base;
  while (source.width > 1 || source.height > 1) {
    source = halveCoverageMipmap(source, srgb);
    const scale: number = estimateAlphaCoverageScale(source, cutoff, target);
    const data: Uint8Array = source.data.slice();
    for (let i: number = 3; i < data.length; i += 4)
      data[i] = Math.round(Math.min(255, data[i]! * scale));
    levels.push({ data, width: source.width, height: source.height });
  }
  return levels;
}
