import type { IEndReader } from "./IEndReader";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseSeat } from "./ILooseSeat";
import type { ILooseShift } from "./ILooseShift";
import type { ILooseSolid } from "./ILooseSolid";

/** The rigid bodies of a request before their solids are measured. */
export interface IPreparedRigids {
  /** A carrier before what hangs on it. What acts on each may have a frame on any other. */
  readonly rigids: readonly Omit<ILooseRigid, "reach">[];

  /** Links that move inside them by known movements. */
  readonly shifts: readonly ILooseShift[];

  /** The joints between them. */
  readonly joints: readonly ILooseJoint[];

  /** Coordinates of all joints together. */
  readonly coordinates: number;

  /** The states of the contract. */
  readonly groups: readonly ILooseGroup[];

  /** Their solids. */
  readonly solids: readonly Omit<ILooseSolid, "inner" | "sheet">[];

  /** Find what carries a link, or `null` when none of them does. */
  readonly seatOf: (body: number, link: number) => ILooseSeat | null;

  /** Find what carries an end or a frame, on them, on what leads or on points. */
  readonly readEnd: IEndReader;
}
