import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameReader } from "./IFrameReader";

/** A push at one second on a body of a request. */
export interface IPreparedPush {
  /** Place of the body in the request. */
  readonly body: number;

  /** Number of the link. */
  readonly link: number;

  /** Places of the bodies whose frames it reads. */
  readonly reads: readonly number[];

  /** What is stated. */
  readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IImpulse;

  /** Where it acts, and in whose axes. */
  readonly place: IFrameReader;
  readonly axes: IFrameReader;
}
