import type { ILooseEndParts } from "./ILooseEndParts";

/** Where an end of a hold is. */
export interface ILooseEndReading {
  /** Metres in the world. */
  readonly place: readonly [number, number, number];

  /** Its frame, or `null` for points whose axes nobody asked for. */
  readonly frame: Float64Array | null;

  /** Unit direction of the cord there, about which its points tell no turn. `null` for anything else. */
  readonly line: readonly [number, number, number] | null;

  /** Metres over which its points tell its attitude. Infinite where none do. */
  readonly reach: number;

  /** What the others do for it, of an end that a rule places from them. */
  readonly parts?: ILooseEndParts;
}
