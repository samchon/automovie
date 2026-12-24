import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import type { RefitIndexedClothSweptTree } from "./RefitIndexedClothSweptTree";
import { prepareClothBoxQuery } from "./prepareClothBoxQuery";
import { readIndexedClothFeatureBounds } from "./readIndexedClothFeatureBounds";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const EMPTY_FEATURE: IndexedClothFeature = [];

/**
 * Refit fixed storage at the start of each projection pass.
 *
 * FCL ae86ecde, `BVHModel::refitTree_bottomup` (BSD-3-Clause). The leaf
 * bounds snapshot the pass start, while the query box follows corrections.
 */
export function prepareIndexedClothSweptTree(
  features: readonly IndexedClothFeature[],
  gap: number,
  reuse: boolean = false,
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
  const featureCount: number = features.length;
  return (): RefitIndexedClothSweptTree => {
    const bounds: Float64Array<ArrayBuffer> = new Float64Array(12 * leaves);
    let currentMoment: IndexedClothMoment | undefined;
    const momentView: IndexedClothMoment = {
      get position(): IndexedClothMoment["position"] {
        return currentMoment!.position;
      },
      get predicted(): IndexedClothMoment["predicted"] {
        return currentMoment!.predicted;
      },
      get inverseMass(): IndexedClothMoment["inverseMass"] {
        return currentMoment!.inverseMass;
      },
    };
    const cachedQuery: IndexedClothSweptQuery | undefined = reuse
      ? undefined
      : prepareClothBoxQuery(
          momentView,
          featureCount,
          gap,
          bounds,
          after,
          false,
        );
    return (moment: IndexedClothMoment): IndexedClothSweptQuery => {
      for (let slot: number = 0; slot < leaves; ++slot) {
        const base: number = 6 * (leaves + slot);
        readIndexedClothFeatureBounds(
          slot < featureCount ? features[slot]! : EMPTY_FEATURE,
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
        const left: number = 2 * base;
        const right: number = left + 6;
        const l0: number = bounds[left]!;
        const r0: number = bounds[right]!;
        bounds[base] = l0 < r0 ? l0 : r0;
        const l1: number = bounds[left + 1]!;
        const r1: number = bounds[right + 1]!;
        bounds[base + 1] = l1 < r1 ? l1 : r1;
        const l2: number = bounds[left + 2]!;
        const r2: number = bounds[right + 2]!;
        bounds[base + 2] = l2 < r2 ? l2 : r2;
        const l3: number = bounds[left + 3]!;
        const r3: number = bounds[right + 3]!;
        bounds[base + 3] = l3 > r3 ? l3 : r3;
        const l4: number = bounds[left + 4]!;
        const r4: number = bounds[right + 4]!;
        bounds[base + 4] = l4 > r4 ? l4 : r4;
        const l5: number = bounds[left + 5]!;
        const r5: number = bounds[right + 5]!;
        bounds[base + 5] = l5 > r5 ? l5 : r5;
      }

      if (cachedQuery !== undefined) {
        currentMoment = moment;
        return cachedQuery;
      }
      return prepareClothBoxQuery(
        moment,
        featureCount,
        gap,
        bounds,
        after,
        reuse,
      );
    };
  };
}
