import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { readRequestEffects } from "../inspection-identity/readRequestEffects";
import { prepareRenderPasses } from "../render-passes/prepareRenderPasses";
import { readPassTraits } from "../render-passes/readPassTraits";

/**
 * Whether the picture of a request mixes the shots of a transition as the
 * delivered film does: its pass mixes them, and nothing else it asks for
 * changes the picture.
 *
 * Marks, a selection or a cut are made on one placed shot, so such a picture
 * shows the shot of the most weight alone. A pass the subject lacks mixes
 * nothing; applying the request refuses it.
 */
export function blendsTransition(
  request: IAutoMovieInspectionRequest,
  own?: readonly IAutoMovieRenderPass[],
): boolean {
  const { passes, positions } = prepareRenderPasses(own);
  const pass: IAutoMovieRenderPass | undefined =
    passes[positions.get(request.shade) ?? -1];
  return (
    pass !== undefined &&
    readPassTraits(pass).layers === "blend" &&
    readRequestEffects(request) === 0
  );
}
