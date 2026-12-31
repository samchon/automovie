import type {
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { prepareDressingCoverage } from "./prepareDressingCoverage";

/**
 * Select material points on the neutral triangles, then integrate their
 * posed area. Subtract every certified panel before assigning any residual
 * area to unresolved projections, irrespective of layer order.
 *
 * Skin that no cloth reaches within the standoff may lie in a hollow that taut
 * cloth bridges. There the cloth may stand off by the depth of the hollow more.
 */
export function measureDressingCoverage(
  wearer: IAutoMovieModelProducts["wearer"],
  skin: ArrayLike<number>,
  layers: readonly IAutoMovieGarmentStretchFit.ILayer[],
  buffers: readonly ArrayLike<number>[],
  coverage: IAutoMovieGarmentCoverage,
  selected?: ReadonlySet<number>,
  covered?: (triangle: number, layer: string) => void,
): IAutoMovieGarmentStretchFit.IReport {
  return prepareDressingCoverage(wearer, layers, coverage, selected)(
    skin,
    buffers,
    covered,
  );
}
