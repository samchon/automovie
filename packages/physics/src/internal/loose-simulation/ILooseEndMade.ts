import type { ILooseEnd } from "./ILooseEnd";

/** An end that is the weighted mean of others. */
export interface ILooseEndMade {
  /** Number of the relation. */
  readonly statement: number;

  /** What it is made of. The weights are positive and sum to 1. */
  readonly members: readonly ILooseEndMade.IMember[];
}
export namespace ILooseEndMade {
  /** One of the others. */
  export interface IMember {
    /** The end. */
    readonly end: ILooseEnd;

    /** Its weight. */
    readonly weight: number;
  }
}
