import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSolver,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bearGarments } from "../internal/dressing/bearGarments";
import { placeGarmentLayers } from "../internal/dressing/placeGarmentLayers";

/**
 * Place rigid charts directly and settle held or sewn panels with the shell solver.
 *
 * A rigid chart preserves both yarn lengths. A seam whose endpoints still
 * disagree requires a drape solution and cannot be averaged into contact.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): a panel placed
 *   as a rigid chart
 *
 * What is wrong with a layer is told beside the layers that could be placed. A layer that has no place is left out by
 * itself, and the next one lies on those that are there. A garment that the solver could not bring to rest, or that does
 * not fit, is worn as well as it can be. A wearer whose left side is not known wears nothing.
 *
 * @param layers The supports of the cuts, innermost first. Each may state its `index` in the dressing, which the findings
 *   name. Absent: its place in this list.
 * @param deviation Largest metres by which the coarser skin that bears a sewn garment may leave the drawn one. A value
 *   that is no distance is told, and the usual one is taken.
 * @param bear Reduces the wearer to that coarser skin. Absent: it is reduced anew.
 */
export function placeDressingLayers(
  wearer: IAutoMovieModelProducts["wearer"],
  layers: readonly (Pick<IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>,
    "id" | "at" | "clearance" | "fabric" | "stretch" | "fastened" | "gravity" | "moves"> & { readonly index?: number })[],
  cuts: readonly IAutoMovieGarmentCut[],
  centers: Readonly<Record<string, IAutoMovieVector3>>,
  vertices?: readonly number[],
  solver?: IAutoMovieGarmentSolver,
  stance: IAutoMovieModelProducts.ILayer["stance"] = [],
  deviation?: number,
  bear: typeof bearGarments = bearGarments,
): IAutoMovieResult<
  IAutoMovieModelProducts["layers"],
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieModelProducts["layers"]
> {
  return placeGarmentLayers(wearer, layers, cuts, centers, vertices, solver, stance, deviation, bear);
}
