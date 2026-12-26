import type { ISurfaceFrontier } from "../clearance/ISurfaceFrontier";

/**
 * How far points and triangles of sheets and volumes were from solids when that was read last. A point has the number
 * of the point times the count of all solids plus that of the solid, and so has a triangle by its own number. The lists
 * are written while the steps go on.
 */
export interface ILooseRoom {
  /** Metres between the matter of the point and the solid at least, or negative infinity where nothing is known. */
  readonly gaps: Float64Array;

  /** Where the point was then in the axes of the solid, three numbers each. */
  readonly spots: Float64Array;

  /** Sparse per-slot `[gap, spotX, spotY, spotZ]` entries replacing dense `P * S` arrays when present. */
  readonly points?: Map<number, Float64Array>;

  /** Metres between a triangle without its thickness and the solid at least, then where its corners were in the axes of the solid, ten numbers. */
  readonly facets: Map<number, Float64Array>;

  /** Stationary obstacle branches indexed by the same facet and solid slot. */
  readonly frontiers?: Map<number, ISurfaceFrontier>;
}
