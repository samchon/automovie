import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** The known movement of a link inside a rigid body, as that of a lid that something leads on a crate that falls. */
export interface ILooseShift {
  /** Number of the rigid body. */
  readonly rigid: number;

  /** Number of the link that moves. */
  readonly link: number;

  /** Movement in the axes of the link of that body. */
  readonly move: AutoMoviePhysicsInfluencePreparing.IMove;
}
