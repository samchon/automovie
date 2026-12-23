import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMeshContact,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { ITransportedRegionIndexResult } from "./ITransportedRegionIndexResult";

/**
 * Build a bone-local scaled and transported `IRegionIndex` over one template's
 * pre-sampled HRBF voxel grids without re-baking HRBF fields during a drag
 * (#5154).
 *
 * Derived from `anny` (`8f35dc2`, `rigged_model.py` rest vertex + rest bone
 * co-update), `fcl` (`ae86ecd`, `BVH_model-inl.h` `endReplaceModel(refit)`),
 * and `bullet3` (`d3afe76`, `btGImpactBvh.cpp` bottom-up refit):
 * - When `positionsEdited` is false (only `restTransforms` or `morphDeltas`
 *   changed), the rest surface still sits at the template coordinates, so the
 *   template regions and `baseRegionIndex` are returned verbatim with zero
 *   wrapper overhead.
 * - When `positionsEdited` is true, each region's template and reshaped member
 *   vertices are bounded in their carrier bone's rest frame `(R_old, p_old)`
 *   and `(R_new, p_new)` to derive the closed-form bone-local diagonal scale
 *   `S = diag(sx, sy, sz)` and center shift `t`. Querying `gridOf(r)` maps
 *   `x_new -> l_new = conj(R_new)(x_new - p_new) -> l_old = S^-1(l_new - t)
 *   -> x_old = R_old l_old + p_old` and transforms the gradient by the exact
 *   chain rule `R_new S^-1 conj(R_old) g_old`.
 * - Pure rigid carrier moves yield `S = I, t = 0` and exact rigid transport.
 *   Unchanged regions delegate directly to `baseRegionIndex.gridOf(r)`.
 * - `membersOf` borrows the same ordered template vertices used for transport.
 *   `regionTrisOf`, `sheetOf` and `surfaceFactoryOf` delegate directly to the fixed
 *   template topology; `restSurfaceOf` refits lazily per region on first
 *   contact demand; `geodesicToPartner` delegates lazily to a per-edit index
 *   that never touches `gridOf` or `surfaceFactoryOf`.
 */
