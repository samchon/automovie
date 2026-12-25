import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightBody } from "../free-flight/IFlightBody";

/** A rigid body that is moved here: a body whose root is free, or a link behind a loose joint. */
export interface ILooseRigid {
  /** Place of its body in the list of bodies. */
  readonly index: number;

  /** Number of the body. */
  readonly body: number;

  /** Number of the link, 0 for a free root. */
  readonly link: number;

  /** Kilograms. */
  readonly mass: number;

  /** Centre of mass, inertia and inner momentum in the frame of the link. */
  readonly shape: IFlightBody;

  /** Forces beside weight, or `null` for none. */
  readonly outside: AutoMoviePhysicsInfluencePreparing.IReader | null;

  /**
   * Shows its forces where every rigid body is, thirteen numbers each, and every point of loose parts, because one of
   * them has a frame on another body or on such points. It is called before these forces are read in another state.
   * Absent when none has.
   */
  readonly watch?: (states: Float64Array, places: Float64Array) => void;

  /** Metres from its centre of mass to its farthest point. */
  readonly reach: number;
}
