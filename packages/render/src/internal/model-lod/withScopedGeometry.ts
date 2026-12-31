import type * as THREE from "three";

import type { ICertifiedModelLod } from "./ICertifiedModelLod";

/**
 * Temporarily substitute `mesh.geometry` for one draw pass and restore every
 * mesh's original geometry unconditionally on return or throw (#8763).
 */
export function withScopedGeometry<T>(
  overrides: readonly ICertifiedModelLod.IGeometryOverride[],
  run: () => T,
): T {
  if (overrides.length === 0) return run();
  const saved: {
    readonly mesh: THREE.Mesh;
    readonly geometry: THREE.BufferGeometry;
  }[] = [];
  for (const { mesh, geometry } of overrides) {
    if (mesh.geometry === geometry) continue;
    saved.push({ mesh, geometry: mesh.geometry });
    mesh.geometry = geometry;
  }
  try {
    return run();
  } finally {
    for (let i: number = saved.length - 1; i >= 0; --i) {
      const entry = saved[i]!;
      entry.mesh.geometry = entry.geometry;
    }
  }
}
