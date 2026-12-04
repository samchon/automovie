import type { AutoMovieInspectionShade } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieDrawBeauty } from "../internal/film-compositing/AutoMovieDrawBeauty";
import type { AutoMovieRenderFilmAlpha } from "../scene/AutoMovieRenderFilmAlpha";
import type { IAutoMovieRenderFilmResponseRenderer } from "../scene/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderDrawScene } from "./IAutoMovieRenderDrawScene";

export { AutoMovieRenderDrawFilm } from "../internal/draw-session/AutoMovieRenderDrawFilm";

declare module "../internal/draw-session/AutoMovieRenderDrawFilm" {
  namespace AutoMovieRenderDrawFilm {
    /**
     * What a picture needs of its renderer: the film response's drawing, a render
     * target and clearing.
     */
    export type IRenderer = IAutoMovieRenderFilmResponseRenderer &
      Pick<THREE.WebGLRenderer, "clear">;

    /** What one draw call's picture is drawn with. */
    export interface IProps<TRenderer extends IRenderer = THREE.WebGLRenderer> {
      /** The subject's name, which a refusal names. */
      name: string;

      /** The created subject. */
      scene: IAutoMovieRenderDrawScene<TRenderer>;

      /** The page's renderer, which `beforeDraw` and a cleared picture use. */
      renderer: TRenderer;

      /** The beauty stages, the graphics plate and the held layers. */
      beauty: Pick<
        AutoMovieDrawBeauty,
        "sample" | "draw" | "plate" | "hold" | "composite"
      >;

      /**
       * The call's shade; `beauty` and `graphics` are drawn by `draw`, every
       * other pass by the host.
       */
      shade: AutoMovieInspectionShade;

      /** The drawn second. */
      seconds: number;

      /** Drawn raster width in pixels. */
      width: number;

      /** Drawn raster height in pixels. */
      height: number;

      /** How a beauty picture's alpha is kept; absent draws it opaque. */
      alpha?: AutoMovieRenderFilmAlpha;

      /**
       * Whether the composite falls toward alpha 0: a transparent picture or the
       * graphics plate.
       */
      transparent: boolean;

      /**
       * Whether the picture is the film picture: a delivered or plain `beauty`
       * picture or `graphics` plate, which composites transitions and, in
       * `beauty`, accumulates samples.
       */
      film: boolean;

      /** The drawing camera at an output second, after its placement. */
      camera: (seconds: number) => THREE.Camera;

      /** Size the canvas to the drawn raster and set its clear alpha. */
      configureRaster: () => void;

      /** End the current inspection before the picture places the subject. */
      restore: () => void;
    }
  }
}
