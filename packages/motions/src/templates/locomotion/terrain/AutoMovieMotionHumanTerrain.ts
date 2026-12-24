import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartClaim,
  IAutoMovieMotionHumanPartStanceSupport,
  IAutoMovieMotionHumanPartStepLocomote,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICarriage } from "../../../internal/carriage/ICarriage";
import { carriedTravel } from "../../../internal/carriage/carriedTravel";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { handPlace } from "../../../internal/gesture/handPlace";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { beyondHazard } from "../../../internal/terrain/beyondHazard";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanStep as Step } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanSlot } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Footfalls, stairs and changes of weight-bearing support. */
export namespace AutoMovieMotionHumanTerrain {
  export interface IMediumWalk extends Omit<
    IAutoMovieMotionHumanPartStepLocomote.IProps<"start" | "end">,
    "start" | "end" | "mode" | "path" | "straight" | "cycles"
  > {
    to: IAutoMovieVector3;
    via?: readonly IAutoMovieVector3[];
  }
  /**
   * Walk through water or sand, or against the wind, each of which the compiler lets slow
   * or lean the walk.
   *
   * @todo Waits for a walk that leans against a wind, which the compiler refuses as a
   *   medium. Then this declaration plays with it as it stands.
   */
  export function mediumWalk(
    { to, via, ...p }: IMediumWalk,
  ): IAutoMovieMotionHumanPlay {
    const walk = Step.prepareLocomote({
      ...p,
      mode: "walk",
      path: [...(via ?? []), to],
    });
    return play(
      "mediumWalk",
      walk.operation,
      {
        phases: [{ name: "travel", length: span(), event: false, fixed: true }],
        names: { end: "arrived" },
      },
      "arrived",
    );
  }
  /** The selected stance sequence supplies its own timing and support events. */
  export function support(
    p: Stances | IAutoMovieMotionHumanSupport.ISided<Stances>,
  ): IAutoMovieMotionHumanPlay {
    return stancePlay(
      "support",
      "sided" in p
        ? AutoMovieMotionHumanReach.side(
            p.sided.by,
            Base.support(p.sided.left),
            Base.support(p.sided.right),
          )
        : Base.support(p),
    );
  }

  export interface IScramble extends IAutoMovieMotionHumanSupport.IRow {
    on: IAutoMovieMotionTarget;
    /** The knee that goes onto the ledge. The other foot steps up beside it. */
    knee: AutoMovieHumanSide;
    /** Positive seconds to each successive support, including the two free-limb lifts. */
    durations: readonly [
      number, number, number, number,
      number, number, number, number,
    ];
    /** Positive metres above the higher endpoint for the foot that steps onto the ledge. */
    lift: number;
    /**
     * Longitudinal offsets onto the ledge in forearm-and-hand lengths so palms,
     * knee and feet occupy distinct stations along the heading.
     */
    insets: {
      readonly palms: number;
      readonly knee: number;
      readonly feet: number;
    };
  }

  /**
   * Plant both palms, free one foot for its knee, step up with the other foot, free the knee
   * for its own foot, then rise clear. For a right knee the freed limbs are `rightFootFree`
   * and `rightKneeFree`.
   */
  export function scramble(
    { durations, lift, insets, knee: kneeling, ...p }: IScramble,
  ): IAutoMovieMotionHumanPlay {
    const stepping: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(
      kneeling,
    );
    const palms: Contact[] = [
      { ...top("leftHand"), inset: insets.palms },
      { ...top("rightHand"), inset: insets.palms },
    ];
    const knee: Contact = { ...top(`${kneeling}Knee`), inset: insets.knee };
    const standing: Contact = { part: `${stepping}Foot`, kind: "bear" };
    const step: Contact = { ...top(`${stepping}Foot`), inset: insets.feet };
    const feet: Contact[] = [
      step,
      { ...top(`${kneeling}Foot`), inset: insets.feet },
    ];
    return stancePlay(
      "scramble",
      Base.support({
        ...p,
        ends: { kind: "standing" },
        stances: [
          {
            contacts: [...floor, ...palms],
            duration: durations[0],
            event: "palms",
          },
          {
            contacts: [standing, ...palms],
            free: [`${kneeling}Foot`],
            duration: durations[1],
            event: `${kneeling}FootFree`,
          },
          {
            contacts: [standing, ...palms, knee],
            duration: durations[2],
            event: "knee",
          },
          {
            contacts: [...palms, knee, { ...step, lift }],
            duration: durations[3],
            event: "step",
          },
          {
            contacts: [...palms, step],
            free: [`${kneeling}Knee`],
            duration: durations[4],
            event: `${kneeling}KneeFree`,
          },
          {
            contacts: [...palms, ...feet],
            duration: durations[5],
            event: "feet",
          },
          {
            contacts: feet,
            free: ["leftHand", "rightHand"],
            duration: durations[6],
            event: "handsFree",
          },
          { contacts: feet, duration: durations[7], event: "stance3" },
        ],
      }),
    );
  }

