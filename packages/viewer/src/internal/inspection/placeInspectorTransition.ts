import type { IAutoMovieInspectionRequest } from "@automovie/interface";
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
 */
export async function placeInspectorTransition<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer,
>(
  transition: IInspectorTransition<TRenderer>,
  props: IPlaceInspectorTransitionProps<TRenderer>,
): Promise<void> {
  const { instance, seconds, compositor }: typeof props = props;
  const plan: ReturnType<typeof AutoMovieRenderDraw.planPicture> =
    AutoMovieRenderDraw.planPicture(props.name, instance, seconds);
  transition.filler = plan.filler;
  transition.shown = plan.shown;
  transition.composition =
    compositor !== null &&
    AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest(props.request)
      ? AutoMovieRenderDraw.composeLayers(plan.layers, plan.shown)
      : null;
  transition.compositor = compositor;
  if (plan.filler) {
    if (!compositor) throw new Error("A film gap requires a compositor.");
    return;
  }
  // Only a compositor composes layers, so without one nothing is held.
  if (compositor !== null)
    for (const drawing of transition.composition?.beforeShown ?? []) {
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
      AutoMovieRenderDraw.preparePlacedScene(instance, compositor, seconds);
      props.paint();
      transition.displays.hold(compositor, drawing.slot);
    }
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
   * Paint the placed scene's beauty picture onto the canvas.
   */
  paint: () => void;
}
