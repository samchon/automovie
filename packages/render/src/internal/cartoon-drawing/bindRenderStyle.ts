import type { IAutoMovieRenderStyle } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_CARTOONS } from "./SCENE_CARTOONS";

/** Choose the style of every later beauty picture of a scene. */
export function bindRenderStyle(
  scene: THREE.Scene,
  style: IAutoMovieRenderStyle | null,
): void {
  if (style?.type === "cartoon") SCENE_CARTOONS.set(scene, style);
  else SCENE_CARTOONS.delete(scene);
}
