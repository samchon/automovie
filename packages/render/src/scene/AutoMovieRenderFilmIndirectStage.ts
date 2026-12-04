import type { IAutoMovieFilmShading } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "./IAutoMovieRenderFilmIndirectRenderer";

export { AutoMovieRenderFilmIndirectStage } from "../internal/film-compositing/AutoMovieRenderFilmIndirectStage";

declare module "../internal/film-compositing/AutoMovieRenderFilmIndirectStage" {
  namespace AutoMovieRenderFilmIndirectStage {
    /** Inputs for measuring one second's shading and drawing its beauty pass. */
    export interface IDrawProps {
      /** The renderer; its current target receives the beauty pass. */
      renderer: IAutoMovieRenderFilmIndirectRenderer;
      /** The scene drawn. */
      scene: THREE.Scene;
      /** The beauty camera. */
      camera: THREE.Camera;
      /** The film's shading at the second; absent draws plainly. */
      shading: IAutoMovieFilmShading | undefined;
      /** Whether the film supplies optics at the second. */
      optics: boolean;
      /** The drawn second, which a refusal names. */
      seconds: number;
      /** Beauty raster width in pixels. */
      width: number;
      /** Beauty raster height in pixels. */
      height: number;
      /**
       * Accumulation sample index of #4078's sub-frame loop; 0 for a single
       * sample.
       */
      sample: number;
    }
  }
}
