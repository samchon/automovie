import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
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
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanTravelCar,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../timing/AutoMovieMotionHumanPhases";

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
    props: IAutoMovieMotionHumanBase.IEntry = {},
  ): IAutoMovieMotionHumanPartEntered {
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
  export function kneel(): IAutoMovieMotionHumanPartEntered {
    return entered({ require: { base: "kneeling" } });
  }

  /**
   * Stay lying as entered, on whichever side.
   *
   * @returns The held lying posture.
   */
  export function lie(): IAutoMovieMotionHumanPartEntered {
    return entered({ require: { base: "lying" } });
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

  /** Seat contact and an optional crossing onto a named foot target. */
  export interface ISeating<Instant extends string> extends Omit<
    IAutoMovieMotionHumanBase.ISitDown<Instant>, "phases" | "legs" | "back"
  > {
    readonly posture?: IAutoMovieMotionHumanBase.ISupportKey<Instant>["posture"];
    /** The deepest bend of the trunk, reached at `times.forward`. {@link SEAT_LEAN} when absent. */
    readonly lean?: IAutoMovieMotionHumanBase.ISupportKey<Instant>["posture"];
    readonly cross?: {
      /** The leg that crosses over the other. */
      readonly side: AutoMovieHumanSide;
      readonly at: Instant;
      readonly target: NonNullable<IAutoMovieMotionHumanBase.ISupportContact<Instant>["target"]>;
    };
    /** Transfer both soles off the floor onto the seat's declared footrests. */
    readonly footrests?: Readonly<Record<AutoMovieHumanSide, {
      readonly leave: Instant;
      readonly land: Instant;
    }>>;
  }

  /**
   * The deepest bend of the trunk on the way to a knee-height seat, from Janssen,
   * Bussmann and Stam (2002), Phys Ther 82:866. A lower seat asks for a deeper one.
   *
   * @todo Waits for a descent whose bend follows from the balance over the feet,
   *   as that of a rise does today. Then an absent lean is found for the seat
   *   and the body, and this angle goes.
   */
  export const SEAT_LEAN = {
    pitch: 35,
    roll: 0,
    yaw: 0,
    lift: 0,
    joints: {},
  } as const satisfies IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];

  /**
   * Sit down on the stated seat. Supply the resting posture for a lean or slump.
   *
   * Name a chair by its carrier, as `{ carrier: "chair" }`: the pelvis then comes
   * to rest behind the front edge, as far as the thigh and the depth allow. A
   * frame, such as a partner's lap, is where the pelvis itself rests; the seat
   * site of a chair, given as a frame, is the front edge.
   */
  export function sitDown<Instant extends string>(
    props: ISeating<Instant>,
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    const { seat, times, cross, posture, footrests, lean = SEAT_LEAN } = props;
    const contacts: IAutoMovieMotionHumanBase.ISupportContact<Instant>[] = [
      ...(["right", "left"] as const).map((
        side,
      ): IAutoMovieMotionHumanBase.ISupportContact<Instant> => ({
        effector: { type: "foot", side },
        ...(footrests !== undefined
          ? { end: footrests[side].leave }
          : cross?.side === side ? { end: times.seated } : {}),
      })),
      {
        effector: { type: "pelvis" },
        target: "type" in seat
          ? seat
          : {
            type: "seat",
            seat,
            ...(footrests === undefined ? {} : {
              contacts: [
                { type: "footrest", side: "left", start: footrests.left.land },
                { type: "footrest", side: "right", start: footrests.right.land },
              ],
            }),
          },
        start: times.contact,
      },
    ];
    if (cross !== undefined)
      contacts.push({
        effector: { type: "foot", side: cross.side },
        target: cross.target,
        start: cross.at,
      });
    const keys: IAutoMovieMotionHumanBase.ISupportKey<Instant>[] = [];
    if (times.forward !== undefined)
      keys.push({ time: times.forward, posture: lean });
    if (posture !== undefined) keys.push({ time: times.seated, posture });
    return { type: "support", props: { contacts, keys, ends: "seated" } };
  }

  /**
   * Sit on the other performer's thighs.
   *
   * @param props The partner, the instants, and the lean and posture of
   *   {@link sitDown}.
   * @returns The descent, which ends seated.
   */
  export function lap<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ILap<Instant>, "phases"> &
      Pick<ISeating<Instant>, "lean" | "posture">,
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    const { partner, ...seating } = props;
    return sitDown({
      ...seating,
      seat: { type: "place", name: "lap", entity: partner },
    });
  }

  /** Time the forward pitch, first seat contact, settling and optional leg crossing. */
  export function prepareSeating(
    props: {
      seat: ISeating<string>["seat"];
      descent: number;
      forward: number;
      settle: number;
      hold: number;
      posture?: ISeating<string>["posture"];
      /** The deepest bend of the trunk on the way down. {@link SEAT_LEAN} when absent. */
      lean?: ISeating<string>["lean"];
      manner?: IAutoMovieMotionHumanSit.IParams["manner"];
      cross?: {
        side: AutoMovieHumanSide;
        duration: number;
        target: NonNullable<ISeating<"forward" | "seatContact" | "seated" | "crossed">["cross"]>["target"];
      };
      footrests?: boolean;
    },
  ): IAutoMovieMotionHumanTimedOperation<
    "descent" | "forward" | "seatContact" | "seated" | "crossed",
    IAutoMovieMotionHumanPartSupport<"forward" | "seatContact" | "seated" | "crossed">
  > {
    const { cross, manner, posture, footrests, lean } = props;
    return {
      clock: {
        phases: [
          { name: "descent", length: props.descent, event: false },
          { name: "forward", length: props.forward, event: false },
          { name: "seatContact", length: props.settle },
          { name: "seated", length: cross === undefined ? props.hold : cross.duration, still: cross === undefined },
          ...(cross === undefined ? [] : [{ name: "crossed" as const, length: props.hold, still: true }]),
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operation: sitDown<"forward" | "seatContact" | "seated" | "crossed">({
        times: { forward: "forward", contact: "seatContact", seated: "seated" },
        seat: props.seat,
        ...(posture === undefined ? {} : { posture }),
        ...(lean === undefined ? {} : { lean }),
        ...(cross === undefined ? {} : { cross: { side: cross.side, at: "crossed", target: cross.target } }),
        ...(footrests ? {
          footrests: {
            left: { leave: "seatContact", land: "seated" },
            right: { leave: "seatContact", land: "seated" },
          },
        } : {}),
      }),
    };
  }

  /** Contact frames on a car and the durations of its four entry phases. */
  export interface ICarEntry {
    seat: IAutoMovieMotionHumanTravelCar.IParams["seat"];
    approach: IAutoMovieMotionFrameTarget;

    /**
     * What enters first: the leading foot, before the pelvis takes the seat, or
     * the seat, with both feet drawn in after it.
     */
    first: "foot" | "seat";
    settling: number;
    transfer: number;
    swing: number;
    hold: number;
  }

  /**
   * Take a car's seat and bring both feet in.
   *
   * The compiler picks the leading side from the approach frame at entry.
   *
   * @param props The seat, the approach, what enters first and the seconds of
   *   each phase.
   * @returns The entry on its clock.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states a goal for the pelvis and each foot, and their
   *   order is found; today the list of contacts is written out here.
   */
  export function carEntry(
    props: ICarEntry,
  ): IAutoMovieMotionHumanTimedOperation<
    "settling" | "leadIn" | "seated" | "swung",
    IAutoMovieMotionHumanPartSided<"leadIn" | "seated" | "swung">
  > {
    return {
      clock: {
        phases: [
          { name: "settling", length: props.settling, event: false },
          { name: "leadIn", length: props.transfer },
          { name: "seated", length: props.swing },
          { name: "swung", length: props.hold, still: true },
        ],
      },
      operation: {
        type: "sided",
        by: { type: "toward", target: props.approach },
        left: enter("left", "right"),
        right: enter("right", "left"),
      },
    };

    function enter(
      lead: AutoMovieHumanSide,
      trail: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanPartSupport<"leadIn" | "seated" | "swung"> {
      const contacts: IAutoMovieMotionHumanBase.ISupportContact<"leadIn" | "seated" | "swung">[] = [
        {
          effector: { type: "foot", side: lead },
          end: props.first === "foot" ? "leadIn" : "seated",
        },
        {
          effector: { type: "foot", side: trail, point: "ball" },
          end: "seated",
          kind: "pivot",
        },
        {
          effector: { type: "pelvis" },
          start: "seated",
          target: {
            type: "seat",
            seat: props.seat,
            contacts: [
              {
                type: "footrest",
                side: lead,
                start: props.first === "foot" ? "seated" : "swung",
              },
              { type: "footrest", side: trail, start: "swung" },
              { type: "handhold", side: lead, start: "seated" },
            ],
          },
        },
      ];
      return { type: "support", props: { contacts, ends: "seated" } };
    }
  }

  /**
   * Stand up from a fixed seat over the feet, keeping the heading.
   *
   * @param props The instants and what the hands push on.
   * @returns The rise, which ends standing.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states the release of the seat over two planted feet;
   *   today the compiler has a law for this act alone.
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
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
  }

  /** Instants for a two-knee descent and its optional rise. */
  export interface IKneelBothAt<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanBase.IKneelDownAt<Instant>, "second" | "back"> {
    readonly second: Instant;
    readonly back?: Omit<IAutoMovieMotionHumanBase.IKneelBackAt<Instant>, "second"> & {
      readonly second: Instant;
    };
  }

  /** Kneeling transition inputs, with second-knee instants required when both knees descend. */
  export type IKneelDownProps<Instant extends string> =
    Omit<IAutoMovieMotionHumanBase.IKneelDown<Instant>, "phases" | "hands" | "knees" | "times"> &
    {
      /** Rest the hands on the kneeling thighs, `share` hand lengths above the knee; free when absent. */
      hands?: { share: number; until: Instant };
      posture: IAutoMovieMotionHumanBase.ISupportKey<Instant>["posture"];
    } &
    (
      | { knees: "one"; times: IAutoMovieMotionHumanBase.IKneelDownAt<Instant> }
      | { knees: "both" | "sitBack"; times: IKneelBothAt<Instant> }
    );

  /**
   * Kneel on the named supports and release them only at the rise cues.
   *
   * @todo Waits for supports that take the weight before another one leaves.
   *   Then this declaration plays as it stands; today the body stays between its
   *   feet while one of them steps back, and falls out of its balance.
   */
  export function kneelDown<Instant extends string>(
    props: IKneelDownProps<Instant>,
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    const { lead, times, on, palm, posture } = props;
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const { back } = times;
    const contacts: IAutoMovieMotionHumanBase.ISupportContact<Instant>[] = [
      { effector: { type: "foot", side: lead }, end: times.start },
      {
        effector: { type: "foot", side: lead, point: "toe" },
        start: times.stepped,
        ...(back === undefined ? {} : { end: back.step }),
      },
      {
        effector: { type: "knee", side: lead },
        start: times.contact,
        ...(on === undefined ? {} : { target: on }),
        ...(back === undefined ? {} : { end: back.start }),
      },
      {
        effector: { type: "foot", side: trail },
        ...(props.knees === "one" ? {} : { end: times.contact }),
      },
    ];
    if (props.knees !== "one") {
      const bothBack = props.times.back;
      const window = {
        start: props.times.second,
        ...(bothBack === undefined ? {} : { end: bothBack.second }),
      };
      contacts.push(
        { effector: { type: "foot", side: trail, point: "toe" }, ...window },
        { effector: { type: "knee", side: trail }, ...window },
      );
      if (bothBack !== undefined)
        contacts.push({ effector: { type: "foot", side: trail }, start: bothBack.start });
    }
    if (back !== undefined)
      contacts.push({ effector: { type: "foot", side: lead }, start: back.end });
    if (palm !== undefined)
      contacts.push({
        effector: { type: "hand", side: palm.side },
        target: { type: "site", entity: palm.prop, site: palm.site },
        start: palm.arrival,
      });
    const selfContacts: IAutoMovieMotionHumanBase.ISelfSupportContact<Instant>[] = [];
    if (props.hands !== undefined)
      for (const side of props.knees === "one" ? [trail] : [lead, trail])
        selfContacts.push({
          effector: { type: "hand", side },
          on: { type: "place", name: "segmentSkin", bone: `${side}UpperLeg`, child: `${side}LowerLeg`,
            inset: props.hands.share, outward: { x: 0, y: 0, z: 1 } },
          start: times.settled,
          end: props.hands.until,
        });
    const keys: IAutoMovieMotionHumanBase.ISupportKey<Instant>[] = [
      { time: times.settled, posture },
    ];
    if (back !== undefined) keys.push({ time: back.end, posture: "entered" });
    return {
      type: "support",
      props: {
        contacts,
        keys,
        selfContacts,
        ends: back === undefined ? "kneeling" : "standing",
      },
    };
  }

  /** Name the transfer phases explicitly so neither speed nor hold time is inferred. */
  export type KneelingInstant =
    | "stepBack" | "lowering" | "kneeContact" | "secondKnee"
    | "settled" | "kneeOff" | "frontUp" | "stepForward";

  /** The same phase durations drive the descent and its optional reverse. */
  export function prepareKneelTransition(
    props: Required<Pick<IAutoMovieMotionHumanKneel.IParams, "kind" | "knee" | "hold" | "rise">> &
      Pick<IAutoMovieMotionHumanKneel.IParams, "at" | "manner"> & {
        step: number;
        lower: number;
        settle: number;
        posture: IAutoMovieMotionHumanBase.ISupportKey["posture"];
        /**
         * Hand lengths above the knee where the hands rest on the thighs, or
         * `"free"` when another part moves them or they hang.
         */
        hands: number | "free";
      },
  ): IAutoMovieMotionHumanTimedOperation<
    KneelingInstant,
    IAutoMovieMotionHumanPartSupport<KneelingInstant | "start" | "end">
  > {
    const both: boolean = props.kind !== "one";
    const { step, lower, settle, manner, hands } = props;
    const until: KneelingInstant | "start" | "end" = props.rise
      ? "kneeOff"
      : "end";
    const phases: IAutoMovieMotionHumanPhases.IPhase<KneelingInstant>[] = [
      { name: "stepBack", length: step },
      { name: "lowering", length: lower, event: false },
      { name: "kneeContact", length: both ? lower : settle },
    ];
    if (both) phases.push({ name: "secondKnee", length: settle });
    phases.push({ name: "settled", length: props.hold, still: true });
    if (props.rise) {
      phases.push({ name: "kneeOff", length: lower });
      if (both) phases.push({ name: "frontUp", length: lower });
      phases.push({ name: "stepForward", length: step });
    }
    const common = {
      lead: props.knee,
      ...(hands === "free" ? {} : { hands: { share: hands, until } }),
      posture: props.posture,
      ...(props.at === undefined ? {} : { on: props.at }),
    };
    const operation: IAutoMovieMotionHumanPartSupport<KneelingInstant | "start" | "end"> =
      props.kind === "one"
        ? kneelDown<KneelingInstant | "start" | "end">({
            ...common,
            knees: "one",
            times: {
              start: "stepBack",
              stepped: "lowering",
              contact: "kneeContact",
              settled: "settled",
              ...(props.rise ? { back: { start: "kneeOff", step: "stepForward", end: "end" } } : {}),
            },
          })
        : kneelDown<KneelingInstant | "start" | "end">({
            ...common,
            knees: props.kind,
            times: {
              start: "stepBack",
              stepped: "lowering",
              contact: "kneeContact",
              second: "secondKnee",
              settled: "settled",
              ...(props.rise ? { back: { second: "kneeOff", start: "frontUp", step: "stepForward", end: "end" } } : {}),
            },
          });
    return {
      clock: { phases, ...(manner === undefined ? {} : { manner }) },
      operation,
    };
  }

  /**
   * Shift along a fixed seat over planted feet.
   *
   * @param props The instants, the distance in metres and the side it runs
   *   toward.
   * @returns The shift, which stays seated.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states a new place of the pelvis on the same seat; today
   *   the compiler has a law for this act alone.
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
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
  }

  /**
   * Set a wide, lowered stance against a force, palms raised or on two pads.
   *
   * @param props The set instant, what the brace meets and any pads.
   * @param anticipation Where the force comes from and an optional balance
   *   correction.
   * @returns The braced stance.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states the force to come and the feet that answer it;
   *   today the compiler has a law for this act alone, which turns an unloaded
   *   foot too far down.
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
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states the palm's goal over two planted feet; today the
   *   compiler refuses it.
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
   * @todo Waits for a body that hangs on a line whose upper end is led along a
   *   path. Then this builder states that path; today the compiler refuses it.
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
   * @todo Waits for a region of one body that is led against a region of another.
   *   Then this builder states the two regions and their gap; today the compiler
   *   refuses it.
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
   * @todo Waits for a posture of the whole body that is reached in a moving
   *   frame. Then this declaration plays as it stands; today the compiler
   *   refuses it.
   */
  export function settle<Instant extends string>(
    props: IAutoMovieMotionHumanPartSettle.IProps<Instant>,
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
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states grips that bear a body from above; today the
   *   compiler refuses it.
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
  > {
    const { manner, along, style }: typeof route = route;
    const operation: IAutoMovieMotionHumanPartClimb<"start" | "end"> = climb({
      route: {
        type: "line",
        line: { type: "site", entity: route.rope, site: route.line },
        along,
        style,
        ...("entry" in route ? { entry: route.entry } : {}),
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
  ): IAutoMovieMotionHumanPartTravel<Instant> {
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
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
  }

  /**
   * Go down to the floor through floor postures and stay in the last.
   *
   * To lie on the back, sit and roll back; to lie face down, kneel, go onto the
   * hands and knees and lower forward (VanSant 1988, Phys Ther 68:185, reversed).
   *
   * @param props The opening instant and the postures with their instants.
   * @returns The descent, which ends lying or seated.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states what bears in each posture; today the compiler has
   *   a law for this act alone, which leaves its balance on the way down.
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
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states what bears on the edge and on the surface; today
   *   the compiler has a law for this act alone.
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
    props: Omit<IAutoMovieMotionHumanBase.IRoll<Instant>, "phases"> & {
      tuck: NonNullable<IAutoMovieMotionHumanBase.ITumble<Instant>["posture"]>;
    },
  ): IAutoMovieMotionHumanPartTumble<Instant> {
    return tumble({
      axis: "transverse",
      turns: props.direction === "backward" ? -1 : 1,
      leave: props.start,
      start: props.tucked,
      end: props.rolled,
      risen: props.risen,
      posture: props.tuck,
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
          : (props.toward === "left" ? props.halfTurns : -props.halfTurns) / 2,
      start: "start",
      end: "end",
    });
    return {
      clock: {
        phases: [{ name: "rolling", length: props.seconds }],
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
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states the hands' and knees' or feet's falls; today the
   *   compiler has a law for this act alone.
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
    props: IAutoMovieMotionHumanCrabWalk.IParams & {
      lower: number; cycle: number; count: number; lift: number;
    },
  ): IAutoMovieMotionHumanTimedOperation<
    "settling" | "settled",
    IAutoMovieMotionHumanPartCrawl<"start" | "settled" | "end">
  > {
    const { lower, cycle, ...gait } = props;
    const operation: IAutoMovieMotionHumanPartCrawl<"start" | "settled" | "end"> =
      crawl({
        ...gait,
        chest: "up",
        rear: "foot",
        pairing: "diagonal",
        start: "start",
        settled: "settled",
        end: "end",
      });
    return {
      clock: {
        phases: [
          {
            name: "settling",
            length: lower,
            event: false,
          },
          {
            name: "settled",
            length: {
              type: "paced",
              amount: gait.count,
              pace: { amount: 1, seconds: cycle },
            },
          },
        ],
      },
      operation,
    };
  }

  /** One change of bearing and the posture sought at that instant. */
  export interface IRiseStage<
    Instant extends string,
  > extends IAutoMovieMotionHumanBase.IRiseStage<Instant> {
    posture: IAutoMovieMotionHumanBase.ISupportKey<Instant>["posture"];

    /**
     * What bears the body in this stance, such as one hand on the front thigh of
     * a half kneel. The parts the stance is named for when absent.
     */
    bearing?: readonly IAutoMovieMotionHumanBase.ISupportEffector[];
  }

  /**
   * Rise through the author's sequence of floor stances (VanSant 1988,
   * Phys Ther 68:185). The compiler preserves contacts shared by adjacent sets.
   *
   * @param props The foot that steps ahead, the opening instant and the stances
   *   with their instants and postures.
   * @returns The rise, which ends standing.
   */
  export function getUp<Instant extends string>(
    props: Pick<IAutoMovieMotionHumanBase.IGetUp<Instant>, "lead" | "start"> & {
      route: readonly IRiseStage<Instant>[];
    },
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    const { lead, route } = props;
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const feet: IAutoMovieMotionHumanBase.ISupportEffector[] = [
      { type: "foot", side: lead },
      { type: "foot", side: trail },
    ];
    const hands: IAutoMovieMotionHumanBase.ISupportEffector[] = [
      { type: "hand", side: lead },
      { type: "hand", side: trail },
    ];
    const bearings: Record<IAutoMovieMotionHumanBase.RiseStage,
      readonly IAutoMovieMotionHumanBase.ISupportEffector[]> = {
        sit: [{ type: "pelvis" }, ...feet, ...hands],
        squat: feet,
        prone: [{ type: "chest" }],
        palmsDown: [{ type: "chest" }, ...hands],
        quadruped: [
          ...hands,
          { type: "knee", side: lead },
          { type: "knee", side: trail },
          { type: "foot", side: lead, point: "toe" },
          { type: "foot", side: trail, point: "toe" },
        ],
        halfKneel: [
          { type: "knee", side: trail },
          { type: "foot", side: trail, point: "toe" },
          { type: "foot", side: lead },
        ],
        stood: feet,
      };
    return {
      type: "support",
      props: {
        stances: route.map(
          ({ stage, time, bearing = bearings[stage] }: IRiseStage<Instant>) => ({
            time,
            contacts: bearing.map((effector) => ({ effector })),
          }),
        ),
        keys: [
          { time: props.start, posture: "entered" },
          ...route.map(({ time, posture }: IRiseStage<Instant>) => ({ time, posture })),
        ],
        ends: "standing",
      },
    };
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
    props: IAutoMovieMotionHumanPartStanceSupport.IProps,
  ): IAutoMovieMotionHumanPartStanceSupport;
  export function support<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartSupport<Instant>;
  export function support<Instant extends string>(
    props:
      | IAutoMovieMotionHumanPartStanceSupport.IProps
      | Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartStanceSupport | IAutoMovieMotionHumanPartSupport<Instant> {
    return "stances" in props
      ? { type: "stanceSupport", props }
      : { type: "support", props };
  }

  /**
   * Bear the body on supports that change at instants of the action.
   *
   * Use {@link support} when each support has its own move time or its own
   * window.
   *
   * @param props The supports from each instant until the next change, or the
   *   window of each, with the postures passed through and the flights between.
   * @returns The supported body on the action's clock.
   */
  export function supportOnClock<Instant extends string>(
    props: IAutoMovieMotionHumanPartSupport<Instant>["props"],
  ): IAutoMovieMotionHumanPartSupport<Instant> {
    return { type: "support", props };
  }

  /**
   * Go down from standing onto the hands and knees, or on to the front.
   *
   * @param props The instants and the posture reached.
   * @returns The descent.
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states two palms on the floor and what bears after them;
   *   today the compiler has a law for this act alone, whose foot slips.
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
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states a turn of the body over what bears it; today the
   *   compiler has a law for this act alone.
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
   * @todo Waits for a body that slides on its contacts under gravity and
   *   friction. Then this declaration plays as it stands; today the compiler
   *   takes a slide that ends a flight and refuses the others.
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
   * @todo Waits for a body that slides on its contacts under gravity and
   *   friction. Then this declaration plays as it stands; today the compiler
   *   refuses it.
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
   * @todo Waits for a free body that moves on from the push of one contact to the
   *   next. Then this builder states the two contacts; today the compiler refuses
   *   it.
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
   * @todo Waits for a body that moves freely about its grips under gravity. Then
   *   this declaration plays as it stands; today the compiler refuses it.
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
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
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
   * @todo Waits for contacts that the compiler plans from goals under balance.
   *   Then this builder states the holds of a route; today the compiler has a
   *   law for a ladder alone and refuses the other routes.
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
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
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
   * A declared `rhythm` moves the named joints of a swimmer who stays upright
   * in place. Treading water needs one.
   *
   * @param props The stroke, the path or the cycles, the rhythm, the water
   *   height and the window.
   * @returns The swim, which publishes `stroke1`, `stroke2` and on.
   * @todo Waits for water that acts on a free body by its displaced weight and
   *   its drag. Then this builder states the strokes of the limbs; today the
   *   compiler has a law for this act alone.
   */
  export function swim<Instant extends string>(
    props: IAutoMovieMotionHumanPartSwim<Instant>["props"],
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
    return AutoMovieMotionHumanPhases.lengthOf(operation, span);
  }
}
