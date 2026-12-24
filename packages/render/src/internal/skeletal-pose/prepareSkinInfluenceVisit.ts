import type * as THREE from "three";

import type { ISkinRest } from "../scene-assembly/ISkinRest";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import type { VisitSkinInfluences } from "./VisitSkinInfluences";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";

/**
 * Open the skin that a geometry draws, whatever number of influences its
 * vertices have. Undefined for a geometry without a skin.
 *
 * Every reader of a skin on the CPU goes through this function, so none of
 * them knows how the influences are split between attributes and texture.
 */
export function prepareSkinInfluenceVisit(
  geometry: THREE.BufferGeometry,
): VisitSkinInfluences | undefined {
  const { skinIndex, skinWeight, skinRest } = geometry.attributes;
  if (skinIndex === undefined || skinWeight === undefined) return undefined;
  const joints: (slot: number) => number = readSlots(skinIndex);
  const weights: (slot: number) => number = readSlots(skinWeight);
  const rest: ISkinRest | undefined = readSkinRest(geometry);
  return (
    vertex: number,
    visit: (joint: number, weight: number) => void,
  ): void => {
    for (let slot: number = 4 * vertex; slot < 4 * vertex + 4; ++slot) {
      const weight: number = weights(slot);
      if (weight !== 0) visit(joints(slot), weight);
    }
    if (rest === undefined || skinRest === undefined) return;
    const first: number = skinRest.getX(vertex);
    const end: number = first + skinRest.getY(vertex);
    for (let pair: number = first; pair < end; ++pair) {
      const weight: number = rest.pairs[2 * pair + 1]!;
      if (weight !== 0) visit(rest.pairs[2 * pair]!, weight);
    }
  };
}

function readSlots(attribute: SkinPoseAttribute): (slot: number) => number {
  const packed: THREE.TypedArray | null = readPackedSkinAttribute(attribute, 4);
  if (packed !== null) return (slot: number): number => packed[slot]!;
  // Half-float and overridden attributes decode only in the named readers.
  return (slot: number): number => {
    const vertex: number = slot >> 2;
    switch (slot & 3) {
      case 0:
        return attribute.getX(vertex);
      case 1:
        return attribute.getY(vertex);
      case 2:
        return attribute.getZ(vertex);
      default:
        return attribute.getW(vertex);
    }
  };
}
