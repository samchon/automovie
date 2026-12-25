import type * as THREE from "three";

/**
 * Update dynamic world transforms once and suppress redundant per-pass
 * `scene.updateMatrixWorld()` traversals across multi-pass renders of one
 * placed frame, restoring `scene.matrixWorldAutoUpdate` in `finally`.
 *
 * Nested invocations inside an already-frozen frame execute `render` directly
 * without repeating `scene.updateMatrixWorld()`.
 *
 * Adapted from `PixarAnimationStudios/OpenUSD@ab07024aee`
 * (`pxr/usd/usdGeom/xformCache.h:103-105`, Modified Apache-2.0 — algorithm)
 * and `bevyengine/bevy@a4caf9f0a0` (`crates/bevy_transform/src/systems.rs:201`,
 * MIT/Apache-2.0).
 *
 * @reference [OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD): transforms
 * computed once for a moment
 * @reference [Bevy](https://github.com/bevyengine/bevy): transforms passed on once for
 * a frame
 */
export function withFrozenSceneMatrices<T>(
  scene: THREE.Scene,
  render: () => T,
): T {
  if (!scene.matrixWorldAutoUpdate) return render();
  scene.updateMatrixWorld();
  scene.matrixWorldAutoUpdate = false;
  try {
    return render();
  } finally {
    scene.matrixWorldAutoUpdate = true;
  }
}
