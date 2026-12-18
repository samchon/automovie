import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartBrace,
  IAutoMovieMotionHumanPartClimb,
  IAutoMovieMotionHumanPartCoast,
  IAutoMovieMotionHumanPartCrawl,
  IAutoMovieMotionHumanPartCrawlDown,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPartEnteredStanding,
  IAutoMovieMotionHumanPartFly,
  IAutoMovieMotionHumanPartFootwork,
  IAutoMovieMotionHumanPartGlide,
  IAutoMovieMotionHumanPartHang,
  IAutoMovieMotionHumanPartKneel,
  IAutoMovieMotionHumanPartLie,
  IAutoMovieMotionHumanPartLieDown,
  IAutoMovieMotionHumanPartLieOn,
  IAutoMovieMotionHumanPartLower,
  IAutoMovieMotionHumanPartNestle,
  IAutoMovieMotionHumanPartRide,
  IAutoMovieMotionHumanPartScoot,
  IAutoMovieMotionHumanPartSettle,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPartStanceSupport,
  IAutoMovieMotionHumanPartStand,
  IAutoMovieMotionHumanPartStandUp,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPartSwim,
  IAutoMovieMotionHumanPartSwing,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanPartTumble,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanTravelCar,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

import { prepareEnteredBase } from "../../../../internal/entry-support/prepareEnteredBase";
import { AutoMovieMotionWalkCompiler } from "../../../compiler/AutoMovieMotionWalkCompiler";
import { baseTravel } from "../../../../internal/base/baseTravel";

import { declareCarEntry } from "../../../../internal/base/declareCarEntry";
import { declareFloorRise } from "../../../../internal/base/declareFloorRise";
import { declareKneeling } from "../../../../internal/base/declareKneeling";
import { declareSitting } from "../../../../internal/base/declareSitting";
import type { KneelingInstant } from "../../../../internal/base/KneelingInstant";
import { prepareKneelingClock } from "../../../../internal/base/prepareKneelingClock";
import { seatTarget } from "../../../../internal/base/seatTarget";
import { STOOD_POSTURE } from "../../../../internal/base/STOOD_POSTURE";
import { HUMAN_ROLL_TUCK } from "../../../../internal/floor-support/travel/HUMAN_ROLL_TUCK";
import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";

/**
 * Declares what carries the body.
 *
 * Every composition names one of these operations as its `base`, and its parts
 * are laid over it. The instants are those of the clock it is bound on.
 *
 * Choose the base by what bears the body:
 *
 * - `entered` keeps whatever bore it at the entry. `enteredStanding`, `seat`,
 *   `kneel` and `lie` also require that entry.
 * - `stand` lets a standing body settle and sway.
 * - `ride` and `glide` follow something that moves.
 * - `hang`, `climb`, `swing` and `support` bear it on hands, feet or any region.
 * - `travel`, `footwork`, `crawl` and `tumble` move it over the ground.
 * - `sitDown`, `kneelDown`, `lieDown`, `getUp` and their like take it from one
 *   base to another.
 *
 * A `measure*` function times a phase from an operation, so a clock never
 * guesses how long the body needs. A `prepare*` function pairs an operation
 * with the clock it fills.
 */
