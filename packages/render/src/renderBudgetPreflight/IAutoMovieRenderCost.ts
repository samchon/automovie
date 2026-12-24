/**
 * One quantity a drawn picture took, such as its draw calls or the bytes its
 * textures hold.
 *
 * The producer of a cost states its name and unit, so a host that measures
 * something else judges it by the same limits.
 */
export interface IAutoMovieRenderCost {
  /** Name a limit addresses, such as `triangles`. */
  readonly name: string;

  /** Unit of the value, such as `bytes` or `seconds`. */
  readonly unit: string;

  /** The measured value, or null when it could not be measured. */
  readonly value: number | null;

  /** What took it, in no order. Absent when the producer cannot divide it. */
  readonly owners?: readonly IAutoMovieRenderCost.IOwner[];
}

/** The owners of a cost. */
export namespace IAutoMovieRenderCost {
  /** One owner and its share. */
  export interface IOwner {
    /** Inspection path of a drawn object, or a description of anything else. */
    readonly name: string;

    /** Its share in the unit of the cost, or null when it is unknown. */
    readonly value: number | null;
  }
}
