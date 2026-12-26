import type {
  IAutoMovieHumanProducts,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ISceneRecipe } from "../catalog/stage";

/** All that a browser needs to draw one example. It is plain data, so a file can hold it. */
export interface IPreparedMotion {
  readonly motion: IAutoMovieStagedMotion;

  /** How each body is drawn, by its id. A body without an entry is drawn from its solids. */
  readonly drawings: ReadonlyMap<string, IPreparedMotion.IDrawing>;

  readonly camera: ISceneRecipe["camera"];
}
export namespace IPreparedMotion {
  /** A polygon person or a model. */
  export type IDrawing =
    | {
      readonly type: "polygon";
      readonly bones: IAutoMovieHumanProducts["polygonBind"];
      readonly humanoid: IAutoMovieHumanProducts["humanoid"];
    }
    | { readonly type: "model"; readonly model: IAutoMovieModel; readonly joints: IAutoMovieModelProducts["joints"] };
}
