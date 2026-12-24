import type { IndexedClothFeature } from "../soft-body-contact/IndexedClothFeature";

/**
 * Order the features of a surface so that neighbours in space are neighbours in the list.
 *
 * `prepareIndexedClothSweptTree` pairs its leaves in the order of the list, and the boxes
 * of a surface whose order jumps about overlap everywhere. Each half of the tree here
 * takes one side of the middle feature along the longest axis of the features' centres.
 *
 * @param positions `XYZ` triples of all vertices.
 */
export function orderGarmentFeatures(
  features: readonly IndexedClothFeature[],
  positions: ArrayLike<number>,
): IndexedClothFeature[] {
  const centres: Float64Array = new Float64Array(3 * features.length);
  for (const [i, feature] of features.entries())
    for (const v of feature)
      for (let k: number = 0; k < 3; ++k)
        centres[3 * i +
        k]! += positions[3 * v +
        k]! / feature.length;
  const order: Uint32Array = Uint32Array.from(features, (_, i) => i);
  const open: [from: number, to: number, leaves: number][] = [
    [0, order.length, 1 << Math.ceil(Math.log2(Math.max(1, order.length)))],
  ];
  for (let span = open.pop(); span !== undefined; span = open.pop()) {
    const [from, to, leaves] = span;
    if (to - from < 3) continue;
    const part: Uint32Array = order.subarray(from, to);
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    for (const i of part)
      for (let k: number = 0; k < 3; ++k) {
        low[k] = Math.min(low[k]!, centres[3 * i + k]!);
        high[k] = Math.max(high[k]!, centres[3 * i + k]!);
      }
    const sizes: number[] = low.map((x, k) => high[k]! - x);
    const axis: number = sizes.indexOf(Math.max(...sizes));
    part.sort(
      (a, b) => centres[3 * a + axis]! - centres[3 * b + axis]! || a - b,
    );
    // The tree fills its left half with leaves before its right one.
    const middle: number = from + leaves / 2;
    if (middle >= to) open.push([from, to, leaves / 2]);
    else open.push([middle, to, leaves / 2], [from, middle, leaves / 2]);
  }
  return Array.from(order, (i) => features[i]!);
}
