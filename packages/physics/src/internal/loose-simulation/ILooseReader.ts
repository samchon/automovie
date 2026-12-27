import type { ILooseCase } from "./ILooseCase";
import type { ILooseRigid } from "./ILooseRigid";

/** What tells where an end is in a state. */
export interface ILooseReader extends Pick<
  ILooseCase,
  "movers" | "shifts" | "report" | "distance"
> {
  /** The rigid bodies, of which only the mass over time is read. */
  readonly rigids: readonly Pick<ILooseRigid, "shape">[];
}
