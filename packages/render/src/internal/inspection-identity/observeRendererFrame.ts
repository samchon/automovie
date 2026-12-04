import type { IAutoMovieObservedRenderResult } from "@automovie/interface";
import { observeRendererFrameImplementation } from "./observeRendererFrameImplementation";
import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";

/**
 * Draw one complete frame while measuring renderer-confirmed submissions.
 *
 * `WebGLRenderer.info` is the authority for calls and triangles because it is
 * updated after camera layers, frustum culling, geometry groups, draw ranges,
 * and material visibility have selected the work that reaches the renderer.
 * Disabling its per-render reset makes the measurement frame-wide: a dissolve
 * therefore includes the outgoing draw, incoming draw, and composite pass.
 *
 * The remaining budget dimensions deliberately stay `null`. Three exposes
 * renderer-lifetime allocations for some of them and no post-culling frame
 * count for the rest; a scene traversal would be an estimate, not an
 * observation.
 */
export function observeRendererFrame<Output>(
  props: AutoMovieRenderInspection.IObserveRendererFrameProps<Output>,
): IAutoMovieObservedRenderResult<Output> {
  return observeRendererFrameImplementation(props.renderer, props.draw);
}
