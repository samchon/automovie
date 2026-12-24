import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseSolid } from "./ILooseSolid";

/** Everything of a request that does not change while it is stepped. */
export interface ILooseCase {
  /** The request. */
  readonly props: AutoMoviePhysicsLooseSimulation.IProps;

  /** The cords in the order of the request. */
  readonly cords: readonly ILooseCord[];

  /** Number of the cord of each point. */
  readonly owners: readonly number[];

  /** Kilograms of each point. */
  readonly masses: Float64Array;

  /** Two points of each piece. */
  readonly pieces: Uint32Array;

  /** Metres of each piece without a pull, as the rig declares it. */
  readonly lengths: Float64Array;

  /** Share by which each piece grows for each newton. */
  readonly gives: Float64Array;

  /** Neighbouring pieces that resist a bend: three points and newton metres. */
  readonly bends: readonly (readonly [a: number, b: number, c: number, stiffness: number])[];

  /** Points that a link carries, with their place in it. */
  readonly ties: readonly { readonly point: number; readonly mover: number; readonly at: IAutoMovieVector3 }[];

  /** Everything that leads. */
  readonly movers: readonly ILooseMover[];

  /** Everything that has a surface: the led solids in the order of the request, then those of rigid bodies. */
  readonly solids: readonly ILooseSolid[];

  /** Number of the mover of each solid, or -1 for one of a rigid body. */
  readonly carriers: readonly number[];

  /** Rigid bodies that are moved here, a carrier before what hangs on it. */
  readonly rigids: readonly ILooseRigid[];

  /** Loose joints, in the order of the bodies that they move. */
  readonly joints: readonly ILooseJoint[];

  /** Coordinates of all loose joints together. */
  readonly coordinates: number;

  /** The rigid bodies as the contract tells of their states. */
  readonly groups: readonly ILooseGroup[];

  /**
   * Solids, then a ball for each point, then a capsule for each piece, then as many small
   * balls as a solid has corners at most. `null` without solids.
   */
  readonly links: AutoMoviePhysicsClearancePreparing.IPrepared | null;

  /** Holds with an end on something that is moved here. */
  readonly holds: readonly ILooseHold[];

  /** Fields and fluids on cords. */
  readonly laws: readonly ILooseLaw[];

  /** Metres that count as nothing. */
  readonly distance: number;

  /** Radians that count as nothing. */
  readonly angle: number;

  /** Seconds that count as nothing. */
  readonly time: number;
}
