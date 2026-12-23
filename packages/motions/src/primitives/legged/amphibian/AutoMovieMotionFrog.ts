import type {
  IAutoMovieMotionCourseHop,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

/** Hopping frogs. */
export namespace AutoMovieMotionFrog {
  /** The hop's spring, body, ground point and repetition count. */
  export type IHop = Omit<IAutoMovieMotionCourseHop, "type">;

  /**
   * Carry a body through repeated hops on one effective spring.
   *
   * The course moves the root alone. Legs that fold and stretch are posed by
   * another part, and a `distance` other than 0 is refused today. Every hop publishes its touchdown, takeoff and apex, and the last flight
   * ends on its touchdown.
   *
   * @todo Waits for a flight between two contacts at different places, with the legs
   *   posed from the contacts. Then `distance` carries the frog ahead and the hind
   *   legs show the spring.
   *
   * @see {@link https://doi.org/10.1016/0021-9290(89)90224-8 | Blickhan's spring-mass model}
   * @see {@link https://doi.org/10.1002/jmor.20504 | Reilly et al. on takeoff and landing across frog species}
   */
  export function hop(props: IHop): IAutoMovieMotionMovementEntity {
    return { type: "entity", course: { type: "hop", ...props } };
  }
}
