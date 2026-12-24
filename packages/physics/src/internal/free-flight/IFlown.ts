import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** What became of a body from its begin on. */
export interface IFlown extends Pick<
  AutoMoviePhysicsFlight.IFlight,
  "stretches" | "touches" | "exits" | "parted" | "stopped"
> {
  /** The root over the time. */
  readonly move: AutoMoviePhysicsInfluencePreparing.IMove;

  /** Last second: that of the stop, or the end. */
  readonly end: number;

  /** Greatest measured error of the stored curves, metres and radians. */
  readonly distance: number;
  readonly angle: number;
}
