import type {
  IAutoMovieFilmColorLayer,
  IAutoMovieFilmOptics,
  IAutoMovieInspectionPass,
  IAutoMoviePlanFilmSamples,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IDrawFilm } from "../internal/draw-session/IDrawFilm";
import * as clearFillerModule from "../internal/draw-session/clearFiller";
import { createDrawFilm } from "../internal/draw-session/createDrawFilm";
import { prepareDrawFilm } from "../internal/draw-session/prepareDrawFilm";
import { shareDrawFilms } from "../internal/draw-session/shareDrawFilms";
import type { IDrawBeautyLayer } from "../internal/film-compositing/IDrawBeautyLayer";
import type { IDrawBeautyPlateProps } from "../internal/film-compositing/IDrawBeautyPlateProps";
import type { IDrawBeautyProps } from "../internal/film-compositing/IDrawBeautyProps";
import { accumulateFilmSamples } from "../internal/film-compositing/accumulateFilmSamples";
import { admitSampleDrawCamera } from "../internal/film-compositing/admitSampleDrawCamera";
import { openFilmStages } from "../internal/film-compositing/openFilmStages";
import type { AutoMovieRenderTransitionDisplays } from "../scene/animation/AutoMovieRenderTransitionDisplays";
import type { AutoMovieRenderFilmAlpha } from "../scene/lighting/AutoMovieRenderFilmAlpha";
import type { IAutoMovieRenderFilmResponseRenderer } from "../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderPass } from "../scene/viewer/IAutoMovieRenderPass";
import type { AutoMovieRenderDraw } from "./AutoMovieRenderDraw";
import type { IAutoMovieRenderAccumulateFilmSamplesProps } from "./IAutoMovieRenderAccumulateFilmSamplesProps";
import type { IAutoMovieRenderDrawScene } from "./IAutoMovieRenderDrawScene";

/**
 * One draw call's picture of a subject: which shot it shows, and for a film
 * picture its transition's layers and its shutter and lens samples.
 *
 * The constructor plans the drawn second by `AutoMovieRenderDraw.planPicture`:
 * the shown layer is the shot the picture shows most of, or outside every
 * transition the entry live at the second. The host's
 * `AutoMovieRenderDrawPlacement` places that shot last, so every record of the
 * frame, from marks and trails to diagnostics, the camera and every
 * structural pass, follows the shot on screen; `byShot` says whether it is a
 * transition's outgoing shot, placed by `seekShot`. A refused plan throws from
 * the constructor.
 *
 * A film picture is one in a pass that mixes shots, drawn as the delivered
 * film. Inside a transition it composites the planned layers by their weights,
 * the `graphics` plate exactly as the `beauty` picture, so a plate composited in
 * post matches the film through a dissolve or a fade. `prepare`, before the host
 * places the shown layer, places, draws and holds every other layer of positive
 * weight under the pass, the outgoing shot in slot 0 and the live entry in slot
 * 1. A film picture in a pass that averages samples, of a subject with optics,
 * then accumulates the shown layer's shutter and lens samples, each placed on
 * that layer's own entry clock, so a frame at a hard cut integrates only the
 * incoming shot. Each placement, a layer's or a sample's, runs the subject's
 * `beforeDraw` right after it, before any pass applies, and the canvas's clear
 * alpha is set before any sample is drawn.
 * A layer of weight 0, the live entry on a dissolve's first frame or at a
 * fade's midpoint, is neither sampled nor drawn; when it is the shown layer,
 * the host still places it for the frame's records.
 *
 * `draw`, once the host has placed the shown layer, draws it through the given
 * camera with the samples `prepare` accumulated and, for a transition, holds it
 * and composites the held layers onto the canvas, toward alpha 0 for a
 * transparent picture; a picture none of whose layers has weight, a fade's
 * midpoint, is the cleared canvas, black or transparent. Any other picture is
 * drawn as one placement. A page that shows several pictures of one second opens
 * the stages by `openStages` and prepares the pictures together by `share`.
 */
