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
import { measureFlightBounce } from "../../../../internal/motion-compiler/flight/bounce/measureFlightBounce";
import { prepareFlightBounce } from "../../../../internal/motion-compiler/flight/bounce/prepareFlightBounce";
import { flightVelocityFromPush } from "../../../../internal/motion-compiler/flight/flightVelocityFromPush";
import { prepareFlightImpact } from "../../../../internal/motion-compiler/flight/impact/prepareFlightImpact";
import { measureFlightLeap } from "../../../../internal/motion-compiler/flight/leap/measureFlightLeap";
import { prepareFlightLeap } from "../../../../internal/motion-compiler/flight/leap/prepareFlightLeap";
import { prepareFlight } from "../../../../internal/motion-compiler/flight/prepareFlight";
import { prepareFlightArc } from "../../../../internal/motion-compiler/flight/prepareFlightArc";
import { prepareFlightFall } from "../../../../internal/motion-compiler/flight/prepareFlightFall";
import { prepareFlightFallPlacement } from "../../../../internal/motion-compiler/flight/prepareFlightFallPlacement";
import { prepareFlightLand } from "../../../../internal/motion-compiler/flight/prepareFlightLand";
import { prepareFlightSolve } from "../../../../internal/motion-compiler/flight/prepareFlightSolve";
import { prepareFlightTakeoff } from "../../../../internal/motion-compiler/flight/prepareFlightTakeoff";
import { measureFlightTether } from "../../../../internal/motion-compiler/flight/tether/measureFlightTether";
import { prepareFlightTether } from "../../../../internal/motion-compiler/flight/tether/prepareFlightTether";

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
   * The take-off velocity of a ballistic flight from one point to another,
   * given its apex or its time.
   *
   * With `apex`, the vertical take-off speed is `sqrt(2 g apex)` and the time
   * is the later root of the height equation at `end`. With `duration`, the
   * vertical speed is `(Δy + g T² / 2) / T`. Either way the horizontal speed
   * covers the horizontal distance in that time. Both points are read at the
   * action's start.
   *
   * @param context The occurrence's context.
   * @param props The two points and the apex or the time.
   * @returns The take-off velocity and the flight's seconds, or findings.
   *   Returns `parameter` on `apex` when neither
   *   or both of `apex` and `duration` are given (fix: give exactly one); on
   *   `apex` or `seconds` when it is not positive (fix: give a positive
   *   value). `reach`: on `apex` when it lies below the rise to `end`,
   *   with `feasible` the heights from that rise up (fix: jump higher, or
   *   aim lower).
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ISolve,
  ): IAutoMovieResult<IAutoMovieMotionHumanFlight.ISolved, IAutoMovieMotionError, null> {
    return prepareFlightSolve(context, props);
  }

  /**
   * Share a two-foot jump's horizontal travel between propulsion and flight.
   *
   * The vertical take-off speed and flight duration stay those of the
   * ballistic solution. The horizontal velocity covers the same distance
   * across the stationary-start push's advance and the airborne interval.
   *
   * @param flight The ballistic course from the planted mark to the landing.
   * @param seconds The actual duration from the start of the push to release.
   * @returns The velocity at the end of the push and start of the flight.
   */
  export function velocityFromPush(
    flight: IAutoMovieMotionHumanFlight.ISolved,
    seconds: number,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    return flightVelocityFromPush(flight, seconds);
  }

  /**
   * Time a trampoline bout before authoring its phases: each flight's
   * take-off, apex and touchdown second and its apex height.
   *
   * Use it to size `bounce`'s window (`end` at least `duration` after `start`)
   * and to name instants on the flights. It is pure and places nothing.
   *
   * The first flight rises `min(apex, push)`. Each later apex is
   * `min(apex, keep · previous + push)`. On each contact the bed deflects by
   * the positive root `x` of `m g (h + x) = K1 x² / 2 + K3 x⁴ / 4` for a fall
   * from height `h`, and the contact lasts while the feet ride the bed down
   * and back up. Between contacts the body flies a drag-free parabola. Skill
   * and seed change nothing.
   *
   * Source: the trampoline bed as a stiffening spring (Jaques 2008, "The
   * mechanics of the contact phase in trampolining").
   *
   * @param context The occurrence's context; its body sets the mass.
   * @param props The bed, its spring and the bouncing.
   * @returns The bout's timing in seconds from its start or a parameter
   *   finding. The bed requires `keep` in (0, 1], positive `push` and
   *   `stiffness.linear`, nonnegative `stiffness.cubic` and a positive whole
   *   `count`. An `apex` above `push / (1 - keep)` reports the feasible range.
   */
  export function bounced(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IBed,
  ): IAutoMovieResult<IAutoMovieMotionHumanFlight.IBounced, IAutoMovieMotionError, null> {
    return measureFlightBounce(context.body.massModel.mass, props);
  }

  /**
   * Bounce on a trampoline: repeated flights from the bed, building to the
   * apex, then a last landing absorbed into a stand on the bed.
   *
   * Use it as the base of a bounce bout. Size its window with `bounced`.
   * Bed names the root or level site of a separately movable rigid bed prop.
   * Both feet begin at its rest height.
   *
   * The flights and contacts follow `bounced`. On each contact both feet stay
   * on the bed, which sinks and rises under them on a quarter sine each way,
   * meeting the landing and take-off speeds. Each flight carries the root on
   * the parabola `arc` writes. The joints keep the posture before the bout;
   * compose arm and leg shapes as other parts.
   *
   * The root and bed tracks use the same displacement at each contact.
   * Each foot plants in the moving bed frame. Events are `takeoff{k}`,
   * `apex{k}` and `touchdown{k}` for each flight k from 0.
   *
   * Source: Jaques 2008 for the bed; ballistic flight in closed form (Hay
   * 1993).
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the bed and the bouncing.
   * @returns The bounce or any admitted motion and the findings from
   *   `bounced`, the bed frame, the feet's starting heights or a short `end`.
   */
  export function bounce<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IBounce<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  > {
    return prepareFlightBounce(context, props);
  }

  /**
   * Measure the first taut and lowest instants of the virtual cord from rest.
   *
   * Measure seconds from the displayed root at action second zero. If the
   * root only approaches equilibrium, `lowest` is infinite and `drop` is the
   * limiting distance from the anchor. Skill and seed leave this unchanged.
   *
   * @param context The occurrence's context.
   * @param props The anchor and the cord.
   * @returns The measure or a typed refusal for the cord parameters, an
   *   off-axis start, or a path below the scene floor.
   */
  export function measureTether(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureTether,
  ): IAutoMovieMotionHumanFlight.ITetherMeasure {
    return measureFlightTether(context, props);
  }

  /**
   * Animate a vertical fall and rebound on a virtual elastic cord.
   *
   * Freeze the anchor at `start`, directly over the displayed root. The root
   * free-falls while the cord is slack and follows a damped spring while the
   * cord pulls. The motion publishes the first `taut`, `lowest` and `rebound`
   * cues that occur in its window. It holds the entry attitude and ends
   * `airborne` without a contact window.
   *
   * @param context The occurrence's context.
   * @param props The phases, anchor, cord, window and velocity.
   * @returns The tethered motion or findings for an off-axis start or velocity,
   *   a nonpositive length or stiffness, an invalid damping ratio or a path
   *   below the scene floor.
   */
  export function tether<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ITether<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  > {
    return prepareFlightTether(context, props);
  }

  /**
   * Animate a velocity-only launch and absorb a simultaneous two-foot landing.
   *
   * Carries the entry shape along a non-spinning ballistic arc. The displayed
   * soles meet the horizontal world plane at `time`. At contact it transfers
   * to the same compression and rise as `land`. Emits `launched` and `landed`
   * and ends `standing` with both feet planted.
   *
   * @param context The occurrence's context.
   * @param props The phases, launch, instants, landing part, surface and postures.
   * @returns The impact or findings for a launch with spin, an impulse,
   *   a non-foot contact, airborne shape keys, or an infeasible landing.
   */
  export function impact<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IImpact<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  > {
    return prepareFlightImpact(context, props);
  }

  /**
   * Leave a moving support at its own velocity, fly and land standing.
   *
   * Add `measureLeap`'s duration to `start` for the touchdown cue. The root
   * inherits the carrying site's point velocity and adds the push in the
   * seat frame. The legs unfold into simultaneous footprints on the world
   * floor, then absorb the landing and rise. Emits `left`, `touchdown` and
   * `stood`. It ends `standing`.
   *
   * @param context The occurrence's context.
   * @param props The phases, seat, push and instants.
   * @returns The leap or findings for an unmatched seated support,
   *   infeasible floor crossing, mismatched touchdown cue or short rise.
   */
  export function leap<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ILeap<Instant>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPreparedPart,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  > {
    return prepareFlightLeap(context, props);
  }

  /**
   * Read a leap's flight seconds, its release velocity and its landing point.
   *
   * Reads the seated support at the named action second and includes the
   * site's linear velocity and the root's orbital velocity about the site.
   * The landing point is between the footprints on the world floor.
   *
   * @param context The occurrence's context.
   * @param props The seat, the second it is left and the push.
   * @returns The measure or a typed refusal for an unmatched seat, a time before
   *   entry, or a release without a descending floor crossing.
   */
  export function measureLeap(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureLeap,
  ): IAutoMovieMotionHumanFlight.ILeapMeasure {
    return measureFlightLeap(context, props);
  }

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
   * The flying point must come down to `land`'s height at `end`; an arc with a
   * velocity, no `land` and the whole clock ends airborne.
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
    if (isArc(props))
      return prepareFlightArc(first as IAutoMovieMotionHumanActionContext, props);
    const { phases, ...rest } = props;
    return prepareFlight(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      rest,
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
   * Measure opening and touchdown from the exit, in seconds.
   *
   * The displayed entry root is the exit. A `land` frame is fixed at action
   * second zero; with no frame the landing is the ground below the exit. Exit
   * velocity defaults to zero. Use the measured seconds to time `fall`.
   *
   * @param context The occurrence's context.
   * @param props The drag, canopy and landing.
   * @returns The measure, or the fall's findings.
   */
  export function measureFall(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureFall,
  ): IAutoMovieMotionHumanFlight.IFallMeasure {
    const prepared: ReturnType<typeof prepareFlightFallPlacement> =
      prepareFlightFallPlacement(context, props, 0);
    if (!prepared.success) return { ...prepared, value: null };
    return {
      success: true,
      value: prepared.value.measure,
      ...(prepared.warnings === undefined ? {} : { warnings: prepared.warnings }),
    };
  }

  /**
   * Prepare a fall before timing its opening and touchdown cues.
   *
   * Read the displayed root and landing frame once at `start`. Use the
   * measured seconds for the phase clock, then place the same trajectory
   * with its posture keys; placing it does not prepare the drag response
   * again.
   *
   * @param context The occurrence's context.
   * @param props The exit velocity, drag, canopy and landing frame.
   * @param start The exit second on the action clock. Defaults to zero.
   * @returns The measures and the placement, or the fall's findings.
   */
  export function prepareFall(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureFall,
    start: number = 0,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanFlight.IPreparedFall,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPreparedPart | null
  > {
    return prepareFlightFallPlacement(context, props, start);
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

  /**
   * Whether a prepared arc is stated as `IArc`: it names no key that only an
   * airborne declaration has, so an arc that worked at aae68a6b2c keeps its law.
   */
  function isArc<Instant extends string>(
    props:
      | IPrepared<Omit<IAutoMovieMotionHumanFlight.IAirborne<Instant>, "turns">, Instant>
      | IAutoMovieMotionHumanFlight.IArc<Instant>,
  ): props is IAutoMovieMotionHumanFlight.IArc<Instant> {
    return AIRBORNE_KEYS.every((key: string): boolean => !(key in props));
  }

  const AIRBORNE_KEYS: readonly string[] = [
    "point",
    "launch",
    "landing",
    "landingPlacement",
    "shape",
    "lift",
    "closed",
    "open",
    "arrival",
  ];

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