  export interface ISlideOff extends IAutoMovieMotionHumanSupport.IRow {
    on: IAutoMovieMotionTarget;
    /** Positive seconds to brace, land and stand. */
    durations: readonly [number, number, number];
    /** Seconds from the start of the landing transfer until both feet bear before releasing the seat. */
    bear: number;
    /**
     * Independent signed longitudinal offsets in forearm-and-hand lengths so
     * the seat and palms span a non-collinear support triangle on the ledge.
     */
    insets: {
      readonly seat: number;
      readonly palms: number;
    };
  }

  /** Retain both hands on the ledge until both soles bear on the floor. */
  export function slideOff(
    { durations, bear, insets, ...p }: ISlideOff,
  ): IAutoMovieMotionHumanPlay {
    const palms = [top("leftHand"), top("rightHand")].map((contact) => ({
      ...contact,
      inset: insets.palms,
    }));
    return stancePlay(
      "slideOff",
      Base.support({
        ...p,
        ends: { kind: "standing" },
        stances: [
          {
            contacts: [{ ...top("seat"), inset: insets.seat }, ...palms],
            duration: durations[0],
            event: "braced",
          },
          {
            contacts: [...palms, ...floor],
            duration: durations[1],
            bear,
            event: "landed",
          },
          { contacts: floor, duration: durations[2], event: "standing" },
        ],
      }),
    );
  }

  type Stances = IAutoMovieMotionHumanPartStanceSupport.IProps;

  type Contact = IAutoMovieMotionHumanSupport.IContact;

  type Clock = IAutoMovieMotionHumanPhases.ISequence<string, string>;

  const floor = [
    { part: "leftFoot", kind: "bear" },
    { part: "rightFoot", kind: "bear" },
  ] as const;
  export interface ITraverseStep extends Omit<
    IAutoMovieMotionHumanBase.IFootfall,
    "leave" | "time"
  > {
    /** Seconds from the preceding landing or entry. */
    seconds: number;
  }

  export interface ITraverse {
    steps: readonly [ITraverseStep, ...ITraverseStep[]];
    settle: number;
    lift?: number;
    on?: string;
  }

  /** Keep a sliding foot loaded through its step and hold the last contact frame. */
  export function traverse(
    { steps, settle, ...p }: ITraverse,
  ): IAutoMovieMotionHumanPlay {
    const at = (i: number): string => i === 0 ? "start" : `footfall${i}`;
    return play("traverse", Base.footwork<string>({
      ...p, start: "start", end: at(steps.length),
      steps: steps.map(({ seconds: _seconds, ...step }, i) => ({
        ...step, leave: at(i), time: at(i + 1),
      })),
    }), {
      phases: [
        ...steps.map(({ seconds }, i) => ({
          name: i === 0 ? "approach" : at(i), length: seconds, fixed: true, event: i !== 0,
        })),
        { name: at(steps.length), length: settle, fixed: true },
      ],
      names: { [at(steps.length)]: "arrived" },
    }, "arrived");
  }

