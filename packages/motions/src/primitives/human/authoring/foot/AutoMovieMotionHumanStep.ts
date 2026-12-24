import type {
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartAnswerForce,
  IAutoMovieMotionHumanPartBoard,
  IAutoMovieMotionHumanPartFootwork,
  IAutoMovieMotionHumanPartGlide,
  IAutoMovieMotionHumanPartStepClimb,
  IAutoMovieMotionHumanPartStepLocomote,
  IAutoMovieMotionHumanPartStepLunge,
  IAutoMovieMotionHumanPartStepOver,
  IAutoMovieMotionHumanPartStepShuffle,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { floorPlace } from "../../../../internal/play/floorPlace";
import { AutoMovieMotionHumanBase } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../timing/AutoMovieMotionHumanPhases";

/**
 * Declares movement of the body's support in whole steps.
 *
 * Choose by what the steps must reach:
 *
 * - `toward`, `prepareWalk` and `approach` arrive at a place.
 * - `locomote` keeps a mode of travel, a medium or a partner's steps.
 * - `shuffle` and `lunge` keep a stance; `cross` leaves it.
 * - `over`, `climb` and `board` pass an obstacle, a flight or a moving support.
 * - `capture` and `slip` follow from a push or an incline.
 *
 * A `measure*` function times a phase from an operation. A `prepare*` function
 * pairs an operation with the clock it fills.
 */
export namespace AutoMovieMotionHumanStep {
  /**
   * Step over a low obstacle, the lead foot first.
   *
   * @param props The obstacle, the four instants of the swings, the lead foot and
   *   any surface landed on.
   * @returns The stride, which ends standing beyond the obstacle.
   * @todo Waits, for `onto`, for a footfall on any placed surface. Then this
   *   declaration plays as it stands; today the compiler refuses such a landing.
   */
  export function over<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.IOver<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStepOver<Instant> {
    return { type: "stepOver", props };
  }

  /**
   * Time a phase from a stride over an obstacle.
   *
   * @param operation The stride bound on the same clock.
   * @param span The events the phase runs between: `leadToeOff`, `leadContact`,
   *   `trailToeOff` and `trailContact`; the whole stride when absent.
   * @returns The phase's length.
   */
  export function measureOver(
    operation: IAutoMovieMotionHumanPartStepOver,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
  }

  /** One foot stepped across the other's line. */
  export interface ICross<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanStep.ICross<Instant>, "phases"> {
    /**
     * Foot lengths the stepping foot lands behind the other: at 1 its toe is at
     * the other's heel, as a curtsy begins, at 0 both stand side by side, and a
     * negative number crosses in front.
     */
    behind: number;
  }

  /**
   * Step one foot across the other, behind it as a curtsy begins or in front of it.
   *
   * A level walk clears the floor by about 0.015 m (Killeen et al. 2017). The
   * weight goes onto the other foot before the step and stays there, so give it
   * about a second before `leave`.
   *
   * @param props The stepping foot, how far it passes the other's line, lands
   *   behind it and rises, and the instants.
   * @returns The crossed stance, with the weight on the foot that stayed.
   */
  export function cross<Instant extends string>(
    props: ICross<Instant>,
  ): IAutoMovieMotionHumanPartFootwork<Instant> {
    return AutoMovieMotionHumanBase.footwork({
      start: props.start,
      end: props.time,
      lift: props.lift,
      weight: [props.leave, props.time].map((time) => ({
        time,
        side: props.side === "left" ? "right" : "left",
        share: 1,
      })),
      steps: [
        {
          side: props.side,
          leave: props.leave,
          time: props.time,
          point: "sole",
          kept: true,
          target: {
            type: "proportional",
            of: {
              type: "site",
              site: props.side === "left" ? "soleRight" : "soleLeft",
            },
            axes: "heading",
            x: { metres: props.side === "left" ? -props.by : props.by },
            z: { shares: { footLength: -props.behind } },
          },
        },
      ],
    });
  }

  /**
   * Walk with a partner, keeping their steps and the entered offset to them.
   *
   * @param props The partner and the window.
   * @returns The walk, which stands while the partner stands.
   * @todo Waits for footfalls that are timed by those of another body. Then this
   *   declaration plays as it stands; today the compiler refuses it.
   */
  export function follow<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.IFollowPartner<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStepLocomote<Instant> {
    return locomote({
      mode: "walk",
      start: props.start,
      end: props.end,
      entrain: { partner: props.partner, anchor: props.anchor },
    });
  }

  /**
   * Lunge onto a leading foot and step back if asked.
   *
   * @param props The foot, its travel in metres and the instants.
   * @returns The lunge.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states two footfalls and a sink; today the compiler has a
   *   law for this act alone.
   */
  export function lunge<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.ILunge<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStepLunge<Instant> {
    return { type: "stepLunge", props };
  }

  /** A walk to a place, by which way and how. */
  export interface IWalk
    extends
      Omit<IAutoMovieMotionHumanWalkParams, "to" | "via">,
      Pick<IAutoMovieMotionHumanBase.IRoute, "gait" | "within"> {
    /** Where the walk stops: world metres, or a frame such as the site of a mark. */
    to: floorPlace.Place;

    /** Places passed in order before `to`; the straight way when absent. */
    via?: readonly floorPlace.Place[];
  }

  /**
   * Walk to a place on the floor.
   *
   * @param props The destination, the places passed, the pace, the facing and the
   *   manner.
   * @returns The travel on a clock as long as it takes.
   * @todo Waits, for a `face` across the way, for turning steps whose feet keep
   *   clear of each other. Then this declaration plays as it stands; today one
   *   foot grazes the other as the body turns. It waits as well for a route that
   *   reads `limp`, `width`, `unevenness`, `avoid`, `manner` and `on`, which the
   *   compiler refuses.
   */
  export function prepareWalk(props: IWalk): IAutoMovieMotionHumanTimedOperation<
    "travel",
    IAutoMovieMotionHumanPartTravel<"start" | "end">
  > {
    const { to, via, face, limp, width, unevenness, gait, ...route } = props;
    return declareTimedTravel(
      AutoMovieMotionHumanBase.travel({
        ...route,
        target: floorPlace(to),
        arrivalFacing: face === undefined ? "path" : { type: "yaw", yaw: face },
        ...(via === undefined ? {} : { via: via.map(floorPlace) }),
        gait: {
          ...gait,
          ...(limp === undefined ? {} : { limp }),
          ...(width === undefined ? {} : { width }),
          ...(unevenness === undefined ? {} : { unevenness }),
        },
        start: "start",
        end: "end",
      }),
    );
  }

  /**
   * Walk up to a person, a prop or a point and stop short of it, facing it.
   *
   * Compose a tracked person before the performer who follows them. Matching
   * their speed follows Rio, Rhea and Warren (2014).
   *
   * @param props The target, the gap, the side, the pace, the manner, the people
   *   to walk round and whether a moving target is followed.
   * @returns The travel on a clock as long as it takes.
   * @todo Waits for a route that goes round bodies, that ends beside one which moves
   *   and that reads a manner. Then this declaration plays as it stands; today the
   *   compiler refuses `avoid`, `manner`, `effort` and a tracked target that moves,
   *   and goes straight through a person whose far side it is sent to.
   */
  export function approach(
    props: IAutoMovieMotionHumanApproach.IParams,
  ): IAutoMovieMotionHumanTimedOperation<
    "travel",
    IAutoMovieMotionHumanPartTravel<"start" | "end">
  > {
    return declareTimedTravel(
      AutoMovieMotionHumanBase.travel({
        target: props.target,
        gap: { distance: props.at, from: props.from },
        track: props.track,
        avoid: props.avoid === undefined ? undefined : { subjects: props.avoid },
        pace: props.pace,
        manner:
          props.effort === undefined
            ? props.manner
            : { ...props.manner, effort: props.effort },
        start: "start",
        end: "end",
      }),
    );
  }

  /**
   * Walk to a root frame between two instants and stand there, facing its way.
   *
   * @param props The frame and the window.
   * @returns The travel.
   */
  export function toward<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.IToward<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTravel<Instant> {
    return AutoMovieMotionHumanBase.travel(props);
  }

  /**
   * Catch a push, stepping when the feet's base cannot absorb it.
   *
   * @param props The impulse in newton-seconds, the instant it acts and the
   *   instant the body stands again.
   * @returns The answer to the push.
   */
  export function capture<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.ICapture<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartAnswerForce<Instant> {
    return {
      type: "answerForce",
      props: {
        start: props.time,
        end: props.end,
        outcome: "resist",
        impulse: props.impulse,
      },
    };
  }

  /**
   * Step in a fighting stance without crossing the feet.
   *
   * Forward, the lead foot moves first; back, the rear; sideways, the near one
   * (IBA coaching manual pp. 36 to 39).
   *
   * @param props The travel, the first foot's window, how the other follows, and
   *   any turn, change of lead or repetition.
   * @returns The footwork, which publishes `step1`, `step2` and on.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states the footfalls of both feet; today the compiler has
   *   a law for this act alone, which refuses a turn, a pivot and a change of lead.
   */
  export function shuffle<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.IShuffle<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStepShuffle<Instant> {
    return { type: "stepShuffle", props };
  }

  /**
   * Climb a flight of stairs up or down from the act's start.
   *
   * @param props The flight, the pattern, the lead foot, the prop, the rail and
   *   the arrival.
   * @returns The climb, which ends with both feet on the last tread.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states one footfall on each tread; today the compiler has
   *   a law for this act alone, which turns an unloaded foot too far down, lets the
   *   shins jump and refuses a flight that is a prop, with its rail.
   */
  export function climb<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.IClimb<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStepClimb<Instant> {
    return { type: "stepClimb", props };
  }

  /**
   * Time a phase from a climb.
   *
   * @param operation The climb bound on the same clock.
   * @param span The events the phase runs between; the whole climb with its
   *   settling when absent. `arrived` is the last landing.
   * @returns The phase's length.
   */
  export function climbing(
    operation: IAutoMovieMotionHumanPartStepClimb,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
  }

  /**
   * Travel in a mode over a path, in place or through a medium.
   *
   * @param props The mode, the path, the pace, the facing, the terrain, the medium
   *   and the window.
   * @returns The locomotion.
   * @todo Waits for gaits that are stated by their contacts, and for a route in
   *   place, at a speed, on a terrain or beside a partner. Then this declaration
   *   plays as it stands; today the compiler takes `walk`, `run` and `backpedal` on
   *   level ground, in water or in sand and refuses the rest.
   */
  export function locomote<Instant extends string>(
    props: IAutoMovieMotionHumanPartStepLocomote.IProps<Instant>,
  ): IAutoMovieMotionHumanPartStepLocomote<Instant> {
    return { type: "stepLocomote", props };
  }

  /**
   * Travel in a mode for as long as it takes.
   *
   * @param props The locomotion without its window.
   * @returns The locomotion on its own clock.
   * @todo Waits, for `straight`, for a route that is stated by a distance and an
   *   azimuth from the entry. Then this declaration plays as it stands; today the
   *   compiler refuses it.
   */
  export function prepareLocomote(
    props: Omit<IAutoMovieMotionHumanPartStepLocomote.IProps<"start" | "end">, "start" | "end">,
  ): IAutoMovieMotionHumanTimedOperation<
    "travel",
    IAutoMovieMotionHumanPartStepLocomote<"start" | "end">
  > {
    const operation: IAutoMovieMotionHumanPartStepLocomote<"start" | "end"> =
      locomote({ ...props, start: "start", end: "end" });
    return {
      clock: {
        phases: [
          {
            name: "travel",
            length: measureLocomote(operation),
            fixed: true,
            event: false,
          },
        ],
      },
      operation,
    };
  }

  /**
   * Time a phase from a locomotion.
   *
   * @param operation The locomotion bound on the same clock.
   * @param span The events the phase runs between; the whole locomotion when
   *   absent.
   * @returns The phase's length.
   */
  export function measureLocomote(
    operation: IAutoMovieMotionHumanPartStepLocomote,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
  }

  /**
   * Slide down an incline on both soles.
   *
   * @param props The plane, the friction coefficient and the window.
   * @returns The slide.
   * @todo Waits for a body that slides on its contacts under gravity and
   *   friction. Then this declaration plays as it stands; today the compiler
   *   refuses it.
   */
  export function slip<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.ISlip<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartGlide<Instant> {
    return AutoMovieMotionHumanBase.slide({ part: "soles", ...props });
  }

  /**
   * Step onto a moving support, off one, or between two.
   *
   * @param props The landings, the first foot, the instants and any grips.
   * @returns The step, which publishes `lead` and `boarded`.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states one footfall in the frame of each support; today
   *   the compiler plays no boarding.
   */
  export function board<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanStep.IBoard<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartBoard<Instant> {
    return { type: "board", props };
  }

  function declareTimedTravel(
    operation: IAutoMovieMotionHumanPartTravel<"start" | "end">,
  ): IAutoMovieMotionHumanTimedOperation<"travel", IAutoMovieMotionHumanPartTravel<"start" | "end">> {
    return {
      clock: {
        phases: [
          {
            name: "travel",
            length: { type: "operation", operation },
            fixed: true,
            event: false,
          },
        ],
      },
      operation,
    };
  }
}
