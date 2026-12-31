import type { ILooseWorkspace } from "./ILooseWorkspace";

/** What a small step works on. Everything in it is written on as the step goes on. */
export interface ILooseSweep {
  /** Temporary storage and work of this sweep, only on observed requests. */
  readonly workspace?: ILooseWorkspace | undefined;

  /** Its seconds. */
  readonly length: number;

  /** Places of all points as they are by now, three numbers each. */
  readonly places: Float64Array;

  /** Places at its begin. */
  readonly before: Float64Array;

  /** What a newton second gives each point as a speed: 1 over its kilograms, 0 for what something leads. */
  readonly lightness: Float64Array;

  /** Newtons that everything but weight and streams gave each point, three numbers each. */
  readonly forces: Float64Array;

  /** Thirteen numbers for each rigid body as it is by now. */
  readonly states: Float64Array;

  /** Seven numbers for each rigid body: 1 over its kilograms, then the inverse of its inertia as xx, yy, zz, yz, zx, xy. */
  readonly inerts: Float64Array;

  /** Newtons and newton metres about its centre that the small step gave each rigid body, six numbers. */
  readonly thrusts: Float64Array;

  /** Metres and radians by which it has moved each of them. */
  readonly moved: Float64Array;
}
