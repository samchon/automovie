import type {
  IAutoMovieEntity,
  IAutoMovieMotionCourseFlight,
  IAutoMovieMotionCourseTrajectory,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

import { declarePropeller } from "../../../internal/entity-movement/declarePropeller";

/** Fixed-wing aircraft and glider actions on the film clock. */
export namespace AutoMovieMotionAircraft {
  /** A fixed-wing entity and its authored three-dimensional course. */
  export interface IFlight<Link extends string> {
    /** The rig whose origin follows the course, with +Y up and +Z forward. */
    entity: IAutoMovieEntity<Link>;

    /** The start, ordered flight legs and admission limits. */
    course: Omit<IAutoMovieMotionCourseFlight, "type">;

    /**
     * A free continuous link turning about the body's +Z that carries the
     * propeller; a glider or a jet names none.
     */
    propeller?: NoInfer<Link>;
  }

  /** A fixed-wing entity on an authored trajectory. */
  export interface IAlong<Link extends string>
    extends Omit<IAutoMovieMotionCourseTrajectory, "type"> {
    /** The rig whose origin follows the trajectory, with +Y up and +Z forward. */
    entity: IAutoMovieEntity<Link>;

    /**
     * A free continuous link turning about the body's +Z that carries the
     * propeller; a glider or a jet names none.
     */
    propeller?: NoInfer<Link>;
  }

  /**
   * Fly a fixed-wing take-off, flight or landing on authored legs.
   *
   * A propeller runs at full power through a take-off and a climb, at cruise
   * power level, and at idle down, through a landing and before a start from
   * rest. A loop or a roll keeps the power set before it.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
   */
  export function flight<Link extends string>(
    props: IFlight<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { entity, course, propeller } = props;
    return {
      type: "entity",
      entity,
      course: { type: "flight", ...course },
      ...(propeller === undefined
        ? {}
        : { travels: [declarePropeller(propeller, course)] }),
    };
  }

  /**
   * Fly a banked pass along a timed trajectory with a propeller at cruise
   * power.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
   */
  export function along<Link extends string>(
    props: IAlong<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { entity, propeller, ...course } = props;
    return {
      type: "entity",
      entity,
      course: { type: "trajectory", ...course },
      ...(propeller === undefined
        ? {}
        : { travels: [declarePropeller(propeller)] }),
    };
  }
}
