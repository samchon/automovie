import type {
  IAutoMovieInspectionRequest,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  AutoMovieRenderTransitionDisplays,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import type * as THREE from "three";

/*
 * The inspector's placement of a subject at a painted second and its half of a
 * film picture inside a transition, so the Viewer paints the frame and keeps
 * the records the draw page delivers and captures at the same second.
 *
 * `place` plans the second by `AutoMovieRenderDraw.planPicture` and places the shot
 * the picture shows most of last, by `seekShot` when it is a transition's
 * outgoing shot and by `seek` otherwise, so the mount's diagnostics, marks,
 * camera and every non-film picture follow that shot. For a plain `beauty`
 * request on a WebGL compositor, the condition under which the draw page
 * composites, it first places, paints and holds every other layer of positive
 * weight on its own entry's clock, the outgoing shot in slot 0 and the live
 * entry in slot 1, running the subject's `beforeDraw` after each placement. A
 * layer of weight 0 is neither painted nor held; when it is the shown layer, it
 * is still placed for the frame's records. `finish`, in the mount's paint after
 * the shown layer's records, paints the shown layer when it has weight, holds
 * it, and composites the held layers by their weights through
 * `AutoMovieRenderTransitionDisplays`; a picture none of whose layers has weight, a
 * fade's midpoint, is the cleared canvas. The witness cubes then go to
 * `overlay` and `over` draws them over the composite at full strength. Any
 * other picture is painted by the mount as before and `finish` does nothing.
 *
 * The Viewer paints one sample of each layer with the film's indirect shading,
 * through `AutoMovieInspectorBeauty`, as it does outside transitions, so a
 * subject whose optics set `samples` differs from delivery by its shutter and
 * lens, not by its transitions.
 */
export class AutoMovieInspectorTransition {
  /*
   * The held layers of the planned picture and its overlay.
   */
  private readonly displays_: AutoMovieRenderTransitionDisplays =
    new AutoMovieRenderTransitionDisplays();

  /*
   * The transition picture's drawn layers, slots and weights from
   * `AutoMovieRenderDraw.composeLayers`, or null outside a composited transition.
   */
  private composition_: AutoMovieRenderDraw.ILayerComposition | null = null;

  /*
   * The shown layer of the planned second, or null outside a transition.
   */
  private shown_: IAutoMoviePlaybackLayer | null = null;

  /*
   * The compositor of the picture being painted, or null.
   */
  private compositor_: THREE.WebGLRenderer | null = null;

  /*
   * Whether `dispose` ran, after which nothing is painted or held.
   */
  private disposed_: boolean = false;

  /*
   * Whether the picture being painted composites a transition's layers.
   */
  public get composites(): boolean {
    return this.composition_ !== null;
  }

  /*
   * Whether the shown layer was placed by `seekShot`, off the film clock.
   */
  public get byShot(): boolean {
    return this.shown_ !== null && !this.shown_.live;
  }

  /*
   * The scene a composited picture's witness cubes are attached to.
   */
  public get overlay(): THREE.Scene {
    return this.displays_.overlay;
  }

  /*
   * Plan the picture at `seconds`, place, paint and hold every other layer of a
   * composited transition, and place the shown layer last. Resolves once the
   * shown layer is ready; a refused plan throws at once.
   */
  public async place(
    props: AutoMovieInspectorTransition.IPlaceProps,
  ): Promise<void> {
    const { instance, seconds, compositor }: typeof props = props;
    const plan: ReturnType<typeof AutoMovieRenderDraw.planPicture> =
      AutoMovieRenderDraw.planPicture(props.name, instance, seconds);
    this.shown_ = plan.shown;
    this.composition_ =
      compositor !== null &&
      AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest(props.request)
        ? AutoMovieRenderDraw.composeLayers(plan.layers, plan.shown)
        : null;
    this.compositor_ = compositor;
    for (const drawing of this.composition_?.beforeShown ?? []) {
      await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
        props.name,
        instance,
        drawing.layer,
        seconds,
      );

      // A mount disposed during the placement paints and holds nothing; the
      // subject's render-target work runs after the placement, as the draw
      // page runs it.
      if (this.disposed_) return;
      instance.beforeDraw?.(compositor!, seconds);
      props.paint();
      this.displays_.hold(compositor!, drawing.slot);
    }
    await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
      props.name,
      instance,
      this.shown_,
      seconds,
    );
  }

  /*
   * Composite a planned transition after the shown layer's records: paint the
   * shown layer through `paint` when it has weight, hold it and composite the
   * held layers. Returns whether it composited; otherwise the mount paints.
   */
  public finish(paint: () => void): boolean {
    const composition: AutoMovieRenderDraw.ILayerComposition | null =
      this.composition_;
    const renderer: THREE.WebGLRenderer | null = this.compositor_;
    if (composition === null || renderer === null) return false;
    if (composition.shown !== null) {
      paint();
      this.displays_.hold(renderer, composition.shown.slot);
    }
    if (composition.layers.length === 0) {
      renderer.setRenderTarget(null);
      renderer.clear();
      return true;
    }
    this.displays_.composite(renderer, composition.layers, false);
    return true;
  }

  /*
   * Draw `overlay` over the composite through `camera`, without clearing.
   */
  public over(camera: THREE.Camera): void {
    if (this.compositor_ !== null)
      this.displays_.over(this.compositor_, camera);
  }

  /*
   * Release the held layers; a placement still pending then paints nothing.
   */
  public dispose(): void {
    this.disposed_ = true;
    this.displays_.dispose();
  }
}

/** Named shapes of `AutoMovieInspectorTransition`. */
export namespace AutoMovieInspectorTransition {
  /** The `props` argument of `AutoMovieInspectorTransition.place`. */
  export interface IPlaceProps {
    /*
     * The subject's name, which a refusal names.
     */
    name: string;

    /*
     * The created subject.
     */
    instance: IAutoMovieRenderDrawScene;

    /*
     * The inspection the picture is drawn with.
     */
    request: IAutoMovieInspectionRequest;

    /*
     * The WebGL renderer that composites, or null when there is none.
     */
    compositor: THREE.WebGLRenderer | null;

    /*
     * The second painted.
     */
    seconds: number;

    /*
     * Paint the placed scene's beauty picture onto the canvas.
     */
    paint: () => void;
  }
}
