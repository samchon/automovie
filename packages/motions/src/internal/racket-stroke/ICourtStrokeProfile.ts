import type { CourtStrokeOffset } from "./CourtStrokeOffset";

/** A stroke's stance, travel and timing in the performer's entry heading. */
export interface ICourtStrokeProfile {
  /**
   * Lead-foot step from its entry placement, hitting-side and forward shares
   * of stature.
   */
  readonly step: readonly [number, number];
  /**
   * Whether the foot taking the step is on the hitting side.
   */
  readonly sameFoot: boolean;
  /**
   * Drop of the root at maximum loading, as a share of stature.
   */
  readonly sink: number;
  /**
   * Heading, chest turn and pitch at preparation, in degrees.
   */
  readonly chamber: CourtStrokeOffset;
  /**
   * Heading, chest turn and pitch at strike, in degrees.
   */
  readonly hit: CourtStrokeOffset;
  /**
   * Striking hand's position relative to the shoulder centre.
   */
  readonly reach: CourtStrokeOffset;
  /**
   * Stroke travel direction and amplitude through the striking instant.
   */
  readonly drive: CourtStrokeOffset;
  /**
   * Optional settled wrist offset in arm lengths from the shoulder centre at
   * follow-through end.
   */
  readonly finish?: CourtStrokeOffset;
  /**
   * Off hand's preparation offset from its shoulder, or from the shoulder
   * centre for paired contact.
   */
  readonly balance: CourtStrokeOffset;
  /**
   * Facing direction of the palm or racket face at contact.
   */
  readonly face: CourtStrokeOffset;
  /**
   * Racket's longitudinal direction at contact, orthogonalized against the
   * face normal by the planner.
   */
  readonly axis: CourtStrokeOffset;
  /**
   * Takeoff to landing in seconds at 1.75 m stature, zero for a planted
   * stroke.
   */
  readonly air: number;
  /**
   * Seconds to prepare, strike and recover at 1.75 m stature.
   */
  readonly beats: readonly [number, number, number];
  /**
   * Bilateral palm contacts for overhead set and block.
   */
  readonly paired?: boolean;
}
