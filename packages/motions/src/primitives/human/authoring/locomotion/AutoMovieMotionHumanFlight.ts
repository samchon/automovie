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

/** Authored choreography for turning flights, in clinical degrees. */
const FLIGHT_SHAPES: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanFlight.Shape, "straight">,
    IAutoMovieMotionHumanExerciseKey.IShape
  >
> = {
  // AutoMovie 3ec4f299e48a755b639db52c3d71d0e1fcc77ba1,
  // exercise/internal/trampolineBounce.ts, SHAPES.
  tuck: { both: { hip: 110, knee: 120 } },
  pike: { both: { hip: 100, knee: 0 } },
  straddle: { both: { hip: 90, knee: 0, spread: 45 } },
  // AutoMovie eb9a001caed3a263b994c92a27c0cd49d8ac988f,
  // sport/internal/AutoMovieMotionHumanHighJump.ts, arched.
  arch: {
    trunk: { spine: [-25, 0, 0], chest: [-20, 0, 0], neck: -30 },
    both: { hip: -20, knee: 80, ankle: -20, shoulder: 10, raise: 15, elbow: 20 },
  },
};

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
    props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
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
   * @param props The exit velocity, the drag, the canopy or line, the landing,
   *   the postures and the instants.
   * @returns The fall declaration.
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
