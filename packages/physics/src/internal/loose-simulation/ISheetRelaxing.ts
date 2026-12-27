/** Steps that bring the potential of a sheet down. */
export interface ISheetRelaxing {
  /**
   * Read what bends where the sheet stands now.
   *
   * @param points Three numbers for each point.
   * @param places The same for each place that points share.
   */
  readonly look: (points: Float64Array, places: Float64Array) => void;

  /**
   * Read what weighs and moves on in a step from where the last look was. A step that begins again needs no new look.
   *
   * @param speeds Metres per second with which each place goes on.
   * @param seconds How long the step is.
   */
  readonly pace: (speeds: Float64Array, seconds: number) => void;

  /** Bring all places together toward the least, as it looks from where they stand. */
  readonly descend: (
    places: Float64Array,
    bounds: ISheetRelaxing.IBounds,
  ) => ISheetRelaxing.IDescent;

  /**
   * Let each distance of the last descent push with what it misses, and hold with what its places went across it, so that
   * none has to give way for what it bears. Only where the places were found for the old pushes do the new ones come nearer.
   */
  readonly press: (places: Float64Array) => void;

  /** Newtons for each metre by which a distance is missed, beside the push that it has. */
  readonly tight: number;
}
export namespace ISheetRelaxing {
  export interface IDescent {
    /** How many turns over the sheet it took. */
    readonly turns: number;

    /** Whether any share of the step gained enough to keep its places. */
    readonly accepted: boolean;

    /**
     * What the potential lost, as a share of what the slope and the stiffness promised. 0 where it could not go as far as
     * the least seemed to lie, also where it did not go at all, and 1 where all is rounded.
     */
    readonly gain: number;

    /** Whether nothing that bears, slides or lets go would change any more at the end of the step. */
    readonly settled: boolean;
  }

  /** What bounds the places. */
  export interface IBounds {
    /**
     * Plane of each place on which it stays, its unit normal and its distance from the origin along that, four numbers.
     * The normal of none is 0. The place has to be on it.
     */
    readonly levels: Float64Array;

    readonly gaps: readonly IGap[];

    /**
     * Whether the descent goes on until its contacts are settled, as it does by default. Else it ends once a change of them
     * gains less than the ones before it did on average, since a new look then tells more than another change.
     */
    readonly exact?: boolean;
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

    /** Newtons that keep it, beside what a stiffness gives for each metre that is missed. */
    push: number;

    /** What holds the places against a way across `up`, or absent where they slide freely. */
    readonly rub?: IRub;
  }

  /** The friction of a distance from something that stands still. */
  export interface IRub {
    /** Newtons that it bears at most. More lets the places slide. */
    readonly most: number;

    /** Newtons along each axis with which it holds them where the step begins. */
    readonly pull: Float64Array;
  }
}