export class AutoMovieRenderDrawFilm<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer = THREE.WebGLRenderer,
> {
  /** The layers a film picture composites, or null for one placement. */
  public readonly layers: IAutoMoviePlaybackLayer[] | null;

  /**
   * Whether the shown layer is a transition's outgoing shot, which `seekShot`
   * places off the film clock.
   */
  public readonly byShot: boolean;

  /** The picture's placed entry and shot, or null without a cut. */
  public readonly placed: AutoMovieRenderDraw.IPlanPicture["placed"];

  /** The planned picture this class draws. */
  private readonly film_: IDrawFilm<TRenderer>;

  /**
   * Plan the picture at the drawn second; a refused plan throws.
   *
   * @param picture The second as `AutoMovieRenderDraw.preparePicture` planned
   *   it, which pictures drawn together share; absent plans it here.
   */
  public constructor(
    props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
    picture?: AutoMovieRenderDraw.IPreparedPicture,
  ) {
    this.film_ = createDrawFilm(props, picture);
    this.layers = this.film_.layers;
    this.placed = this.film_.placed;
    this.byShot = this.film_.byShot;
  }

  /**
   * Open the stages that the pictures of one renderer are drawn through, for a
   * page that shows several pictures.
   */
  public static openStages(
    renderer: THREE.WebGLRenderer,
  ): AutoMovieRenderDrawFilm.IStages {
    return openFilmStages(renderer);
  }

  /**
   * Prepare several pictures of one prepared second in place of `prepare`, each
   * layer as one sample.
   *
   * Every layer before the shown one is placed once, by the placement the first
   * composited picture was created with, then drawn and held in each picture that
   * composites. A picture that cannot draw a layer has its error in its place, and
   * the others go on. Rejects when a placement fails.
   *
   * @param pictures The pictures, created with one `picture`.
   * @returns For each picture, in order, its draw operation or its error.
   */
  public static share<TRenderer extends AutoMovieRenderDrawFilm.IRenderer>(
    pictures: readonly AutoMovieRenderDrawFilm<TRenderer>[],
  ): Promise<AutoMovieRenderDrawFilm.Shared[]> {
    return shareDrawFilms(pictures.map(({ film_ }) => film_));
  }

  /**
   * Draw every shutter and lens sample of a frame into its running average,
   * then place the frame's own second again.
   */
  public static accumulateSamples(
    props: IAutoMovieRenderAccumulateFilmSamplesProps,
  ): Promise<IAutoMoviePlanFilmSamples.ISample[]> {
    return accumulateFilmSamples(props);
  }

  /**
   * Admit a camera for multi-sample shutter/lens accumulation.
   *
   * Clears any prior `panorama-one-sample` fault on `camera`, records the
   * warning fault and returns `false` when `sampled` is true and `camera` is a
   * panorama camera, and returns `true` otherwise.
   */
  public static admitSampleCamera(
    camera: THREE.Camera,
    sampled: boolean = true,
  ): boolean {
    return admitSampleDrawCamera(camera, sampled);
  }

  /** Whether the picture composites a transition's layers. */
  public get composites(): boolean {
    return this.layers !== null;
  }

  /**
   * Place, draw and hold every layer of positive weight but the shown one, then
   * accumulate the shown layer's samples, before the host places the shown
   * layer.
   *
   * @returns The draw operation for the placed layer and its held samples.
   */
  public prepare(): Promise<(camera: THREE.Camera) => void> {
    return prepareDrawFilm(this.film_);
  }
}

export namespace AutoMovieRenderDrawFilm {
  /**
   * What a picture needs of its renderer: the film response's drawing, a render
   * target and clearing.
   */
  export type IRenderer = IAutoMovieRenderFilmResponseRenderer &
    Pick<THREE.WebGLRenderer, "clear"> &
    Partial<Pick<THREE.WebGLRenderer, "getClearColor" | "setClearColor" | "getClearAlpha">>;

  /** Clear a source-free interval and restore the renderer for the following shot. */
  export const clearFiller: typeof clearFillerModule.clearFiller = clearFillerModule.clearFiller;

  /**
   * The beauty stages, the graphics plate and the held layers a picture draws
   * through.
   */
  export interface IBeauty {
    /**
     * Place a layer at its drawn second and accumulate its shutter and lens
     * samples when its optics there have `samples`; resolves to those optics,
     * or undefined for a layer drawn as one sample.
     */
    sample(props: IDrawBeautyLayer): Promise<IAutoMovieFilmOptics | undefined>;

