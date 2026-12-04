import type {
  AutoMovieInspectionShade,
  IAutoMovieFilmOptics,
  IAutoMoviePlanFilmSamples,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderFilmAlpha } from "../../scene/AutoMovieRenderFilmAlpha";
import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderModeHandle } from "../../scene/IAutoMovieRenderModeHandle";
import { applyRenderMode } from "../render-modes/applyRenderMode";
import { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { IAutoMovieRenderAccumulateFilmSamplesProps } from "../../draw/IAutoMovieRenderAccumulateFilmSamplesProps";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieDrawBeauty } from "../film-compositing/AutoMovieDrawBeauty";
import { accumulateFilmSamples } from "../film-compositing/accumulateFilmSamples";

/**
 * One draw call's picture of a subject: which shot it shows, and for a film
 * picture its transition's layers and its shutter and lens samples.
 *
 * The constructor plans the drawn second by `AutoMovieRenderDraw.planPicture`:
 * the shown layer is the shot the picture shows most of, or outside every
 * transition the entry live at the second. The host's
 * `AutoMovieRenderDrawPlacement` places that shot last, so every record of the
 * frame, from marks and trails to diagnostics, mouths, the camera and every
 * structural pass, follows the shot on screen; `byShot` says whether it is a
 * transition's outgoing shot, placed by `seekShot`. A refused plan throws from
 * the constructor.
 *
 * A film picture is a `beauty` picture or a `graphics` plate drawn as the
 * delivered film. Inside a transition it composites the planned layers by their
 * weights, the plate exactly as the picture, so a plate composited in post
 * matches the film through a dissolve or a fade. `prepare`, before the host
 * places the shown layer, places, draws and holds every other layer of positive
 * weight, the outgoing shot in slot 0 and the live entry in slot 1: a beauty
 * layer through `AutoMovieDrawBeauty.sample` and `draw`, a plate through
 * `plate` under the `graphics` render mode. A `beauty` film picture of a
 * subject with optics then accumulates the shown layer's shutter and lens
 * samples, each placed on that layer's own entry clock, so a frame at a hard
 * cut integrates only the incoming shot. Each placement, a layer's or a
 * sample's, runs the subject's `beforeDraw` right after it, before any render
 * mode applies, and the canvas's clear alpha is set before any sample is drawn.
 * A layer of weight 0, the live entry on a dissolve's first frame or at a
 * fade's midpoint, is neither sampled nor drawn; when it is the shown layer,
 * the host still places it for the frame's records.
 *
 * `draw`, once the host has placed the shown layer, draws it through the given
 * camera with the samples `prepare` accumulated and, for a transition, holds it
 * and composites the held layers onto the canvas, toward alpha 0 for a
 * transparent picture or the plate; a picture none of whose layers has weight,
 * a fade's midpoint, is the cleared canvas, black or transparent. Any other
 * picture is drawn as one placement.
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

  /*
   * The drawable layers of this transition.
   */
  private readonly composition_: AutoMovieRenderDraw.ILayerComposition | null;

  /** The picture's placed entry and shot, or null without a cut. */
  public readonly placed: AutoMovieRenderDraw.IPlanPicture["placed"];

  /** Plan the picture at the drawn second; a refused plan throws. */
  public constructor(
    private readonly props: AutoMovieRenderDrawFilm.IProps<TRenderer>,
  ) {
    const plan: ReturnType<typeof AutoMovieRenderDraw.planPicture> =
      AutoMovieRenderDraw.planPicture(props.name, props.scene, props.seconds);
    this.layers = props.film ? plan.layers : null;
    this.composition_ = AutoMovieRenderDraw.composeLayers(
      this.layers,
      plan.shown,
    );
    this.placed = plan.placed;
    this.byShot = plan.shown !== null && !plan.shown.live;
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
  public async prepare(): Promise<(camera: THREE.Camera) => void> {
    for (const drawing of this.composition_?.beforeShown ?? [])
      await this.hold(drawing);
    let sampled: IAutoMovieFilmOptics | undefined;
    if (
      (this.composition_ === null || this.composition_.shown !== null) &&
      this.props.film &&
      this.props.shade === "beauty" &&
      this.props.scene.optics !== undefined
    ) {
      this.props.restore();
      this.props.configureRaster();
      sampled = await this.sample(this.placed);
    }
    return (camera: THREE.Camera): void => this.draw(camera, sampled);
  }

  /**
   * Draw the placed shown layer through `camera` and, for a transition, hold it
   * and composite the held layers onto the canvas.
   */
  private draw(
    camera: THREE.Camera,
    sampled: IAutoMovieFilmOptics | undefined,
  ): void {
    const composition: AutoMovieRenderDraw.ILayerComposition | null =
      this.composition_;
    if (composition === null) {
      this.render(camera, sampled);
      return;
    }
    if (composition.shown !== null) {
      this.render(camera, sampled);
      this.props.beauty.hold(composition.shown.slot);
    }
    if (composition.layers.length === 0) {
      this.props.renderer.setRenderTarget(null);
      this.props.renderer.clear();
      return;
    }
    this.props.beauty.composite(composition.layers, this.props.transparent);
  }

  /*
   * Place, draw and hold one layer drawn before the shown one.
   */
  private async hold(
    drawing: AutoMovieRenderDraw.ICompositeLayer,
  ): Promise<void> {
    const props: AutoMovieRenderDrawFilm.IProps<TRenderer> = this.props;
    props.restore();
    props.configureRaster();
    if (props.shade === "graphics") {
      await this.place(drawing.layer)(props.seconds);

      // The plate's holdouts apply after the layer's feeds were drawn.
      const mode: IAutoMovieRenderModeHandle = applyRenderMode(
        props.scene.scene,
        "graphics",
      );
      try {
        this.render(props.camera(props.seconds), undefined);
      } finally {
        mode.restore();
      }
    } else {
      const sampled: IAutoMovieFilmOptics | undefined = await this.sample(
        drawing.layer,
      );
      props.configureRaster();
      this.render(props.camera(props.seconds), sampled);
    }
    props.beauty.hold(drawing.slot);
  }

  /*
   * Place a layer at the drawn second through `AutoMovieDrawBeauty.sample`,
   * which accumulates its samples when its optics there have them.
   */
  private sample(
    layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  ): Promise<IAutoMovieFilmOptics | undefined> {
    const props: AutoMovieRenderDrawFilm.IProps<TRenderer> = this.props;
    return props.beauty.sample({
      scene: props.scene,
      seconds: props.seconds,
      width: props.width,
      height: props.height,
      seek: this.place(layer),
      camera: props.camera,
      ...(props.alpha === undefined ? {} : { alpha: props.alpha }),
    });
  }

  /*
   * A layer's placement at an output second on its own entry clock, followed by
   * the subject's render-target work at that second.
   */
  private place(
    layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  ): (seconds: number) => Promise<void> {
    const props: AutoMovieRenderDrawFilm.IProps<TRenderer> = this.props;
    return async (at: number): Promise<void> => {
      await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
        props.name,
        props.scene,
        layer,
        at,
      );
      props.scene.beforeDraw?.(props.renderer, at);
    };
  }

  /*
   * Draw the placed layer: the beauty picture or the graphics plate.
   */
  private render(
    camera: THREE.Camera,
    sampled: IAutoMovieFilmOptics | undefined,
  ): void {
    const props: AutoMovieRenderDrawFilm.IProps<TRenderer> = this.props;
    if (props.shade === "graphics")
      props.beauty.plate({
        scene: props.scene,
        camera,
        seconds: props.seconds,
        width: props.width,
        height: props.height,
      });
    else
      props.beauty.draw({
        scene: props.scene,
        camera,
        seconds: props.seconds,
        width: props.width,
        height: props.height,
        sampled,
        ...(props.alpha === undefined ? {} : { alpha: props.alpha }),
      });
  }
}

/** Types of `AutoMovieRenderDrawFilm`. */
export namespace AutoMovieRenderDrawFilm {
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
