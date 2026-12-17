import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPartFlightFall,
  IAutoMovieMotionHumanPartFlightLand,
  IAutoMovieMotionHumanPartFlightTakeoff,
} from "@automovie/interface";

import { FLIGHT_SHAPES } from "../../../../internal/aerial/FLIGHT_SHAPES";

/**
 * Declares how a body leaves the ground, flies and arrives.
 *
 * Each function returns one operation of a composition. Its instants are those
 * of the clock it is bound on. Time a phase from the operation itself
 * (`IAutoMovieMotionHumanOperationLength`), since gravity, a line or a canopy
 * fixes how long it lasts.
 *
 * Bind one launch to a push and the flight after it, so the body leaves with
 * the velocity the flight needs. Repeat the push and the flight for a bout on a
 * trampoline.
 */
export namespace AutoMovieMotionHumanFlight {
  /**
   * Push off the bearing feet into a launch.
   *
   * Start from a stance, a running step, or the touchdown of an earlier flight.
   *
   * @param props The pushing feet, the launch, the depth of the crouch, the
   *   support's give, the arm swing and the instants.
   * @returns The push, which emits `takeoff` as the last foot leaves.
   */
  export function takeoff<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
  ): IAutoMovieMotionHumanPartFlightTakeoff<Instant> {
    return { type: "flightTakeoff", props };
  }

  /**
   * Fly without turning: a jump's rise and fall, a flight to a rim, a dive.
   *
   * Leave a swing's seat or a horse with a `carried` launch, and throw a struck
   * body with an `impulse`. Follow with {@link land} to stand, or with
   * `AutoMovieMotionHumanWater.immersed` below a water surface.
   *
   * @param props The launch, the flying point, gravity, the landing, the shape on
   *   arrival and the instants.
   * @returns The flight, which emits `apex`.
   */
  export function arc<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns">,
  ): IAutoMovieMotionHumanPartFlight<Instant> {
    return { type: "flight", props };
  }

  /**
   * Fly with somersaults or twists: leave, close into a shape, open and touch.
   *
   * @param props The turns, the held shape, the launch, the landing and the
   *   instants.
   * @returns The flight, which emits `closed`, `apex` and `opened`.
   */
  export function rotate<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.IRotate<Instant>,
  ): IAutoMovieMotionHumanPartFlight<Instant> {
    const { shape, ...flight }: IAutoMovieMotionHumanFlight.IRotate<Instant> = props;
    return {
      type: "flight",
      props: shape === "straight" ? flight : { ...flight, shape: FLIGHT_SHAPES[shape] },
    };
  }

  /**
   * Fall until the ground, or until a line stops the body.
   *
   * A canopy opens at its height. An elastic cord throws the body back up. An
   * inelastic line holds it still and lowers it to the floor.
   *
   * @param props The exit velocity, the drag, the canopy or line, the landing,
   *   the postures and the instants.
   * @returns The fall, which emits `touchdown`, with `opened` and `inflated` for
   *   a canopy, and `taut` and `lowest` for a line.
   */
  export function fall<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.IFall<Instant>,
  ): IAutoMovieMotionHumanPartFlightFall<Instant> {
    return { type: "flightFall", props };
  }

  /**
   * Absorb a touchdown and settle on what bears the body.
   *
   * @param props The bearing feet, back or chest, the ground, fixture or mat, the
   *   depth of the knees and the instants.
   * @returns The landing, which emits `touchdown`, and `stood` on the feet.
   */
  export function land<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  ): IAutoMovieMotionHumanPartFlightLand<Instant> {
    return { type: "flightLand", props };
  }
}
