import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorGoal,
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
   *
   * @todo Waits for a travel between two surfaces (`between` of the route), which the
   *   compiler refuses. Once it measures the body in the gap, this declaration plays as it
   *   stands.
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

  /** Which way a seated trunk leans, and how far. */
  export interface ILean {
    /** Degrees about the vertical from straight ahead, positive to the performer's left. */
    azimuth: number;

    /** Degrees out of the upright; none at 0. */
    degrees: number;
  }

  /** How the trunk rests on a perch: nearly upright, bent forward at ease, or over to the left. */
  export const PERCHES: Record<"edgePerch" | "casualStepSit" | "sideLean", ILean> = {
    edgePerch: { azimuth: 0, degrees: 4 },
    casualStepSit: { azimuth: 0, degrees: 15 },
    sideLean: { azimuth: 90, degrees: 10 },
  };

  /** Where the hands rest on a perch. */
  export type PerchHands =
    /** Each palm on the edge beside its hip. */
    | { handPose: "braceEdge"; edges: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget> }
    | { handPose: "elbowsOnKnees" | "armsCrossed" | "pockets" };

  /**
   * Sit on an edge or a step, the hands resting as stated, then dismount.
   *
   * With the elbows on the knees the trunk bends on from its style as far as the arms need.
   */
  export function perchAndPropOnSurface(props: PerchHands & {
    style: keyof typeof PERCHES;
    /** Another direction or angle than the style's, such as a lean to the right. */
    lean?: Partial<ILean>;
    /** The edge the pelvis takes. */
    seat: IAutoMovieMotionFrameTarget;
    /** Cross the ankles: the foot that goes over the other one, and the frame its sole takes. */
    crossedAnkles?: { over: AutoMovieHumanSide; at: IAutoMovieMotionFrameTarget };
    /** Seconds down to the edge, and from the first touch until the weight is on it. */
    lowerSeconds: number;
    settleSeconds: number;
    holdSeconds: number;
    /** Seconds to stand again; stays seated when absent. */
    dismountSeconds?: number;
  }): IAutoMovieMotionHumanPlay {
    const { handPose, crossedAnkles } = props;
    const stays = props.dismountSeconds === undefined;
    const release = stays ? "end" : "rise";
    const { azimuth, degrees } = { ...PERCHES[props.style], ...props.lean };
    const elbows = handPose === "elbowsOnKnees" ? SIDES.map(onKnee) : [];
    const parts: Operand[] = degrees === 0 && elbows.length === 0 ? [] : [AutoMovieMotionHumanTrunk.lean({
      ...(degrees === 0 ? {} : { toward: { type: "heading", azimuth }, angle: degrees }),
      ...(elbows.length === 0 ? {} : { within: elbows }),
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
          side, stages: [{ type: "goal", start: "seated", end: release, goal: onKnee(side) }],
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
    if (crossedAnkles !== undefined)
      parts.push(AutoMovieMotionHumanReach.leg({
        side: crossedAnkles.over, stages: [{
          type: "goal", start: "seated", end: release,
          goal: {
            effector: { type: "foot", side: crossedAnkles.over },
            target: crossedAnkles.at, align: "frame",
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

  /**
   * Put one foot up on a step and rest on it, bent over a forearm across the thigh where
   * that is asked.
   */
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
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "forearm", side: foot },
      target: { type: "site", site: foot === "left" ? "thighFrontLeft" : "thighFrontRight" },
      align: "contact",
    };
    // @todo Waits for a lean that keeps the goal of a forearm within reach (`within` plays
    // only for the head, the chest and the back). Then this declaration plays as it stands.
    const parts: Operand[] = props.forearmOnThigh ? [
      AutoMovieMotionHumanTrunk.lean({
        within: [goal], start: "start", end: "end",
        rise: { start: "start", end: "rest" }, fall: { start: "relax", end: "end" },
      }),
      AutoMovieMotionHumanReach.arm({
        side: foot, back: "end", stages: [{ type: "goal", start: "rest", end: "relax", goal }],
      }),
    ] : [];
    return supported("footPropAndStepRest", base, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "rest", length: props.hold, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ], parts, "rest");
  }

  /**
   * An elbow set down on the knee of its own side.
   *
   * @todo Waits for a lean that keeps the goal of an elbow within reach (`within` plays only
   *   for the head, the chest and the back). Then the lean of the perch plays as it stands.
   */
  function onKnee(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "elbow", side },
      target: { type: "site", site: side === "left" ? "kneeLeft" : "kneeRight" }, align: "contact",
    };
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
