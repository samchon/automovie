/**
 * One drawn surface of a flow frame: its identity and the clip-space corners
 * of its drawn triangles, read on the CPU in double precision.
 */
export interface IFlowSurface {
  /** The inspection path, unique among the frame's surfaces or unmatched. */
  readonly path: string;

  /**
   * The surface's connectivity and drawn ranges: two frames' surfaces whose
   * paths and keys agree list the same triangles in the same corner order.
   */
  readonly key: string;

  /**
   * Five numbers per triangle corner, three corners per triangle: clip `x`,
   * `y`, `z` and `w`, then the camera-space depth along the view axis.
   */
  readonly corners: Float64Array;

  /**
   * Per triangle, the clip-space winding three draws: `1` counter-clockwise
   * only, `-1` clockwise only, `0` both. The material's side and a mirroring
   * placement are already folded in.
   */
  readonly windings: Int8Array;
}
