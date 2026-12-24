import type * as THREE from "three";

import type { IShotEffectPlacement } from "./IShotEffectPlacement";

/** A scene's built shot effects and fluid features. */
export interface ISceneShotEffects {
  /**
   * Sample each placed shot's effects and fluid at its second through the
   * camera, and hide every other shot's.
   */
  update(
    camera: THREE.Camera,
    placements: readonly IShotEffectPlacement[],
  ): void;

  /** Remove the objects from the scene and release them, exactly once. */
  dispose(): void;
}
