import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPartStanceSupport,
  IAutoMovieMotionHumanPartStepLocomote,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep as Step } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Footfalls, stairs and changes of weight-bearing support. */
export namespace AutoMovieMotionHumanTerrain {
  type Stances = IAutoMovieMotionHumanPartStanceSupport.IProps;
  type Contact = IAutoMovieMotionHumanSupport.IContact;
  type Clock = IAutoMovieMotionHumanPhases.ISequence<string, string>;

  export interface IMediumWalk extends Omit<
    IAutoMovieMotionHumanPartStepLocomote.IProps<"start" | "end">,
    "start" | "end" | "mode" | "path" | "straight" | "cycles"
  > {
    to: IAutoMovieVector3;
    via?: readonly IAutoMovieVector3[];
  }

  /** Keep wind, water and deformable ground on the compiler's locomotion request. */
  export function mediumWalk({ to, via, ...p }: IMediumWalk): IAutoMovieMotionHumanPlay {
    const walk = Step.prepareLocomote({ ...p, mode: "walk", path: [...(via ?? []), to] });
    return play("mediumWalk", walk.operation, {
      phases: [{ name: "travel", length: span(), event: false, fixed: true }],
      names: { end: "arrived" },
    }, "arrived");
  }

  /** The selected stance sequence supplies its own timing and support events. */
  export function support(p: Stances | IAutoMovieMotionHumanSupport.ISided<Stances>): IAutoMovieMotionHumanPlay {
    return stancePlay("support", "sided" in p ? AutoMovieMotionHumanReach.side(p.sided.by, Base.support(p.sided.left), Base.support(p.sided.right)) : Base.support(p));
  }

  export interface IScramble extends IAutoMovieMotionHumanSupport.IRow {
    on: IAutoMovieMotionTarget;
    /** Positive seconds to each successive support, including the two free-limb lifts. */
    durations: readonly [
      number, number, number, number,
      number, number, number, number,
    ];
    /** Positive metres above the higher endpoint for the left foot's step onto the ledge. */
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

  /** Plant both palms, free the right foot for the knee, step up, free the knee for the right foot, then rise clear. */
  export function scramble({ durations, lift, insets, ...p }: IScramble): IAutoMovieMotionHumanPlay {
    const palms: Contact[] = [
      { ...top("leftHand"), inset: insets.palms },
      { ...top("rightHand"), inset: insets.palms },
    ];
    const knee: Contact = { ...top("rightKnee"), inset: insets.knee };
    const left: Contact = { ...top("leftFoot"), inset: insets.feet };
    const feet: Contact[] = [left, { ...top("rightFoot"), inset: insets.feet }];
    return stancePlay("scramble", Base.support({
      ...p, ends: { kind: "standing" },
      stances: [
        { contacts: [...floor, ...palms], duration: durations[0], event: "palms" },
        { contacts: [floor[0], ...palms], free: ["rightFoot"], duration: durations[1], event: "rightFootFree" },
        { contacts: [floor[0], ...palms, knee], duration: durations[2], event: "knee" },
        { contacts: [...palms, knee, { ...left, lift }], duration: durations[3], event: "step" },
        { contacts: [...palms, left], free: ["rightKnee"], duration: durations[4], event: "rightKneeFree" },
        { contacts: [...palms, ...feet], duration: durations[5], event: "feet" },
        { contacts: feet, free: ["leftHand", "rightHand"], duration: durations[6], event: "handsFree" },
        { contacts: feet, duration: durations[7], event: "stance3" },
      ],
    }));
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
  export function slideOff({ durations, bear, insets, ...p }: ISlideOff): IAutoMovieMotionHumanPlay {
    const palms = [top("leftHand"), top("rightHand")].map((contact) => ({ ...contact, inset: insets.palms }));
    return stancePlay("slideOff", Base.support({
      ...p, ends: { kind: "standing" },
      stances: [
        { contacts: [{ ...top("seat"), inset: insets.seat }, ...palms], duration: durations[0], event: "braced" },
        { contacts: [...palms, ...floor], duration: durations[1], bear, event: "landed" },
        { contacts: floor, duration: durations[2], event: "standing" },
      ],
    }));
  }

  const floor = [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear" }] as const;
  function top(part: Contact["part"]): Contact {
    return { part, kind: "bear", target: "on" };
  }

  export interface ITraverseStep extends Omit<IAutoMovieMotionHumanBase.IFootfall, "leave" | "time"> {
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
  export function traverse({ steps, settle, ...p }: ITraverse): IAutoMovieMotionHumanPlay {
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
  export function climbStairs({ manner, ...params }: IAutoMovieMotionHumanClimbStairs.IParams): IAutoMovieMotionHumanPlay {
    return play("climbStairs", Step.climb({ ...params, end: "arrived" }), {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "climb", length: { ...span(), end: "arrived" }, event: false },
        { name: "arrived", length: { ...span(), start: "arrived" } },
      ],
    }, "arrived");
  }

  function span(): IAutoMovieMotionHumanOperationLength {
    return { type: "operation", operation: { type: "input", name: "terrain" } };
  }

  function stancePlay(name: string, operation: IAutoMovieMotionHumanOperand): IAutoMovieMotionHumanPlay {
    return play(name, operation, {
      phases: [{ name: "transfer", length: span(), fixed: true, event: false }],
    }, "end");
  }

  function play(name: string, terrain: IAutoMovieMotionHumanOperand, timing: Clock, decisive: string): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: terrain.type, name: "terrain" },
        parts: [], policy: { decisive },
      },
      binding: { timing, operands: { terrain } },
    };
  }
}

