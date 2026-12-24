import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionTargetProp,
} from "@automovie/interface";

import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type IContact = Omit<IAutoMovieMotionHumanBase.ISupportContact<string>, "start" | "end">;
type IKey = IAutoMovieMotionHumanBase.ISupportKey<string>;
type IPhase = IAutoMovieMotionHumanPhases.IPhase;

/** One line from the shoulders to the heels; the arms are left to the palms. */
const flat: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftLowerLeg: { flexion: 0 },
    rightLowerLeg: { flexion: 0 },
    leftUpperLeg: { flexion: 0 },
    rightUpperLeg: { flexion: 0 },
    spine: { flexion: 0 },
    chest: { flexion: 0 },
  },
};

/** The same line over straight arms. */
const straight: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    ...flat.joints,
    leftLowerArm: { flexion: 0 },
    rightLowerArm: { flexion: 0 },
  },
};

/** A landing taken up by the hips and the knees, as shares of the performer's own ranges; authored. */
const absorbing: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperLeg: { flexion: rangeShare(0.4) },
    rightUpperLeg: { flexion: rangeShare(0.4) },
    leftLowerLeg: { flexion: rangeShare(0.4) },
    rightLowerLeg: { flexion: rangeShare(0.4) },
  },
};

/** Bodyweight and loaded exercises with one clock for all bearing surfaces. */
export namespace AutoMovieMotionHumanMat {
  /**
   * Plant the hands, kick back, touch the chest down, press, tuck and jump.
   *
   * The shapes and the stations are the performer's own when they are absent, so the same
   * declaration plays on any body.
   */
  export function burpee(
    props: IAutoMovieMotionHumanConditioning.IBurpee,
  ): IAutoMovieMotionHumanPlay {
    const { timing, palms, toes, footLift, floor, crouch, plank: long = straight, bottom = flat } = props;
    return play("burpee", [
      { name: "enter", length: timing.enter },
      { name: "palms", length: timing.stretch },
      { name: "plank", length: timing.lower },
      { name: "chest", length: timing.hold },
      { name: "press", length: timing.press },
      { name: "tuck", length: timing.tuck },
      { name: "drive", length: timing.drive },
      { name: "takeoff", length: timing.fly },
      { name: "landed", length: timing.absorb },
      { name: "absorbed", length: timing.return },
      { name: "stood", length: 0 },
    ], {
      contacts: [
        ...(["left", "right"] as const).flatMap(
          (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
            { effector: { type: "foot", side }, start: "enter", end: "palms", lift: footLift },
            {
              effector: { type: "hand", side }, ...(palms === undefined ? {} : { target: palms[side] }),
              start: "palms", end: "drive",
            },
            {
              effector: { type: "foot", side, point: "toe" },
              ...(toes === undefined ? {} : { target: toes[side] }), start: "plank", end: "tuck", lift: footLift,
            },
            { effector: { type: "foot", side }, start: "drive", end: "takeoff", lift: footLift },
            { effector: { type: "foot", side }, start: "landed", end: "next" },
          ],
        ),
        { effector: { type: "chest" }, ...(floor === undefined ? {} : { target: floor }), start: "chest", end: "press" },
      ],
      keys: [
        { time: "enter", posture: "entered" },
        ...(crouch === undefined ? [] : [{ time: "palms", posture: crouch }]),
        { time: "plank", posture: long },
        { time: "chest", posture: bottom, stop: true },
        ...(timing.hold === 0 ? [] : [{ time: "press", posture: bottom, stop: true }]),
        { time: "tuck", posture: long },
        ...(crouch === undefined ? [] : [{ time: "drive", posture: crouch }]),
        { time: "takeoff", posture: "entered" },
        { time: "landed", posture: "entered" },
        { time: "absorbed", posture: crouch ?? absorbing },
        { time: "stood", posture: "entered" },
      ],
      balance: "free", ends: "standing",
      flights: [{ start: "takeoff", end: "landed" }],
    }, `landed${props.count}`, {
      count: props.count, first: "enter", last: "absorbed", boundary: "next",
    });
  }

