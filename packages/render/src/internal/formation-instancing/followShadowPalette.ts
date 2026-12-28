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
interface IProjectionLineExtras {
  readonly wireframe?: unknown;
  readonly wireframeLinewidth?: unknown;
  readonly linewidth?: unknown;
}

export function followShadowPalette(
  projection: THREE.MeshDepthMaterial | THREE.MeshDistanceMaterial,
  identities: ReadonlyMap<THREE.Material, number>,
): (paletteMaterial: THREE.Material) => void {
  const key: string = projection.customProgramCacheKey();
  let identity: number = 0;
  let initialized: boolean = false;
  let lastVisible: unknown;
  let lastSide: unknown;
  let lastAlphaMap: unknown;
  let lastAlphaTest: unknown;
  let lastMap: unknown;
  let lastClipShadows: unknown;
  let lastClippingPlanes: unknown;
  let lastClipIntersection: unknown;
  let lastDisplacementMap: unknown;
  let lastDisplacementScale: unknown;
  let lastDisplacementBias: unknown;
  let lastWireframe: unknown;
  let lastWireframeLinewidth: unknown;
  let lastLinewidth: unknown;
  const extras: IProjectionLineExtras = projection as IProjectionLineExtras;
  projection.customProgramCacheKey =
    (): string => `${key}:shadow-palette:${identity}`;
  return (paletteMaterial: THREE.Material): void => {
    const visible: unknown = projection.visible;
    const side: unknown = projection.side;
    const alphaMap: unknown = projection.alphaMap;
    const alphaTest: unknown = projection.alphaTest;
    const map: unknown = projection.map;
    const clipShadows: unknown = projection.clipShadows;
    const clippingPlanes: unknown = projection.clippingPlanes;
    const clipIntersection: unknown = projection.clipIntersection;
    const displacementMap: unknown = projection.displacementMap;
    const displacementScale: unknown = projection.displacementScale;
    const displacementBias: unknown = projection.displacementBias;
    const wireframe: unknown = extras.wireframe;
    const wireframeLinewidth: unknown = extras.wireframeLinewidth;
    const linewidth: unknown = extras.linewidth;
    if (
      initialized &&
      Object.is(visible, lastVisible) &&
      Object.is(side, lastSide) &&
      Object.is(alphaMap, lastAlphaMap) &&
      Object.is(alphaTest, lastAlphaTest) &&
      Object.is(map, lastMap) &&
      Object.is(clipShadows, lastClipShadows) &&
      Object.is(clippingPlanes, lastClippingPlanes) &&
      Object.is(clipIntersection, lastClipIntersection) &&
      Object.is(displacementMap, lastDisplacementMap) &&
      Object.is(displacementScale, lastDisplacementScale) &&
      Object.is(displacementBias, lastDisplacementBias) &&
      Object.is(wireframe, lastWireframe) &&
      Object.is(wireframeLinewidth, lastWireframeLinewidth) &&
      Object.is(linewidth, lastLinewidth)
    )
      return;
    initialized = true;
    lastVisible = visible;
    lastSide = side;
    lastAlphaMap = alphaMap;
    lastAlphaTest = alphaTest;
    lastMap = map;
    lastClipShadows = clipShadows;
    lastClippingPlanes = clippingPlanes;
    lastClipIntersection = clipIntersection;
    lastDisplacementMap = displacementMap;
    lastDisplacementScale = displacementScale;
    lastDisplacementBias = displacementBias;
    lastWireframe = wireframe;
    lastWireframeLinewidth = wireframeLinewidth;
    lastLinewidth = linewidth;
    identity = identities.get(paletteMaterial)!;
    projection.needsUpdate = true;
  };
}
