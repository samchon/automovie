import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";
import { holdOutGraphicsMaterial } from "./holdOutGraphicsMaterial";

/**
 * The `graphics` pass: surface graphics alone, drawn exactly as the beauty pass
 * draws them, over a transparent background.
 *
 * Every mesh outside a surface graphic root takes a material of its own that
 * writes depth but no colour, through the shared material override, so a body,
 * a prop's case or a flame in front of a screen still hides it, and a marching
 * formation or a dual-quaternion skin holds out where the beauty pass draws it.
 * A material that lets light through, by an opacity below one or by
 * transmission, such as a lantern's glass globe, holds out only the rest, as
 * beauty shows a screen through it: its holdout writes no depth and scales the
 * stored colour and coverage beneath it by the share that passes.
 * The graphics keep their own materials, exposure, tone curve and fog. The
 * scene's background is removed, so with a clear alpha of 0 a pixel's alpha is
 * the graphics' coverage. Because graphic materials blend colour by alpha onto
 * a transparent clear, the stored colour is associated with alpha, which the
 * capture divides back into straight colour. The restore puts back every
 * material and the background, once.
 */
export function applyGraphicsMode(
  scene: THREE.Scene,
): IAutoMovieRenderModeHandle {
  const graphics: Set<THREE.Object3D> = new Set();
  scene.traverse((object: THREE.Object3D): void => {
    if (object.userData[SURFACE_GRAPHIC_KEY] === true)
      object.traverse((descendant: THREE.Object3D): void => {
        graphics.add(descendant);
      });
  });

  // Swap first: a refused swap restores itself and leaves the backdrop alone.
  const holdout: IAutoMovieRenderModeHandle = overrideRenderModeMaterials(
    scene,
    "graphics",
    holdOutGraphicsMaterial,
    { keep: (mesh: THREE.Mesh): boolean => graphics.has(mesh) },
  );
  const background: THREE.Scene["background"] = scene.background;
  scene.background = null;
  return {
    mode: "graphics",
    effects: AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void => {
      scene.background = background;
      holdout.restore();
    }),
  };
}
