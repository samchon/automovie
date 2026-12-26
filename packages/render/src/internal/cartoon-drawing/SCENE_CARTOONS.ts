import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** The scenes drawn as a cartoon. A realistic scene is not listed. */
export const SCENE_CARTOONS: ISymbolSlot<
  THREE.Scene,
  IAutoMovieRenderStyleCartoon
> = createSymbolSlot("automovieSceneCartoons");
