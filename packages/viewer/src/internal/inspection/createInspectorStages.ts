import {
  AutoMovieRenderFilmDisplay,
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderInspection,
} from "@automovie/render";
import * as THREE from "three";

import type { IInspectorStages } from "./IInspectorStages";

/**
 * Create the stages the inspector's pictures are drawn through.
 */
export function createInspectorStages(): IInspectorStages {
  return {
    response: new AutoMovieRenderFilmResponseStage(),
    display: new AutoMovieRenderFilmDisplay(),
    lens: new THREE.PerspectiveCamera(),
    indirect: new AutoMovieRenderFilmIndirectStage(),
    shade: AutoMovieRenderInspection.prepareShadeDraw(),
  };
}