export namespace AutoMovieMotionHumanBase {
  /**
   * Keep the entered posture and supports.
   *
   * A hand that holds a prop at the entry stays with the prop's custody.
   *
   * @param props The arm whose bearings another part takes over, if any.
   * @returns The held entry.
   */
  export function entered(
    props?: IAutoMovieMotionHumanBase.IEntry,
  ): IAutoMovieMotionHumanPartEntered;
  export function entered(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IEntered,
  ): ReturnType<typeof prepareEnteredBase>;
  export function entered(
    ...args: [props?: IAutoMovieMotionHumanBase.IEntry] | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase.IEntered]
  ): IAutoMovieMotionHumanPartEntered | ReturnType<typeof prepareEnteredBase> {
    if (args.length === 2) return prepareEnteredBase(args[0], args[1]);
    const props = args[0] ?? {};
    return { type: "entered", props };
  }

  /**
   * Keep the entered posture of a body that stands or may land standing.
   *
   * @param props The arm whose bearings another part takes over, if any.
   * @returns The held standing entry.
   */
  export function enteredStanding(
    props: IAutoMovieMotionHumanBase.IEntry = {},
  ): IAutoMovieMotionHumanPartEnteredStanding {
    return { type: "enteredStanding", props };
  }

  /**
   * Stay seated on a seat and planted feet that rest throughout the action.
   *
   * @returns The held seat, refused when a support is absent or moves.
   */
  export function requireStationarySeatAndFeet(): IAutoMovieMotionHumanPartEntered {
    return entered({ require: { base: "seated", stationary: true } });
  }

  /**
   * Stay seated as entered. Follow a moving seat with {@link ride}.
   *
   * @returns The held seat.
   */
  export function seat(): IAutoMovieMotionHumanPartEntered {
    return entered({ require: { base: "seated" } });
  }

  /**
   * Stay kneeling as entered.
   *
   * @returns The held kneeling posture.
   */
  export function kneel(): IAutoMovieMotionHumanPartKneel {
    return { type: "kneel", props: {} };
  }

  /**
   * Stay lying as entered, on whichever side.
   *
   * @returns The held lying posture.
   */
  export function lie(): IAutoMovieMotionHumanPartLie {
    return { type: "lie" };
  }

  /**
   * Stand quietly over the entered feet, settling upright and swaying.
   *
   * @param props The sway's RMS in metres, the side that signs it and the prop
   *   stood on.
   * @returns The stance.
   */
  export function stand<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IStand<Instant>, "phases"> = {},
  ): IAutoMovieMotionHumanPartStand<Instant> {
    return { type: "stand", props };
  }

  /**
   * Sit down from standing onto a seat.
   *
   * @param props The seat, the instants, the back and the legs.
   * @returns The supports and postures, which end seated.
   */
  export function sitDown<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ISitDown<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    return declareSitting(props);
  }

  /**
   * Sit down on a seated partner's lap.
   *
   * @param props The partner and the instants on the shared clock.
   * @returns The sitting down, which ends seated on the partner's thighs.
   */
  export function lap<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ILap<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    return sitDown({
      times: props.times,
      seat: { type: "place", name: "lap", entity: props.partner },
    });
  }

  /**
   * Sit down, then stay seated.
   *
   * The descent takes 2 seconds onto a seat at knee height (Janssen, Bussmann and
   * Stam 2002, Phys Ther 82:866). The trunk is deepest at 45 % of it and the seat
   * bears at 75 % (provisional). A crossed leg lands 0.6 seconds later
   * (provisional).
   *
   * @param props The seat, the back, the legs, the manner and the hold, 1 second
   *   when absent, which includes the crossing.
   * @returns The sitting down on a clock that reaches `seatContact` and `seated`.
   */
  export function prepareSeating(
    props: Omit<IAutoMovieMotionHumanSit.IParams, "balance">,
  ): IAutoMovieMotionHumanTimedOperation<
    "descent" | "forward" | "seatContact" | "seated" | "crossed",
    IAutoMovieMotionHumanPartSupport<
      "forward" | "seatContact" | "seated" | "crossed"
    >
  > {
    const hold: number = props.hold ?? 1;
    const crosses: boolean = props.legs === "crossed";
    return {
      clock: {
        phases: [
          { name: "descent", length: 0.9, event: false },
          { name: "forward", length: 0.6, event: false },
          { name: "seatContact", length: 0.5 },
          ...(crosses
            ? [
                {
                  name: "seated" as const,
                  length: {
                    type: "split",
                    of: hold,
                    lead: 0.6,
                    take: "lead",
                  } as const,
                  fixed: true,
                },
                {
                  name: "crossed" as const,
                  length: {
                    type: "split",
                    of: hold,
                    lead: 0.6,
                    take: "rest",
                  } as const,
                  still: true,
                },
              ]
            : [{ name: "seated" as const, length: hold, still: true }]),
        ],
        manner: props.manner,
      },
      operation: sitDown({
        times: {
          forward: "forward",
          contact: "seatContact",
          seated: "seated",
          crossed: crosses ? "crossed" : undefined,
        },
        seat: props.seat,
        back: props.back,
        legs: props.legs,
      }),
    };
  }

  /**
   * Get from standing beside a car's open door onto its seat, leg first.
   *
   * Most drivers lead with the leg nearer the car (26 of 30, Chateauroux and
   * Wang 2010). The pelvis reaches the seat 1.8 seconds after the leg lifts, within
   * the 1.2 to 1.9 of Komaris et al. (2020, International Biomechanics 7:9). The
   * other spans are provisional.
   *
   * Keep the head clear of the opening's top with a `keepClear` part between
   * `leadIn` and `swung`.
   *
   * @param props The seat and the hold, 1 second when absent.
   * @returns The entry on a clock that reaches `leadIn`, `seated` and `swung`.
   */
  export function carEntry(
    props: Pick<IAutoMovieMotionHumanTravelCar.IParams, "seat" | "hold">,
  ): IAutoMovieMotionHumanTimedOperation<
    "settling" | "leadIn" | "seated" | "swung",
    IAutoMovieMotionHumanPartSided<"leadIn" | "seated" | "swung">
  > {
    return {
      clock: {
        phases: [
          { name: "settling", length: 0.25, event: false },
          { name: "leadIn", length: 1.8 },
          { name: "seated", length: 1 },
          { name: "swung", length: props.hold ?? 1, still: true },
        ],
      },
      operation: {
        type: "sided",
        by: {
          type: "toward",
          target: seatTarget(
            props.seat,
            props.seat.point,
            props.seat.at && {
              position: props.seat.at,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          ) ?? { type: "root", entity: props.seat.carrier },
        },
        left: declareCarEntry(props.seat, "left"),
        right: declareCarEntry(props.seat, "right"),
      },
    };
  }

  /**
   * Stand up from a fixed seat over the feet, keeping the heading.
   *
   * @param props The instants and what the hands push on.
   * @returns The rise, which ends standing.
   */
  export function standUp<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IStandUp<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStandUp<Instant> {
    return { type: "standUp", props };
  }

  /**
   * Time a phase from a rise.
   *
   * @param operation The rise bound on the same clock.
   * @param span The events the phase runs between; the whole rise when absent.
   * @returns The phase's length.
   */
  export function measureRise(
    operation: IAutoMovieMotionHumanPartStandUp,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, ...span };
  }

  /**
   * Lower onto one or both knees, and rise back if asked.
   *
   * @param props The knees, the instants, the first knee and its place, the hands
   *   and any rise back on the same clock.
   * @returns The supports and postures, which end kneeling or standing.
   */
  export function kneelDown<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IKneelDown<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    return declareKneeling(props);
  }

  /**
   * Kneel down with the hands on the thighs, hold, and rise unless told not to.
   *
   * @param props The kneeling posture, the first knee and its place, the manner,
   *   the rise and the hold, 1.5 seconds when absent.
   * @returns The kneel on a clock that reaches `kneeContact`, `settled` and, with
   *   the rise, `kneeOff`.
   */
  export function prepareKneelTransition(
    props: Omit<IAutoMovieMotionHumanKneel.IParams, "balance">,
  ): IAutoMovieMotionHumanTimedOperation<
    KneelingInstant,
    IAutoMovieMotionHumanPartSupport<KneelingInstant | "start" | "end">
  > {
    const one: boolean = (props.kind ?? "one") === "one";
    return {
      clock: prepareKneelingClock(props),
      operation: kneelDown({
        knees: props.kind ?? "one",
        lead: props.knee,
        hands: "thigh",
        on: props.at,
        times: {
          start: "start",
          stepped: "lowering",
          contact: "kneeContact",
          second: one ? undefined : "secondKnee",
          settled: "settled",
          back:
            props.rise === false
              ? undefined
              : {
                  second: one ? undefined : "kneeOff",
                  start: one ? "kneeOff" : "frontUp",
                  step: "stepForward",
                  end: "end",
                },
        },
      }),
    };
  }

  /**
   * Shift along a fixed seat over planted feet.
   *
   * @param props The instants, the distance in metres and the side it runs
   *   toward.
   * @returns The shift, which stays seated.
   */
  export function scoot<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IScoot<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartScoot<Instant> {
    return { type: "scoot", props };
  }

  /**
   * Time a phase from a shift along a seat.
   *
   * @param operation The shift bound on the same clock.
   * @param span The events the phase runs between; the whole shift when absent.
   * @returns The phase's length.
   */
  export function measureScoot(
    operation: IAutoMovieMotionHumanPartScoot,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, ...span };
  }

  /**
   * Set a wide, lowered stance against a force, palms raised or on two pads.
   *
   * @param props The set instant, what the brace meets and any pads.
   * @param anticipation Where the force comes from and an optional balance
   *   correction.
   * @returns The braced stance.
   */
  export function brace<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IBrace<Instant>, "phases">,
    anticipation: Pick<
      IAutoMovieMotionHumanBrace.IParams,
      "target" | "balance"
    > = {},
  ): IAutoMovieMotionHumanPartBrace<Instant> {
    return { type: "brace", props, anticipation };
  }

  /**
   * Lower from standing so a palm reaches a low point, then stand upright.
   *
   * A named free hand braces on its own thigh (Kingma, Faber and van Dieen
   * 2016).
   *
   * @param props The instants, goal, hand, strategy and thigh brace.
   * @returns The lowering and return.
   */
  export function lower<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ILower<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartLower<Instant> {
    return { type: "lower", props };
  }

  /**
   * Dip the hips over the planted feet and come back up.
   *
   * @param props The instants and the depth in metres.
   * @returns Footwork without a step, sunk to the depth.
   */
  export function dip<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IDip<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFootwork<Instant> {
    return {
      type: "footwork",
      props: {
        start: props.times.start,
        end: props.times.end,
        steps: [],
        sink: [{ time: props.times.deepest, depth: props.depth }],
      },
    };
  }

  /**
   * Step the feet onto declared footfalls.
   *
   * @param props The window, the footfalls in order, the hips' depths and weight
   *   shifts, the swing clearance and the prop stood on.
   * @returns The footwork, which ends standing.
   */
  export function footwork<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IFootwork<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFootwork<Instant> {
    return { type: "footwork", props };
  }

  /**
   * Carry the body through the air along a route, as on a wire.
   *
   * @param props The route in world metres, the window and the landing.
   * @returns The flight.
   */
  export function fly<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IFly<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartFly<Instant> {
    return { type: "fly", props };
  }

  /**
   * Slide a lying body to a partner's region and follow it from contact.
   *
   * @param props The partner, regions, gap and window.
   * @returns The slide and attachment.
   */
  export function nestle<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.INestle<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartNestle<Instant> {
    return { type: "nestle", props };
  }

  /**
   * Settle from the entry posture into a posture expressed in a live frame.
   *
   * @param props The target posture, live frame, via points and window.
   * @returns The settle base.
   */
  export function settle<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ISettle<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSettle<Instant> {
    return { type: "settle", props };
  }

  /**
   * Follow a moving site, leaning against its starts, stops and turns.
   *
   * @param props The site, how the body rests on it, the lean and attitude
   *   shares, the stride average and each foot's own site.
   * @returns The carried body.
   */
  export function ride<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IRide<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartRide<Instant> {
    return { type: "ride", props };
  }

  /**
   * Hang the body on hand and foot holds and move it from stance to stance.
   *
   * @param props The stances with their holds and instants, and whether the
   *   holds share one rigid frame.
   * @returns The hang.
   */
  export function hang<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IHang<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartHang<Instant> {
    return { type: "hang", props };
  }

  /**
   * Cross a level rope or bar hand over hand.
   *
   * @param route The rope, the signed travel in metres, the hang and the manner.
   * @returns The crossing on a clock as long as it takes.
   */
  export function prepareRopeTraverse(
    route:
      | IAutoMovieMotionHumanRopeTraverseRope
      | IAutoMovieMotionHumanBase.IHookedTraverseContinuation,
  ): IAutoMovieMotionHumanTimedOperation<
    "traversing",
    IAutoMovieMotionHumanPartClimb<"start" | "end">
  >;
  export function prepareRopeTraverse(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanRopeTraverseRope | IAutoMovieMotionHumanBase.IHookedTraverseContinuation,
  ): AutoMovieMotionWalkCompiler.ITraverseResult;
  export function prepareRopeTraverse(
    ...args: [IAutoMovieMotionHumanRopeTraverseRope | IAutoMovieMotionHumanBase.IHookedTraverseContinuation] | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanRopeTraverseRope | IAutoMovieMotionHumanBase.IHookedTraverseContinuation]
  ): IAutoMovieMotionHumanTimedOperation<
    "traversing",
    IAutoMovieMotionHumanPartClimb<"start" | "end">
  > | AutoMovieMotionWalkCompiler.ITraverseResult {
    if (args.length === 2)
      return AutoMovieMotionWalkCompiler.compile({ type: "traverse", props: args[1] })(args[0]);
    const route = args[0];
    const { manner, along, style }: typeof route = route;
    const operation: IAutoMovieMotionHumanPartClimb<"start" | "end"> = climb({
      route: {
        type: "line",
        line: { type: "site", entity: route.rope, site: route.line },
        along,
        style,
      },
      start: "start",
      end: "end",
    });
    return {
      clock: {
        phases: [
          {
            name: "traversing",
            length: { type: "operation", operation },
            event: false,
          },
        ],
        manner,
      },
      operation,
    };
  }

  /**
   * Walk or run a route between two instants, standing before and after it.
   *
   * @param props The arrival frame, the frames passed, the pace, gait and facing,
   *   the window and any frame stood on in between.
   * @returns The travel, which ends standing.
   */
  export function travel<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTravel<Instant>;
  export function travel<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ITravel<Instant>,
  ): ReturnType<typeof baseTravel<Instant>>;
  export function travel<Instant extends string>(
    ...args: [Omit<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases">] | [IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase.ITravel<Instant>]
  ): IAutoMovieMotionHumanPartTravel<Instant> | ReturnType<typeof baseTravel<Instant>> {
    if (args.length === 2) return baseTravel(args[0], args[1]);
    const props = args[0];
    return { type: "travel", props };
  }

  /**
   * Time a phase from a route.
   *
   * @param operation The travel bound on the same clock.
   * @param span The events the phase runs between; the whole route when absent.
   * @returns The phase's length.
   */
  export function route(
    operation: IAutoMovieMotionHumanPartTravel,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, ...span };
  }

  /**
   * Go down to the floor through floor postures and stay in the last.
   *
   * To lie on the back, sit and roll back; to lie face down, kneel, go onto the
   * hands and knees and lower forward (VanSant 1988, Phys Ther 68:185, reversed).
   *
   * @param props The opening instant and the postures with their instants.
   * @returns The descent, which ends lying or seated.
   */
  export function lieDown<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ILieDown<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartLieDown<Instant> {
    return { type: "lieDown", props };
  }

  /**
   * Lie down on a bed, sofa or bench from its edge, or sit up on that edge.
   *
   * @param props The prop, its surface and edge, the lying position, the
   *   direction and the instants.
   * @returns The transition, which ends lying or seated.
   */
  export function lieOn<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ILieOn<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartLieOn<Instant> {
    return { type: "lieOn", props };
  }

  /**
   * Roll over the back on the floor and return to standing.
   *
   * @param props The instants and the direction.
   * @returns The roll, which ends standing.
   */
  export function roll<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IRoll<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTumble<Instant> {
    return tumble({
      axis: "transverse",
      turns: props.direction === "backward" ? -1 : 1,
      leave: props.start,
      start: props.tucked,
      end: props.rolled,
      risen: props.risen,
      posture: { ...STOOD_POSTURE, joints: HUMAN_ROLL_TUCK },
    });
  }

  /**
   * Roll a lying body sideways by half turns or to a floor point.
   *
   * @param props The side, the count or the point, the final position and the
   *   manner.
   * @returns The roll on a clock as long as it takes.
   */
  export function prepareLogRoll(
    props: IAutoMovieMotionHumanLogRoll,
  ): IAutoMovieMotionHumanTimedOperation<
    "rolling",
    IAutoMovieMotionHumanPartTumble<"start" | "end">
  > {
    const operation: IAutoMovieMotionHumanPartTumble<"start" | "end"> = tumble({
      axis: "long",
      turns:
        props.type === "to"
          ? { to: props.to, ends: props.end }
          : AutoMovieMotionCompiler.measure({ kind: "turns", toward: props.toward, halfTurns: props.halfTurns }),
      start: "start",
      end: "end",
    });
    return {
      clock: {
        phases: [{ name: "rolling", length: { type: "operation", operation } }],
        manner: props.manner,
      },
      operation,
    };
  }

  /**
   * Crawl on the hands with the knees or feet, chest down or chest up.
   *
   * @param props Which way the chest faces, what bears the body, how far it
   *   travels and the window.
   * @returns The crawl.
   */
  export function crawl<Instant extends string>(
    props: IAutoMovieMotionHumanPartCrawl<Instant>["props"],
  ): IAutoMovieMotionHumanPartCrawl<Instant> {
    return { type: "crawl", props };
  }

  /**
   * Settle onto the hands and feet, then crawl chest up to a place.
   *
   * @param props The displacement in the entry frame, the leading end, the
   *   backbend and the height.
   * @returns The crawl on a clock that reaches `settled`.
   */
  export function prepareCrabWalk(
    props: IAutoMovieMotionHumanCrabWalk.IParams,
  ): IAutoMovieMotionHumanTimedOperation<
    "settling" | "settled",
    IAutoMovieMotionHumanPartCrawl<"start" | "settled" | "end">
  > {
    const operation: IAutoMovieMotionHumanPartCrawl<"start" | "settled" | "end"> =
      crawl({
        ...props,
        chest: "up",
        start: "start",
        settled: "settled",
        end: "end",
      });
    return {
      clock: {
        phases: [
          {
            name: "settling",
            length: { type: "operation", operation, end: "settled" },
            event: false,
          },
          {
            name: "settled",
            length: { type: "operation", operation, start: "settled" },
          },
        ],
      },
      operation,
    };
  }

  /**
   * Rise from the floor to standing.
   *
   * Adults rise symmetrically through a squat or turn over through a half kneel
   * (VanSant 1988, Phys Ther 68:185).
   *
   * @param props The stances with their instants, and the foot that steps ahead.
   * @returns The supports and postures, which end standing.
   */
  export function getUp<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IGetUp<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    return declareFloorRise(props);
  }

  /**
   * Bear the body on any of its parts, each over its own window.
   *
   * Use it to lean, vault, hold a plank or exercise. Give `stances` to place
   * ordered supports with their own move times, or `contacts` and `keys` to
   * place them on the clock.
   *
   * @param props The supports, the postures passed through and the balance.
   * @returns The supported body.
   */
  export function support(
    props: IAutoMovieMotionHumanBase.ISupportStances,
  ): IAutoMovieMotionHumanPartStanceSupport;
  export function support<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSupport<Instant>;
  export function support<Instant extends string>(
    props:
      | IAutoMovieMotionHumanBase.ISupportStances
      | Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStanceSupport | IAutoMovieMotionHumanPartSupport<Instant> {
    return "stances" in props
      ? { type: "stanceSupport", props }
      : { type: "support", props };
  }

  /**
   * Go down from standing onto the hands and knees, or on to the front.
   *
   * @param props The instants and the posture reached.
   * @returns The descent.
   */
  export function crawlDown<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ICrawlDown<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCrawlDown<Instant> {
    return { type: "crawlDown", props };
  }

  /**
   * Turn the body over the ground about its length, its side axis or a support.
   *
   * @param props The axis, the signed turns or the place rolled to, the window,
   *   the shape held, the pivot and the slope.
   * @returns The turn.
   */
  export function tumble<Instant extends string>(
    props: IAutoMovieMotionHumanPartTumble<Instant>["props"],
  ): IAutoMovieMotionHumanPartTumble<Instant> {
    return { type: "tumble", props };
  }

  /**
   * Slide on a body part until friction stops the body.
   *
   * @param props The part, the window, the velocity and the friction coefficient.
   * @returns The slide and the rest after it.
   */
  export function slide<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ISlide<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartGlide<Instant> {
    return glide({ on: { type: "body", ...props } });
  }

  /**
   * Glide on a moving deck, on worn runners or on an edge.
   *
   * @param props What the feet stand on with its path, strokes and stop, and the
   *   knees' flexion in degrees.
   * @returns The glide.
   */
  export function glide<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IGlide<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartGlide<Instant> {
    return { type: "glide", props };
  }

  /**
   * Drift weightlessly between an optional push-off and an optional catch.
   *
   * @param props The push-off, catch and spin.
   * @returns The weightless drift.
   */
  export function coast<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ICoast<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCoast<Instant> {
    return { type: "coast", props };
  }

  /**
   * Swing the body about fixed grips under gravity.
   *
   * @param props The grips, the amplitude in degrees, the window, the draw, the
   *   shapes and the release.
   * @returns The swing, which publishes `bottom1`, `bottom2` and on.
   */
  export function swing<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ISwing<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSwing<Instant> {
    return { type: "swing", props };
  }

  /**
   * Time a phase from a swing.
   *
   * Gravity and the body's mass fix the seconds, so mark the phase `fixed`.
   *
   * @param operation The swing bound on the same clock.
   * @param span The events the phase runs between; half a period, from `bottom1`
   *   to `bottom2`, when absent.
   * @returns The phase's length.
   */
  export function measureSwing(
    operation: IAutoMovieMotionHumanPartSwing,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {
      start: "bottom1",
      end: "bottom2",
    },
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, ...span };
  }

  /**
   * Swing once there and back about fixed grips.
   *
   * @param props The grips and the amplitude in degrees.
   * @returns The swing on a clock of its two half periods.
   */
  export function prepareSwing(
    props: IAutoMovieMotionHumanBase.IMeasureSwing,
  ): IAutoMovieMotionHumanTimedOperation<
    "there" | "back",
    IAutoMovieMotionHumanPartSwing<"start" | "end">
  > {
    const operation: IAutoMovieMotionHumanPartSwing<"start" | "end"> = swing({
      ...props,
      start: "start",
      end: "end",
    });
    return {
      clock: {
        phases: [
          {
            name: "there",
            length: measureSwing(operation),
            fixed: true,
            event: false,
          },
          { name: "back", length: measureSwing(operation), fixed: true },
        ],
      },
      operation,
    };
  }

  /**
   * Climb a ladder, branches, overhead holds or a vertical rope.
   *
   * @param props The route, the hands that climb and the window.
   * @returns The climb, which publishes `move1`, `move2` and on.
   */
  export function climb<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.IClimb<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartClimb<Instant> {
    return { type: "climb", props };
  }

  /**
   * Time a phase from a climb.
   *
   * @param operation The climb bound on the same clock.
   * @param span The events the phase runs between; the whole climb when absent.
   * @returns The phase's length.
   */
  export function measureClimb(
    operation: IAutoMovieMotionHumanPartClimb,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, ...span };
  }

  /**
   * Declare a rigid vertical anchor's constant-velocity horizontal movement.
   *
   * Pass the returned movement to a prop's `movement` so `climb` can carry a
   * rope course on it.
   *
   * @param props The anchor's frame at film second zero and its world velocity.
   * @returns The entity movement declaration.
   */
  export function ropeTranslation(
    props: IAutoMovieMotionHumanBase.IRopeTranslation,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      course: {
        type: "translation",
        frame: props.frame,
        velocity: props.velocity,
      },
    };
  }

  /**
   * Swim a stroke along a path or in place.
   *
   * @param props The stroke, the path or the cycles, the water height and the
   *   window.
   * @returns The swim, which publishes `stroke1`, `stroke2` and on.
   */
  export function swim<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ISwim<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSwim<Instant> {
    return { type: "swim", props };
  }

  /**
   * Time a phase from a swim.
   *
   * @param operation The swim bound on the same clock.
   * @param span The events the phase runs between; the whole swim when absent.
   * @returns The phase's length.
   */
  export function measureSwim(
    operation: IAutoMovieMotionHumanPartSwim,
    span: Pick<IAutoMovieMotionHumanOperationLength, "start" | "end"> = {},
  ): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation, ...span };
  }
}
