import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseSeat } from "./ILooseSeat";
import type { ILooseSolid } from "./ILooseSolid";

/** The rigid bodies of a request before their solids are measured. */
export interface IPreparedRigids {
  /** A carrier before what hangs on it. */
  readonly rigids: readonly Omit<ILooseRigid, "reach">[];

  /** The joints between them. */
  readonly joints: readonly ILooseJoint[];

  /** Coordinates of all joints together. */
  readonly coordinates: number;

  /** The states of the contract. */
  readonly groups: readonly ILooseGroup[];

  /** Their solids in the axes of the link of their body. */
  readonly solids: readonly Omit<ILooseSolid, "inner" | "sheet">[];

  /** Find what carries a link, or `null` when none of them does. */
  readonly seatOf: (body: number, link: number) => ILooseSeat | null;
}
