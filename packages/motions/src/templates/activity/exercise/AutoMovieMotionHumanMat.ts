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
  IAutoMovieMotionTarget,
  IAutoMovieMotionTargetProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

type IContact = Omit<IAutoMovieMotionHumanBase.ISupportContact<string>, "start" | "end">;
type IKey = IAutoMovieMotionHumanBase.ISupportKey<string>;
type IPhase = IAutoMovieMotionHumanPhases.IPhase;

/** Bodyweight and loaded exercises with one clock for all bearing surfaces. */
export namespace AutoMovieMotionHumanMat {
  /** Plant the hands, kick back, touch the chest down, press, tuck and jump. */
  export function burpee(props: IAutoMovieMotionHumanConditioning.IBurpee): IAutoMovieMotionHumanPlay {
    const { timing, palms, toes, footLift } = props;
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
            { effector: { type: "hand", side }, target: palms[side], start: "palms", end: "drive" },
            {
              effector: { type: "foot", side, point: "toe" },
              target: toes[side], start: "plank", end: "tuck", lift: footLift,
            },
            { effector: { type: "foot", side }, start: "drive", end: "takeoff", lift: footLift },
            { effector: { type: "foot", side }, start: "landed", end: "next" },
          ],
        ),
        { effector: { type: "chest" }, target: props.floor, start: "chest", end: "press" },
      ],
      keys: [
        { time: "enter", posture: "entered" },
        { time: "palms", posture: props.crouch },
        { time: "plank", posture: props.plank },
        { time: "chest", posture: props.bottom, stop: true },
        ...(timing.hold === 0 ? [] : [{ time: "press", posture: props.bottom, stop: true }]),
        { time: "tuck", posture: props.plank },
        { time: "drive", posture: props.crouch },
        { time: "takeoff", posture: "entered" },
        { time: "landed", posture: "entered" },
        { time: "absorbed", posture: props.crouch },
        { time: "stood", posture: "entered" },
      ],
      balance: "free", ends: "standing",
      flights: [{ start: "takeoff", end: "landed" }],
    }, `landed${props.count}`, {
      count: props.count, first: "enter", last: "absorbed", boundary: "next",
    });
  }

  /** Keep the entered lead grip, take the second grip and pause the shaft against the sternum. */
  export function benchPress(props: IAutoMovieMotionHumanGymMachine.IBenchPress): IAutoMovieMotionHumanPlay {
    const { prop, lead, frame, supportGrip, lockout, chest, count, on } = props;
    const rested: Pick<IAutoMovieMotionHumanCustody.IKey, "against" | "pose"> = {
      pose: chest,
      against: { site: supportGrip, target: { type: "site", site: "sternum" } },
    };
    const supine: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: -90, joints: { spine: { flexion: 0 }, chest: { flexion: 0 } },
    };
    return {
      name: "benchPress",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "bench", operation: "support" },
        parts: [{ type: "input", name: "bar", operation: "custodyMove", over: ["base"] }],
        policy: { decisive: "locked" },
      },
      binding: {
        cycle: { count, first: "lower", last: "press", boundary: "next" },
        timing: { phases: [
          { name: "prepare", length: props.enter, fixed: true },
          { name: "lower", length: props.lower, fixed: true },
          { name: "chest", length: props.hold, fixed: true },
          { name: "press", length: props.press, fixed: true },
          { name: "locked", length: 0 },
        ] },
        operands: {
          bench: AutoMovieMotionHumanBase.support({
            contacts: [...feet, { effector: { type: "back" }, target: on, start: "lower1" }],
            keys: [{ time: "lower1", posture: supine }, { time: "end", posture: supine }],
            balance: "free", ends: "lying",
          }),
          bar: AutoMovieMotionHumanCustody.move<string>({
            prop, frame, lead,
            path: [
              { time: "lower", pose: lockout },
              { time: "chest", ...rested },
              ...(props.hold === 0 ? [] : [{ time: "press", ...rested }]),
              { time: "locked", pose: lockout },
            ],
            turnsAbout: supportGrip, recourse: [],
            support: {
              side: AutoMovieMotionHumanDominance.other(lead),
              site: supportGrip, freedom: { type: "fixed" }, start: "lower1",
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
    /** Pitch of the lowered trunk in degrees: 0 upright, -90 level on the back. */
    loweredPitch: number;
  }

  /** Keep the upper back on the edge until the last descent ends. */
  export function hipThrust(props: IHipThrust): IAutoMovieMotionHumanPlay {
    const low: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: props.loweredPitch, joints: {},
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
    | { variant: "wide"; spread: number }
    | { variant: "incline" | "decline"; on: IAutoMovieMotionTarget }
    | { variant: "standard" | "pike" }
  );

  export interface IPush extends IFront {
    count: number;
    lower: number;
    press: number;
    /** Desired elbow flexion at the low point, in degrees. */
    elbow: number;
  }

  /** Both wrists bear under straight arms until the hold ends. */
  export function plank(props: IPlank): IAutoMovieMotionHumanPlay {
    return front("plank", props, [
      { name: "plank", length: props.hold },
    ], [
      { time: "plank", posture: straight, stop: true },
      { time: "held", posture: straight, stop: true },
    ], "held");
  }

  /** Turn onto the named palm and outer foot, then return to both palms. */
  export function sidePlank(props: ISidePlank): IAutoMovieMotionHumanPlay {
    const { side } = props;
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      roll: side === "left" ? -90 : 90,
      joints: {
        [`${side}LowerArm`]: { flexion: 0 },
        leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 },
      },
    };
    return front("sidePlank", props, [
      { name: "plank", length: props.turn },
      { name: "sided", length: props.hold },
      { name: "held", length: props.return },
    ], [
      { time: "plank", posture: straight },
      { time: "sided", posture, stop: true },
      { time: "held", posture, stop: true },
      { time: "returned", posture: straight },
    ], "returned", undefined, side);
  }

  /** Lower on the same palm and toe stations that carry the press. */
  export function pushUp(props: IPushUp): IAutoMovieMotionHumanPlay {
    const pike: boolean = props.variant === "pike";
    const top: IAutoMovieMotionHumanPose.IBodyShape = pike ? {
      joints: {
        ...straight.joints,
        leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 },
      },
    } : straight;
    const bottom: IAutoMovieMotionHumanPose.IBodyShape = {
      ...top,
      joints: {
        ...top.joints,
        leftLowerArm: { flexion: props.elbow },
        rightLowerArm: { flexion: props.elbow },
        ...(props.variant === "wide" ? {
          leftUpperArm: { abduction: props.spread },
          rightUpperArm: { abduction: props.spread },
        } : {}),
      },
    };
    return front("pushUp", props, [
      { name: "plank", length: 0 },
      { name: "lower", length: props.lower },
      { name: "bottom", length: props.press },
      { name: "top", length: 0 },
    ], [
      { time: "plank", posture: top },
      { time: "bottom", posture: bottom, stop: true },
      { time: "top", posture: top, stop: true },
    ], "rested", {
      count: props.count, first: "lower", last: "top", boundary: "next",
    }, undefined, props);
  }

  function pairedSurface(
    on: IAutoMovieMotionTarget,
    variant: "incline" | "decline",
    side: AutoMovieHumanSide,
  ): NonNullable<IAutoMovieMotionHumanBase.ISupportContact<string>["target"]> {
    const of: IAutoMovieMotionFrameTarget | undefined =
      on.kind === "prop"
        ? on.point === undefined
          ? { type: "root", entity: on.subject }
          : { type: "site", entity: on.subject, site: on.point }
        : on.kind === "point" && on.frame === "world"
          ? { type: "world", transform: { position: on.at, rotation: { x: 0, y: 0, z: 0, w: 1 } } }
          : undefined;
    if (of === undefined) return on;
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
  export function sunSalutation(props: ISunSalutation): IAutoMovieMotionHumanPlay {
    const { exit, lead } = props;
    const full: IAutoMovieMotionHumanPose.IRangeShare = { type: "jointRange", share: 1 };
    const raised: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: { leftUpperArm: { flexion: full }, rightUpperArm: { flexion: full } },
    };
    const folded: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: {
        leftUpperLeg: { flexion: full }, rightUpperLeg: { flexion: full },
        leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 },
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

  /** Authored accents in a floor set. The compiler fits these preferences to the bearings. */
  export interface ISet {
    count: number;
    enter: number;
    out: number;
    back: number;
    /** Positive seconds of contact at the return before the next effort. */
    reset: number;
    hold: number;
    /** Seconds to rise after resting. Omit to stay down. */
    recover?: number;
    rest: IAutoMovieMotionHumanPose.IBodyShape;
    effort: IAutoMovieMotionHumanPose.IBodyShape;
  }

  /** Curl the shoulders off the floor, keeping the seat and feet down. */
  export function crunch(props: ISet): IAutoMovieMotionHumanPlay {
    return set("crunch", props, "curl", "lower", [seat, ...feet], [seat, back, ...feet]);
  }

  /** Rise to the seated position before lowering the back. */
  export function sitUp(props: ISet): IAutoMovieMotionHumanPlay {
    return set("sitUp", props, "up", "down", [seat, ...feet], [seat, back, ...feet]);
  }

  /** Keep the back and feet down and lift the pelvis. */
  export function gluteBridge(props: ISet): IAutoMovieMotionHumanPlay {
    return set("gluteBridge", props, "bridge", "lower", [back, ...feet], [seat, back, ...feet]);
  }

  /** Raise both straight legs together over the supported pelvis. */
  export function lyingLegRaise(props: ISet): IAutoMovieMotionHumanPlay {
    return set("lyingLegRaise", props, "raise", "lower", [seat, back], [seat, back], {
      ...props.effort, pitch: -90,
      joints: {
        ...props.effort.joints,
        leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 },
        leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 },
      },
    });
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
    return diagonal("mountainClimber", props, "left", "leftBack", "right", "rightBack",
      [leftHand, rightHand, rightToe], [leftHand, rightHand, leftToe],
      [leftHand, rightHand, leftToe, rightToe], [leftHand, rightHand]);
  }

  /** Reach the right hand and left leg together, then exchange diagonals. */
  export function birdDog(props: ISet): IAutoMovieMotionHumanPlay {
    return diagonal("birdDog", props, "reachRight", "returnRight", "reachLeft", "returnLeft",
      [leftHand, rightKnee], [rightHand, leftKnee],
      [leftHand, rightHand, leftKnee, rightKnee]);
  }

  function set(
    name: string, props: ISet, high: string, low: string,
    working: readonly IContact[], resting: readonly IContact[],
    effort: IAutoMovieMotionHumanPose.IBodyShape = props.effort,
  ): IAutoMovieMotionHumanPlay {
    return row(name, props, [
      { name: "move", length: props.out },
      { name: high, length: props.hold },
      { name: "return", length: props.back },
      { name: low, length: props.reset },
    ], [
      { time: "move", posture: props.rest, stop: true },
      { time: high, posture: effort, stop: true },
      ...(props.hold === 0 ? [] : [{ time: "return", posture: effort, stop: true }]),
      { time: low, posture: props.rest, stop: true },
    ], [
      { time: "move", contacts: working },
      { time: low, contacts: resting },
    ], high);
  }

  function alternating(name: string, props: ISet, contacts: readonly IContact[]): IAutoMovieMotionHumanPlay {
    return row(name, props, [
      { name: "turn", length: props.out },
      { name: "left", length: props.hold },
      { name: "across", length: props.back },
      { name: "right", length: props.hold },
      { name: "centre", length: props.reset },
    ], [
      { time: "turn", posture: props.rest },
      { time: "left", posture: props.effort, mirrored: true, stop: true },
      ...(props.hold === 0 ? [] : [{ time: "across", posture: props.effort, mirrored: true, stop: true }]),
      { time: "right", posture: props.effort, stop: true },
      ...(props.hold === 0 ? [] : [{ time: "centre", posture: props.effort, stop: true }]),
      { time: props.recover === undefined ? "end" : "recover", posture: props.rest },
    ], [{ time: "turn", contacts }], "right");
  }

  function diagonal(
    name: string, props: ISet, first: string, one: string, second: string, two: string,
    a: readonly IContact[], b: readonly IContact[], rest: readonly IContact[],
    transfer?: readonly IContact[],
  ): IAutoMovieMotionHumanPlay {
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
      { time: "move", posture: props.rest },
      { time: first, posture: props.effort },
      ...(props.hold === 0 ? [] : [{ time: "backFirst", posture: props.effort }]),
      { time: one, posture: props.rest },
      { time: "exchange", posture: props.rest },
      { time: second, posture: props.effort, mirrored: true },
      ...(props.hold === 0 ? [] : [{ time: "backSecond", posture: props.effort, mirrored: true }]),
      { time: two, posture: props.rest },
    ], [
      { time: "move", contacts: a },
      { time: one, contacts: rest },
      { time: "exchange", contacts: b },
      { time: two, contacts: rest },
    ], second, transfer);
  }

  function row(
    name: string, props: ISet, phases: readonly [IPhase, ...IPhase[]],
    keys: readonly IKey[], stances: readonly IAutoMovieMotionHumanPartSupport.IStance<string>[],
    decisive: string,
    transfer?: readonly IContact[],
  ): IAutoMovieMotionHumanPlay {
    const enterPhases: readonly IPhase[] = transfer === undefined
      ? [{ name: "enter", length: props.enter }]
      : [
          { name: "enter", length: { type: "part", of: props.enter, share: 0.5 }, event: false },
          { name: "palms", length: { type: "part", of: props.enter, share: 0.5 }, event: false },
        ];
    const enteredStances: readonly IAutoMovieMotionHumanPartSupport.IStance<string>[] =
      transfer === undefined ? stances : [{ time: "palms", contacts: transfer }, ...stances];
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
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "body", operation: "support" },
        parts: [], policy: { decisive },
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

const straight: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 },
    leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 },
    leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 },
    spine: { flexion: 0 }, chest: { flexion: 0 },
  },
};
const seat: IContact = { effector: { type: "pelvis", point: "seat" } };
const back: IContact = { effector: { type: "back" } };
const leftHand: IContact = { effector: { type: "hand", side: "left" } };
const rightHand: IContact = { effector: { type: "hand", side: "right" } };
const leftKnee: IContact = { effector: { type: "knee", side: "left" } };
const rightKnee: IContact = { effector: { type: "knee", side: "right" } };
const leftToe: IContact = { effector: { type: "foot", side: "left", point: "toe" } };
const rightToe: IContact = { effector: { type: "foot", side: "right", point: "toe" } };
