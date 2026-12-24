import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import { readIndexedClothFeatureBounds } from "./readIndexedClothFeatureBounds";

/**
 * Query the packed tree in slot order. For a fixed obstacle, remember one
 * separating inequality per rejected subtree. As long as each still holds,
 * only previously admitted leaves can meet the new box. Test those leaves
 * again, including exact touches. A refit starts with an empty cache.
 */
export function prepareClothBoxQuery(
  moment: IndexedClothMoment,
  count: number,
  gap: number,
  bounds: ArrayLike<number>,
  after: Uint32Array,
  reuse: boolean,
): IndexedClothSweptQuery {
  const leaves = after.length / 2;
  const candidate = new Float64Array(6);
  const windows = reuse ? new Map<IndexedClothFeature, IWindow>() : undefined;
  return (feature, firstSlot, visit) => {
    if (firstSlot >= count) return;
    readIndexedClothFeatureBounds(feature, moment, candidate, 0);
    const x = candidate[0]!;
    const y = candidate[1]!;
    const z = candidate[2]!;
    const highX = candidate[3]! + gap;
    const highY = candidate[4]! + gap;
    const highZ = candidate[5]! + gap;
    let window = windows?.get(feature);
    if (window && window.first === firstSlot &&
        x > window.x && y > window.y && z > window.z &&
        highX < window.highX && highY < window.highY && highZ < window.highZ) {
      const slots: readonly number[] = window.slots;
      for (let i: number = 0; i < slots.length; ++i) {
        const slot: number = slots[i]!;
        const base: number = 6 * (leaves + slot);
        if (x <= bounds[base + 3]! && bounds[base]! <= highX &&
            y <= bounds[base + 4]! && bounds[base + 1]! <= highY &&
            z <= bounds[base + 5]! && bounds[base + 2]! <= highZ) visit(slot);
      }
      return;
    }
    if (windows) {
      if (!window) {
        window = { first: -1, x: -Infinity, y: -Infinity, z: -Infinity,
          highX: Infinity, highY: Infinity, highZ: Infinity, slots: [] };
        windows.set(feature, window);
      } else {
        window.first = -1;
        window.x = -Infinity;
        window.y = -Infinity;
        window.z = -Infinity;
        window.highX = Infinity;
        window.highY = Infinity;
        window.highZ = Infinity;
        window.slots.length = 0;
      }
    }
    // The lowest set bit gives the largest aligned subtree starting
    // at firstSlot. Its successors cover exactly the remaining suffix.
    let node = firstSlot === 0
      ? 1
      : (leaves + firstSlot) / (firstSlot & -firstSlot);
    while (node) {
      const base = 6 * node;
      if (x > bounds[base + 3]!) {
        if (window) window.x = Math.max(window.x, bounds[base + 3]!);
      } else if (bounds[base]! > highX) {
        if (window) window.highX = Math.min(window.highX, bounds[base]!);
      } else if (y > bounds[base + 4]!) {
        if (window) window.y = Math.max(window.y, bounds[base + 4]!);
      } else if (bounds[base + 1]! > highY) {
        if (window) window.highY = Math.min(window.highY, bounds[base + 1]!);
      } else if (z > bounds[base + 5]!) {
        if (window) window.z = Math.max(window.z, bounds[base + 5]!);
      } else if (bounds[base + 2]! > highZ) {
        if (window) window.highZ = Math.min(window.highZ, bounds[base + 2]!);
      } else if (node < leaves) {
        node *= 2;
        continue;
      } else {
        const slot = node - leaves;
        if (slot < count) {
          window?.slots.push(slot);
          visit(slot);
        }
      }
      node = after[node]!;
    }
    if (window) window.first = firstSlot;
  };
}

interface IWindow {
  first: number;
  x: number;
  y: number;
  z: number;
  highX: number;
  highY: number;
  highZ: number;
  slots: number[];
}
