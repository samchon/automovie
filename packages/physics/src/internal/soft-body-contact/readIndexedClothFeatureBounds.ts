import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";

/** Write a feature's bounds over its pass start and prediction at `base`. */
export function readIndexedClothFeatureBounds(
  feature: IndexedClothFeature,
  { position, predicted }: IndexedClothMoment,
  bounds: Float64Array<ArrayBufferLike>,
  base: number,
): void {
  const length: number = feature.length;
  if (length === 0) {
    bounds[base] = Infinity;
    bounds[base + 1] = Infinity;
    bounds[base + 2] = Infinity;
    bounds[base + 3] = -Infinity;
    bounds[base + 4] = -Infinity;
    bounds[base + 5] = -Infinity;
    return;
  }
  const first: number = 3 * feature[0]!;
  const ax0: number = position[first]!;
  const bx0: number = predicted[first]!;
  let minX: number = ax0 < bx0 ? ax0 : bx0;
  let maxX: number = ax0 > bx0 ? ax0 : bx0;
  const ay0: number = position[first + 1]!;
  const by0: number = predicted[first + 1]!;
  let minY: number = ay0 < by0 ? ay0 : by0;
  let maxY: number = ay0 > by0 ? ay0 : by0;
  const az0: number = position[first + 2]!;
  const bz0: number = predicted[first + 2]!;
  let minZ: number = az0 < bz0 ? az0 : bz0;
  let maxZ: number = az0 > bz0 ? az0 : bz0;
  for (let k: number = 1; k < length; ++k) {
    const at: number = 3 * feature[k]!;
    const ax: number = position[at]!;
    const bx: number = predicted[at]!;
    if (ax < minX) minX = ax;
    if (bx < minX) minX = bx;
    if (ax > maxX) maxX = ax;
    if (bx > maxX) maxX = bx;
    const ay: number = position[at + 1]!;
    const by: number = predicted[at + 1]!;
    if (ay < minY) minY = ay;
    if (by < minY) minY = by;
    if (ay > maxY) maxY = ay;
    if (by > maxY) maxY = by;
    const az: number = position[at + 2]!;
    const bz: number = predicted[at + 2]!;
    if (az < minZ) minZ = az;
    if (bz < minZ) minZ = bz;
    if (az > maxZ) maxZ = az;
    if (bz > maxZ) maxZ = bz;
  }
  bounds[base] = minX;
  bounds[base + 1] = minY;
  bounds[base + 2] = minZ;
  bounds[base + 3] = maxX;
  bounds[base + 4] = maxY;
  bounds[base + 5] = maxZ;
}
