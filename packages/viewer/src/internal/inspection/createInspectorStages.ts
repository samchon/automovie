import {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderInspection,
} from "@automovie/render";

import type { IInspectorStages } from "./IInspectorStages";

/**
 * Create the stages the inspector's pictures are drawn through.
 */
export function createInspectorStages(): IInspectorStages {
  return {
    response: new AutoMovieRenderFilmResponseStage(),
    indirect: new AutoMovieRenderFilmIndirectStage(),
    shade: AutoMovieRenderInspection.prepareShadeDraw(),
  };
}
