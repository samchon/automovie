import type * as THREE from "three";

import type { IAutoMovieRenderAccumulateFilmSamplesProps } from "../../draw/IAutoMovieRenderAccumulateFilmSamplesProps";
import type { IBeautyDisplay } from "./IBeautyDisplay";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { ITransitionDisplays } from "./ITransitionDisplays";

/**
 * The draw page's film picture: the stages that give a subject's beauty pass
 * its optics and shading, and the held layers a transition composites.
 *
 * {@link createDrawBeauty} opens one on the page's renderer;
 * {@link sampleDrawBeauty} places a layer and accumulates its samples,
 * {@link drawBeautyLayer} draws it, {@link drawBeautyPlate} draws the
 * `graphics` plate, {@link holdBeautyLayer} and {@link compositeBeautyLayers}
 * hand a transition's layers to the held displays,
 * {@link drawBeautyOverlay} draws their overlay and {@link disposeDrawBeauty}
 * releases every stage.
 */
export interface IDrawBeauty {
  /** The page's renderer. */
  readonly renderer: THREE.WebGLRenderer;

  /** The stage giving a subject's optics their response. */
  readonly response: IFilmResponseStage;

  /** The multisampled frame of a subject without optics. */
  readonly display: IBeautyDisplay;

  /** The stage measuring a subject's indirect shading around each sample. */
  readonly indirect: IFilmIndirectStage;

  /** The camera a lens sample is drawn through, its eye on the aperture. */
  readonly lens: THREE.PerspectiveCamera;

  /** The held layers of a transition. */
  readonly displays: ITransitionDisplays;

  /**
   * The response stage's sample accumulation as `accumulateFilmSamples` takes
   * it, bound once when the picture opens.
   */
  readonly accumulation: IAutoMovieRenderAccumulateFilmSamplesProps["stage"];
}
