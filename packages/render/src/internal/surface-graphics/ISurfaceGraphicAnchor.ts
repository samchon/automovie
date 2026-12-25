import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";

/** Where one vertex of a graphic lies on the triangles of its surface. */
export interface ISurfaceGraphicAnchor {
  /** The triangle under the vertex. */
  cell: ISurfaceOutlineCell;

  /** Shares of the triangle's three corners, which add up to one. */
  shares: readonly [number, number, number];
}
