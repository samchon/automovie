import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionMovementGroup,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPerformanceIndex } from "../action-placement/IHumanPerformanceIndex";
import type { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHumanPlacementBasis } from "../frame-composition/IHumanPlacementBasis";
import type { IHumanActionEventPlacement } from "../performance-cues/IHumanActionEventPlacement";
import type { IHumanPlacementSession } from "./IHumanPlacementSession";

/**
 * A performance state with the index its placement fills, as
 * `HumanPerformanceState` builds it.
 */
export interface IHumanPerformanceState
  extends IAutoMovieMotionHumanPerformanceState {
  /** Rig projections shared by this performance's individual display readers. */
  displayBones?: typeof preparePoseBones;
  /** The findings recorded by the preparation that produced this state. */
  readonly diagnostics?: IAutoMovieMotionError[];
  /** Missing cues whose producer failed during this schedule's placement. */
  droppedAnchors?: ReadonlyMap<string, IAutoMovieMotionError.IDroppedAction>;

  /**
   * Where each performer, prop, anchor and placed action sits, filled once by
   * the stage that declares or places it.
   */
  readonly index: IHumanPerformanceIndex;

  /**
   * By a schedule entry's walk-order index, the entry with the plan and clock
   * of the segment it placed, recorded when the entry is placed for a person
   * with layers.
   */
  readonly placements: (IHumanActionEventPlacement | undefined)[];

  /**
   * Scoped placement recording or reuse session present only while the state is
   * resolving; cleared before resolution returns.
   */
  placement?: IHumanPlacementSession;

  /** Independent tracks of active fits, removed as each placement unwinds. */
  basis?: IHumanPlacementBasis;

  /**
   * Each group movement's ways, planned once from its members' authored
   * performers when a member first reads it, by the group object they share.
   */
  groupWays?: Map<
    IAutoMovieMotionMovementGroup,
    IAutoMovieResult<
      ReadonlyMap<string, IAutoMovieMotionHumanFormationTrajectory>,
      IAutoMovieMotionError,
      null
    >
  >;
}
