import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import type { RefitIndexedClothSweptTree } from "./RefitIndexedClothSweptTree";
import { readIndexedClothFeatureBounds } from "./readIndexedClothFeatureBounds";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Refit fixed storage at the start of each projection pass.
 *
 * FCL ae86ecde, `BVHModel::refitTree_bottomup` (BSD-3-Clause). The leaf
 * bounds snapshot the pass start, while the query box follows corrections.
 */
export function prepareIndexedClothSweptTree(
  features: readonly IndexedClothFeature[],
  gap: number,
): () => RefitIndexedClothSweptTree {
  const leaves: number = powBinary64(2, Math.ceil(Math.log2(features.length)));
  // Bullet d3afe761, btQuantizedBvh::walkStacklessTree (zlib). Here we
  // link each subtree to its successor in left-to-right depth-first order.
  // A left child continues at its sibling, a right child at the parent's
  // successor. The links depend only on the padded leaf count.
  const after: Uint32Array = new Uint32Array(2 * leaves);
  for (let node: number = 1; node < leaves; ++node) {
    after[2 * node] = 2 * node + 1;
    after[2 * node + 1] = after[node]!;
  }
  return (): RefitIndexedClothSweptTree => {
    const bounds: Float64Array<ArrayBuffer> = new Float64Array(12 * leaves);
    const candidate: Float64Array<ArrayBuffer> = new Float64Array(6);
    return (moment: IndexedClothMoment): IndexedClothSweptQuery => {
      for (let slot: number = 0; slot < leaves; ++slot) {
        const base: number = 6 * (leaves + slot);
        readIndexedClothFeatureBounds(
          features[slot] ?? [],
          moment,
          bounds,
          base,
        );
        // max(upper + gap) = max(upper) + gap for a fixed nonnegative margin.
        bounds[base + 3]! += gap;
        bounds[base + 4]! += gap;
        bounds[base + 5]! += gap;
      }
      for (let node: number = leaves - 1; node > 0; --node) {
        const base: number = 6 * node;
        for (let axis: number = 0; axis < 3; ++axis) {
          bounds[base + axis] = Math.min(
            bounds[2 * base + axis]!,
            bounds[2 * base + 6 + axis]!,
          );
          bounds[base + 3 + axis] = Math.max(
            bounds[2 * base + 3 + axis]!,
            bounds[2 * base + 9 + axis]!,
          );
        }
      }

      return (
        feature: IndexedClothFeature,
        firstSlot: number,
        visit: (slot: number) => void,
      ): void => {
        readIndexedClothFeatureBounds(feature, moment, candidate, 0);
        if (firstSlot >= features.length) return;
        const x: number = candidate[0]!;
        const y: number = candidate[1]!;
        const z: number = candidate[2]!;
        const highX: number = candidate[3]! + gap;
        const highY: number = candidate[4]! + gap;
        const highZ: number = candidate[5]! + gap;
        // The lowest set bit gives the largest aligned subtree starting
        // at firstSlot. Its successors cover exactly the remaining suffix.
        let node: number =
          firstSlot === 0 ? 1 : (leaves + firstSlot) / (firstSlot & -firstSlot);
        while (node) {
          const base: number = 6 * node;
          if (
            !(
              x > bounds[base + 3]! ||
              bounds[base]! > highX ||
              y > bounds[base + 4]! ||
              bounds[base + 1]! > highY ||
              z > bounds[base + 5]! ||
              bounds[base + 2]! > highZ
            )
          ) {
            if (node < leaves) {
              node *= 2;
              continue;
            }
            const slot: number = node - leaves;
            if (slot < features.length) visit(slot);
          }
          node = after[node]!;
        }
      };
    };
  };
}
