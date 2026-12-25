import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { ILooseEnd } from "./ILooseEnd";

/** A force or a push of one second that reaches points of loose parts. */
export interface ILoosePush {
  /** What is stated. */
  readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IForce | AutoMoviePhysicsInfluencePreparing.ILaw.IImpulse;

  /** Where it acts. */
  readonly at: ILooseEnd;

  /** In whose axes it is stated. */
  readonly axes: ILooseEnd;
}