export function createTransportedRegionIndex(
  contact: IAutoMovieMeshContact,
  baseRegionIndex:
    | AutoMovieGeometryImplicitSkinning.IRegionIndex
    | (() => AutoMovieGeometryImplicitSkinning.IRegionIndex),
  templateRest: readonly IAutoMovieResolvedBone[],
  currentRest: readonly IAutoMovieResolvedBone[],
  carrierIndices: Int32Array,
  membersByRegion: readonly Int32Array[],
  templateLocalBounds: readonly (Float64Array | null)[],
  currentPositions: ArrayLike<number>,
  indices: ArrayLike<number> | null,
  currentNormals: ArrayLike<number> | null,
  positionsEdited: boolean,
): ITransportedRegionIndexResult {
  let resolvedBase: AutoMovieGeometryImplicitSkinning.IRegionIndex | undefined =
    typeof baseRegionIndex === "function" ? undefined : baseRegionIndex;
  function readBaseRegionIndex(): AutoMovieGeometryImplicitSkinning.IRegionIndex {
    if (resolvedBase === undefined) {
      resolvedBase = (
        baseRegionIndex as () => AutoMovieGeometryImplicitSkinning.IRegionIndex
      )();
    }
    return resolvedBase;
  }
  if (!positionsEdited) {
    return {
      regions: contact.regions,
      index: readBaseRegionIndex(),
    };
  }

  const regionCount: number = contact.regions.length;
  const transportedRegions: IAutoMovieImplicitRegion[] =
    new Array<IAutoMovieImplicitRegion>(regionCount);
  const transforms: (IRegionAffineTransform | null)[] = new Array<
    IRegionAffineTransform | null
  >(regionCount).fill(null);
  const scratch: Float64Array = new Float64Array(3);

  for (let r: number = 0; r < regionCount; ++r) {
    const region: IAutoMovieImplicitRegion = contact.regions[r]!;
    const carrier: number = carrierIndices[r]!;
    const oldBone: IAutoMovieResolvedBone = templateRest[carrier]!;
    const newBone: IAutoMovieResolvedBone = currentRest[carrier]!;
    const oldLocal: Float64Array | null = templateLocalBounds[r] ?? null;
    const members: Int32Array = membersByRegion[r]!;

    let sx: number = 1;
    let sy: number = 1;
    let sz: number = 1;
    let tx: number = 0;
    let ty: number = 0;
    let tz: number = 0;

    if (oldLocal !== null && members.length > 0) {
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      const nrx: number = newBone.worldRotation.x;
      const nry: number = newBone.worldRotation.y;
      const nrz: number = newBone.worldRotation.z;
      const nrw: number = newBone.worldRotation.w;
      const npx: number = newBone.worldPosition.x;
      const npy: number = newBone.worldPosition.y;
      const npz: number = newBone.worldPosition.z;
      for (let i: number = 0; i < members.length; ++i) {
        const v: number = members[i]!;
        const o: number = 3 * v;
        rotateQuat(
          -nrx,
          -nry,
          -nrz,
          nrw,
          currentPositions[o]! - npx,
          currentPositions[o + 1]! - npy,
          currentPositions[o + 2]! - npz,
          scratch,
        );
        const lx: number = scratch[0]!;
        const ly: number = scratch[1]!;
        const lz: number = scratch[2]!;
        if (lx < minX) minX = lx;
        if (lx > maxX) maxX = lx;
        if (ly < minY) minY = ly;
        if (ly > maxY) maxY = ly;
        if (lz < minZ) minZ = lz;
        if (lz > maxZ) maxZ = lz;
      }
      const oldCx: number = 0.5 * (oldLocal[0]! + oldLocal[3]!);
      const oldCy: number = 0.5 * (oldLocal[1]! + oldLocal[4]!);
      const oldCz: number = 0.5 * (oldLocal[2]! + oldLocal[5]!);
      const oldHx: number = 0.5 * (oldLocal[3]! - oldLocal[0]!);
      const oldHy: number = 0.5 * (oldLocal[4]! - oldLocal[1]!);
      const oldHz: number = 0.5 * (oldLocal[5]! - oldLocal[2]!);
      const newCx: number = 0.5 * (minX + maxX);
      const newCy: number = 0.5 * (minY + maxY);
      const newCz: number = 0.5 * (minZ + maxZ);
      const newHx: number = 0.5 * (maxX - minX);
      const newHy: number = 0.5 * (maxY - minY);
      const newHz: number = 0.5 * (maxZ - minZ);
      sx =
        oldHx > MIN_EXTENT_M && newHx > MIN_EXTENT_M
          ? clampScale(newHx / oldHx)
          : 1;
      sy =
        oldHy > MIN_EXTENT_M && newHy > MIN_EXTENT_M
          ? clampScale(newHy / oldHy)
          : 1;
      sz =
        oldHz > MIN_EXTENT_M && newHz > MIN_EXTENT_M
          ? clampScale(newHz / oldHz)
          : 1;
      tx = newCx - sx * oldCx;
      ty = newCy - sy * oldCy;
      tz = newCz - sz * oldCz;
    }

    const sameBone: boolean =
      oldBone.worldPosition.x === newBone.worldPosition.x &&
      oldBone.worldPosition.y === newBone.worldPosition.y &&
      oldBone.worldPosition.z === newBone.worldPosition.z &&
      oldBone.worldRotation.x === newBone.worldRotation.x &&
      oldBone.worldRotation.y === newBone.worldRotation.y &&
      oldBone.worldRotation.z === newBone.worldRotation.z &&
      oldBone.worldRotation.w === newBone.worldRotation.w;
    const sameLocal: boolean =
      sx === 1 && sy === 1 && sz === 1 && tx === 0 && ty === 0 && tz === 0;

    if (sameBone && sameLocal) {
      transportedRegions[r] = region;
      continue;
    }

    const transform: IRegionAffineTransform = {
      oldPosX: oldBone.worldPosition.x,
      oldPosY: oldBone.worldPosition.y,
      oldPosZ: oldBone.worldPosition.z,
      oldRot: oldBone.worldRotation,
      newPosX: newBone.worldPosition.x,
      newPosY: newBone.worldPosition.y,
      newPosZ: newBone.worldPosition.z,
      newRot: newBone.worldRotation,
      sx,
      sy,
      sz,
      invSx: 1 / sx,
      invSy: 1 / sy,
      invSz: 1 / sz,
      tx,
      ty,
      tz,
    };
    transforms[r] = transform;

    const scaledBounds: Float64Array = new Float64Array(6);
    scaledBounds[0] = Infinity;
    scaledBounds[1] = Infinity;
    scaledBounds[2] = Infinity;
    scaledBounds[3] = -Infinity;
    scaledBounds[4] = -Infinity;
    scaledBounds[5] = -Infinity;
    const box: ArrayLike<number> = region.bounds;
    const or: IAutoMovieQuaternion = transform.oldRot;
    const nr: IAutoMovieQuaternion = transform.newRot;
    for (let corner: number = 0; corner < 8; ++corner) {
      const bx: number = box[corner & 1 ? 3 : 0]! - transform.oldPosX;
      const by: number = box[corner & 2 ? 4 : 1]! - transform.oldPosY;
      const bz: number = box[corner & 4 ? 5 : 2]! - transform.oldPosZ;
      rotateQuat(-or.x, -or.y, -or.z, or.w, bx, by, bz, scratch);
      const lnx: number = scratch[0]! * sx + tx;
      const lny: number = scratch[1]! * sy + ty;
      const lnz: number = scratch[2]! * sz + tz;
      rotateQuat(nr.x, nr.y, nr.z, nr.w, lnx, lny, lnz, scratch);
      const wx: number = scratch[0]! + transform.newPosX;
      const wy: number = scratch[1]! + transform.newPosY;
      const wz: number = scratch[2]! + transform.newPosZ;
      if (wx < scaledBounds[0]!) scaledBounds[0] = wx;
      if (wx > scaledBounds[3]!) scaledBounds[3] = wx;
      if (wy < scaledBounds[1]!) scaledBounds[1] = wy;
      if (wy > scaledBounds[4]!) scaledBounds[4] = wy;
      if (wz < scaledBounds[2]!) scaledBounds[2] = wz;
      if (wz > scaledBounds[5]!) scaledBounds[5] = wz;
    }

    const maxScale: number = Math.max(sx, sy, sz);
    transportedRegions[r] = {
      ...region,
      bounds: scaledBounds,
      radius: region.radius * maxScale,
    };
  }

  const wrappedGrids: (GridSampler | null)[] = new Array<GridSampler | null>(
    regionCount,
  ).fill(null);
  const restSurfaceBuilt: Uint8Array = new Uint8Array(regionCount);
  const restSurfaces: (RegionSurfaceQuery | null)[] = new Array<
    RegionSurfaceQuery | null
  >(regionCount).fill(null);
  let geodesicIndex: AutoMovieGeometryImplicitSkinning.IRegionIndex | undefined;

  function gridOf(r: number): GridSampler {
    const cached: GridSampler | null = wrappedGrids[r]!;
    if (cached !== null) return cached;
    const baseGrid: GridSampler = readBaseRegionIndex().gridOf(r);
    const transform: IRegionAffineTransform | null = transforms[r]!;
    if (transform === null) {
      wrappedGrids[r] = baseGrid;
      return baseGrid;
    }
    const {
      oldPosX,
      oldPosY,
      oldPosZ,
      oldRot,
      newPosX,
      newPosY,
      newPosZ,
      newRot,
      invSx,
      invSy,
      invSz,
      tx,
      ty,
      tz,
    }: IRegionAffineTransform = transform;
    const orx: number = oldRot.x;
    const ory: number = oldRot.y;
    const orz: number = oldRot.z;
    const orw: number = oldRot.w;
    const nrx: number = newRot.x;
    const nry: number = newRot.y;
    const nrz: number = newRot.z;
    const nrw: number = newRot.w;
    const localPoint: Float64Array = new Float64Array(3);
    const wrapped: GridSampler = (
      x: number,
      y: number,
      z: number,
      gradient?: Float64Array,
    ): number => {
      rotateQuat(
        -nrx,
        -nry,
        -nrz,
        nrw,
        x - newPosX,
        y - newPosY,
        z - newPosZ,
        localPoint,
      );
      const lox: number = (localPoint[0]! - tx) * invSx;
      const loy: number = (localPoint[1]! - ty) * invSy;
      const loz: number = (localPoint[2]! - tz) * invSz;
      rotateQuat(orx, ory, orz, orw, lox, loy, loz, localPoint);
      const value: number = baseGrid(
        localPoint[0]! + oldPosX,
        localPoint[1]! + oldPosY,
        localPoint[2]! + oldPosZ,
        gradient,
      );
      if (
        gradient !== undefined &&
        (gradient[0] !== 0 || gradient[1] !== 0 || gradient[2] !== 0)
      ) {
        rotateQuat(
          -orx,
          -ory,
          -orz,
          orw,
          gradient[0]!,
          gradient[1]!,
          gradient[2]!,
          localPoint,
        );
        rotateQuat(
          nrx,
          nry,
          nrz,
          nrw,
          localPoint[0]! * invSx,
          localPoint[1]! * invSy,
          localPoint[2]! * invSz,
          gradient,
        );
      }
      return value;
    };
    wrappedGrids[r] = wrapped;
    return wrapped;
  }

  function surfaceFactoryOf(
    r: number,
  ): (() => RegionSurfaceQuery) | null {
    return readBaseRegionIndex().surfaceFactoryOf(r);
  }

  function restSurfaceOf(r: number): RegionSurfaceQuery | null {
    if (restSurfaceBuilt[r]) return restSurfaces[r]!;
    restSurfaceBuilt[r] = 1;
    const factory: (() => RegionSurfaceQuery) | null =
      readBaseRegionIndex().surfaceFactoryOf(r);
    if (factory === null) return null;
    const surface: RegionSurfaceQuery = factory();
    surface.refit(currentPositions);
    restSurfaces[r] = surface;
    return surface;
  }

  function regionTrisOf(r: number): Int32Array | null {
    return readBaseRegionIndex().regionTrisOf(r);
  }

  function geodesicToPartner(
    selfR: number,
    partnerR: number,
  ): Map<number, number> | null {
    // Topology (`indices`, `vertexRegions`) is immutable across `applyShape`,
    // so disconnected region pairs stay disconnected without constructing a
    // per-edit geodesic index.
    if (readBaseRegionIndex().geodesicToPartner(selfR, partnerR) === null)
      return null;
    geodesicIndex ??= AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
      regions: transportedRegions,
      restPositions: currentPositions,
      vertexRegions: contact.vertexRegions,
      indices,
      restNormals: currentNormals,
    });
    return geodesicIndex.geodesicToPartner(selfR, partnerR);
  }

  return {
    regions: transportedRegions,
    index: {
      gridOf,
      surfaceFactoryOf,
      restSurfaceOf,
      regionTrisOf,
      sheetOf: (r: number) => readBaseRegionIndex().sheetOf(r),
      membersOf: (r: number): Int32Array => membersByRegion[r]!,
      geodesicToPartner,
    },
  };
}

