import type {
  IAutoMovieRenderGraphicsIdentity,
  IAutoMovieRenderTargetRenderer,
} from "@automovie/interface";

import { nonBlankOr } from "./nonBlankOr";

/**
 * Read a capture host's graphics probe as a render-target renderer identity, or
 * `null` when no probe ran.
 *
 * `null` is the whole point of the return type. A render job that could not ask
 * the browser what it is drawing with has not measured its target, and a
 * fabricated `"unknown/unknown/unknown"` identity would fingerprint every such
 * host identically, so two different GPUs would produce one digest and a stale
 * report would read as fresh. A host that answered but withheld a field is a
 * different case and keeps the `unknown` the target contract documents.
 */
export function renderTargetRendererOfGraphics(
  graphics: IAutoMovieRenderGraphicsIdentity | null | undefined,
): IAutoMovieRenderTargetRenderer | null {
  return graphics === null || graphics === undefined
    ? null
    : {
        api: nonBlankOr(graphics.api, "unknown"),
        vendor: nonBlankOr(graphics.vendor, "unknown"),
        device: nonBlankOr(graphics.renderer, "unknown"),
      };
}
