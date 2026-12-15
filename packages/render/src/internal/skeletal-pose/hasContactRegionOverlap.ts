import type {
  IAutoMovieImplicitRegion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * Check whether any contact region pair's posed AABB overlaps under the exact
 * rigid carrier transform used by `prepareImplicitRegions.place` (#5154).
 *
 * Used by contact-only meshes after a rest-shape edit so non-contacting drag
 * frames (e.g. neutral A-pose sliders on a 60k-vertex body) skip rebuilding
 * `prepareMeshContact` and its per-region skinners until a pose actually brings
 * a paired region within overlap range, keeping results bit-identical.
 */
export function hasContactRegionOverlap(
  regions: readonly IAutoMovieImplicitRegion[],
  carrierIndices: Int32Array,
  restBones: readonly IAutoMovieResolvedBone[],
  posedBones: readonly IAutoMovieResolvedBone[],
  pairs: readonly (readonly [number, number])[],
  hasPartner: Uint8Array,
  posedBounds: Float64Array,
): boolean {
  const regionCount: number = regions.length;
  for (let r: number = 0; r < regionCount; ++r) {
    if (hasPartner[r] === 0) continue;
    const carrier: number = carrierIndices[r]!;
    const rest: IAutoMovieResolvedBone = restBones[carrier]!;
    const posed: IAutoMovieResolvedBone = posedBones[carrier]!;
    const a: IAutoMovieQuaternion = posed.worldRotation;
    const b: IAutoMovieQuaternion = rest.worldRotation;
    // q = posed.worldRotation * conjugate(rest.worldRotation)
    const qx: number = a.w * -b.x + a.x * b.w + a.y * -b.z - a.z * -b.y;
    const qy: number = a.w * -b.y - a.x * -b.z + a.y * b.w + a.z * -b.x;
    const qz: number = a.w * -b.z + a.x * -b.y - a.y * -b.x + a.z * b.w;
    const qw: number = a.w * b.w - a.x * -b.x - a.y * -b.y - a.z * -b.z;

    const rpx: number = rest.worldPosition.x;
    const rpy: number = rest.worldPosition.y;
    const rpz: number = rest.worldPosition.z;
    const rtx: number = 2 * (qy * rpz - qz * rpy);
    const rty: number = 2 * (qz * rpx - qx * rpz);
    const rtz: number = 2 * (qx * rpy - qy * rpx);
    const sx: number =
      posed.worldPosition.x - (rpx + qw * rtx + (qy * rtz - qz * rty));
    const sy: number =
      posed.worldPosition.y - (rpy + qw * rty + (qz * rtx - qx * rtz));
    const sz: number =
      posed.worldPosition.z - (rpz + qw * rtz + (qx * rty - qy * rtx));

    const box: ArrayLike<number> = regions[r]!.bounds;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let corner: number = 0; corner < 8; ++corner) {
      const px: number = box[corner & 1 ? 3 : 0]!;
      const py: number = box[corner & 2 ? 4 : 1]!;
      const pz: number = box[corner & 4 ? 5 : 2]!;
      const tx: number = 2 * (qy * pz - qz * py);
      const ty: number = 2 * (qz * px - qx * pz);
      const tz: number = 2 * (qx * py - qy * px);
      const vx: number = px + qw * tx + (qy * tz - qz * ty) + sx;
      const vy: number = py + qw * ty + (qz * tx - qx * tz) + sy;
      const vz: number = pz + qw * tz + (qx * ty - qy * tx) + sz;
      if (vx < minX) minX = vx;
      if (vx > maxX) maxX = vx;
      if (vy < minY) minY = vy;
      if (vy > maxY) maxY = vy;
      if (vz < minZ) minZ = vz;
      if (vz > maxZ) maxZ = vz;
    }
    const o: number = 6 * r;
    posedBounds[o] = minX;
    posedBounds[o + 1] = minY;
    posedBounds[o + 2] = minZ;
    posedBounds[o + 3] = maxX;
    posedBounds[o + 4] = maxY;
    posedBounds[o + 5] = maxZ;
  }

  for (let i: number = 0; i < pairs.length; ++i) {
    const pair: readonly [number, number] = pairs[i]!;
    const ao: number = 6 * pair[0];
    const bo: number = 6 * pair[1];
    if (
      posedBounds[ao + 3]! >= posedBounds[bo]! &&
      posedBounds[bo + 3]! >= posedBounds[ao]! &&
      posedBounds[ao + 4]! >= posedBounds[bo + 1]! &&
      posedBounds[bo + 4]! >= posedBounds[ao + 1]! &&
      posedBounds[ao + 5]! >= posedBounds[bo + 2]! &&
      posedBounds[bo + 5]! >= posedBounds[ao + 2]!
    )
      return true;
  }
  return false;
}
