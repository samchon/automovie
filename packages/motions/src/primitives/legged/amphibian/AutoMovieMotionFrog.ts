import type {
  IAutoMovieMotionCourseHop,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

/** Hopping frogs. */
export namespace AutoMovieMotionFrog {
  /** The hop's spring, body, ground point and repetition count. */
  export type IHop = Omit<IAutoMovieMotionCourseHop, "type">;

  /**
   * Hop repeatedly on the hind legs as one effective spring.
   *
   * Every hop publishes its touchdown, takeoff and apex, and the last flight
   * ends on its touchdown.
   *
   * @see {@link https://doi.org/10.1016/0021-9290(89)90224-8 | Blickhan's spring-mass model}
   * @see {@link https://doi.org/10.1002/jmor.20504 | Reilly et al. on takeoff and landing across frog species}
   */
  export function hop(props: IHop): IAutoMovieMotionMovementEntity {
    return { type: "entity", course: { type: "hop", ...props } };
  }
}
