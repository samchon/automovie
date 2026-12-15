import * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { makeNormalizedDepthMaterial } from "./makeNormalizedDepthMaterial";
import { overrideRenderModeMaterials } from "./overrideRenderModeMaterials";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Depth pass: every mesh renders its normalized metric depth over a black
 * (infinitely far) background.
 *
 * A clipping plane assigned to a pass material cuts the pass, so a section of
 * the scene is a section of its depth.
 *
 * A finite positive range in metres is a caller premise. Restoring the returned
 * handle restores borrowed materials/background and retires pass materials.
 * Active or failed scene retirement refuses before background mutation; failed
 * restoration retains its owned callback and original cause through that
 * scene.
 */
export function applyDepthMode(
  scene: THREE.Scene,
  range: number,
): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const background:
    | THREE.Color
    | THREE.Texture<unknown, THREE.TextureEventMap>
    | null = scene.background;
  scene.background = new THREE.Color(0x000000);
  const materials: IAutoMovieRenderModeHandle = overrideRenderModeMaterials(
    scene,
    "depth",
    (): THREE.ShaderMaterial => makeNormalizedDepthMaterial(range),
  );
  return {
    mode: "depth",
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
