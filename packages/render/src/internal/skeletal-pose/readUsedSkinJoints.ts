import * as THREE from "three";

import { readPackedSkinAttribute } from "./readPackedSkinAttribute";

interface IUsedSkinJointsCache {
  readonly indicesVersion: number;
  readonly weights: THREE.BufferAttribute;
  readonly weightsVersion: number;
  readonly indices1: THREE.BufferAttribute | null;
  readonly indices1Version: number;
  readonly weights1: THREE.BufferAttribute | null;
  readonly weights1Version: number;
  readonly used: Int32Array;
}

const USED_JOINTS_CACHE: WeakMap<THREE.BufferAttribute, IUsedSkinJointsCache> =
  new WeakMap();

const FAST_SLOT_CAP: number = 256;

/**
 * Skeleton slots with a nonzero weight on some vertex, ascending.
 *
 * Uses packed typed-array reads for unnormalized attributes and caches per
 * attribute-version tuple so sibling instances sharing a template geometry
 * skip rescanning all vertices.
 */
export function readUsedSkinJoints(
  indices: THREE.BufferAttribute,
  weights: THREE.BufferAttribute,
  indices1: THREE.BufferAttribute | null = null,
  weights1: THREE.BufferAttribute | null = null,
): Int32Array {
  const indicesVersion: number = indices.version;
  const weightsVersion: number = weights.version;
  const indices1Version: number = indices1?.version ?? -1;
  const weights1Version: number = weights1?.version ?? -1;
  const cached: IUsedSkinJointsCache | undefined =
    USED_JOINTS_CACHE.get(indices);
  if (
    cached !== undefined &&
    cached.indicesVersion === indicesVersion &&
    cached.weights === weights &&
    cached.weightsVersion === weightsVersion &&
    cached.indices1 === indices1 &&
    cached.indices1Version === indices1Version &&
    cached.weights1 === weights1 &&
    cached.weights1Version === weights1Version
  )
    return cached.used.slice();

  const count: number = indices.count;
  const slotFlags: Uint8Array = new Uint8Array(FAST_SLOT_CAP);
  const state: { fastCount: number; overflow: Set<number> | null } = {
    fastCount: 0,
    overflow: null,
  };

  function mark(slot: number): void {
    if (slot >= 0 && slot < FAST_SLOT_CAP && Number.isInteger(slot)) {
      if (slotFlags[slot] === 0) {
        slotFlags[slot] = 1;
        state.fastCount += 1;
      }
    } else {
      state.overflow ??= new Set<number>();
      state.overflow.add(slot);
    }
  }

  const idx0: THREE.TypedArray | null = readPackedSkinAttribute(indices, 4);
  const wgt0: THREE.TypedArray | null = readPackedSkinAttribute(weights, 4);
  if (idx0 !== null && wgt0 !== null) {
    for (let o: number = 0, limit: number = count * 4; o < limit; ++o) {
      const weight: number = wgt0[o]!;
      if (weight !== 0) mark(idx0[o]!);
    }
  } else {
    for (let v: number = 0; v < count; ++v) {
      if (weights.getX(v) !== 0) mark(indices.getX(v));
      if (weights.getY(v) !== 0) mark(indices.getY(v));
      if (weights.getZ(v) !== 0) mark(indices.getZ(v));
      if (weights.getW(v) !== 0) mark(indices.getW(v));
    }
  }

  if (indices1 !== null && weights1 !== null) {
    const idx1: THREE.TypedArray | null = readPackedSkinAttribute(indices1, 4);
    const wgt1: THREE.TypedArray | null = readPackedSkinAttribute(weights1, 4);
    if (idx1 !== null && wgt1 !== null) {
      for (let o: number = 0, limit: number = count * 4; o < limit; ++o) {
        const weight: number = wgt1[o]!;
        if (weight !== 0) mark(idx1[o]!);
      }
    } else {
      for (let v: number = 0; v < count; ++v) {
        if (weights1.getX(v) !== 0) mark(indices1.getX(v));
        if (weights1.getY(v) !== 0) mark(indices1.getY(v));
        if (weights1.getZ(v) !== 0) mark(indices1.getZ(v));
        if (weights1.getW(v) !== 0) mark(indices1.getW(v));
      }
    }
  }

  let result: Int32Array;
  if (state.overflow === null) {
    result = new Int32Array(state.fastCount);
    let at: number = 0;
    for (let slot: number = 0; slot < FAST_SLOT_CAP; ++slot) {
      if (slotFlags[slot] === 1) {
        result[at] = slot;
        at += 1;
      }
    }
  } else {
    const merged: number[] = [];
    for (let slot: number = 0; slot < FAST_SLOT_CAP; ++slot)
      if (slotFlags[slot] === 1) merged.push(slot);
    for (const slot of state.overflow) merged.push(slot);
    merged.sort((x: number, y: number): number => x - y);
    result = Int32Array.from(merged);
  }

  USED_JOINTS_CACHE.set(indices, {
    indicesVersion,
    weights,
    weightsVersion,
    indices1,
    indices1Version,
    weights1,
    weights1Version,
    used: result,
  });
  return result.slice();
}
