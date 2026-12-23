import type {
  IAutoMovieInspectionRequest,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  type AutoMovieRenderDrawFilm,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";

import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * Plan the picture at `seconds`, place, paint and hold every other layer of a
 * composited transition, and place the shown layer last. Resolves once the
 * shown layer is ready; a refused plan throws at once.
 *
 * With `sample` every layer of weight is placed and sampled by it, the shown one
 * on its own entry's clock too, so a moment before a hard cut shows the shot
 * after it.
 */
export async function placeInspectorTransition<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer,
>(
  transition: IInspectorTransition<TRenderer>,
  props: IPlaceInspectorTransitionProps<TRenderer>,
): Promise<void> {
  const { instance, seconds, compositor, sample }: typeof props = props;
  const plan: ReturnType<typeof AutoMovieRenderDraw.planPicture> =
    AutoMovieRenderDraw.planPicture(props.name, instance, seconds);
  transition.filler = plan.filler;
  transition.shown = plan.shown;
  transition.composition =
    compositor !== null &&
    AutoMovieRenderDraw.blendsTransition(props.request, instance.passes)
      ? AutoMovieRenderDraw.composeLayers(plan.layers, plan.shown)
      : null;
  transition.alone =
    transition.composition === null &&
    plan.shown !== null &&
    plan.shown.weight < 1
      ? plan.shown.shot
      : null;
  transition.compositor = compositor;
  // A gap has no shot to place.
  if (plan.filler) return;
  // Only a compositor composes layers, so without one nothing is held.
  const before: readonly AutoMovieRenderDraw.ICompositeLayer[] =
    transition.composition?.beforeShown ?? [];
  if (compositor !== null) {
    // Every held layer is painted under the pass alone.
    if (before.length !== 0) props.lift();
    for (const drawing of before) {
      if (sample !== undefined) await sample(drawing.layer);
      else
        await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
          props.name,
          instance,
          drawing.layer,
          seconds,
        );

      // A mount disposed during the placement paints and holds nothing; the
      // subject's render-target work runs after the placement, as the draw
      // page runs it.
      if (transition.disposed) return;
      if (sample === undefined)
        AutoMovieRenderDraw.preparePlacedScene(instance, compositor, seconds);
      props.paint();
      transition.displays.hold(compositor, drawing.slot);
    }
  }
  // A shown layer without weight is placed for the records of the picture only.
  if (
    sample !== undefined &&
    (transition.composition === null || transition.composition.shown !== null)
  )
    await sample(plan.placed);
  else
    await AutoMovieRenderDraw.placeAutoMovieDrawLayer(
      props.name,
      instance,
      transition.shown,
      seconds,
    );
}

/** What `placeInspectorTransition` places and paints. */
interface IPlaceInspectorTransitionProps<TRenderer> {
  /**
   * The subject's name, which a refusal names.
   */
  name: string;

  /**
   * The created subject.
   */
  instance: IAutoMovieRenderDrawScene<TRenderer>;

  /**
   * The inspection the picture is drawn with.
   */
  request: IAutoMovieInspectionRequest;

  /**
   * The renderer that composites, or null when there is none.
   */
  compositor: TRenderer | null;

  /**
   * The second painted.
   */
  seconds: number;

  /**
   * Put the scene back as placed, before the first held layer.
   */
  lift: () => void;

  /**
   * Paint the placed scene onto the canvas in the request's pass.
   */
  paint: () => void;

  /**
   * Place a layer at `seconds`, run the subject's drawing work and draw the
   * samples its optics average, in place of a placement alone; null is a
   * subject without a cut.
   */
  sample?: (
    layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
  ) => Promise<void>;
}
