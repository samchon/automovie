import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightBody } from "./IFlightBody";

/** Everything of a flight that does not depend on its begin. */
export interface IFlightCase {
  /** Number of the body. */
  readonly number: number;

  /** The body. */
  readonly body: IFlightBody;

  /** Radius of the ball that it is, or `null` when it is no ball around its centre of mass. */
  readonly ball: number | null;

  /** Whether its inertia is the same about every axis. */
  readonly equal: boolean;

  /** Acceleration by its weight and by every field that is even, metres per second squared. */
  readonly gravity: IAutoMovieVector3;

  /** What depends on its state, or `null`. */
  readonly outside: AutoMoviePhysicsInfluencePreparing.IReader | null;

  /** What it may meet. */
  readonly solids: readonly AutoMoviePhysicsFlight.ISolid[];

  /** The body as link 0 and each solid as the link behind it. `null` when there is none. */
  readonly links: AutoMoviePhysicsClearancePreparing.IPrepared | null;

  /** Error that each approximation may have, metres and radians. */
  readonly distance: number;
  readonly angle: number;

  /** Error that counts as met in all, metres and radians. */
  readonly near: number;
  readonly close: number;
}