  /** Time ascent and settling against the same stair request. */
  export function climbStairs(
    { manner, ...params }: IAutoMovieMotionHumanClimbStairs.IParams,
  ): IAutoMovieMotionHumanPlay {
    return play("climbStairs", Step.climb({ ...params, end: "arrived" }), {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "climb", length: { ...span(), end: "arrived" }, event: false },
        { name: "arrived", length: { ...span(), start: "arrived" } },
      ],
    }, "arrived");
  }

  /** A flight of stairs and what the arms do on it. */
  export interface IOccupiedStairs {
    /** The flight, the step clock and the prop it belongs to. */
    stairs: Omit<IAutoMovieMotionHumanClimbStairs.IParams, "rail">;

    /** What the hands have to do. */
    coupling: IOnRail | IWithBox | IWithPhone;
  }

  /** A hand slides along the rail. */
  export interface IOnRail {
    kind: "handrail";

    /** The hand and the id of the bar; the stairs name the prop in `on`. */
    rail: IAutoMovieMotionHumanClimbStairs.IRail;

    /** The bearing of the rest of the body; its hands leave out the one on the rail. */
    carriage: ICarriage;
  }

  /** Both hands hold a box before the body. */
  export interface IWithBox {
    kind: "carriedBox";

    /** The performer, whose hands hold the box as the climb starts. */
    performer: string;

    prop: string;

    /** The grips of the left and of the right hand. */
    leftSite: string;
    rightSite: string;

    /** Where the box is carried: its origin before the chest, with level axes; such as {@link BOX_PLACE}. */
    at: Pick<IAutoMovieMotionFrameTargetProportional, "x" | "y" | "z">;

    /** The bearing, such as the lean against the load; without hands. */
    carriage: Omit<ICarriage, "hands">;
  }

  /** One hand holds a phone, which is read between looks at the treads. */
  export interface IWithPhone {
    kind: "holdingPhone";

    /** The phone and the hand that holds it as the climb starts. */
    prop: string;
    side: AutoMovieHumanSide;

    /** The bar the other hand slides along; that hand is free when absent. */
    rail?: IAutoMovieMotionHumanClimbStairs.IRail;

    /** Where its screen is held, facing the way of `palm` with its top the way of `fingers`; such as {@link PHONE_PLACE}. */
    at: IHandPlace;

    /** The bearing without the looks and without the hand of the phone. */
    carriage: Omit<ICarriage, "moments">;

    /** What is looked at in turn. */
    looks: readonly IStairLook[];

    /** The tread that a look at the `treads` rests on, such as the site `step3` of the stairs. */
    tread: IAutoMovieMotionFrameTarget;
  }

  /** A look on the way, at the screen or at a tread to come. */
  export type IStairLook = Omit<ICarriage.IMoment, "gaze" | "hands" | "strokes"> & {
    at: "screen" | "treads";

    /** Another tread for this look than the one of the coupling. */
    tread?: IAutoMovieMotionFrameTarget;
  };

  /**
   * Climb or descend a flight with a hand on the rail, a box in both hands or a phone in
   * one.
   *
   * @param props The flight and what the arms do; {@link STAIR_BEARINGS} has bearings for each.
   * @returns The play. The bearing is there from `carried` to `carriedEnd`, and a look
   *   from `<name>Held` to `<name>Leave`.
   */
  export function stairsWithHandrailOrLoad(
    { stairs, coupling }: IOccupiedStairs,
  ): IAutoMovieMotionHumanPlay {
    const { manner, ...flight } = stairs;
    const climb = Step.climb<string>({
      ...flight,
      end: "arrived",
      ...(coupling.kind === "carriedBox" || coupling.rail === undefined ? {} : { rail: coupling.rail }),
    });
    const { carriage, more } = coupling.kind === "handrail"
      ? { carriage: coupling.carriage, more: [] }
      : coupling.kind === "carriedBox"
        ? { carriage: coupling.carriage, more: [boxed(coupling)] }
        : {
            carriage: { ...coupling.carriage, moments: glances(coupling) },
            more: [reading(coupling)],
          };
    return carriedTravel({
      name: "stairsWithHandrailOrLoad",
      travel: climb,
      policy: { decisive: "carried" },
      carriage,
      more,
      ...(coupling.kind === "carriedBox" ? { claims: gripped(coupling) } : {}),
      ...(manner === undefined ? {} : { manner }),
    });
  }

  function top(part: Contact["part"]): Contact {
    return { part, kind: "bear", target: "on" };
  }

  function gripped(
    { prop, leftSite, rightSite }: IWithBox,
  ): readonly IAutoMovieMotionHumanPartClaim[] {
    return (["left", "right"] as const).map(
      (side): IAutoMovieMotionHumanPartClaim =>
        AutoMovieMotionHumanSlot.claim({
          entity: prop,
          site: side === "left" ? leftSite : rightSite,
          role: "grip",
          side,
          start: "start",
          end: "end",
        }),
    );
  }

  function boxed(
    { performer, prop, leftSite, at }: IWithBox,
  ): IAutoMovieMotionHumanOperand<string> {
    const pose: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: { type: "link", link: "chest" },
      axes: "heading",
      ...at,
    };
    return AutoMovieMotionHumanCustody.moveHeld<string>(
      { performer, prop, side: "right", axis: "prop" },
      {
        frame: {
          type: "world",
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        path: [
          { time: "start", pose: { type: "root", entity: prop } },
          { time: "carried", pose },
          { time: "end", pose },
        ],
        support: { site: leftSite, freedom: { type: "fixed" } },
      },
    );
  }

  function reading(
    { prop, side, at }: IWithPhone,
  ): IAutoMovieMotionHumanOperand<string> {
    return AutoMovieMotionHumanReach.arm<string>({
      side,
      stages: [
        {
          type: "goal",
          start: "carried",
          end: "end",
          goal: {
            effector: { type: "held", prop, site: "screen" },
            target: handPlace(side, at),
            align: "frame",
          },
        },
      ],
    });
  }

  function glances(
    { prop, looks, tread }: IWithPhone,
  ): readonly ICarriage.IMoment[] {
    return looks.map(
      ({ at, tread: other = tread, ...look }): ICarriage.IMoment => ({
        ...look,
        gaze: {
          recruit: "head",
          target: at === "screen"
            ? { type: "site", entity: prop, site: "screen" }
            : other,
        },
      }),
    );
  }

  /** A box against the front of the body, its middle at the waist. The numbers are authored choices. */
  export const BOX_PLACE = {
    y: { shares: { forearm: -0.9 } },
    z: { shares: { forearm: 1.1 } },
  } as const satisfies IWithBox["at"];

  /** A screen before the breastbone, turned up to the face. The numbers are authored choices. */
  export const PHONE_PLACE = {
    from: { region: "sternum" },
    out: 0.2,
    up: 0.1,
    ahead: 1.05,
    fingers: { x: 0, y: 1, z: 0.45 },
    palm: { x: 0, y: 0.4, z: -1 },
  } as const satisfies IHandPlace;

  /** Bearings on the stairs. The numbers are authored choices. */
  export const STAIR_BEARINGS = {
    /** Upright, the eyes on the way. */
    handrail: { settle: 0.5, release: 0.5, angles: { head: [6, 0, 0] } },

    /** Up with a load: over the leading foot, the head beside the box. */
    boxUp: { settle: 0.5, release: 0.5, lean: 8, angles: { neck: [4, 8, 0], head: [4, 8, 0] } },

    /** Down with a load: back against it, the head beside the box to see the treads. */
    boxDown: {
      settle: 0.5, release: 0.5, lean: { degrees: 5, azimuth: 180 }, angles: { neck: [8, 10, 0], head: [10, 10, 0] },
    },

    /** The head down to a screen. */
    phone: { settle: 0.5, release: 0.5, angles: { neck: [10, 0, 0], head: [8, 0, 0] } },
  } as const satisfies Readonly<Record<string, ICarriage>>;

  /** The screen, the treads and the screen again. The numbers are authored choices. */
  export const STAIR_LOOKS = [
    {
      name: "read",
      at: "screen",
      after: 0.05,
      rise: 0.25,
      hold: 0.7,
      fall: 0.15,
    },
    {
      name: "check",
      at: "treads",
      after: 0.05,
      rise: 0.25,
      hold: 0.35,
      fall: 0.15,
    },
    {
      name: "readOn",
      at: "screen",
      after: 0.05,
      rise: 0.25,
      hold: 0.6,
      fall: 0.15,
    },
  ] as const satisfies readonly IStairLook[];

  /** Something on the floor in the way, and where the way leads. */
  export interface IHazard extends IAutoMovieMotionHumanTemplateParams {
    /** The id of the prop whose origin is the middle of the hazard, or that middle. */
    hazard: string | IAutoMovieMotionFrameTarget;

    /** Metres kept between a sole and the edge. */
    gap: number;
  }

  /** A stride right across it. */
  export interface ILeapOver extends IHazard {
    strategy: "leapOver";

    /** Where the way leads; the stride goes over the middle of the hazard toward it. */
    to: IAutoMovieMotionFrameTarget;

    /**
     * Metres of the hazard along the way.
     *
     * @exclusiveMinimum 0
     */
    span: number;

    /** The foot that crosses first. The other one takes off. */
    lead: AutoMovieHumanSide;

    /** Lengths of the shortened step before the take-off and of the step after the landing, in thigh lengths. */
    steps: { before: number; after: number };

    /** Metres a foot is lifted. */
    lift: number;

    /**
     * Seconds of the step before the take-off, of the take-off foot, of the stride, of the
     * step after it, of the last foot coming up and at rest.
     *
     * @exclusiveMinimum 0
     */
    seconds: { before: number; plant: number; cross: number; follow: number; close: number; settle: number };

    /** The rest of the body in the stride, such as arms held out; nothing when absent. */
    body?: Omit<besides.IBody, "gaze">;
  }

  /** A walk that bends round it. */
  export interface ISidestep extends IHazard {
    strategy: "sidestepLeft" | "sidestepRight";

    /** The walk, without the place beside the hazard. */
    route: Omit<IAutoMovieMotionHumanBase.IRoute, "target" | "via"> & { target: IAutoMovieMotionFrameTarget };

    /**
     * Metres of the hazard across the way.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * The bearing, such as {@link SIDESTEP}. Its first moment is a glance at the hazard
     * unless it states a gaze of its own.
     */
    carriage: ICarriage;
  }

  /**
   * Cross a puddle in one long stride, or walk round it.
   *
   * To cross it, stand before it where the first foot reaches its place in one step. A
   * stride too long for the legs is refused by the compiler.
   *
   * @param props The hazard, the gap and the way past it, such as {@link LEAP_OVER}.
   * @returns The play. The stride lasts from `planted` to `crossed`; the walk passes
   *   beside the middle of the hazard.
   */
  export function avoidPuddleOrDebris(
    props: ILeapOver | ISidestep,
  ): IAutoMovieMotionHumanPlay {
    const middle: IAutoMovieMotionFrameTarget =
      typeof props.hazard === "string"
        ? { type: "root", entity: props.hazard }
        : props.hazard;
    return props.strategy === "leapOver"
      ? leapt(props, middle)
      : passed(props, middle);
  }

  function leapt(
    props: ILeapOver,
    middle: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanPlay {
    const { to, span: across, gap, lead, steps, lift, seconds, body, manner } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(lead);
    // Half the hazard, the gap and half a sole, before it or beyond it, and the thighs of a step.
    const sole = (
      side: AutoMovieHumanSide, way: 1 | -1, thighs: number,
    ): Pick<IAutoMovieMotionHumanBase.IFootfall<string>, "side" | "point" | "target"> => ({
      side,
      point: "sole",
      target: beyondHazard(
        middle,
        to,
        { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
        {
          metres: way * (across / 2 + gap),
          shares: { footLength: way * 0.5, thigh: way * thighs },
        },
      ),
    });
    return supportedPlay({
      name: "avoidPuddleOrDebris",
      decisive: "crossed",
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "nearing", length: seconds.before, event: false },
        { name: "adjusted", length: seconds.plant },
        { name: "planted", length: seconds.cross },
        { name: "crossed", length: seconds.follow },
        { name: "followed", length: seconds.close },
        { name: "arrived", length: seconds.settle },
      ],
      base: Base.footwork<string>({
        start: "start",
        end: "end",
        lift,
        steps: [
          { ...sole(lead, -1, steps.before), leave: "start", time: "adjusted" },
          { ...sole(other, -1, 0), leave: "adjusted", time: "planted" },
          { ...sole(lead, 1, 0), leave: "planted", time: "crossed" },
          { ...sole(other, 1, steps.after), leave: "crossed", time: "followed" },
          { ...sole(lead, 1, steps.after), leave: "followed", time: "arrived" },
        ],
      }),
      work: [
        AutoMovieMotionHumanLook.at<string>({
          target: middle,
          recruit: "head",
          start: "start",
          end: "planted",
        }),
        ...(body === undefined ? [] : besides({ ...body, start: "adjusted", reached: "planted", leave: "crossed", end: "arrived" })),
      ],
    });
  }

  function passed(
    props: ISidestep,
    middle: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanPlay {
    const { strategy, route, width, gap, carriage, manner } = props;
    const side: 1 | -1 = strategy === "sidestepLeft" ? 1 : -1;
    const { moments = [], ...bearing } = carriage;
    return carriedTravel({
      name: "avoidPuddleOrDebris", policy: { family: "walk", decisive: "carried" },
      travel: Base.travel<string>({
        ...route, start: "start", end: "end", ...(manner === undefined ? {} : { manner }),
        // The body passes with its nearer sole the gap away from the edge.
        via: [beyondHazard(middle, route.target, {
          metres: side * (width / 2 + gap), shares: { hipHalfWidth: side, footBreadth: side * 0.5 },
        })],
      }),
      carriage: {
        ...bearing,
        moments: moments.map((moment, i) => i > 0 || moment.gaze !== undefined ? moment : {
          ...moment, gaze: { target: middle, recruit: "head" as const },
        }),
      },
    });
  }

  /** A stride over a puddle, the arms out. The numbers are authored choices. */
  export const LEAP_OVER = {
    strategy: "leapOver",
    gap: 0.05,
    lead: "right",
    steps: { before: 0.7, after: 1.2 },
    lift: 0.14,
    seconds: {
      before: 0.45,
      plant: 0.4,
      cross: 0.55,
      follow: 0.5,
      close: 0.45,
      settle: 0.4,
    },
    body: {
      lean: 6,
      angles: {
        leftUpperArm: [10, 42, 0],
        rightUpperArm: [10, 42, 0],
        leftLowerArm: [18, 0, 0],
        rightLowerArm: [18, 0, 0],
      },
    },
  } as const satisfies Omit<ILeapOver, "hazard" | "to" | "span">;

  /** A glance down before the bend, the shoulders drawn in. The numbers are authored choices. */
  export const SIDESTEP = {
    settle: 0.3,
    release: 0.4,
    angles: { leftShoulder: [5, 0, 0], rightShoulder: [5, 0, 0] },
    moments: [
      { name: "glance", after: 0.05, rise: 0.25, hold: 0.4, fall: 0.25 },
    ],
  } as const satisfies ICarriage;

  function span(): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation: { type: "input", name: "terrain" } };
  }

  function stancePlay(
    name: string,
    operation: IAutoMovieMotionHumanOperand,
  ): IAutoMovieMotionHumanPlay {
    return play(
      name,
      operation,
      {
        phases: [
          { name: "transfer", length: span(), fixed: true, event: false },
        ],
      },
      "end",
    );
  }

  function play(
    name: string,
    terrain: IAutoMovieMotionHumanOperand,
    timing: Clock,
    decisive: string,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: terrain.type, name: "terrain" },
        parts: [],
        policy: { decisive },
      },
      binding: { timing, operands: { terrain } },
    };
  }
}
