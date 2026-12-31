import type * as THREE from "three";

/**
 * Apply per-pass visibility and frustum-culling flags only for the duration of
 * `draw()`, restoring every object's exact prior state in reverse order even
 * when `draw()` throws (#8762).
 */
export function withScopedVisibility<T>(
  overrides: readonly {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
    readonly frustumCulled?: boolean;
  }[],
  draw: () => T,
): T {
  const saved: {
    readonly object: THREE.Object3D;
    readonly visible: boolean;
    readonly frustumCulled: boolean;
  }[] = [];
  for (let i: number = 0; i < overrides.length; ++i) {
    const entry = overrides[i]!;
    saved.push({
      object: entry.object,
      visible: entry.object.visible,
      frustumCulled: entry.object.frustumCulled,
    });
    entry.object.visible = entry.visible;
    if (entry.frustumCulled !== undefined)
      entry.object.frustumCulled = entry.frustumCulled;
  }
  try {
    return draw();
  } finally {
    for (let i: number = saved.length - 1; i >= 0; --i) {
      const prior = saved[i]!;
      prior.object.visible = prior.visible;
      prior.object.frustumCulled = prior.frustumCulled;
    }
  }
}
