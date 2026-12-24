/** The part of a solid that one fluid surrounds, in the axes of its link. */
export interface IFlowSunk {
  /** Cubic metres. */
  readonly volume: number;

  /** Its middle. */
  readonly centre: readonly [number, number, number];

  /** Its share of the solid. */
  readonly share: number;

  /** What that share gains in a second. */
  readonly change: number;
}
