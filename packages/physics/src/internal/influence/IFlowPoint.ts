/** One of the eight points by which a solid lies in a fluid, in world axes. */
export interface IFlowPoint {
  readonly place: readonly [number, number, number];

  /** Share of its eighth of the solid that lies below the surface. */
  readonly share: number;

  /** Its height above the surface there, metres. */
  readonly height: number;

  /** Half of the height of its eighth of the solid, metres. */
  readonly span: number;

  /** The plane of the surface near it: a frame whose origin lies on the surface. */
  readonly surface: Float64Array;
}