  /** Keep the entered lead grip, take the second grip and pause the shaft against the sternum. */
  export function benchPress(
    props: IAutoMovieMotionHumanGymMachine.IBenchPress,
  ): IAutoMovieMotionHumanPlay {
    const { prop, lead, frame, supportGrip, lockout, chest, count, on } = props;
    const rested: Pick<IAutoMovieMotionHumanCustody.IKey, "against" | "pose"> = {
      pose: chest,
      against: { site: supportGrip, target: { type: "site", site: "sternum" } },
    };
    const supine: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: -90,
      joints: { spine: { flexion: 0 }, chest: { flexion: 0 } },
    };
    return {
      name: "benchPress",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "bench", operation: "support" },
        parts: [
          {
            type: "input",
            name: "bar",
            operation: "custodyMove",
            over: ["base"],
          },
        ],
        policy: { decisive: "locked" },
      },
      binding: {
        cycle: { count, first: "lower", last: "press", boundary: "next" },
        timing: {
          phases: [
            { name: "prepare", length: props.enter, fixed: true },
            { name: "lower", length: props.lower, fixed: true },
            { name: "chest", length: props.hold, fixed: true },
            { name: "press", length: props.press, fixed: true },
            { name: "locked", length: 0 },
          ],
        },
        operands: {
          bench: AutoMovieMotionHumanBase.support({
            contacts: [
              ...feet,
              { effector: { type: "back" }, target: on, start: "lower1" },
            ],
            keys: [
              { time: "lower1", posture: supine },
              { time: "end", posture: supine },
            ],
            balance: "free",
            ends: "lying",
          }),
          bar: AutoMovieMotionHumanCustody.move<string>({
            prop,
            frame,
            lead,
            path: [
              { time: "lower", pose: lockout },
              { time: "chest", ...rested },
              ...(props.hold === 0 ? [] : [{ time: "press", ...rested }]),
              { time: "locked", pose: lockout },
            ],
            turnsAbout: supportGrip,
            recourse: [],
            support: {
              side: AutoMovieMotionHumanSide.other(lead),
              site: supportGrip,
              freedom: { type: "fixed" },
              start: "lower1",
            },
          }),
        },
      },
    };
  }

  export interface IHipThrust {
    count: number;
    on: IAutoMovieMotionTargetProp;
    enter: number;
    rise: number;
    hold?: number;
    lower: number;
    recover: number;
    /**
     * Degrees the hips bend at the bottom, the seat near the floor. The slope of the trunk follows
     * from the bench, the feet and the performer's own legs.
     *
     * @exclusiveMinimum 0
     */
    hipDegrees: number;
  }

  /** Keep the upper back on the edge until the last descent ends. */
  export function hipThrust(props: IHipThrust): IAutoMovieMotionHumanPlay {
    const low: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: {
        leftUpperLeg: { flexion: props.hipDegrees },
        rightUpperLeg: { flexion: props.hipDegrees },
      },
    };
    const high: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: -90,
      joints: { leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 } },
    };
    return play("hipThrust", [
      { name: "enter", length: props.enter },
      { name: "benchOn", length: 0 },
      { name: "rise", length: props.rise },
      ...(props.hold === undefined || props.hold === 0 ? [] : [{ name: "thrust", length: props.hold }]),
      { name: "lower", length: props.lower },
      { name: "recover", length: props.recover },
      { name: "stood", length: 0 },
    ], {
      contacts: [...feet, { effector: { type: "back" }, target: props.on, start: "benchOn", end: "recover" }],
      keys: [
        { time: "rise", posture: low, stop: true },
        ...(props.hold === undefined || props.hold === 0 ? [] : [{ time: "thrust", posture: high, stop: true }]),
        { time: "lower", posture: high, stop: true },
        { time: "recover", posture: low, stop: true },
        { time: "stood", posture: "entered" },
      ],
      balance: "free", ends: "standing",
    }, `thrust${props.count}`, {
      count: props.count, first: "rise", last: "lower", boundary: "next",
    }, props.hold === undefined || props.hold === 0 ? { lower: "thrust" } : {});
  }

  /** A long front support, entered and left one foot at a time. */
  export interface IFront {
    lead: AutoMovieHumanSide;
    palms: number;
    stepBack: number;
    plank: number;
    /** Swing clearance between the standing and plank stations, metres. */
    footLift: number;
    /** Seconds to step in and rise. Omit to remain supported. */
    exit?: IExit;
  }

  export interface IExit {
    stepIn: number;
    crouch: number;
    stand: number;
  }

  export interface IPlank extends IFront {
    hold: number;
  }

  export interface ISidePlank extends IPlank {
    side: AutoMovieHumanSide;
    turn: number;
    return: number;
  }

  export type PushUpVariant = "standard" | "wide" | "pike" | "incline" | "decline";

  export type IPushUp = IPush & (
    | {
        variant: "wide";
        /**
         * Degrees each straight arm goes out from the shoulder, which decides how wide the palms stand.
         *
         * @exclusiveMinimum 0
         * @exclusiveMaximum 90
         */
        spread: number;
      }
    | {
        variant: "incline" | "decline";
        /** The raised surface: a frame, or a place of a prop. */
        on: IRaised;
      }
    | { variant: "standard" | "pike" }
  );

  /** A surface over the floor that bears the palms or the toes. */
  export type IRaised = IAutoMovieMotionFrameTarget | IAutoMovieMotionTargetProp;

  export interface IPush extends IFront {
    count: number;
    lower: number;
    press: number;
    /** Desired elbow flexion at the low point, in degrees. */
    elbow: number;
  }

  /** Both wrists bear under straight arms until the hold ends. */
  export function plank(props: IPlank): IAutoMovieMotionHumanPlay {
    return front(
      "plank",
      props,
      [{ name: "plank", length: props.hold }],
      [
        { time: "plank", posture: straight, stop: true },
        { time: "held", posture: straight, stop: true },
      ],
      "held",
    );
  }

  /** Turn onto the named palm and outer foot, then return to both palms. */
  export function sidePlank(props: ISidePlank): IAutoMovieMotionHumanPlay {
    const { side } = props;
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      roll: side === "left" ? -90 : 90,
      joints: {
        [`${side}LowerArm`]: { flexion: 0 },
        leftLowerLeg: { flexion: 0 },
        rightLowerLeg: { flexion: 0 },
      },
    };
    return front(
      "sidePlank",
      props,
      [
        { name: "plank", length: props.turn },
        { name: "sided", length: props.hold },
        { name: "held", length: props.return },
      ],
      [
        { time: "plank", posture: straight },
        { time: "sided", posture, stop: true },
        { time: "held", posture, stop: true },
        { time: "returned", posture: straight },
      ],
      "returned",
      undefined,
      side,
    );
  }

  /** Lower on the same palm and toe stations that carry the press. */
  export function pushUp(props: IPushUp): IAutoMovieMotionHumanPlay {
    const pike: boolean = props.variant === "pike";
    const top: IAutoMovieMotionHumanPose.IBodyShape = pike
      ? {
          joints: {
            ...straight.joints,
            leftUpperLeg: { flexion: 90 },
            rightUpperLeg: { flexion: 90 },
          },
        }
      : props.variant === "wide"
        ? {
            joints: {
              ...straight.joints,
              leftUpperArm: { abduction: props.spread },
              rightUpperArm: { abduction: props.spread },
            },
          }
        : straight;
    // The upper arms of a wide set go where the bent elbows over the fixed palms take them.
    const bottom: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: {
        ...(pike ? top : straight).joints,
        leftLowerArm: { flexion: props.elbow },
        rightLowerArm: { flexion: props.elbow },
      },
    };
    return front(
      "pushUp",
      props,
      [
        { name: "plank", length: 0 },
        { name: "lower", length: props.lower },
        { name: "bottom", length: props.press },
        { name: "top", length: 0 },
      ],
      [
        { time: "plank", posture: top },
        { time: "bottom", posture: bottom, stop: true },
        { time: "top", posture: top, stop: true },
      ],
      "rested",
      {
        count: props.count,
        first: "lower",
        last: "top",
        boundary: "next",
      },
      undefined,
      props,
    );
  }

  /** Seconds for each transition, with a separate hold in downward dog. */
  export interface ISunSalutation {
    lead: AutoMovieHumanSide;
    raise: number;
    fold: number;
    stepBack: number;
    plank: number;
    footLift: number;
    lower: number;
    upward: number;
    downward: number;
    hold: number;
    elbow: number;
    exit?: { stepIn: number; fold: number; reach: number; stand: number };
  }

  /** Fold, step back one foot at a time, lower and flow through both dogs. */
  export function sunSalutation(
    props: ISunSalutation,
  ): IAutoMovieMotionHumanPlay {
    const { exit, lead } = props;
    const full: IAutoMovieMotionHumanPose.IRangeShare = {
      type: "jointRange",
      share: 1,
    };
    const raised: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: {
        leftUpperArm: { flexion: full },
        rightUpperArm: { flexion: full },
      },
    };
    const folded: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: {
        leftUpperLeg: { flexion: full },
        rightUpperLeg: { flexion: full },
        leftLowerLeg: { flexion: 0 },
        rightLowerLeg: { flexion: 0 },
      },
    };
    const downward: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: { ...folded.joints, ...raised.joints },
    };
    return play("sunSalutation", [
      { name: "enter", length: props.raise },
      { name: "raised", length: props.fold },
      { name: "palms", length: props.stepBack },
      { name: "stepBack", length: props.plank },
      { name: "plank", length: props.lower },
      { name: "lowered", length: props.upward },
      { name: "upward", length: props.downward },
      { name: "downward", length: props.hold },
      { name: "downwardHeld", length: exit === undefined ? 0 : exit.stepIn },
      ...(exit === undefined ? [] : [
        { name: "stepIn", length: exit.fold },
        { name: "folded", length: exit.reach },
        { name: "reached", length: exit.stand },
        { name: "stood", length: 0 },
      ]),
    ], {
      contacts: (["left", "right"] as const).flatMap(
        (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
          { effector: { type: "foot", side }, end: side === lead ? "palms" : "stepBack" },
          {
            effector: { type: "hand", side }, start: "palms",
            ...(exit === undefined ? {} : { end: "folded" }),
          },
          {
            effector: { type: "foot", side, point: "toe" },
            start: side === lead ? "stepBack" : "plank", lift: props.footLift,
            ...(exit === undefined ? {} : { end: side === lead ? "downwardHeld" : "stepIn" }),
          },
          ...(exit === undefined ? [] : [{
            effector: { type: "foot" as const, side }, start: side === lead ? "stepIn" : "folded", lift: props.footLift,
          }]),
        ],
      ),
      keys: [
        { time: "raised", posture: raised },
        { time: "palms", posture: folded },
        { time: "plank", posture: straight },
        { time: "lowered", posture: { both: { elbow: props.elbow } } },
        { time: "upward", posture: { joints: {
          spine: { flexion: { type: "jointRange", share: -1 } },
          chest: { flexion: { type: "jointRange", share: -1 } },
          leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 },
        } } },
        { time: "downward", posture: downward, stop: true },
        ...(props.hold === 0 ? [] : [{ time: "downwardHeld", posture: downward, stop: true }]),
        ...(exit === undefined ? [] : [
          { time: "folded", posture: folded },
          { time: "reached", posture: raised },
          { time: "stood", posture: "entered" as const },
        ]),
      ],
      ends: exit === undefined ? "leaning" : "standing",
    }, "downward");
  }

  /** A floor set: its seconds, and its two positions where they shall differ from {@link SHAPES}. */
  export interface ISet {
    count: number;
    /** Seconds from standing into the first position. */
    enter: number;
    out: number;
    back: number;
    /** Positive seconds of contact at the return before the next effort. */
    reset: number;
    hold: number;
    /** Seconds to rise after resting. Omit to stay down. */
    recover?: number;
    /** The share of the way in after which the palms are down, in a set on all fours; 0.5 when absent. */
    palms?: number;
    /** The position between two efforts; that of the exercise in {@link SHAPES} when absent. */
    rest?: IAutoMovieMotionHumanPose.IBodyShape;
    /**
     * The position of the effort; that of the exercise in {@link SHAPES} when absent. An alternating
     * set plays it at `right` and its mirror image at `left`.
     */
    effort?: IAutoMovieMotionHumanPose.IBodyShape;
  }

  function pairedSurface(
    on: IRaised,
    variant: "incline" | "decline",
    side: AutoMovieHumanSide,
  ): NonNullable<IAutoMovieMotionHumanBase.ISupportContact<string>["target"]> {
    const of: IAutoMovieMotionFrameTarget = !("kind" in on)
      ? on
      : on.point === undefined
        ? { type: "root", entity: on.subject }
        : { type: "site", entity: on.subject, site: on.point };
    return variant === "incline"
      ? {
          type: "proportional",
          of,
          axes: "heading",
          toward: { type: "root" },
          yaw: 180,
          x: { shares: { shoulderHalfWidth: side === "left" ? -1 : 1 } },
        }
      : {
          type: "proportional",
          of,
          axes: "heading",
          toward: { type: "root" },
          x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
        };
  }

  function front(
    name: string,
    props: IFront,
    work: readonly IPhase[],
    keys: readonly IKey[],
    done: string,
    cycle?: IAutoMovieMotionHumanBinding.ICycle,
    bearing?: AutoMovieHumanSide,
    push?: IPushUp,
  ): IAutoMovieMotionHumanPlay {
    const exit = props.exit;
    return play(name, [
      { name: "enter", length: props.palms },
      { name: "palms", length: props.stepBack },
      { name: "stepBack", length: props.plank },
      ...work,
      ...(exit === undefined ? [{ name: done, length: 0 }] : [
        { name: done, length: exit.stepIn },
        { name: "stepIn", length: exit.crouch },
        { name: "crouched", length: exit.stand },
        { name: "stood", length: 0 },
      ]),
    ], {
      contacts: (["left", "right"] as const).flatMap(
        (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => {
          const first: boolean = side === props.lead;
          const free: boolean = bearing !== undefined && side !== bearing;
          const hands = push?.variant === "incline"
            ? { target: pairedSurface(push.on, "incline", side) } : {};
          const toes = push?.variant === "decline"
            ? { target: pairedSurface(push.on, "decline", side) } : {};
          const palm: IContact = { effector: { type: "hand", side }, ...hands };
          const toe: IContact = { effector: { type: "foot", side, point: "toe" }, lift: props.footLift, ...toes };
          const leave = exit === undefined ? {} : { end: "crouched" };
          const step = exit === undefined ? {} : { end: first ? done : "stepIn" };
          return [
            { effector: { type: "foot", side }, end: first ? "palms" : "stepBack" },
            { ...palm, start: "palms", ...(free ? { end: "plank" } : leave) },
            { ...toe, start: first ? "stepBack" : "plank", ...(free ? { end: "plank" } : step) },
            ...(free ? [
              { ...palm, start: done, ...leave },
              { ...toe, start: done, ...step },
            ] : []),
            ...(exit === undefined ? [] : [{
              effector: { type: "foot" as const, side }, start: first ? "stepIn" : "crouched", lift: props.footLift,
            }]),
          ];
        },
      ),
      keys: exit === undefined ? keys : [...keys, { time: "stood", posture: "entered" }],
      ends: exit === undefined ? "leaning" : "standing",
    }, bearing === undefined ? done : "sided", cycle);
  }

  type IPositions = Readonly<Record<"rest" | "effort", IAutoMovieMotionHumanPose.IBodyShape>>;

  /** On the back, the knees up and the soles flat. */
  const hook: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: -90,
    joints: {
      leftUpperLeg: { flexion: 55 },
      rightUpperLeg: { flexion: 55 },
      leftLowerLeg: { flexion: 110 },
      rightLowerLeg: { flexion: 110 },
    },
  };

  /**
   * The two positions of each set, which the bearings correct on every body. What a position leaves
   * out follows from them. The angles are authored choices.
   */
  export const SHAPES = {
    /** The pelvis stays down and the trunk curls. */
    crunch: {
      rest: hook,
      effort: { pitch: -90, joints: { spine: { flexion: 30 }, chest: { flexion: 25 }, neck: { flexion: 20 } } },
    },
    /** The trunk comes upright over the seat. */
    sitUp: { rest: hook, effort: { pitch: -5, joints: { spine: { flexion: 15 } } } },
    /** One line from the shoulders to the knees. */
    gluteBridge: { rest: hook, effort: { joints: { spine: { flexion: 0 }, leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 } } } },
    lyingLegRaise: {
      rest: {
        pitch: -90,
        joints: { leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 }, leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 } },
      },
      effort: { joints: {} },
    },
    /** Leant back on the seat with the hands together before the chest; the effort turns the trunk to the right. */
    russianTwist: {
      rest: {
        pitch: -40,
        joints: {
          leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 }, leftLowerLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 },
          leftUpperArm: { flexion: 40 }, rightUpperArm: { flexion: 40 }, leftLowerArm: { flexion: 90 }, rightLowerArm: { flexion: 90 },
        },
      },
      effort: {
        pitch: -40,
        joints: {
          spine: { twist: -10 }, chest: { twist: -35 },
          leftUpperArm: { flexion: 40 }, rightUpperArm: { flexion: 40 }, leftLowerArm: { flexion: 90 }, rightLowerArm: { flexion: 90 },
        },
      },
    },
    /** Curled with both feet off the floor; the effort turns the trunk to the right over the right knee. */
    bicycleCrunch: {
      rest: {
        pitch: -75,
        joints: {
          spine: { flexion: 20 }, chest: { flexion: 15 },
          leftUpperLeg: { flexion: 60 }, rightUpperLeg: { flexion: 60 }, leftLowerLeg: { flexion: 60 }, rightLowerLeg: { flexion: 60 },
        },
      },
      effort: {
        pitch: -75,
        joints: {
          spine: { flexion: 20, twist: -10 }, chest: { flexion: 15, twist: -35 },
          rightUpperLeg: { flexion: 95 }, rightLowerLeg: { flexion: 95 }, leftUpperLeg: { flexion: 30 }, leftLowerLeg: { flexion: 10 },
        },
      },
    },
    /** A plank; the effort draws the left knee forward. */
    mountainClimber: {
      rest: straight,
      effort: {
        joints: {
          leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 }, rightLowerLeg: { flexion: 0 },
          leftUpperLeg: { flexion: 95 }, leftLowerLeg: { flexion: 95 },
        },
      },
    },
    /** Hands and knees under a level back; the effort reaches with the right arm and the left leg. */
    birdDog: {
      rest: {
        pitch: 90,
        joints: {
          leftUpperArm: { flexion: 90 }, rightUpperArm: { flexion: 90 },
          leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 }, leftLowerLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 },
        },
      },
      effort: {
        pitch: 90,
        joints: {
          leftUpperArm: { flexion: 90 }, rightUpperArm: { flexion: 170 }, rightLowerArm: { flexion: 0 },
          leftUpperLeg: { flexion: 0 }, leftLowerLeg: { flexion: 0 }, rightUpperLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 },
        },
      },
    },
  } as const satisfies Record<string, IPositions>;

  /** Curl the shoulders off the floor, keeping the seat and feet down. */
  export function crunch(props: ISet): IAutoMovieMotionHumanPlay {
    return set(
      "crunch",
      props,
      "curl",
      "lower",
      [seat, ...feet],
      [seat, back, ...feet],
    );
  }

  /** Rise to the seated position before lowering the back. */
  export function sitUp(props: ISet): IAutoMovieMotionHumanPlay {
    return set(
      "sitUp",
      props,
      "up",
      "down",
      [seat, ...feet],
      [seat, back, ...feet],
    );
  }

  /** Keep the back and feet down and lift the pelvis. */
  export function gluteBridge(props: ISet): IAutoMovieMotionHumanPlay {
    return set(
      "gluteBridge",
      props,
      "bridge",
      "lower",
      [back, ...feet],
      [seat, back, ...feet],
    );
  }

  /** Raise both straight legs together over the supported pelvis. */
  export function lyingLegRaise(props: ISet): IAutoMovieMotionHumanPlay {
    const { effort } = positions("lyingLegRaise", props);
    return set(
      "lyingLegRaise",
      props,
      "raise",
      "lower",
      [seat, back],
      [seat, back],
      {
        ...effort,
        pitch: -90,
        joints: {
          ...effort.joints,
          leftUpperLeg: { flexion: 90 },
          rightUpperLeg: { flexion: 90 },
          leftLowerLeg: { flexion: 0 },
          rightLowerLeg: { flexion: 0 },
        },
      },
    );
  }

  /** Alternate a left and right torso turn above the seat. */
  export function russianTwist(props: ISet): IAutoMovieMotionHumanPlay {
    return alternating("russianTwist", props, [seat, ...feet]);
  }

  /** Alternate the tucked knee with both shoulders and feet off the floor. */
  export function bicycleCrunch(props: ISet): IAutoMovieMotionHumanPlay {
    return alternating("bicycleCrunch", props, [seat]);
  }

  /** Draw each knee forward in turn, bearing on both hands and the opposite toes. */
  export function mountainClimber(props: ISet): IAutoMovieMotionHumanPlay {
    return diagonal(
      "mountainClimber",
      props,
      "left",
      "leftBack",
      "right",
      "rightBack",
      [leftHand, rightHand, rightToe],
      [leftHand, rightHand, leftToe],
      [leftHand, rightHand, leftToe, rightToe],
      [leftHand, rightHand],
    );
  }

  /** Reach the right hand and left leg together, then exchange diagonals. */
  export function birdDog(props: ISet): IAutoMovieMotionHumanPlay {
    return diagonal(
      "birdDog",
      props,
      "reachRight",
      "returnRight",
      "reachLeft",
      "returnLeft",
      [leftHand, rightKnee],
      [rightHand, leftKnee],
      [leftHand, rightHand, leftKnee, rightKnee],
    );
  }

  /** The author's positions, or those of the exercise. */
  function positions(
    name: keyof typeof SHAPES,
    { rest, effort }: ISet,
  ): IPositions {
    return {
      rest: rest ?? SHAPES[name].rest,
      effort: effort ?? SHAPES[name].effort,
    };
  }

  function set(
    name: keyof typeof SHAPES, props: ISet, high: string, low: string,
    working: readonly IContact[], resting: readonly IContact[],
    effort: IAutoMovieMotionHumanPose.IBodyShape = positions(
      name,
      props,
    ).effort,
  ): IAutoMovieMotionHumanPlay {
    const { rest } = positions(name, props);
    return row(name, props, [
      { name: "move", length: props.out },
      { name: high, length: props.hold },
      { name: "return", length: props.back },
      { name: low, length: props.reset },
    ], [
      { time: "move", posture: rest, stop: true },
      { time: high, posture: effort, stop: true },
      ...(props.hold === 0 ? [] : [{ time: "return", posture: effort, stop: true }]),
      { time: low, posture: rest, stop: true },
    ], [
      { time: "move", contacts: working },
      { time: low, contacts: resting },
    ], high);
  }

  function alternating(
    name: keyof typeof SHAPES,
    props: ISet,
    contacts: readonly IContact[],
  ): IAutoMovieMotionHumanPlay {
    const { rest, effort } = positions(name, props);
    return row(name, props, [
      { name: "turn", length: props.out },
      { name: "left", length: props.hold },
      { name: "across", length: props.back },
      { name: "right", length: props.hold },
      { name: "centre", length: props.reset },
    ], [
      { time: "turn", posture: rest },
      { time: "left", posture: effort, mirrored: true, stop: true },
      ...(props.hold === 0 ? [] : [{ time: "across", posture: effort, mirrored: true, stop: true }]),
      { time: "right", posture: effort, stop: true },
      ...(props.hold === 0 ? [] : [{ time: "centre", posture: effort, stop: true }]),
      { time: props.recover === undefined ? "end" : "recover", posture: rest },
    ], [{ time: "turn", contacts }], "right");
  }

  function diagonal(
    name: keyof typeof SHAPES, props: ISet, first: string, one: string, second: string, two: string,
    a: readonly IContact[], b: readonly IContact[], all: readonly IContact[],
    transfer?: readonly IContact[],
  ): IAutoMovieMotionHumanPlay {
    const { rest, effort } = positions(name, props);
    return row(name, props, [
      { name: "move", length: props.out },
      { name: first, length: props.hold },
      { name: "backFirst", length: props.back },
      { name: one, length: props.reset },
      { name: "exchange", length: props.out },
      { name: second, length: props.hold },
      { name: "backSecond", length: props.back },
      { name: two, length: props.reset },
    ], [
      { time: "move", posture: rest },
      { time: first, posture: effort },
      ...(props.hold === 0 ? [] : [{ time: "backFirst", posture: effort }]),
      { time: one, posture: rest },
      { time: "exchange", posture: rest },
      { time: second, posture: effort, mirrored: true },
      ...(props.hold === 0 ? [] : [{ time: "backSecond", posture: effort, mirrored: true }]),
      { time: two, posture: rest },
    ], [
      { time: "move", contacts: a },
      { time: one, contacts: all },
      { time: "exchange", contacts: b },
      { time: two, contacts: all },
    ], second, transfer);
  }

  function row(
    name: string, props: ISet, phases: readonly [IPhase, ...IPhase[]],
    keys: readonly IKey[], stances: readonly IAutoMovieMotionHumanPartSupport.IStance<string>[],
    decisive: string,
    transfer?: readonly IContact[],
  ): IAutoMovieMotionHumanPlay {
    const { palms = 0.5 } = props;
    const enterPhases: readonly IPhase[] = transfer === undefined
      ? [{ name: "enter", length: props.enter }]
      : [
          {
            name: "enter",
            length: { type: "part", of: props.enter, share: palms },
            event: false,
          },
          {
            name: "palms",
            length: { type: "part", of: props.enter, share: 1 - palms },
            event: false,
          },
        ];
    const enteredStances: readonly IAutoMovieMotionHumanPartSupport.IStance<string>[] =
      transfer === undefined
        ? stances
        : [{ time: "palms", contacts: transfer }, ...stances];
    return play(name, [
      ...enterPhases,
      ...phases,
      ...(props.recover === undefined ? [] : [
        { name: "recover", length: props.recover },
        { name: "stood", length: 0 },
      ]),
    ], {
      stances: props.recover === undefined
        ? enteredStances
        : [
            ...enteredStances,
            ...(transfer === undefined ? [] : [{ time: "recover", contacts: transfer }]),
            { time: "stood", contacts: feet },
          ],
      keys: props.recover === undefined ? keys : [...keys, { time: "stood", posture: "entered" }],
      ...(props.recover === undefined ? {} : { ends: "standing" }),
    }, `${decisive}${props.count}`, {
      count: props.count, first: phases[0].name, last: phases[phases.length - 1]!.name, boundary: "next",
    });
  }

  function play(
    name: string,
    phases: readonly IPhase[],
    props: IAutoMovieMotionHumanPartSupport<string>["props"],
    decisive: string,
    cycle?: IAutoMovieMotionHumanBinding.ICycle,
    names?: Readonly<Record<string, string>>,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "body", operation: "support" },
        parts: [],
        policy: { decisive },
      },
      binding: {
        timing: {
          phases: phases.map((phase) => ({ ...phase, fixed: true })),
          ...(names === undefined ? {} : { names }),
        },
        ...(cycle === undefined ? {} : { cycle }),
        operands: { body: AutoMovieMotionHumanBase.supportOnClock(props) },
      },
    };
  }
}

const feet: readonly IContact[] = [
  { effector: { type: "foot", side: "left", point: "sole" } },
  { effector: { type: "foot", side: "right", point: "sole" } },
];

const seat: IContact = { effector: { type: "pelvis", point: "seat" } };
const back: IContact = { effector: { type: "back" } };
const leftHand: IContact = { effector: { type: "hand", side: "left" } };
const rightHand: IContact = { effector: { type: "hand", side: "right" } };
const leftKnee: IContact = { effector: { type: "knee", side: "left" } };
const rightKnee: IContact = { effector: { type: "knee", side: "right" } };
const leftToe: IContact = {
  effector: { type: "foot", side: "left", point: "toe" },
};
const rightToe: IContact = {
  effector: { type: "foot", side: "right", point: "toe" },
};