    /** Draw the placed layer onto the canvas through its camera. */
    draw(props: IDrawBeautyProps): void;

    /**
     * Draw one sample of the placed scene through its optics onto the canvas,
     * without the film's indirect light, keeping its alpha, such as the
     * `graphics` plate.
     */
    plate(props: IDrawBeautyPlateProps): void;

    /** Copy the canvas picture of one transition layer into `slot`. */
    hold(slot: number): void;

    /** Composite the held layers of a transition and any plain colour onto the canvas. */
    composite(
      layers: readonly (AutoMovieRenderTransitionDisplays.IHeldLayer | IAutoMovieFilmColorLayer)[],
      transparent: boolean,
    ): void;
  }

  /** The beauty stages with the held layers of one picture. */
  export interface IHeldBeauty extends IBeauty {
    /** The scene `over` draws over the composite, such as its witness cubes. */
    readonly overlay: THREE.Scene;

    /** Draw `overlay` over the canvas through `camera`, without clearing. */
    over(camera: THREE.Camera): void;

    /** Release the held layers, not the stages. */
    dispose(): void;
  }

  /** The beauty stages of one renderer. */
  export interface IStages {
    /** Give one picture the stages with held layers of its own. */
    open(): IHeldBeauty;

    /** Release the stages and what they keep for the renderer. */
    dispose(): void;
  }

  /** One picture of several prepared together. */
  export type Shared = IShared | IUnshared;

  /** A picture whose layers before the shown one are held. */
  export interface IShared {
    readonly success: true;

    /** Draw the picture once the shown layer is placed. */
    readonly draw: (camera: THREE.Camera) => void;
  }

  /** A picture that could not draw one of its layers. */
  export interface IUnshared {
    readonly success: false;

    /** What the drawing threw. */
    readonly error: unknown;
  }

  /** What one draw call's picture is drawn with. */
  export interface IProps<TRenderer extends IRenderer = THREE.WebGLRenderer> {
    /** The subject's name, which a refusal names. */
    name: string;

    /** The created subject. */
    scene: IAutoMovieRenderDrawScene<TRenderer>;

    /** The page's renderer, which `beforeDraw` and a cleared picture use. */
    renderer: TRenderer;

    /** The beauty stages, the graphics plate and the held layers. */
    beauty: IBeauty;

    /** The pass the picture is drawn in, whose traits decide how. */
    pass: IAutoMovieRenderPass;

    /** A value for each parameter of the pass. */
    values: IAutoMovieInspectionPass.IValues;

    /**
     * Draw the placed scene, with the pass applied, in a pass the film's
     * response does not draw.
     */
    surface: (camera: THREE.Camera) => void;

    /** The drawn second. */
    seconds: number;

    /** Drawn raster width in pixels. */
    width: number;

    /** Drawn raster height in pixels. */
    height: number;

    /**
     * Drawn pixels per side of an output pixel, which the raster includes; one
     * when absent. With optics each such block is averaged as linear light
     * before the camera's response.
     */
    supersample?: number;

    /** How an opaque pass's alpha is kept; absent draws it opaque. */
    alpha?: AutoMovieRenderFilmAlpha;

    /**
     * Whether the composite falls toward alpha 0, by the call or by the pass.
     */
    transparent: boolean;

    /**
     * Whether the picture is the film picture, which composites transitions and
     * accumulates the samples of a pass that averages them.
     */
    film: boolean;

    /** The drawing camera at an output second, after its placement. */
    camera: (seconds: number) => THREE.Camera;

    /**
     * Told the camera of every layer held before the shown one, in composition
     * order, before the next placement moves that camera.
     */
    held?: (camera: THREE.Camera) => void;

    /**
     * Told after each shutter or lens sample how many of a layer's are drawn, of
     * how many.
     */
    taken?: (drawn: number, of: number) => void;

    /** Size the canvas to the drawn raster and set its clear alpha. */
    configureRaster: () => void;

    /** End the current inspection before the picture places the subject. */
    restore: () => void;

    /** Write uncut linear light (pre-tone-curve) into the bound half-float target. */
    uncut?: boolean;

    /** Render through the half-float response stage without 8-bit dithering. */
    deep?: boolean;
  }
}
