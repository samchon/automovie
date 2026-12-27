import { COVERAGE_WEIGHTS } from "./COVERAGE_WEIGHTS";
import type { ICoverageMipmap } from "./ICoverageMipmap";

/**
 * List the alpha scale above which each sample of a cutout image passes the cutoff, by
 * the samples of `measureAlphaCoverage`.
 *
 * A scaled alpha is cut to one, so a sample rises with the scale in straight pieces that
 * only become flatter. The scale is therefore found from below: from the piece at zero,
 * each piece leads to the next until one holds the scale that it leads to.
 *
 * @returns One scale for each sample, `Infinity` where no scale lets it pass. Empty for
 *   an image one texel wide or high.
 */
export function listAlphaScales(
  { data, width, height }: ICoverageMipmap,
  cutoff: number,
): Float64Array {
  const scales: Float64Array = new Float64Array(
    Math.max(0, (width - 1) * (height - 1)),
  );
  const corners: Float64Array = new Float64Array(4);
  let at: number = 0;
  for (let y: number = 0; y < height - 1; ++y)
    for (let x: number = 0; x < width - 1; ++x) {
      const i: number = 4 * (y * width + x) + 3;
      const j: number = i + 4 * width;
      corners[0] = data[i]! / 255;
      corners[1] = data[i + 4]! / 255;
      corners[2] = data[j]! / 255;
      corners[3] = data[j + 4]! / 255;
      let scale: number = 0;
      for (let cut: number = -1;;) {
        let whole: number = 0;
        let rising: number = 0;
        let count: number = 0;
        for (let corner: number = 0; corner < 4; ++corner)
          if (scale * corners[corner]! >= 1) {
            whole += COVERAGE_WEIGHTS[corner]!;
            ++count;
          } else rising += COVERAGE_WEIGHTS[corner]! * corners[corner]!;
        if (rising === 0 && whole <= cutoff) {
          scale = Infinity;
          break;
        }
        if (count === cut || whole >= cutoff) break;
        cut = count;
        scale = (cutoff - whole) / rising;
      }
      scales[at++] = scale;
    }
  return scales;
}
