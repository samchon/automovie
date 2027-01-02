import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { createDressingFit } from "../internal/dressing/createDressingFit";

/**
 * Bind each supported patch once. The skin carries a sewn garment into a pose,
 * and there the solver settles it on the skin and on those beneath it. Preserve
 * physical solver coordinates for extension, separation, contact and coverage
 * verdicts, and also gate the requested binary32 draw buffers independently.
 * On request a solver also measures how each garment lies on the skin and on
 * those beneath it.
 *
 * A layer that cannot be drawn is left out by itself, and a region that no layer covers
 * keeps none from being bound. Both are told beside the fit.
 *
 * @param declarations The declared layers, of which some may not be placed.
 * @param solver Without one, a sewn garment is drawn only on a skin that moves as one piece.
 */
export function bindDressingFit(
  wearer: IAutoMovieModelProducts["wearer"],
  declarations: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  placed: IAutoMovieModelProducts["layers"],
  coverage: IAutoMovieDressing["coverage"],
  vertices?: readonly number[],
  covered?: (triangle: number, layer: string) => void,
  solver?: IAutoMovieGarmentSolver,
): IAutoMovieResult<
  IAutoMovieGarmentStretchFit,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieGarmentStretchFit
> {
  return createDressingFit(wearer, declarations, placed, coverage, vertices, covered, solver);
}
