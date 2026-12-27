/** The faces of a fluid grid across one of its two axes. */
export interface IFluidAxis {
  /** Cells from one side of a face to the other: 1 and 0 along X, 0 and 1 along Z. */
  readonly stepX: number;
  readonly stepZ: number;

  /** Metres from one face to the next. */
  readonly width: number;

  /** Metres along a face times the seconds of a step. */
  readonly across: number;

  /** Whether a wall stands before the first cells, and behind the last ones. */
  readonly wallBefore: boolean;
  readonly wallAfter: boolean;

  /** Metres per second through each face, row by row. */
  readonly velocity: Float64Array;
  /** Set to false on the first changed velocity when comparing a step with its predecessor. */
  unchanged?: boolean;

  /** Cubic metres through each face in a step. */
  readonly flux: Float64Array;

  /** The cell that gives the fluid of each face, or -1. */
  readonly donor: Int32Array;
}
