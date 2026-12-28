import {
  AutoMovieRenderDrawFilm,
  AutoMovieRenderFilmDisplay,
  AutoMovieRenderInspection,
} from "@automovie/render";
import type * as THREE from "three";

import type { IInspectorStages } from "./IInspectorStages";

/**
 * Create the stages the inspector's pictures are drawn through on its renderer,
 * or null when that is not a WebGL one.
 */
export function createInspectorStages(
  compositor: THREE.WebGLRenderer | null,
): IInspectorStages {
  return {
    film: compositor && AutoMovieRenderDrawFilm.openStages(compositor),
    display: new AutoMovieRenderFilmDisplay(),
    shade: AutoMovieRenderInspection.prepareShadeDraw(),
  };
}
