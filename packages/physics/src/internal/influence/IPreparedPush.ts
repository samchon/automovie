import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameLoad } from "./IFrameLoad";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";

/** A push at one second on a body of a request. */
export interface IPreparedPush {
  /** Place of the body in the request. */
  readonly body: number;

  /** Hands it to the links of the body. */
  readonly load: IFrameLoad;

  /** Places of the bodies whose frames it reads. */
  readonly reads: readonly number[];

  /** What is stated. */
  readonly law: AutoMoviePhysicsInfluencePreparing.ILaw.IImpulse;

  /** Where it acts, and in whose axes. */
  readonly place: IFrameReader;
  readonly axes: IFrameReader;

  /** Bounds how far it differs between two states of the root. `null` where nothing tells how far one of its frames goes. */
  readonly varies: IInfluenceLaw["varies"];

  /** Opposite directions at a place with a bounded lever. */
  readonly enclosure?: IInfluenceLaw["varies"];
}
