import type { IAutoMovieSemanticMaskBinding } from "@automovie/interface";
import * as THREE from "three";
import { SCENE_MASK_KEY } from "../../scene/semanticMask/SCENE_MASK_KEY";

/** The palette a scene was given, or `null` when it was given none. */
export function readSceneSemanticMask(
  scene: THREE.Scene,
): IAutoMovieSemanticMaskBinding | null {
  const binding: IAutoMovieSemanticMaskBinding | undefined =
    scene.userData[SCENE_MASK_KEY];
  return binding ?? null;
}
