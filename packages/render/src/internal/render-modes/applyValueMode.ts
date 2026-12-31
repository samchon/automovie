import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { overrideRenderModeMaterials } from "./overrideRenderModeMaterials";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * A pass whose colours are values: every mesh renders with `make`'s material
 * over a black background, where there is no surface to have a value.
 *
 * A clipping plane assigned to a pass material cuts the pass, so a section of
 * the scene is a section of its values.
 *
 * Restoring the returned handle restores borrowed materials and background and
 * retires pass materials. Active or failed scene retirement refuses before
 * background mutation; failed restoration retains its owned callback and
 * original cause through that scene.
 */
export function applyValueMode(
  scene: THREE.Scene,
  mode: string,
  make: () => THREE.ShaderMaterial,
  settings?: string,
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const background:
    | THREE.Color
    | THREE.Texture<unknown, THREE.TextureEventMap>
    | null = scene.background;
  const materials: IAutoMovieRenderModeHandle = overrideRenderModeMaterials(
    scene,
    mode,
    make,
    settings === undefined ? {} : { reuse: true, settings },
  );
  scene.background = new THREE.Color(0x000000);
  return {
    mode,
    effects: AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: null,
    restore: restoreSceneRenderModeOnce((): void => {
      guardRenderModeRetirement(scene, {
        run: (): void => {
          restoreRenderModeState([
            materials.restore,
            (): void => {
              scene.background = background;
            },
          ]);
        },
      });
    }),
  };
}