/** Lower clamp on bone-local region scale so degenerate axes stay invertible. */
const MIN_LOCAL_SCALE: number = 0.1;

/** Upper clamp on bone-local region scale to bound extreme edits. */
const MAX_LOCAL_SCALE: number = 10.0;

/** Minimum template half-extent in metres admitting bone-local axis scaling. */
const MIN_EXTENT_M: number = 1e-9;

type RegionSurfaceQuery = NonNullable<
  ReturnType<AutoMovieGeometryImplicitSkinning.IRegionIndex["restSurfaceOf"]>
>;

type GridSampler = ReturnType<
  AutoMovieGeometryImplicitSkinning.IRegionIndex["gridOf"]
>;

interface IRegionAffineTransform {
  readonly oldPosX: number;
  readonly oldPosY: number;
  readonly oldPosZ: number;
  readonly oldRot: IAutoMovieQuaternion;
  readonly newPosX: number;
  readonly newPosY: number;
  readonly newPosZ: number;
  readonly newRot: IAutoMovieQuaternion;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly invSx: number;
  readonly invSy: number;
  readonly invSz: number;
  readonly tx: number;
  readonly ty: number;
  readonly tz: number;
}

function clampScale(scale: number): number {
  if (scale < MIN_LOCAL_SCALE) return MIN_LOCAL_SCALE;
  if (scale > MAX_LOCAL_SCALE) return MAX_LOCAL_SCALE;
  return scale;
}

function rotateQuat(
  qx: number,
  qy: number,
  qz: number,
  qw: number,
  px: number,
  py: number,
  pz: number,
  out: Float64Array,
): void {
  const tx: number = 2 * (qy * pz - qz * py);
  const ty: number = 2 * (qz * px - qx * pz);
  const tz: number = 2 * (qx * py - qy * px);
  out[0] = px + qw * tx + (qy * tz - qz * ty);
  out[1] = py + qw * ty + (qz * tx - qx * tz);
  out[2] = pz + qw * tz + (qx * ty - qy * tx);
}
