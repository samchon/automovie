import type {
  AutoMovieGuidePass,
  IAutoMovieSemanticMaskBinding,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { createAlbedoMaterial } from "../material-textures/createAlbedoMaterial";
import { readSceneSemanticMask } from "../semantic-mask/readSceneSemanticMask";
import { applyGraphicsMode } from "../surface-graphics/applyGraphicsMode";
import { hideSurfaceGraphic } from "../surface-graphics/hideSurfaceGraphic";
import type { IHiddenSceneHelpers } from "./IHiddenSceneHelpers";
import { DEFAULT_DEPTH_RANGE } from "./DEFAULT_DEPTH_RANGE";
import { EDGE_WIDTH } from "./EDGE_WIDTH";
import type { IApplyRenderModeOptions } from "./IApplyRenderModeOptions";
import { applyDepthMode } from "./applyDepthMode";
import { applyEdgeMode } from "./applyEdgeMode";
import { applyInverseDepthMode } from "./applyInverseDepthMode";
import { applyMaskMode } from "./applyMaskMode";
import { applyPoseMode } from "./applyPoseMode";
import { applySemanticMaskMode } from "./applySemanticMaskMode";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { hideSceneHelpers } from "./hideSceneHelpers";
import { overrideRenderModeMaterials } from "./overrideRenderModeMaterials";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";
import { suspendEnvironment } from "./suspendEnvironment";
import { suspendFog } from "./suspendFog";

/**
 * Apply one diffusion-guide render mode to a built scene, returning the restore
 * handle. A capture applies the override at snapshot time and reverses it right
 * after, so the viewer stays a thin projection of the engine result. A caller
 * that keeps an override across frames calls the handle's `update` before
 * drawing each one, which `outline` and `pose` supply because they hold copies
 * the scene's animation does not move:
 *
 * - `beauty`: no override (the ordinary shaded render).
 * - `depth`: meshes draw camera-space depth over a stated `IAutoMovieDepthRange`,
 *   or from 0 to AutoMovieRenderDepthNormalizationRange without one,
 *   independent of the camera's near and far planes. Camera changes can change
 *   a world point's viewZ; black is the far end and the background. With the `relative` preset meshes
 *   write the reciprocal of viewZ instead, which only the inspection hosts'
 *   per-frame normalization turns into a picture.
 * - `mask`: the segmentation pass. A scene handed its palette by
 *   `AutoMovieRenderSemanticMask.attach` is painted by
 *   `AutoMovieRenderSemanticMask.apply`, so every colour is the one that entity's
 *   own semantic id earned and survives a rebuild in a different order. A scene
 *   handed none gives each top-level child a flat unlit colour that follows
 *   from its own id or name, listed in the handle's `palette`.
 * - `normal`: every mesh swapped to `MeshNormalMaterial`: the unlit
 *   surface-normal conditioning pass (#1166).
 * - `outline`: black fills plus inverted-hull back-face shells extruded by
 *   AutoMovieRenderEdgeWidth in model space, leaving white contours on black.
 *   Object/instance scaling and camera projection affect world thickness and
 *   screen line weight.
 * - `pose`: meshes hidden over a black background. With the `bone-segments`
 *   preset a line-segment overlay of every bone→child bone connection draws
 *   the skeleton. With the `coco18` preset no overlay joins the scene: the
 *   inspection hosts rasterize the keypoints where they draw.
 * - `albedo`: every mesh drawn unlit in its material's base colour on black, one
 *   `createAlbedoMaterial` per original material: the material channel
 *   for a neural renderer that is given lighting separately.
 *
 * Every pass draws the meshes and instances that beauty draws, except helpers
 * marked with `AutoMovieRenderSceneRenderMode.markHelper`. No pass
 * material can draw a point cloud, line or sprite, so an unmarked one is left
 * out and named in the handle's `omitted`.
 *
 * Surface graphics from `prepareSurfaceGraphics` draw in `beauty`,
 * `mask` and `graphics` only; every other pass hides them for its duration.
 *
 * - `graphics`: applyGraphicsMode: the surface graphics as beauty
 *   draws them, every other mesh writing depth only, no backdrop, with the
 *   scene's fog and image lighting kept.
 *
 * Every pass that swaps a material carries a formation's baked cycle onto the
 * replacement, so a marching crowd marches in `depth`, `normal`, `mask`,
 * `outline` and `albedo` exactly as it does in `beauty`. `pose` is the standing
 * exception: an anonymous member has no bones in the scene for the overlay to
 * draw, which is the same gap it had before the crowd could move at all.
 *
 * An unknown mode is a caller bug and throws. Active or failed scene retirement
 * refuses every mode before setup, including beauty. Failed restoration retains
 * its complete owner callback and cause; nested owned cleanup still runs
 * independently beneath the active boundary.
 *
 * Direct embedders can override depthRange and edgeWidth. An inspection states
 * its range as its depth, and a drawn film measures one for each shot. Depth
 * beyond the range clamps to black.
 */
export function applyRenderMode(
  scene: THREE.Scene,
  mode: AutoMovieGuidePass,
  options?: IApplyRenderModeOptions,
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  if (mode === "beauty")
    return { mode, effects: 0, semantic: null, restore: (): void => {} };
  if (mode === "mask") {
    const semantic: IAutoMovieSemanticMaskBinding | null =
      readSceneSemanticMask(scene);
    // The semantic installer already owns the scene state it suspends.
    if (semantic !== null) return applySemanticMaskMode(scene, semantic);
  }
  // Resolve (and validate) the structural pass builder BEFORE touching the
  // scene, so an unknown mode throws without leaving anything hidden.
  const build: () => IAutoMovieRenderModeHandle =
    ((): (() => IAutoMovieRenderModeHandle) => {
      switch (mode) {
        case "depth":
          return (): IAutoMovieRenderModeHandle =>
            options?.depth === "relative"
              ? applyInverseDepthMode(scene)
              : applyDepthMode(
                  scene,
                  typeof options?.depth === "object"
                    ? options.depth
                    : typeof options?.depthRange === "number"
                      ? { law: "linear", near: 0, far: options.depthRange }
                      : (options?.depthRange ?? DEFAULT_DEPTH_RANGE),
                );
        case "normal":
          return (): IAutoMovieRenderModeHandle =>
            overrideRenderModeMaterials(
              scene,
              mode,
              (): THREE.MeshNormalMaterial => new THREE.MeshNormalMaterial(),
            );
        case "outline":
          return (): IAutoMovieRenderModeHandle =>
            applyEdgeMode(
              scene,
              options?.edgeWidth ?? EDGE_WIDTH,
            );
        case "mask":
          return (): IAutoMovieRenderModeHandle => applyMaskMode(scene);
        case "pose":
          return (): IAutoMovieRenderModeHandle =>
            applyPoseMode(scene, options?.posePreset ?? "bone-segments");
        case "graphics":
          return (): IAutoMovieRenderModeHandle => applyGraphicsMode(scene);
        case "albedo":
          return (): IAutoMovieRenderModeHandle =>
            overrideRenderModeMaterials(
              scene,
              mode,
              createAlbedoMaterial,
            );
        default:
          throw new Error(`unknown render mode "${String(mode)}"`);
      }
    })();
  // Hide the helpers first, suspend the scene's atmosphere and image lighting,
  // then build the pass (whose own overlay, if any, is added afterward and
  // stays visible). Restore reverses these three suspensions and the pass
  // builder's own resources and background transition.
  const helpers: IHiddenSceneHelpers = hideSceneHelpers(scene);
  // The graphics plate keeps the beauty pass's fog and image lighting and
  // removes the backdrop itself, so it suspends neither.
  const restoreFog: () => void =
    mode === "graphics" ? (): void => {} : suspendFog(scene);
  const restoreEnvironment: () => void =
    mode === "graphics" ? (): void => {} : suspendEnvironment(scene);
  // Surface graphics draw only in beauty and mask: elsewhere the prop's own
  // surface beneath already draws, and a control channel carries no lettering.
  const restoreGraphics: () => void =
    mode === "mask" || mode === "graphics"
      ? (): void => {}
      : hideSurfaceGraphic(scene);
  // A builder that throws returns no handle. Restore the scene state owned by
  // this boundary before reporting the failure.
  let handle: IAutoMovieRenderModeHandle;
  try {
    handle = build();
  } catch (error) {
    restoreRenderModeState(
      [restoreGraphics, restoreEnvironment, restoreFog, helpers.restore],
      { error },
    );
  }
  return {
    mode,
    // This boundary hides helpers and graphics and suspends the fog and the image lighting itself.
    effects:
      handle.effects |
      AutoMovieRenderInspectionEffect.VISIBILITY |
      AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: handle.semantic,
    omitted: helpers.omitted,
    ...(handle.update === undefined ? {} : { update: handle.update }),
    restore: restoreSceneRenderModeOnce((): void => {
      guardRenderModeRetirement(scene, {
        run: (): void => {
          restoreRenderModeState([
            handle.restore,
            restoreGraphics,
            restoreEnvironment,
            restoreFog,
            helpers.restore,
          ]);
        },
      });
    }),
  };
}
