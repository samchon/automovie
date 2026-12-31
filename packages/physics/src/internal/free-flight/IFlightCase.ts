import type { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";
import type { IAutoMovieVector3, IAutoMovieWorkObserver } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IClearanceReader } from "../clearance/IClearanceReader";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightSurface } from "./IFlightSurface";

/** Everything of a flight that does not depend on its begin. */
export interface IFlightCase {
  /** Work observed only for the duration of the current flight. */
  readonly work?: IAutoMovieWorkObserver | undefined;

  /** What is wrong with it so far. */
  readonly report: IFindingReport;

  /** Number of the body. */
  readonly number: number;

  /** The body. */
  readonly body: IFlightBody;

  /** Its kilograms, assumed when nobody stated them. */
  readonly mass: number;

  /** Tell that something of the body is used, which is a finding when it is assumed. */
  readonly need: (what: "mass" | "inertia") => void;

  /** Radius of the ball that it is, or `null` when it is no ball around its centre of mass. */
  readonly ball: number | null;

  /** Metres from the middle of its thickest part to the nearest side. No step may pass over more. */
  readonly thick: number;

  /**
   * Radians per second at which the axis of its turning is itself turned until it is pushed. Absent, that axis
   * stays.
   */
  readonly sway?: readonly [number, number, number] | undefined;

  /** Whether its inertia is the same about every axis. */
  readonly equal: boolean;

  /** Acceleration by its weight and by every field that is even, metres per second squared. */
  readonly gravity: IAutoMovieVector3;

  /** Downward part of the combined acceleration along the original weight, when a field was folded into it. */
  readonly fall?: IAutoMovieVector3 | undefined;

  /** What depends on its state, or `null`. */
  readonly outside: AutoMoviePhysicsInfluencePreparing.IReader | null;

  /** Share of a picture that a step under such forces, on a surface or through a solid takes at most. Absent, 1. */
  readonly fineness?: number | undefined;

  /** What it may meet. */
  readonly solids: readonly AutoMoviePhysicsFlight.ISolid[];

  /** Numbers of the solids that do something to it and whose distance can be read. */
  readonly meets: readonly number[];

  /** The body as link 0 and each solid as the link behind it. `null` when there is none. */
  readonly links: AutoMoviePhysicsClearancePreparing.IPrepared | null;

  /** Prepared clearance reader and reusable pose buffer shared across all gap checks of this flight. */
  readonly gapReader?: IClearanceReader | null;
  readonly gapPlaces?: Float64Array | null;

  /**
   * Give the triangles of a solid by its number, to follow the nearest place along a way. `null` for one that has neither a
   * ridge nor a slot, and `open` for one whose triangles cannot be listed.
   */
  readonly surfaces: (solid: number) => IFlightSurface | "open" | null;

  /** Prepared convex features for the support proof, shared across walks of the same flight. */
  readonly convex?: (solid: number) => AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null;

  /** Error that each approximation may have, metres and radians. */
  readonly distance: number;
  readonly angle: number;

  /** Error that counts as met in all, metres and radians. */
  readonly near: number;
  readonly close: number;

  /** Allowed error in the second of a contact, when supplied by the caller. */
  readonly time?: number;
}
