import type { IAutoMovieFilmColorLayer } from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { readPassTraits } from "../render-passes/readPassTraits";

/**
 * List what a transition picture is mixed from in a pass. The colour behind its
 * layers counts where the pass shows the colour of a gap, so a gap looks alike
 * bare and under a clip.
 */
export function readMixedSources(
  { layers, backdrop }: AutoMovieRenderDraw.ILayerComposition,
  pass: Pick<IAutoMovieRenderPass, "traits" | "transparent">,
): (AutoMovieRenderDraw.ICompositeLayer | IAutoMovieFilmColorLayer)[] {
  return backdrop && backdrop.weight > 0 && readPassTraits(pass).filler
    ? [...layers, backdrop]
    : [...layers];
}
