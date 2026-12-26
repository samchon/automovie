import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IClearanceReader } from "../clearance/IClearanceReader";
import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseContactHolds } from "./ILooseContactHolds";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseCurl } from "./ILooseCurl";
import type { ILooseGroup } from "./ILooseGroup";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseMover } from "./ILooseMover";
import type { ILoosePush } from "./ILoosePush";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseShift } from "./ILooseShift";
import type { ILooseSolid } from "./ILooseSolid";
import type { ILooseUnlink } from "./ILooseUnlink";
import type { IPreparedPoses } from "./IPreparedPoses";

/** Everything of a request that does not change while it is stepped. */
export interface ILooseCase extends IPreparedPoses {
  /** What is wrong with the answer, gathered while it is found. */
  readonly report: IFindingReport;

  /** The request, without what cannot be read. */
  readonly props: AutoMoviePhysicsLooseSimulation.IProps & {
    /** Holds that draw two mesh points to their surfaces when the named contact acts. */
    readonly contactHolds?: ILooseContactHolds;

    /** Minimum point-to-wall radius in metres, by solid. A shorter material
     * radius still applies to self contact and every other wall. */
    readonly wallRadii?: {
      readonly minimum: Float64Array;
      /** Widest radius, used only to exclude remote walls. */
      readonly maximum: number;
    };
  };

  /** Everything that is made of points and moved here: the cords, then sheets and volumes, each in the order of the request. */
  readonly matters: readonly ILooseMatter[];

  /** The cords among them, with the same numbers. */
  readonly cords: readonly ILooseCord[];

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

  /** Kilograms of these that only lie on each point, such as a pendant on a chain. */
  readonly loads: Float64Array;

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
