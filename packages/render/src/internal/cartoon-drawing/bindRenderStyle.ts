import type { IAutoMovieRenderStyle } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_CARTOONS } from "./SCENE_CARTOONS";
import { readCartoonBands } from "./readCartoonBands";

/** Choose the style of every later beauty picture of a scene. */
export function bindRenderStyle(
  scene: THREE.Scene,
  style: IAutoMovieRenderStyle | null,
): void {
  const cartoon = style?.type === "cartoon" ? style : undefined;
  const bands = readCartoonBands(scene, cartoon?.bands);
  if (cartoon === undefined) SCENE_CARTOONS.delete(scene);
  else if (bands === cartoon.bands) SCENE_CARTOONS.set(scene, cartoon);
  else {
    const fallback = { ...cartoon };
    delete fallback.bands;
    SCENE_CARTOONS.set(scene, fallback);
  }
}
