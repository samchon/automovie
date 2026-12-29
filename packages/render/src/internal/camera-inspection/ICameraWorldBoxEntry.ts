import type { Box3, BufferGeometry } from "three";

/**
 * Per-shot cached world bounding box of a mesh, valid while its geometry
 * identity, local bounding box scalars and world matrix elements are unchanged.
 */
export interface ICameraWorldBoxEntry {
  geometry: BufferGeometry;
  localMinX: number;
  localMinY: number;
  localMinZ: number;
  localMaxX: number;
  localMaxY: number;
  localMaxZ: number;
  readonly matrix: Float64Array;
  bounds: Box3;
}
