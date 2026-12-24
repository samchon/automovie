import type { ILooseCross } from "./ILooseCross";

/** A place at which an edge goes through a triangle of a sheet or a volume. */
export interface ILoosePierced {
  /** Both parts. */
  readonly cross: ILooseCross;

  /** The two points of the edge, then the three of the triangle. */
  readonly points: readonly number[];

  /** Their shares in the place, those of the triangle below 0. */
  readonly shares: readonly number[];
}
