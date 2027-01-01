import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieGarmentSolver,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { evaluateDressing } from "../internal/dressing/evaluateDressing";

/**
 * Draw the clothes on the skin at rest, and find which triangles of the skin they cover.
 *
 * Without an admitted fit the layers are drawn where they were placed, and what is wrong stands beside them.
 */
export function coverDressing(
  input: coverDressing.IInput,
  solver?: IAutoMovieGarmentSolver,
  work?: IAutoMovieWorkObserver,
): IAutoMovieResult<coverDressing.IOutput, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, coverDressing.IOutput> {
  return evaluateDressing(input, solver, work);
}

export namespace coverDressing {
  export interface IInput {
    readonly neutral: IAutoMovieModelProducts["wearer"];
    readonly declared: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>;
    readonly placed: IAutoMovieModelProducts["layers"];
    readonly coverage: IAutoMovieDressing["coverage"];
    readonly vertices: readonly number[] | undefined;
  }

  export type IOutput = Pick<IAutoMovieModelProducts["dressed"], "layers" | "report" | "coverage">;
}
