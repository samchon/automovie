import type { ILooseLoad } from "./ILooseLoad";
import type { ILoosePair } from "./ILoosePair";

/** What one point or piece does at a solid at the end of a step. */
export interface ILooseTouch {
  /** The pair. */
  readonly pair: ILoosePair;

  /** Metres by which both overlap. */
  readonly depth: number;

  /** Where it holds to the solid from now on, in the axes of its link. */
  readonly anchor: readonly [number, number, number];

  /** What the solid receives. */
  readonly load: ILooseLoad;
}
