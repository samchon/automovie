import type { IAutoMovieVector3, IAutoMovieWorkObserver } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IClearanceReader } from "../clearance/IClearanceReader";
import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseCurl } from "./ILooseCurl";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseGuide } from "./ILooseGuide";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseMover } from "./ILooseMover";
import type { ILoosePush } from "./ILoosePush";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseShift } from "./ILooseShift";
import type { ILooseSolid } from "./ILooseSolid";
import type { ILooseTrees } from "./ILooseTrees";
import type { ILooseUnlink } from "./ILooseUnlink";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import type { IPreparedPoses } from "./IPreparedPoses";

/** Everything of a request that does not change while it is stepped. */
export interface ILooseCase extends IPreparedPoses {
  /** Observer of this solve only. Never put it in a prepared reader or continuation. */
  readonly work?: IAutoMovieWorkObserver;

  /** Shared numeric storage retained through the final request reads. */
  readonly storage?: ILooseWorkspace;

  /** What is wrong with the answer, gathered while it is found. */
  readonly report: IFindingReport;

  /** The request, without what cannot be read. */
  readonly props: AutoMoviePhysicsLooseSimulation.IProps;

  /** Source laws before ties on mesh points were converted to holds. */
  readonly sourceLaws?: AutoMoviePhysicsLooseSimulation.IProps["laws"];

  /** Everything that is made of points and moved here: the cords, then sheets and volumes, each in the order of the request. */
  readonly matters: readonly ILooseMatter[];

  /** The cords among them, with the same numbers. */
  readonly cords: readonly ILooseCord[];

  /** Analytical round guides fixed to rigid carriers for cords. */
  readonly guides: readonly ILooseGuide[];

  /** The sheets and volumes among them, or `null` without any. */
  readonly meshes: ILooseMeshes | null;

  /** How many points all cords have together. Those of sheets and volumes stand behind them. */
  readonly strung: number;

  /** Parts that are not moved here. They keep their rest shape and go with the root of their body. */
  readonly carried: readonly ILooseMatter[];

  /** Number of the matter of each point. */
  readonly owners: readonly number[];

  /** Kilograms of each point. */
  readonly masses: Float64Array;

  /** Kilograms carried at each point. Empty when no part carries a load. */
  readonly loads: Float64Array;

  /** Cell masses retained only for parts whose displacement in a fluid can be read. */
  readonly displaced: readonly (Float64Array | undefined)[];

  /** Half of the matter around each point, or of what lies on it where that is thicker, metres. */
  readonly radii: Float64Array;

  /** Rest place of each point on the shape that its rig declares, three numbers each. */
  readonly rest: Float64Array;

  /** Two points of each piece of a cord. */
  readonly pieces: Uint32Array;

  /** Metres of each piece without a pull, as the rig declares it. */
  readonly lengths: Float64Array;

  /** Share by which each piece grows for each newton. */
  readonly gives: Float64Array;

  /** Neighbouring pieces that resist a bend: three points and newton metres. */
  readonly bends: readonly (readonly [a: number, b: number, c: number, stiffness: number])[];

  /** The same for cords whose pieces need an attitude: those that are bent at rest, flat ones, and those whose stress runs ahead. */
  readonly curls: readonly ILooseCurl[];

  /** Pieces of these that turn with a link. */
  readonly clamps: readonly ILooseClamp[];

  /** Pieces of these whose twist such a link holds, by itself or through the pieces between both. */
  readonly gripped: ReadonlySet<number>;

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

  /** Links that move inside these bodies by known movements. */
  readonly shifts: readonly ILooseShift[];

  /** Loose joints, in the order of the bodies that they move. */
  readonly joints: readonly ILooseJoint[];

  /** Loose joints that known cuts open, in the order of the changes. */
  readonly unlinks: readonly ILooseUnlink[];

  /** Coordinates of all loose joints together. */
  readonly coordinates: number;

  /** Whether the ranges of loose joints push. Without it only what is firm holds. */
  readonly bounds: boolean;

  /** The rigid bodies as the contract tells of their states. */
  readonly groups: readonly ILooseGroup[];

  /**
   * Solids, then a ball for each point, then a capsule for each piece, then as many small
   * balls as a solid has corners at most. `null` without solids.
   */
  readonly links: AutoMoviePhysicsClearancePreparing.IPrepared | null;

  /** Prepared clearance reader reusing staged solids and workspace across substeps. */
  readonly clearance?: IClearanceReader | null;

  /** Triangle contact geometry and scratch, shared across spans of this request. */
  readonly facets?: () => Pick<ILooseMeshSpan, "solids" | "work">;

  /** Search trees and orders that all spans of this request share. Other meshes and cords come with their own. */
  readonly trees?: ILooseTrees;

  /** Holds with an end on something that is moved here: those of the request, then those of rigs. */
  readonly holds: readonly ILooseHold[];

  /** Fields and fluids on what is made of points. */
  readonly laws: readonly ILooseLaw[];

  /** Forces and pushes of one second at a place on such points. */
  readonly pushes: readonly ILoosePush[];

  /** Metres that count as nothing. */
  readonly distance: number;

  /** Radians that count as nothing. */
  readonly angle: number;

  /** Seconds that count as nothing. */
  readonly time: number;
}
