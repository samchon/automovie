import type { IAutoMovieFilmShading } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";

export interface IBakeFilmProbesImplementationProps {
  /**
   * The renderer, with its read-back members.
   */
  renderer: IAutoMovieRenderFilmIndirectRenderer;

  /**
   * The scene placed at the drawn second.
   */
  scene: THREE.Scene;

  /**
   * The admitted probes request.
   */
  probes: IAutoMovieFilmShading.IProbes;
}
