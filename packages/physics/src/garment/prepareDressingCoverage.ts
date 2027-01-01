import type {
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { createCoverageReader } from "../internal/dressing/createCoverageReader";

/**
 * Prepare a binding-owned coverage reader that clips neutral triangles into
 * ordered rational patch templates once per region and clones those mutable
 * masks when a posed evaluation needs clipping.
 *
 * Invalid-bound findings remain positioned at the exact triangle where they
 * occur so earlier posed failures still report in original order. A complete
 * direct cover can be reused when the posed face and all eligible panels
 * are unchanged and no contributor callback is requested. Hollow depth
 * always uses the current skin and draw buffers.
 */
export function prepareDressingCoverage(
  wearer: IAutoMovieModelProducts["wearer"],
  layers: readonly IAutoMovieGarmentStretchFit.ILayer[],
  coverage: IAutoMovieGarmentCoverage,
  selected?: ReadonlySet<number>,
): (
  skin: ArrayLike<number>,
  buffers: readonly ArrayLike<number>[],
  covered?: (triangle: number, layer: string) => void,
  bare?: (region: number, triangle: number, depth: number, detail: string) => void,
  work?: IAutoMovieWorkObserver,
) => IAutoMovieGarmentStretchFit.IReport {
  return createCoverageReader(wearer, layers, coverage, selected);
}
