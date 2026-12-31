import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightMark } from "./IFlightMark";
import type { IFlightWay } from "./IFlightWay";

/** What became of a body from its begin on. */
export interface IFlown extends Pick<
  AutoMoviePhysicsFlight.IFlight,
  "stretches" | "touches" | "exits" | "parted" | "stopped"
> {
  /** The root over the time. */
  readonly move: AutoMoviePhysicsInfluencePreparing.IMove;

  /** Set by the movement writer when only a sampled fit is available. */
  readonly uncertainFit?: boolean;

  /** Movements of the centre of mass, each up to where it is followed. */
  readonly ways: readonly IFlightWay[];

  /** Whether a step on a surface, through a solid or behind them depends on its length. */
  readonly stepped: boolean;

  /** Under what each of these movements goes, and what happened before it. */
  readonly marks: readonly IFlightMark[];

  /** Number of the first movement that depends on its length, also in the air under forces that may change. -1 where none does. */
  readonly first: number;

  /** Uncut incoming arc for bracketing a stop without applying an impulse. */
  readonly incoming?: IFlightWay | undefined;

  /** Latest requested second for the free continuation used to bracket a stop. */
  readonly until?: number | undefined;

  /** Least gap in metres outside the approaches adjoining the recorded contacts. */
  readonly missed?: number | undefined;

  /** Metres by which a step along a convex solid may cut into it at most, as far as something bounds that. */
  readonly deep: number;

  /** Movements of the centre of mass up to where anything but the forces first changes them, each uncut. */
  readonly free: readonly IFlightWay[];

  /** Last second: that of the stop, or the end. */
  readonly end: number;
}
