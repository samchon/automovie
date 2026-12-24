import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPartFlightBounce,
  IAutoMovieMotionHumanPartFlightFall,
  IAutoMovieMotionHumanPartFlightImpact,
  IAutoMovieMotionHumanPartFlightLand,
  IAutoMovieMotionHumanPartFlightLeap,
  IAutoMovieMotionHumanPartFlightTakeoff,
  IAutoMovieMotionHumanPartFlightTether,
} from "@automovie/interface";

/**
 * Declares how a body leaves the ground, flies and arrives.
 *
 * Each function returns one operation of a composition. Its instants are
 * those of the clock the operation is bound on. Time a phase from the
 * operation itself (`IAutoMovieMotionHumanOperationLength`) when gravity, a
 * line or a canopy fixes how long it lasts.
 */
export namespace AutoMovieMotionHumanFlight {
  /**
   * Bounce on a trampoline: repeated flights from the bed, building to the
   * apex, then a last landing absorbed into a stand on the bed.
   *
   * @param props The window, the bed and the bouncing.
   * @returns The trampoline bout declaration.
   * @todo Waits for a flight between two supports that a law of the bed's spring carries.
   *   Then this declaration plays as it stands; today the compiler refuses it.
   */
  export function bounce<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFlight.IBounce<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFlightBounce<Instant> {
    return { type: "flightBounce", props };
  }

  /**
   * Declare a vertical fall and rebound on a virtual elastic cord.
   *
   * The body free-falls while the cord is slack and follows the cord's damped
   * spring once it pulls. The body may still oscillate at `end`.
   *
   * @param props The anchor, cord, window and velocity.
   * @returns The tethered fall declaration.
   * @todo Waits for a flight between two supports that a law of the cord's spring carries.
   *   Then this declaration plays as it stands; today the compiler refuses it.
   */
  export function tether<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFlight.ITether<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFlightTether<Instant> {
    return { type: "flightTether", props };
  }

  /**
   * Declare a velocity-only launch and a simultaneous two-foot landing.
   *
   * @param props The launch, instants, landing part, surface and postures.
   * @returns The impact declaration.
   * @todo Waits for a flight between two supports that a law of a stated velocity carries.
   *   Then this declaration plays as it stands; today the compiler refuses it.
   */
  export function impact<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFlight.IImpact<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFlightImpact<Instant> {
    return { type: "flightImpact", props };
  }

  /**
   * Declare a leap from a moving support at its own velocity.
   *
   * The support carries the body until release, the legs unfold in flight and
   * the landing absorbs into a stand.
   *
   * @param props The seat, push and instants.
   * @returns The leap declaration.
   * @todo Waits for a flight between two supports that a law of the moving seat carries.
   *   Then this declaration plays as it stands; today the compiler refuses it.
   */
  export function leap<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFlight.ILeap<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFlightLeap<Instant> {
    return { type: "flightLeap", props };
  }

  /**
   * Push off the bearing feet into a launch.
   *
   * @param props The pushing feet, the launch, the depth of the crouch, the
   *   support's give, the arm swing and the instants.
   * @returns The push declaration, which emits `takeoff` as the last foot leaves.
   */
  export function takeoff<Instant extends string>(
    props: IAutoMovieMotionHumanPartFlightTakeoff<Instant>["props"],
  ): IAutoMovieMotionHumanPartFlightTakeoff<Instant> {
    return { type: "flightTakeoff", props };
  }

  /**
   * Fly without turning: a jump's rise and fall, a flight to a rim, a dive.
   *
   * @param props The launch, the flying point, gravity, the landing, the shape on
   *   arrival and the instants.
   * @returns The flight declaration, which emits `apex`.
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
   * @returns The flight declaration, which emits `closed`, `apex` and `opened`.
   */
  export function rotate<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFlight.IRotate<Instant>, "shape"> & {
      shape: "straight" | IAutoMovieMotionHumanExerciseKey.IShape;
    },
  ): IAutoMovieMotionHumanPartFlight<Instant> {
    const { shape, ...flight } = props;
    return {
      type: "flight",
      props: shape === "straight" ? flight : { ...flight, shape },
    };
  }

  /**
   * Fall until the ground, or until a line stops the body.
   *
   * @param props The exit velocity, the drag, the canopy or line, the landing,
   *   the postures and the instants.
   * @returns The fall declaration.
   * @todo Waits, for its `line` alone, for a law that carries a falling body on a
   *   taut line. Then a fall with a line plays as it stands; today the compiler
   *   refuses it.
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
   * @returns The landing declaration.
   */
  export function land<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  ): IAutoMovieMotionHumanPartFlightLand<Instant> {
    return { type: "flightLand", props };
  }
}
