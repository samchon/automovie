import type * as THREE from "three";

import type { ISubsurfaceStage } from "./ISubsurfaceStage";

/** The stage of each renderer that has drawn a scattering surface. */
export const SUBSURFACE_STAGES: WeakMap<THREE.WebGLRenderer, ISubsurfaceStage> =
  new WeakMap();
