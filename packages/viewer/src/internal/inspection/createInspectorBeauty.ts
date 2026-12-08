import {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
} from "@automovie/render";

import type { IInspectorBeauty } from "./IInspectorBeauty";

/**
 * Create the beauty picture's response and indirect stages, in that order.
 */
export function createInspectorBeauty(): IInspectorBeauty {
  const response: AutoMovieRenderFilmResponseStage =
    new AutoMovieRenderFilmResponseStage();
  const indirect: AutoMovieRenderFilmIndirectStage =
    new AutoMovieRenderFilmIndirectStage();
  return { response, indirect };
}
