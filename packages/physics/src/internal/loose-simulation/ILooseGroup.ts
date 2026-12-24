import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/** The rigid bodies that one state of the contract tells of: a free root, or all links of a loose part of joints. */
export interface ILooseGroup {
  /** Place of its body in the list of bodies. */
  readonly index: number;

  /** The part as the contract names it. */
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;

  /** Number of its first rigid body. */
  readonly first: number;

  /** How many it has. */
  readonly count: number;

  /** Number of its first joint. */
  readonly joint: number;

  /** How many joints it has, 0 for a free root. */
  readonly joints: number;

  /** Number of its first coordinate. */
  readonly coordinate: number;

  /** How many coordinates its joints have. */
  readonly coordinates: number;
}
