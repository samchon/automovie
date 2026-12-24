import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactMovement } from "./IImpactMovement";
import type { ISymmetricFactor } from "./ISymmetricFactor";

/** A body that something at this second may move. */
export interface IImpactBody {
  /** As it was given. */
  readonly source: AutoMoviePhysicsImpact.IBody;

  /** Its unknown speeds, a carrier before what it carries. */
  readonly movements: readonly IImpactMovement[];

  /** Its mass matrix in these speeds. */
  readonly mass: ISymmetricFactor;

  /** Speed of each of its freedoms before, radians or metres per second. */
  readonly rates: Float64Array;

  /** Impulse on each unknown speed, collected. */
  readonly push: Float64Array;

  /** Change of each unknown speed, radians or metres per second, collected. */
  readonly change: Float64Array;
}
