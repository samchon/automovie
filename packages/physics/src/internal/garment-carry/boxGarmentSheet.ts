import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IGarmentSheet } from "./IGarmentSheet";

const { buildMeshQueryHierarchy } = AutoMovieGeometryMeshQueryHierarchyOperations;

/** Sort the faces of a sheet into boxes. */
export function boxGarmentSheet(
  { indices }: IGarmentSheet,
  positions: ArrayLike<number>,
): IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> {
  const count: number = indices.length / 3;
  const entries: boxGarmentSheet.IEntry[] = new Array<boxGarmentSheet.IEntry>(
    count,
  );
  for (let face: number = 0; face < count; ++face)
    entries[face] = boxGarmentSheet.face(indices, positions, face);
  return buildMeshQueryHierarchy(entries);
}
export namespace boxGarmentSheet {
  export interface IEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
    readonly face: number;
  }

  /** Box one face without intermediate array allocations. */
  export function face(
    indices: ArrayLike<number>,
    positions: ArrayLike<number>,
    face: number,
  ): IEntry {
    const base: number = 3 * face;
    const a: number = 3 * indices[base]!;
    const b: number = 3 * indices[base + 1]!;
    const c: number = 3 * indices[base + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    const lx: number = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
    const ly: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
    const lz: number = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
    const hx: number = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
    const hy: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
    const hz: number = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;
    return {
      face,
      low: [lx, ly, lz],
      high: [hx, hy, hz],
      centre: [(lx + hx) / 2, (ly + hy) / 2, (lz + hz) / 2],
    };
  }
}
