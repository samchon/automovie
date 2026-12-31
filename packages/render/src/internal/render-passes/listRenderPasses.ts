import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { prepareRenderPasses } from "./prepareRenderPasses";

/**
 * Every pass of a subject: the built-in ones in their order, each by the
 * subject's own when that widens it, then the subject's others.
 *
 * @throws When an own pass has an id that is taken or that no request can hold,
 *   or widens a built-in one without keeping its settings.
 */
export function listRenderPasses(
  own?: readonly IAutoMovieRenderPass[],
): readonly IAutoMovieRenderPass[] {
  return prepareRenderPasses(own).passes;
}
