import type {
  IAutoMovieFilmBeautyLayer,
  IAutoMovieFilmStack,
} from "@automovie/interface";

/** A drawn layer of a film picture, with the window it may be limited to. */
export interface IMixedLayer extends IAutoMovieFilmBeautyLayer {
  /** The part of the film to which the layer is limited. Absent, all of it. */
  window?: IAutoMovieFilmStack.IWindow;
}
