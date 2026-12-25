import type { IAutoMovieInspectionPass } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderSceneRenderMode } from "../../scene/viewer/AutoMovieRenderSceneRenderMode";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { DEPTH_PASS } from "../render-passes/DEPTH_PASS";
import { OUTLINE_PASS } from "../render-passes/OUTLINE_PASS";
import { POSE_PASS } from "../render-passes/POSE_PASS";
import { applyRenderPass } from "../render-passes/applyRenderPass";
import { findRenderPass } from "../render-passes/findRenderPass";
import { readPassSettings } from "../render-passes/readPassSettings";

/**
 * Apply one pass to a built scene, returning the restore handle, for a caller
 * that renders the applied scene itself. A capture applies the override at
 * snapshot time and reverses it right after. A caller that keeps an override
 * across frames calls the handle's `update` before drawing each one, which
 * `pose` supplies because it holds copies the scene's animation does not move.
 *
 * Every guide pass draws the meshes and instances that beauty draws, except
 * helpers marked with `AutoMovieRenderSceneRenderMode.markHelper`. No pass
 * material can draw a point cloud, line or sprite, so an unmarked one is left
 * out and named in the handle's `omitted`. Surface graphics from
 * `prepareSurfaceGraphics` draw in `beauty`, `mask` and `graphics` only.
 *
 * Every pass that swaps a material carries a formation's baked cycle onto the
 * replacement, so a marching crowd marches in every guide pass exactly as it
 * does in `beauty`. `pose` is the standing exception: an anonymous member has no
 * bones in the scene for the overlay to draw.
 *
 * An unknown pass is a caller bug and throws. Active or failed scene retirement
 * refuses every pass before setup, including beauty. Failed restoration retains
 * its complete owner callback and cause; nested owned cleanup still runs
 * independently beneath the active boundary.
 *
 * The caller renders the scene as it stands, so `pose` draws every bone and
 * `depth` is linear between the camera's clip planes unless `values` asks for
 * another form. `relative` depth writes the reciprocal
 * distance and `outline` the depths, bodies and normals that only the pass's
 * drawer turns into a picture; `AutoMovieRenderScenePass.render` uses it.
 */
export function applyRenderMode(
  scene: THREE.Scene,
  mode: string,
  options: AutoMovieRenderSceneRenderMode.IApplyOptions = {},
): IAutoMovieRenderModeHandle {
  const pass: IAutoMovieRenderPass = findRenderPass(mode, options.passes);
  return applyRenderPass(scene, pass, {
    ...readPassSettings(pass),
    ...directValues(pass, options),
    ...options.values,
  });
}

/** The values the direct options state of the pass they belong to. */
function directValues(
  pass: IAutoMovieRenderPass,
  { depthRange, edgeWidth }: AutoMovieRenderSceneRenderMode.IApplyOptions,
): IAutoMovieInspectionPass.IValues {
  if (pass === POSE_PASS) return { keypoints: "bone-segments" };
  if (pass === OUTLINE_PASS && edgeWidth !== undefined)
    return { width: edgeWidth };
  if (pass === DEPTH_PASS)
    return depthRange === undefined
      ? { range: "linear" }
      : typeof depthRange === "number"
        ? { range: "linear", near: 0, far: depthRange }
        : { range: depthRange.law, near: depthRange.near, far: depthRange.far };
  return {};
}
