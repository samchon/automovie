/** Steps that bring the potential of a sheet down. */
export interface ISheetRelaxing {
  /**
   * Read what bends, weighs and moves on where the sheet stands now.
   *
   * @param points Three numbers for each point.
   * @param places The same for each place that points share.
   * @param moves How far each place would go in the step by its speed, metres.
   */
  readonly look: (points: Float64Array, places: Float64Array, moves: Float64Array) => void;

  /** Bring all places together toward the least, as it looks from where they stand. */
  readonly descend: (places: Float64Array, bounds: ISheetRelaxing.IBounds) => ISheetRelaxing.IDescent;
}
export namespace ISheetRelaxing {
  export interface IDescent {
    /** How many turns over the sheet it took. */
    readonly turns: number;

    /** Whether it went as far as the least seemed to lie. If not, what is left of the way tells nothing about the rest. */
    readonly whole: boolean;
  }


  /** What bounds the places. */
  export interface IBounds {
    /**
     * Plane of each place on which it stays, its unit normal and its distance from the origin along that, four numbers.
     * The normal of none is 0. The place has to be on it.
     */
    readonly levels: Float64Array;

    /** The same for a plane on whose outer side it stays. */
    readonly walls: Float64Array;

    readonly gaps: readonly IGap[];
  }

  /** A distance between places, or of one mean of places from the origin. */
  export interface IGap {
    readonly nodes: readonly number[];

    /** Share of each place. Their sum is 0 for a distance between places, and 1 from the origin. */
    readonly shares: readonly number[];

    /** Unit way along which the distance is measured. */
    readonly up: readonly [number, number, number];

    /** Metres that it has at least. */
    readonly need: number;

    /** Whether it has no more either. */
    readonly even: boolean;
  }
}
