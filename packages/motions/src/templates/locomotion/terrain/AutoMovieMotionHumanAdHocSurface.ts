import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { handGoal } from "../../../internal/social-act/handGoal";
import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

type Operand = IAutoMovieMotionHumanOperand<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Leaning, perching and squeezing past on whatever the scene offers. */
export namespace AutoMovieMotionHumanAdHocSurface {
  /**
   * Walk through a narrow gap, turned as far as the body needs to pass.
   *
   * The compiler measures the body against the gap and refuses one too narrow for the
   * turned body.
   */
  export function braceAndPassTightSpace(props: contactPlay.Timing & {
    /** The walk, with the two surfaces it runs between and the shoulder that goes first. */
    route: IAutoMovieMotionHumanBase.IRoute & Required<Pick<IAutoMovieMotionHumanBase.IRoute, "between">>;
    armTuck: "atSides" | "handsAtChest";
  }): IAutoMovieMotionHumanPlay {
    const parts: Operand[] = [AutoMovieMotionHumanBase.travel({
      ...props.route, armSwing: 0, start: "walk", end: "release",
    })];
    if (props.armTuck === "handsAtChest")
      for (const side of SIDES)
        parts.push(handGoal({
          side, surface: "palm", align: "contact", start: "walk", end: "release",
          target: { type: "site", site: side === "left" ? "chestLeft" : "chestRight" },
        }));
    return contactPlay("braceAndPassTightSpace", props, parts, "walk", "release");
  }

  /** How the trunk and the hands rest on a perch. */
  export const PERCHES = {
    edgePerch: { leanDegrees: 4 },
    casualStepSit: { leanDegrees: 15 },
    sideLean: { leanDegrees: 10 },
  } as const;

  /** Where the hands rest on a perch. */
  export type PerchHands =
    /** Each palm on the edge beside its hip. */
    | { handPose: "braceEdge"; edges: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget> }
    | { handPose: "elbowsOnKnees" | "armsCrossed" | "pockets" };

  /** Sit on an edge or a step, the hands resting as stated, then dismount. */
  export function perchAndPropOnSurface(props: PerchHands & {
    style: keyof typeof PERCHES;
    /** The edge the pelvis takes. */
    seat: IAutoMovieMotionFrameTarget;
    /** Cross the ankles, the right over the left, to this frame. */
    crossedAnkles?: IAutoMovieMotionFrameTarget;
    /** Seconds down to the edge, and from the first touch until the weight is on it. */
    lowerSeconds: number;
    settleSeconds: number;
    holdSeconds: number;
    /** Seconds to stand again; stays seated when absent. */
    dismountSeconds?: number;
  }): IAutoMovieMotionHumanPlay {
    const { handPose } = props;
    const stays = props.dismountSeconds === undefined;
    const release = stays ? "end" : "rise";
    const parts: Operand[] = [AutoMovieMotionHumanTrunk.lean({
      toward: { type: "heading", azimuth: 0 }, angle: PERCHES[props.style].leanDegrees,
      start: "seated", end: release,
    })];
    for (const side of SIDES) {
      const far = side === "left" ? "Right" : "Left";
      const near = side === "left" ? "Left" : "Right";
      if (props.handPose === "braceEdge")
        parts.push(handGoal({
          side, surface: "palm", align: "contact", touch: true, target: props.edges[side],
          start: "seated", end: release,
        }));
      if (handPose === "elbowsOnKnees")
        parts.push(AutoMovieMotionHumanReach.arm({
          side, stages: [{
            type: "goal", start: "seated", end: release,
            goal: {
              effector: { type: "elbow", side },
              target: { type: "site", site: `knee${near}` }, align: "contact",
            },
          }],
        }));
      if (handPose === "armsCrossed")
        parts.push(handGoal({
          side, surface: "palm", align: "contact", start: "seated", end: release,
          target: { type: "site", site: `upperArm${far}` },
        }));
      if (handPose === "pockets")
        parts.push(handGoal({
          side, surface: "palm", align: "contact", start: "seated", end: release,
          target: { type: "site", site: `pocketFront${near}` },
        }));
    }
    if (props.crossedAnkles !== undefined)
      parts.push(AutoMovieMotionHumanReach.leg({
        side: "right", stages: [{
          type: "goal", start: "seated", end: release,
          goal: {
            effector: { type: "foot", side: "right" },
            target: props.crossedAnkles, align: "frame",
          },
        }],
      }));
    return supported("perchAndPropOnSurface", AutoMovieMotionHumanBase.sitDown<string>({
      times: { contact: "contact", seated: "seated" }, seat: props.seat,
    }), [
      { name: "approach", length: props.lowerSeconds, fixed: true, event: false },
      { name: "contact", length: props.settleSeconds, fixed: true },
      { name: "seated", length: props.holdSeconds, fixed: true },
      ...(stays ? [] : [{ name: "rise", length: props.dismountSeconds!, fixed: true }]),
    ], parts, "seated");
  }

  /** Put one foot up on a step and rest on it, a forearm across the thigh. */
  export function footPropAndStepRest(props: contactPlay.Timing & {
    foot: AutoMovieHumanSide;
    /** The step's surface the sole takes. */
    support: IAutoMovieMotionFrameTarget;
    forearmOnThigh: boolean;
  }): IAutoMovieMotionHumanPlay {
    const { foot } = props;
    const standing: AutoMovieHumanSide = foot === "left" ? "right" : "left";
    const base = AutoMovieMotionHumanBase.support<string>({
      contacts: [
        { effector: { type: "foot", side: standing } },
        {
          effector: { type: "foot", side: foot }, target: props.support,
          start: "rest", end: "relax",
        },
      ],
      keys: [
        { time: "start", posture: "entered", stop: true },
        { time: "rest", posture: "entered", stop: true },
        { time: "relax", posture: "entered", stop: true },
        { time: "end", posture: "entered", stop: true },
      ],
      balance: "static", ends: "standing",
    });
    const parts: Operand[] = [];
    if (props.forearmOnThigh)
      parts.push(AutoMovieMotionHumanReach.arm({
        side: foot, back: "end", stages: [{
          type: "goal", start: "rest", end: "relax",
          goal: {
            effector: { type: "forearm", side: foot },
            target: {
              type: "site", site: foot === "left" ? "thighFrontLeft" : "thighFrontRight",
            },
            align: "contact",
          },
        }],
      }));
    return supported("footPropAndStepRest", base, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "rest", length: props.hold, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ], parts, "rest");
  }

  function supported(
    name: string,
    base: Operand,
    phases: { name: string; length: number; fixed: boolean; event?: false }[],
    parts: Operand[],
    decisive: string,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: base.type, name: "support" },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: { decisive },
      },
      binding: { timing: { phases }, operands: { support: base }, groups: { work: parts } },
    };
  }
}
