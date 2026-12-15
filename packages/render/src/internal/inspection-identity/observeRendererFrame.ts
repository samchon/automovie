import type { IAutoMovieObservedRenderResult } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRendererFrameCounters } from "../../scene/viewer/IAutoMovieRendererFrameCounters";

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
  const info: IAutoMovieRendererFrameCounters["info"] = props.renderer.info;
  const previousAutoReset: boolean = info.autoReset;
  info.autoReset = false;
  try {
    info.reset();
    const output: Output = props.draw();
    return {
      output,
      observed: {
        meshes: null,
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
        materials: null,
        textures: null,
        lights: null,
        shadowMaps: null,
        instanceSlots: null,
      },
    };
  } finally {
    info.autoReset = previousAutoReset;
  }
}
