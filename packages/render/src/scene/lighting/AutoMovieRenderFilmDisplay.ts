import type * as THREE from "three";

import { SUPERSAMPLE } from "../../internal/draw-session/SUPERSAMPLE";
import type { IBeautyDisplay } from "../../internal/film-compositing/IBeautyDisplay";
import type { IDisplayReduction } from "../../internal/film-compositing/IDisplayReduction";
import { createBeautyDisplay } from "../../internal/film-compositing/createBeautyDisplay";
import { createDisplayReduction } from "../../internal/film-compositing/createDisplayReduction";
import { disposeBeautyDisplay } from "../../internal/film-compositing/disposeBeautyDisplay";
import { disposeDisplayReduction } from "../../internal/film-compositing/disposeDisplayReduction";
import { drawBeautyDisplay } from "../../internal/film-compositing/drawBeautyDisplay";
import { reduceDisplay } from "../../internal/film-compositing/reduceDisplay";
import type { IAutoMovieRenderFramebufferRenderer } from "../viewer/IAutoMovieRenderFramebufferRenderer";
import type { IAutoMovieRenderFilmResponseRenderer } from "./IAutoMovieRenderFilmResponseRenderer";

/**
 * The samples of a pixel of the film's own picture, for a page that shows what
 * the draw page delivers.
 *
 * The draw page's canvas is not smoothed. `draw` gives a scene without optics
 * the multisampled frame it is drawn into there; with optics
 * `AutoMovieRenderFilmResponseStage` has a multisampled frame of its own. The
 * picture is drawn with `SUPERSAMPLE` pixels a side, and `reduce` averages them
 * on the canvas by the rule the delivered pixels are read back with.
 *
 * No GPU resource is made before the first use, and `dispose` releases them.
 */
export class AutoMovieRenderFilmDisplay {
  /** Drawn pixels per side of a delivered pixel where a request states none. */
  public static readonly SUPERSAMPLE: number = SUPERSAMPLE;

  /** The multisampled frame and its copy to the canvas. */
  private readonly display_: IBeautyDisplay;

  /** The canvas's copy and its average. */
  private readonly reduction_: IDisplayReduction;

  /** Make the programs; the frame and the copy are made by their first use. */
  public constructor() {
    this.display_ = createBeautyDisplay();
    this.reduction_ = createDisplayReduction();
  }

  /**
   * Run `draw` on a multisampled frame, then copy its picture and depth over the
   * renderer's current target, which is restored before it returns or throws.
   */
  public draw(
    props: AutoMovieRenderFilmDisplay.IDrawProps,
    draw: () => void,
  ): void {
    drawBeautyDisplay(this.display_, props, draw);
  }

  /**
   * Average each `factor`-by-`factor` block of the canvas as light into the
   * picture of `width` by `height` pixels in its lower left corner.
   *
   * @throws {RangeError} When the factor is no whole number of 1 or more, or
   *   the canvas does not hold the picture.
   */
  public reduce(props: AutoMovieRenderFilmDisplay.IReduceProps): void {
    reduceDisplay(this.reduction_, props);
  }

  /** Release the frame, the copy, the programs and the quads. */
  public dispose(): void {
    disposeBeautyDisplay(this.display_);
    disposeDisplayReduction(this.reduction_);
  }
}
export namespace AutoMovieRenderFilmDisplay {
  /** Where a multisampled frame is drawn, and its size. */
  export interface IDrawProps {
    /** The renderer, whose current target receives the picture. */
    renderer: IAutoMovieRenderFilmResponseRenderer;
    /** Drawn raster width in pixels. */
    width: number;
    /** Drawn raster height in pixels. */
    height: number;
  }

  /** What `reduce` averages. */
  export interface IReduceProps {
    /** The renderer whose canvas holds the drawn picture. */
    renderer: IAutoMovieRenderFramebufferRenderer &
      Pick<
        THREE.WebGLRenderer,
        | "autoClear"
        | "copyFramebufferToTexture"
        | "getDrawingBufferSize"
        | "getPixelRatio"
        | "render"
      >;
    /** Drawn pixels per side of a pixel of the picture. */
    factor: number;
    /** Width of the averaged picture in pixels. */
    width: number;
    /** Height of the averaged picture in pixels. */
    height: number;
  }
}
