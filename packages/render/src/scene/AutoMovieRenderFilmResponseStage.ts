import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderFilmAlpha } from "./AutoMovieRenderFilmAlpha";
import type { IAutoMovieRenderFilmResponseRenderer } from "./IAutoMovieRenderFilmResponseRenderer";

export { AutoMovieRenderFilmResponseStage } from "../internal/film-compositing/AutoMovieRenderFilmResponseStage";

declare module "../internal/film-compositing/AutoMovieRenderFilmResponseStage" {
  namespace AutoMovieRenderFilmResponseStage {
    /** Inputs for drawing a scene with the film's response. */
    export interface IDrawProps {
      /** The renderer, whose current target receives the picture. */
      renderer: IAutoMovieRenderFilmResponseRenderer;
      /** The scene drawn. */
      scene: THREE.Scene;
      /** The camera drawn through. */
      camera: THREE.Camera;
      /** The film's response at the drawn second; absent draws plainly. */
      optics: IAutoMovieFilmOptics | undefined;
      /** The drawn second, which a refusal of `optics` names. */
      seconds: number;
      /** Drawn raster width in pixels. */
      width: number;
      /** Drawn raster height in pixels. */
      height: number;
      /**
       * True when `accumulate` has just averaged this second's sub-frame samples
       * into the linear target: step 1 is skipped and the response is given to
       * that average, whose depth is the last sample's. Absent or false renders
       * the scene once.
       */
      accumulated?: boolean;
      /**
       * How the picture's alpha is kept, for a picture drawn over a transparent
       * clear; absent writes an opaque picture, alpha 1, as before alpha was
       * carried.
       */
      alpha?: AutoMovieRenderFilmAlpha;
    }

    /** Which sub-frame sample of one second `accumulate` renders. */
    export interface IAccumulationSample {
      /** The film's response at the frame's second. */
      optics: IAutoMovieFilmOptics;
      /** This sample's index, from 0. */
      index: number;
      /** The number of samples of the second, at least 2. */
      count: number;
    }
  }
}
