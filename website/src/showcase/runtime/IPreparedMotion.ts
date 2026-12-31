import type {
  IAutoMovieErrorBase,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ISceneRecipe } from "../catalog/stage";

/** All that a browser needs to draw one example. It is plain data, so a file can hold it. */
export interface IPreparedMotion {
  readonly findings: readonly IAutoMovieErrorBase[];
  /** Missed and unverified checks, separate from the compiler's finding counts. */
  readonly checks: readonly string[];
  readonly motion: IAutoMovieStagedMotion;

  /** How each body is drawn, by its id. A body without an entry is drawn from its solids. */
  readonly drawings: ReadonlyMap<string, IPreparedMotion.IDrawing>;

  readonly camera: ISceneRecipe["camera"];
}
export namespace IPreparedMotion {
  /** The model that shows a body. */
  export interface IDrawing {
    readonly model: IAutoMovieModel;

    /** The parts that each link carries. Absent for a polygon person, whose links are all drawn. */
    readonly joints?: IAutoMovieModelProducts["joints"];
  }
}
