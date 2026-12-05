/**
 * Caller-owned numerical buffers; positions retain the caller's units.
 */
export interface IHumanPolygonTopology {
  /**
   * Flat Cartesian positions in the assembler's metre frame.
   */
  positions: number[];

  /**
   * Flat triangle vertex indices.
   */
  indices: number[];
}
