import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import type * as THREE from "three";

/** The scenes drawn as a cartoon. A realistic scene is not listed. */
export const SCENE_CARTOONS: WeakMap<
  THREE.Scene,
  IAutoMovieRenderStyleCartoon
> = new WeakMap();
