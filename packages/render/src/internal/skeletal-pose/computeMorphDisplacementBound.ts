import type * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { isNonzeroInfluence } from "./isNonzeroInfluence";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";
import { readSkinAttributeVersion } from "./readSkinAttributeVersion";

interface ISparseMorphRadiusCache {
  readonly version: number;
  readonly radii: Float64Array;
}

interface IStockMorphRadiusCache {
  readonly version: number;
  readonly radius: number;
}

const SPARSE_MORPH_RADII: WeakMap<ISparseMorphLayout, ISparseMorphRadiusCache> =
  new WeakMap();
const STOCK_MORPH_RADII: WeakMap<SkinPoseAttribute, IStockMorphRadiusCache> =
  new WeakMap();

/**
 * Compute an exact conservative upper bound `sum_t |w_t| * max_v ||delta_{t,v}||`
 * on the local morph displacement of any vertex in `geometry` (metres), in
 * `O(T_active)` time using cached per-target maxima.
 *
 * Returns `0` when no morph target is active. Returns `null` when a non-finite
 * influence is present or when active stock morph targets are absolute
 * (`geometry.morphTargetsRelative === false`), signalling the caller to fall
 * back to exact CPU evaluation.
 */
export function computeMorphDisplacementBound(
  geometry: THREE.BufferGeometry,
  influences: readonly number[] | undefined,
): number | null {
  if (
    influences === undefined ||
    !hasGeometryMorphTargets(geometry) ||
    !influences.some(isNonzeroInfluence)
  )
    return 0;

  const sparseLayout: ISparseMorphLayout | undefined =
    readSparseMorphLayout(geometry);
  if (sparseLayout !== undefined) {
    const radii: Float64Array = readSparseMorphRadii(sparseLayout);
    let margin: number = 0;
    const count: number = Math.min(sparseLayout.targetCount, influences.length);
    for (let t: number = 0; t < count; ++t) {
      const weight: number = influences[t]!;
      if (weight === 0) continue;
      const radius: number = radii[t]!;
      // Guard own squared-length / weighted-sum arithmetic overflow to Infinity.
      if (radius === Infinity) return null;
      margin += Math.abs(weight) * radius;
      if (margin === Infinity) return null;
    }
    return margin;
  }

  // Absolute stock morph targets (`p' = p * (1 - sum w) + sum w * target`)
  // depend on the rest position per vertex; defer those to exact evaluation.
  if (!geometry.morphTargetsRelative) return null;

  const targets: readonly SkinPoseAttribute[] | undefined =
    geometry.morphAttributes.position;
  if (targets === undefined || targets.length === 0) return 0;
  let margin: number = 0;
  const count: number = Math.min(targets.length, influences.length);
  for (let t: number = 0; t < count; ++t) {
    const weight: number = influences[t]!;
    if (weight === 0) continue;
    const radius: number = readStockMorphRadius(targets[t]!);
    // Guard own squared-length / weighted-sum arithmetic overflow to Infinity.
    if (radius === Infinity) return null;
    margin += Math.abs(weight) * radius;
    if (margin === Infinity) return null;
  }
  return margin;
}

function readSparseMorphRadii(layout: ISparseMorphLayout): Float64Array {
  const cached: ISparseMorphRadiusCache | undefined =
    SPARSE_MORPH_RADII.get(layout);
  if (cached !== undefined && cached.version === layout.version)
    return cached.radii;

  const targetCount: number = layout.targetCount;
  const maxSq: Float64Array = new Float64Array(targetCount);
  const entries: Float32Array = layout.posEntries;
  const entryCount: number = layout.posEntryCount;
  for (let i: number = 0; i < entryCount; ++i) {
    const o: number = 4 * i;
    const target: number = entries[o + 3]!;
    if (target < 0 || target >= targetCount) continue;
    const dx: number = entries[o]!;
    const dy: number = entries[o + 1]!;
    const dz: number = entries[o + 2]!;
    const sq: number = dx * dx + dy * dy + dz * dz;
    // Detect own squared-norm overflow to Infinity.
    if (sq === Infinity) maxSq[target] = Infinity;
    else if (sq > maxSq[target]!) maxSq[target] = sq;
  }
  const radii: Float64Array = new Float64Array(targetCount);
  for (let t: number = 0; t < targetCount; ++t) {
    const s: number = maxSq[t]!;
    radii[t] = s === Infinity ? Infinity : s > 0 ? Math.sqrt(s) : 0;
  }
  SPARSE_MORPH_RADII.set(layout, { version: layout.version, radii });
  return radii;
}

function readStockMorphRadius(attribute: SkinPoseAttribute): number {
  const version: number = readSkinAttributeVersion(attribute);
  const cached: IStockMorphRadiusCache | undefined =
    STOCK_MORPH_RADII.get(attribute);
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
  STOCK_MORPH_RADII.set(attribute, { version, radius });
  return radius;
}
