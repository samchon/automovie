import type * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";
import { readSkinAttributeVersion } from "./readSkinAttributeVersion";

/**
 * Greatest length of a vector of an attribute, read again only when its version changes. It is
 * `Infinity` where a squared length overflows.
 */
export function readStockMorphRadius(
  attribute: SkinPoseAttribute,
  cache?: Pick<ISkinPose, "stockMorphRadii">,
): number {
  const version: number = readSkinAttributeVersion(attribute);
  const cached: { readonly version: number; readonly radius: number } | undefined =
    cache?.stockMorphRadii.get(attribute);
  if (cached !== undefined && cached.version === version) return cached.radius;

  const count: number = attribute.count;
  const packed: THREE.TypedArray | null = readPackedSkinAttribute(attribute, 3);
  let maxSq: number = 0;
  if (packed !== null) {
    for (let v: number = 0; v < count; ++v) {
      const o: number = 3 * v;
      const dx: number = packed[o]!;
      const dy: number = packed[o + 1]!;
      const dz: number = packed[o + 2]!;
      const sq: number = dx * dx + dy * dy + dz * dz;
      // Detect own squared-norm overflow to Infinity.
      if (sq === Infinity) {
        maxSq = Infinity;
        break;
      }
      if (sq > maxSq) maxSq = sq;
    }
  } else {
    for (let v: number = 0; v < count; ++v) {
      const dx: number = attribute.getX(v);
      const dy: number = attribute.getY(v);
      const dz: number = attribute.getZ(v);
      const sq: number = dx * dx + dy * dy + dz * dz;
      // Detect own squared-norm overflow to Infinity.
      if (sq === Infinity) {
        maxSq = Infinity;
        break;
      }
      if (sq > maxSq) maxSq = sq;
    }
  }
  const radius: number =
    maxSq === Infinity ? Infinity : maxSq > 0 ? Math.sqrt(maxSq) : 0;
  cache?.stockMorphRadii.set(attribute, { version, radius });
  return radius;
}
