import type {
  IAutoMovieMotionProp,
  IAutoMovieResult,
} from "@automovie/interface";

import { ARROW_DEFAULT_EMBED } from "../../internal/archery/flight/ARROW_DEFAULT_EMBED";
import type { ArcheryFlightRefusalCause } from "../../internal/archery/flight/ArcheryFlightRefusalCause";
import type { ArcheryFlightTarget } from "../../internal/archery/flight/ArcheryFlightTarget";
import type { IArcheryFlightAimInput } from "../../internal/archery/flight/IArcheryFlightAimInput";
import type { IArcheryFlightAimResult } from "../../internal/archery/flight/IArcheryFlightAimResult";
import type { IArcheryFlightHit } from "../../internal/archery/flight/IArcheryFlightHit";
import type { IArcheryFlightPlan } from "../../internal/archery/flight/IArcheryFlightPlan";
import type { IArcheryFlightPlaneTarget } from "../../internal/archery/flight/IArcheryFlightPlaneTarget";
import type { IArcheryFlightPrepareProps } from "../../internal/archery/flight/IArcheryFlightPrepareProps";
import type { IArcheryFlightSphereTarget } from "../../internal/archery/flight/IArcheryFlightSphereTarget";
import type { IArcheryFlightTrajectory } from "../../internal/archery/flight/IArcheryFlightTrajectory";
import type { IArcheryFlightTrajectoryInput } from "../../internal/archery/flight/IArcheryFlightTrajectoryInput";
import { prepareArcheryFlightPlan } from "../../internal/archery/flight/prepareArcheryFlightPlan";
import { prepareArcheryFlightTrajectory } from "../../internal/archery/flight/prepareArcheryFlightTrajectory";
import { solveArcheryAim } from "../../internal/archery/flight/solveArcheryAim";

/**
 * Closed-form ballistic arrow flight and target-hit impact law.
 *
 * Aligns an arrow's local `+Y` axis (nock to point) with its live ballistic
 * tangent velocity `v(t) = v0 + g t` using a constant flight-plane normal,
 * resolves the earliest impact against fixed planar/disc or spherical targets
 * and an optional ground plane during preparation, and embeds the shaft at
 * impact depth (Pope 1923, 2 in default) at rest thereafter. Sampling is O(1)
 * in arbitrary time order with zero hidden caches.
 */
export namespace AutoMovieMotionArcheryFlight {
  /** Default arrow embedding depth in wood, metres (2 in, Pope 1923, p. 357). */
  export const DEFAULT_EMBED: number = ARROW_DEFAULT_EMBED;

  /** Planar or circular-disc target face. */
  export type IPlaneTarget = IArcheryFlightPlaneTarget;

  /** Spherical target collider. */
  export type ISphereTarget = IArcheryFlightSphereTarget;

  /** Fixed target an arrow can strike and embed into. */
  export type Target = ArcheryFlightTarget;

  /** Recorded target or ground impact and final embedded pose. */
  export type IHit = IArcheryFlightHit;

  /** Prepared closed-form ballistic trajectory reader. */
  export type ITrajectory = IArcheryFlightTrajectory;

  /** Inputs for preparing a ballistic arrow trajectory. */
  export type ITrajectoryInput = IArcheryFlightTrajectoryInput;

  /** Entity plan bound to a ballistic arrow flight and its impact witness. */
  export type IPlan<Link extends string> = IArcheryFlightPlan<Link>;

  /** Typed refusal causes for arrow flight preparation. */
  export type RefusalCause = ArcheryFlightRefusalCause;

  /** Entity and flight inputs for `prepare`. */
  export type IPrepareProps<Link extends string> = IArcheryFlightPrepareProps<Link>;

  /** Inputs for solving a fixed-speed arrow launch onto a target. */
  export type IAimInput = IArcheryFlightAimInput;

  /** Solved world launch velocity and flight time. */
  export type IAimResult = IArcheryFlightAimResult;

  /**
   * Prepare a closed-form ballistic arrow trajectory and earliest target-hit
   * impact witness on the film clock.
   *
   * @param input Release position, velocity, clock, arrow length, embed depth
   *   and fixed targets.
   * @returns The O(1) trajectory reader or a typed refusal.
   * @mechanics delegated
   */
  export function prepareTrajectory(
    input: ITrajectoryInput,
  ): IAutoMovieResult<
    ITrajectory | null,
    IAutoMovieMotionProp.IError<RefusalCause>
  > {
    return prepareArcheryFlightTrajectory(input);
  }

  /**
   * Bind a closed-form ballistic arrow flight and target-hit impact to a
   * staged arrow entity plan.
   *
   * @param props The arrow entity and its ballistic flight inputs.
   * @returns The entity plan with `hit` witness or a typed refusal.
   * @mechanics delegated
   */
  export function prepare<Link extends string>(
    props: IPrepareProps<Link>,
  ): IAutoMovieResult<
    IPlan<Link> | null,
    IAutoMovieMotionProp.IError<RefusalCause>
  > {
    return prepareArcheryFlightPlan<Link>(props);
  }

  /**
   * Solve the world launch velocity and flight time to strike a target at a
   * prescribed bow-relative speed, accounting for optional moving carrier
   * velocity (horse or chariot).
   *
   * @param input Release point, target point, launch speed, arc and optional
   *   carrier velocity.
   * @returns The solved world velocity and flight time, or a typed refusal.
   * @mechanics delegated
   */
  export function solveAim(
    input: IAimInput,
  ): IAutoMovieResult<
    IAimResult | null,
    IAutoMovieMotionProp.IError<"speed" | "target">
  > {
    return solveArcheryAim(input);
  }
}
