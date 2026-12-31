import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** What weight and forces do to a ball along a given movement, over its mass and its inertia. */
export interface IFlightDrive {
  /** Pull on its centre at the begin and at the end, metres per second squared. */
  readonly pulls: readonly [readonly number[], readonly number[]];

  /** Change of its turning there, radians per second squared. */
  readonly twists: readonly [readonly number[], readonly number[]];

  /** How the pull changes in between. The order 0 bounds its size, with that of the weight. */
  readonly pulling: AutoMoviePhysicsInfluencePreparing.IChange;

  /** The same for the change of its turning. */
  readonly twisting: AutoMoviePhysicsInfluencePreparing.IChange;

  /** Bound how far both differ for another movement that is no farther away at any second. */
  readonly vary: (apart: AutoMoviePhysicsInfluencePreparing.IApart) => {
    readonly pull: number;
    readonly twist: number;
  };
}
