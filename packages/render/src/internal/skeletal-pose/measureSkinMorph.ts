import type * as THREE from "three";

import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import type { ISkinMorphReach } from "./ISkinMorphReach";
import type { ISkinPose } from "./ISkinPose";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { computeMorphDisplacementBound } from "./computeMorphDisplacementBound";
import { isNonzeroInfluence } from "./isNonzeroInfluence";
import { readStockMorphRadius } from "./readStockMorphRadius";

/**
 * Measure the live morph targets of a pose from the greatest vector of each.
 *
 * A relative target adds its weighted vector to the place at rest. Absolute ones share the vertex
 * by `(1 - sum w) p + sum w q`, so the share of `p` counts as one more term. The reach is infinite
 * where a length overflows.
 */
export function measureSkinMorph(pose: ISkinPose): ISkinMorphReach {
  const geometry: THREE.BufferGeometry = pose.mesh.geometry;
  const influences: readonly number[] = pose.mesh.morphTargetInfluences ?? [];
  const count: number = influences.filter(isNonzeroInfluence).length;
  const bound: number | null = computeMorphDisplacementBound(geometry, influences, pose);
  if (bound === 0) return { count: 0, terms: 0, way: 0 };
  if (bound !== null) return { count, terms: bound, way: bound };
  if (geometry.morphTargetsRelative || readSparseMorphLayout(geometry) !== undefined)
    return { count, terms: Infinity, way: Infinity };

  const targets: readonly SkinPoseAttribute[] = geometry.morphAttributes.position ?? [];
  const home: number = readStockMorphRadius(geometry.attributes.position!, pose);
  let shares: number = 0;
  let terms: number = 0;
  for (const [i, target] of targets.entries()) {
    const weight: number = influences[i] ?? 0;
    if (weight === 0) continue;
    shares += weight;
    terms += Math.abs(weight) * readStockMorphRadius(target, pose);
  }
  terms += Math.abs(1 - shares) * home;
  return { count, terms, way: terms + home };
}
