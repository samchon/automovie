import type * as THREE from "three";

import type { IApplySubsurfaceShadingImplementationRadius } from "./IApplySubsurfaceShadingImplementationRadius";

/** The widest radius of a visible material's colours, metres; zero without one. */
export function readSubsurfaceRadius(material: THREE.Material): number {
  const radius: IApplySubsurfaceShadingImplementationRadius | undefined =
    material.userData.subsurfaceRadius;
  return radius === undefined || !material.visible
    ? 0
    : Math.max(radius.r, radius.g, radius.b);
}
