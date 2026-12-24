import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** One of the six numbers between the ends of a hold, and what it may be. */
export interface ILooseRow {
  /** Which number: the place of the first end in the axes of the second one, then its turn as one vector. */
  readonly axis: 0 | 1 | 2 | 3 | 4 | 5;

  /** Least value over time, metres or degrees, or `null`. Where both are equal the number is held. */
  readonly least: IAutoMovieStagedCurve | null;

  /** Greatest one. */
  readonly most: IAutoMovieStagedCurve | null;
}
