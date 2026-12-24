import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawFilm,
  AutoMovieRenderPass,
  type IAutoMovieRenderPass,
} from "@automovie/render";

import type { IInspectorTransition } from "./IInspectorTransition";

/**
 * Composite a planned transition after the shown layer's records.
 *
 * The shown layer is painted through `paint` when it has weight, then held, and
 * the held layers are composited; a picture with no layer of weight is the
 * cleared canvas.
 *
 * A gap of the film shows its colour or nothing, as the pass states.
 *
 * @param transition The planned transition and its held layers.
 * @param pass The pass of the picture.
 * @param paint Paints the shown layer.
 * @returns Whether it composited; otherwise the mount paints.
 */
export function finishInspectorTransition<
  TRenderer extends AutoMovieRenderDrawFilm.IRenderer,
>(
  transition: IInspectorTransition<TRenderer>,
  pass: Pick<IAutoMovieRenderPass, "traits" | "transparent">,
  paint: () => void,
): boolean {
  const composition: AutoMovieRenderDraw.ILayerComposition | null =
    transition.composition;
  const renderer: TRenderer | null = transition.compositor;
  if (renderer && transition.filler) {
    AutoMovieRenderDrawFilm.clearFiller(
      renderer,
      transition.filler,
      !AutoMovieRenderPass.traits(pass).filler,
    );
    return true;
  }
  if (composition === null || renderer === null) return false;
  if (composition.shown !== null) {
    paint();
    transition.displays.hold(renderer, composition.shown.slot);
  }
  const sources: ReturnType<typeof AutoMovieRenderDraw.mixedSources> =
    AutoMovieRenderDraw.mixedSources(composition, pass);
  if (sources.length === 0) {
    renderer.setRenderTarget(null);
    renderer.clear();
    return true;
  }
  transition.displays.composite(
    renderer,
    sources,
    pass.transparent === true,
  );
  return true;
}
