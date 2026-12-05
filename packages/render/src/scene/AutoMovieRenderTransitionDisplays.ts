import type { IAutoMovieFilmBeautyLayer } from "@automovie/interface";

export { AutoMovieRenderTransitionDisplays } from "../internal/film-compositing/AutoMovieRenderTransitionDisplays";

declare module "../internal/film-compositing/AutoMovieRenderTransitionDisplays" {
  namespace AutoMovieRenderTransitionDisplays {
    /** A beauty layer whose picture was held in one copy slot. */
    export interface IHeldLayer extends IAutoMovieFilmBeautyLayer {
      /** The copy slot the layer's picture was held in. */
      slot: number;
    }
  }
}
