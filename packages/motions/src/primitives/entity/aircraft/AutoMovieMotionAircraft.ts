import type {
  IAutoMovieMotionCourseFlight,
  IAutoMovieMotionCourseTrajectory,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravelRate,
} from "@automovie/interface";

/** Fixed-wing aircraft and glider actions on the film clock. */
export namespace AutoMovieMotionAircraft {
  /** A fixed-wing entity and its authored three-dimensional course. */
  export interface IFlight {
    /** The rig whose origin follows the course, with +Y up and +Z forward. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The start, ordered flight legs and admission limits. */
    course: Omit<IAutoMovieMotionCourseFlight, "type">;

    /**
     * A free continuous link turning about the body's +Z that carries the
     * propeller; a glider or a jet names none.
     */
    propeller?: Omit<IAutoMovieMotionTravelRate, "type" | "axis">;
  }

  /** A fixed-wing entity on an authored trajectory. */
  export interface IAlong extends Omit<
    IAutoMovieMotionCourseTrajectory,
    "type"
  > {
    /** The rig whose origin follows the trajectory, with +Y up and +Z forward. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /**
     * A free continuous link turning about the body's +Z that carries the
     * propeller; a glider or a jet names none.
     */
    propeller?: Omit<IAutoMovieMotionTravelRate, "type" | "axis">;
  }

  /**
   * Fly a fixed-wing take-off, flight or landing on authored legs.
   *
   * Name the continuous propeller link and author its rates by leg or film time.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
   */
  export function flight(
    props: IFlight,
  ): IAutoMovieMotionMovementEntity {
    const { model, course, propeller } = props;
    return {
      type: "entity",
      model,
      course: { type: "flight", ...course },
      ...(propeller === undefined
        ? {}
        : { travels: [{ ...propeller, type: "rate" as const, axis: { x: 0, y: 0, z: 1 } }] }),
    };
  }

  /**
   * Fly a banked pass along a timed trajectory with authored propeller rates.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
   */
  export function along(
    props: IAlong,
  ): IAutoMovieMotionMovementEntity {
    const { model, propeller, ...course } = props;
    return {
      type: "entity",
      model,
      course: { type: "trajectory", ...course },
      ...(propeller === undefined
        ? {}
        : { travels: [{ ...propeller, type: "rate" as const, axis: { x: 0, y: 0, z: 1 } }] }),
    };
  }
}
