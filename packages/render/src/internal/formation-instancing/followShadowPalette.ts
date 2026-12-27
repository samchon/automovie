import type * as THREE from "three";

/**
 * Give a shadow projection a program for each look that its drawn groups have.
 *
 * Three copies the drawn group's alpha, side, clipping and displacement into a
 * custom shadow material before each shadow draw, and a custom material bypasses
 * its per-group variant cache. A program of its own keeps the uniform uploads of
 * a group apart even when its shader features match those of the group before; the
 * update flag makes Three select that program. A group that brings the same state
 * as the one before needs neither.
 *
 * @param projection The depth or distance material of a tier.
 * @param identities The number of each palette material.
 * @returns Called after Three has copied the state of a group and before it draws.
 */
export function followShadowPalette(
  projection: THREE.MeshDepthMaterial | THREE.MeshDistanceMaterial,
  identities: ReadonlyMap<THREE.Material, number>,
): (paletteMaterial: THREE.Material) => void {
  const key: string = projection.customProgramCacheKey();
  let identity: number = 0;
  let last: readonly unknown[] = [];
  projection.customProgramCacheKey =
    (): string => `${key}:shadow-palette:${identity}`;
  return (paletteMaterial: THREE.Material): void => {
    const state: readonly unknown[] = [
      projection.visible, projection.side,
      projection.alphaMap, projection.alphaTest, projection.map,
      projection.clipShadows, projection.clippingPlanes, projection.clipIntersection,
      projection.displacementMap, projection.displacementScale, projection.displacementBias,
      // Three writes these three on a distance material as well, whose type does not name them.
      ...["wireframe", "wireframeLinewidth", "linewidth"].map((
        name: string,
      ): unknown =>
        Reflect.get(projection, name)),
    ];
    if (
      state.length === last.length &&
      state.every((value, at) => Object.is(value, last[at]))
    )
      return;
    last = state;
    identity = identities.get(paletteMaterial)!;
    projection.needsUpdate = true;
  };
}
