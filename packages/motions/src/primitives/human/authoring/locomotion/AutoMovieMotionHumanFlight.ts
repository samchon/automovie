import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPartFlightFall,
  IAutoMovieMotionHumanPartFlightLand,
  IAutoMovieMotionHumanPartFlightTakeoff,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FLIGHT_SHAPES } from "../../../../internal/aerial/FLIGHT_SHAPES";
import { prepareFlight } from "../../../../internal/motion-compiler/flight/prepareFlight";
import { prepareFlightFall } from "../../../../internal/motion-compiler/flight/prepareFlightFall";
import { prepareFlightLand } from "../../../../internal/motion-compiler/flight/prepareFlightLand";
import { prepareFlightTakeoff } from "../../../../internal/motion-compiler/flight/prepareFlightTakeoff";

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
  ): IAutoMovieMotionHumanPartFlightTakeoff<Instant>;

  /**
   * Prepare a push off the bearing feet on a prepared clock now.
   *
   * @param context The occurrence's context.
   * @param props The clock and the push.
   * @returns The prepared push, or its findings.
   */
  export function takeoff<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IPrepared<IAutoMovieMotionHumanFlight.ITakeoff<Instant>, Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  /**
   * Prepare a push off the bearing feet into a take-off velocity now.
   *
   * @param context The occurrence's context.
   * @param props The clock, the push and the centre of mass's velocity as the
   *   last foot leaves, world metres per second.
   * @returns The prepared push, or its findings.
   */
  export function takeoff<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IVelocityTakeoff<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function takeoff<Instant extends string>(
    first: IAutoMovieMotionHumanFlight.ITakeoff<Instant> | IAutoMovieMotionHumanActionContext,
    props?: IPrepared<IAutoMovieMotionHumanFlight.ITakeoff<Instant>, Instant> | IVelocityTakeoff<Instant>,
  ):
    | IAutoMovieMotionHumanPartFlightTakeoff<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "flightTakeoff",
        props: first as IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
      };
    const { phases, ...rest } = props;
    return prepareFlightTakeoff(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      "velocity" in rest ? declareVelocityTakeoff<Instant>(rest) : rest,
      "takeoff",
    );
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
  ): IAutoMovieMotionHumanPartFlight<Instant>;

  /**
   * Prepare a flight without turning on a prepared clock now.
   *
   * @param context The occurrence's context.
   * @param props The clock and the flight.
   * @returns The prepared flight, or its findings.
   */
  export function arc<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IPrepared<Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns">, Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;

  /**
   * Prepare a flight without turning from its take-off velocity now.
   *
   * The flying point must come down to `land`'s height at `end`; an arc with
   * no `land` is caught by the hands, which the compiler does not serve yet.
   *
   * @param context The occurrence's context.
   * @param props The clock, the flying point, the velocity, gravity and the
   *   landing.
   * @returns The prepared flight, or its findings.
   */
  export function arc<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IArc<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;

  export function arc<Instant extends string>(
    first:
      | Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns">
      | IAutoMovieMotionHumanActionContext,
    props?:
      | IPrepared<Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns">, Instant>
      | IAutoMovieMotionHumanFlight.IArc<Instant>,
  ):
    | IAutoMovieMotionHumanPartFlight<Instant>
    | IAutoMovieResult<
      IAutoMovieMotionHumanPreparedPart,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPreparedPart | null
    > {
    if (props === undefined)
      return {
        type: "flight",
        props: first as Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns">,
      };
    const { phases, ...rest } = props;
    return prepareFlight(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      isArc(rest) ? declareArc(rest) : rest,
      undefined,
      "arc",
    );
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
  ): IAutoMovieMotionHumanPartFlight<Instant>;

  /**
   * Prepare a turning flight on a prepared clock now.
   *
   * @param context The occurrence's context.
   * @param props The clock and the turning flight.
   * @returns The prepared flight, or its findings.
   */
  export function rotate<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IPrepared<IAutoMovieMotionHumanFlight.IRotate<Instant>, Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;

  /**
   * Prepare a turning flight from its take-off velocity now.
   *
   * @param context The occurrence's context.
   * @param props The clock, the somersaults, twists and their axis, the shape,
   *   the velocity and the landing.
   * @returns The prepared flight, or its findings.
   */
  export function rotate<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IVelocityRotate<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;

  export function rotate<Instant extends string>(
    first: IAutoMovieMotionHumanFlight.IRotate<Instant> | IAutoMovieMotionHumanActionContext,
    props?: IPrepared<IAutoMovieMotionHumanFlight.IRotate<Instant>, Instant> | IVelocityRotate<Instant>,
  ):
    | IAutoMovieMotionHumanPartFlight<Instant>
    | IAutoMovieResult<
      IAutoMovieMotionHumanPreparedPart,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPreparedPart | null
    > {
    if (props === undefined)
      return declareRotate(first as IAutoMovieMotionHumanFlight.IRotate<Instant>);
    const { phases, ...rest } = props;
    return prepareFlight(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      declareRotate<Instant>(
        "velocity" in rest ? declareVelocityRotate<Instant>(rest) : rest,
      ).props,
      undefined,
      "rotate",
    );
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
  ): IAutoMovieMotionHumanPartFlightFall<Instant>;

  /**
   * Prepare a fall on a prepared clock now.
   *
   * @param context The occurrence's context.
   * @param props The clock and the fall.
   * @returns The prepared fall, or its findings.
   */
  export function fall<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IPrepared<IAutoMovieMotionHumanFlight.IFall<Instant>, Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  >;

  export function fall<Instant extends string>(
    first: IAutoMovieMotionHumanFlight.IFall<Instant> | IAutoMovieMotionHumanActionContext,
    props?: IPrepared<IAutoMovieMotionHumanFlight.IFall<Instant>, Instant>,
  ):
    | IAutoMovieMotionHumanPartFlightFall<Instant>
    | IAutoMovieResult<
      IAutoMovieMotionHumanPreparedPart,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPreparedPart | null
    > {
    if (props === undefined)
      return {
        type: "flightFall",
        props: first as IAutoMovieMotionHumanFlight.IFall<Instant>,
      };
    const { phases, ...rest } = props;
    return prepareFlightFall(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      rest,
      "fall",
    );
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
  ): IAutoMovieMotionHumanPartFlightLand<Instant>;

  /**
   * Prepare a landing on a prepared clock now.
   *
   * @param context The occurrence's context.
   * @param props The clock and the landing.
   * @returns The prepared landing, or its findings.
   */
  export function land<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IPrepared<IAutoMovieMotionHumanFlight.ILand<Instant>, Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function land<Instant extends string>(
    first: IAutoMovieMotionHumanFlight.ILand<Instant> | IAutoMovieMotionHumanActionContext,
    props?: IPrepared<IAutoMovieMotionHumanFlight.ILand<Instant>, Instant>,
  ):
    | IAutoMovieMotionHumanPartFlightLand<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "flightLand",
        props: first as IAutoMovieMotionHumanFlight.ILand<Instant>,
      };
    const { phases, ...rest } = props;
    return prepareFlightLand(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      rest,
      "land",
    );
  }

  /** A declaration with the prepared clock its instants name. */
  export type IPrepared<Props, Instant extends string> = Props & {
    /** The act's phases, whose instants the declaration names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
  };

  /** A push on a prepared clock stated by its take-off velocity. */
  export type IVelocityTakeoff<Instant extends string> = IPrepared<
    Omit<IAutoMovieMotionHumanFlight.ITakeoff<Instant>, "launch">,
    Instant
  > & {
    /** The centre of mass's velocity as the last foot leaves, world m/s. */
    velocity: IAutoMovieVector3;
  };

  /** A turning flight on a prepared clock stated by its take-off velocity. */
  export type IVelocityRotate<Instant extends string> = Omit<
    IAutoMovieMotionHumanFlight.IMeasureRotate,
    "release"
  > & {
    /** The act's phases, whose instants the declaration names. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The feet or hands leave. */
    start: Instant;

    /** The shape is reached; a fifth of the flight in when absent. */
    closed?: Instant;

    /** The body opens for the landing; a fifth before `end` when absent. */
    open?: Instant;

    /** The body touches down. */
    end: Instant;
  };

  /** The push a velocity-stated take-off declares: it launches into that velocity. */
  function declareVelocityTakeoff<Instant extends string>(
    props: Omit<IVelocityTakeoff<Instant>, "phases">,
  ): IAutoMovieMotionHumanFlight.ITakeoff<Instant> {
    const { velocity, ...push } = props;
    return { ...push, launch: velocity };
  }

  function isArc<Instant extends string>(
    props:
      | Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns">
      | Omit<IAutoMovieMotionHumanFlight.IArc<Instant>, "phases">,
  ): props is Omit<IAutoMovieMotionHumanFlight.IArc<Instant>, "phases"> {
    return "velocity" in props || "takeoff" in props;
  }

  /**
   * The airborne declaration an arc states: the flying point lands on `land`'s
   * height, and an arc with no `land` is caught by the hands.
   */
  function declareArc<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanFlight.IArc<Instant>, "phases">,
  ): Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns"> {
    const { takeoff, velocity, land, ...rest } = props;
    return {
      ...rest,
      ...(takeoff === undefined ? {} : { point: takeoff }),
      ...(velocity === undefined ? {} : { launch: velocity }),
      ...(land === undefined
        ? { landing: "hands" as const }
        : { land, landing: "point" as const, landingPlacement: "height" as const }),
    };
  }

  /** The turning flight a velocity-stated rotation declares. */
  function declareVelocityRotate<Instant extends string>(
    props: Omit<IVelocityRotate<Instant>, "phases">,
  ): IAutoMovieMotionHumanFlight.IRotate<Instant> {
    const { somersaults, twists, axis, velocity, ...rest } = props;
    return {
      ...rest,
      launch: velocity,
      turns: {
        somersaults,
        ...(twists === undefined ? {} : { twists }),
        ...(axis === undefined ? {} : { axis }),
      },
    };
  }

  function declareRotate<Instant extends string>(
    props: IAutoMovieMotionHumanFlight.IRotate<Instant>,
  ): IAutoMovieMotionHumanPartFlight<Instant> {
    const { shape, ...flight }: IAutoMovieMotionHumanFlight.IRotate<Instant> = props;
    return {
      type: "flight",
      props: shape === "straight" ? flight : { ...flight, shape: FLIGHT_SHAPES[shape] },
    };
  }
}
