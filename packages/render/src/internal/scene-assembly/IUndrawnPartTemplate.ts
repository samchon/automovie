import type { IAutoMovieModelPart } from "@automovie/interface";

/** An authored placement whose geometry preparation yielded no surface. */
export interface IUndrawnPartTemplate {
  readonly part: IAutoMovieModelPart;
  readonly geometry: null;
}
