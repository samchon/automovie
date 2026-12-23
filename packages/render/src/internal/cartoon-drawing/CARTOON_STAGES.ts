import type * as THREE from "three";

import type { ICartoonStage } from "./ICartoonStage";

/** The stage of each renderer that has drawn the lines of a cartoon. */
export const CARTOON_STAGES: WeakMap<THREE.WebGLRenderer, ICartoonStage> =
  new WeakMap();
