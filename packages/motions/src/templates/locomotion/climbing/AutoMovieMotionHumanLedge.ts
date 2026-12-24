import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanLadderTreeClimb } from "./AutoMovieMotionHumanLadderTreeClimb";

/** Action templates for a grippable ledge with reachable footholds on top. */
export namespace AutoMovieMotionHumanLedge {
  /** A pair of material frames, one for each side of the performer. */
  export interface ITargets {
    /** The left hand or foot's contact frame. */
    left: IAutoMovieMotionFrameTarget;

    /** The right hand or foot's contact frame. */
    right: IAutoMovieMotionFrameTarget;
  }

  /** A hold entered with both hands already on the ledge. */
  export interface IHang {
    /** Grip frames at the rim, with +Y out of the contact surface. */
    grips: ITargets;

    /**
     * Positive hold duration in seconds.
     *
     * @exclusiveMinimum 0
     */
    hold: number;
  }

  /** One two-hand transfer along the same ledge. */
  export interface IShimmy {
    /** Grip frames already held on entry. */
    grips: ITargets;

    /** The next two grip frames along the ledge. */
    next: ITargets;

    /** The hand that moves first. */
    lead: AutoMovieHumanSide;

    /**
     * Positive seconds on both grips before the first release.
     *
     * @exclusiveMinimum 0
     */
    shift: number;

    /**
     * Positive seconds for the leading hand to reach the next grip.
     *
     * @exclusiveMinimum 0
     */
    leadReach: number;

    /**
     * Positive seconds with both hands bearing before the other hand moves.
     *
     * @exclusiveMinimum 0
     */
    transfer: number;

    /**
     * Positive seconds for the following hand to reach its next grip.
     *
     * @exclusiveMinimum 0
     */
    followReach: number;

    /**
     * Positive seconds with both new grips closed before the action ends.
     *
     * @exclusiveMinimum 0
     */
    hold: number;
  }

  /** A ledge ascent with a crouched or standing finish. */
  export interface IAscent {
    /** The rim grips held from entry through the transfer onto the feet. */
    grips: ITargets;

    /** Sole frames on top of the ledge, with +Y up from the surface. */
    feet: ITargets;

    /** The first foot to plant on top. */
    lead: AutoMovieHumanSide;

    /**
     * Positive seconds from the hang to the press over the rim.
     *
     * @exclusiveMinimum 0
     */
    pull: number;

    /**
     * Positive seconds from the press to the first foot plant.
     *
     * @exclusiveMinimum 0
     */
    step: number;

    /**
     * Positive seconds between the first and second foot plants.
     *
     * @exclusiveMinimum 0
     */
    follow: number;

    /**
     * Positive seconds bearing on both feet before releasing the hands.
     *
     * @exclusiveMinimum 0
     */
    transfer: number;

    /**
     * Positive seconds from hand release to the final posture.
     *
     * @exclusiveMinimum 0
     */
    settle: number;

    /** The shoulders and trunk over the rim before either foot plants. */
    pressPose: IAutoMovieMotionHumanExerciseKey.IKey;

    /** The posture at the first foot plant. */
    stepPose: IAutoMovieMotionHumanExerciseKey.IKey;

    /** The posture at the second foot plant, with both grips still closed. */
    transferPose: IAutoMovieMotionHumanExerciseKey.IKey;

    /** The finishing posture, crouched for mantle and upright for climb-up. */
    finishPose: IAutoMovieMotionHumanExerciseKey.IKey;
  }

  /**
   * Hold an existing two-handed ledge hang.
   *
   * Enter with the hands on the given grips and the legs clear. Both grips
   * bear throughout. `hanging` marks entry and opens cuts to a shimmy, mantle,
   * climb-up or drop-down using the same grips. The ending base is hanging.
   *
   * @param props The rim frames and hold duration.
   * @returns The held hang declaration.
   */
  export function hang({ grips, hold }: IHang): IAutoMovieMotionHumanPlay {
    const cut: IAutoMovieMotionHumanInterruptRow = {
      window: { start: "hanging", end: 1 },
      kind: "inertialize",
      entry: 0,
      keep: ["grip"],
    };
    return ledgePlay(
      "hang",
      Base.support<string>({
        contacts: [
          {
            effector: { type: "hand", side: "left" },
            target: grips.left,
            kind: "grip",
          },
          {
            effector: { type: "hand", side: "right" },
            target: grips.right,
            kind: "grip",
          },
        ],
        balance: "free",
        ends: "hanging",
      }),
      { phases: [{ name: "hanging", length: hold, fixed: true }] },
      {
        family: "hang",
        decisive: "hanging",
        interrupts: { any: [cut] },
      },
    );
  }

  /**
   * Shimmy one grip pair along a ledge from an existing hang.
   *
   * The leading hand leaves at `leadRelease` and regrips at `leadGrip`.
   * The following hand stays on its old grip until `followRelease` and
   * regrips at `arrived`. The action ends hanging on the new pair.
   * From `arrived` any action may go on from the new grips.
   *
   * The staggered transfer uses the sequential hand movements studied by
   * Maselli et al. (2025, doi:10.1152/jn.00341.2024) as a contact-order reference.
   * The scene supplies the timing.
   *
   * @param props Both grip pairs, leading hand and phase durations.
   * @returns The transfer declaration, decisive at `arrived`.
   */
  export function shimmy(props: IShimmy): IAutoMovieMotionHumanPlay {
    const { grips, next, lead, shift, leadReach, transfer, followReach, hold } = props;
    const follow: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const cut: IAutoMovieMotionHumanInterruptRow = {
      window: { start: "arrived", end: 1 },
      kind: "inertialize",
      entry: 0,
      keep: ["grip"],
    };
    return ledgePlay(
      "shimmy",
      Base.support<string>({
        contacts: [
          {
            effector: { type: "hand", side: lead },
            target: grips[lead],
            kind: "grip",
            end: "leadRelease",
          },
          {
            effector: { type: "hand", side: lead },
            target: next[lead],
            kind: "grip",
            start: "leadGrip",
          },
          {
            effector: { type: "hand", side: follow },
            target: grips[follow],
            kind: "grip",
            end: "followRelease",
          },
          {
            effector: { type: "hand", side: follow },
            target: next[follow],
            kind: "grip",
            start: "arrived",
          },
        ],
        balance: "free",
        ends: "hanging",
      }),
      {
        phases: [
          { name: "shift", length: shift, fixed: true, event: false },
          { name: "leadRelease", length: leadReach, fixed: true },
          { name: "leadGrip", length: transfer, fixed: true },
          { name: "followRelease", length: followReach, fixed: true },
          { name: "arrived", length: hold, fixed: true },
        ],
      },
      {
        family: "shimmy",
        decisive: "arrived",
        interrupts: { any: [cut] },
      },
    );
  }

  /**
   * Press over a grippable ledge and finish crouched on top.
   *
   * Enter hanging from the rim. At `pressed` the shoulders come over it.
   * Feet plant in order at `leadFootDown` and `bothFeetDown`. The hands
   * stay on their original grips until `handsFree`, after both feet bear.
   * Both feet stay planted through the crouched finish.
   *
   * Maldonado Toro (2017), fig. 2.8, shows the press and crouched top-out.
   * The scene supplies the phase lengths and posture keys.
   *
   * @param props The rim, the top footholds and the crouched finish.
   * @returns The mantle declaration, decisive at `bothFeetDown`.
   */
  export function mantle(props: IAscent): IAutoMovieMotionHumanPlay {
    return ascend(props, "mantle", "crouched");
  }

  /**
   * Climb from a two-handed ledge hang to standing on top.
   *
   * Use the same over-grip route and contact cues as {@link mantle}, with an
   * upright `finishPose`. After `handsFree` the body rises on both feet.
   * The ending base is standing.
   *
   * @param props The rim, the top footholds and the upright finish.
   * @returns The climb-up declaration, decisive at `bothFeetDown`.
   */
  export function climbUp(props: IAscent): IAutoMovieMotionHumanPlay {
    return ascend(props, "climbUp", "standing");
  }

  /**
   * Let go of a ledge and land standing on the ground below.
   *
   * Enter hanging with the legs clear. Both grips carry until `release`, `land`
   * is the touchdown and `arrive` the recovered stance.
   *
   * @param props The seconds held before release and the landing recovery duration.
   * @returns The drop declaration.
   */
  export function dropDown(
    props: AutoMovieMotionHumanLadderTreeClimb.IBranchDrop,
  ): IAutoMovieMotionHumanPlay {
    const drop: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanLadderTreeClimb.dropFromBranch(
      props,
    );
    return {
      ...drop,
      name: "dropDown",
      law: { ...drop.law, policy: { ...drop.law.policy, family: "dropDown" } },
    };
  }

  function ascend(
    props: IAscent,
    name: "mantle" | "climbUp",
    ends: "crouched" | "standing",
  ): IAutoMovieMotionHumanPlay {
    const {
      grips, feet, lead, pull, step, follow, transfer, settle,
      pressPose, stepPose, transferPose, finishPose,
    } = props;
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    return ledgePlay(
      name,
      Base.support<string>({
        contacts: [
          {
            effector: { type: "hand", side: "left" },
            target: grips.left,
            kind: "grip",
            end: "handsFree",
          },
          {
            effector: { type: "hand", side: "right" },
            target: grips.right,
            kind: "grip",
            end: "handsFree",
          },
          {
            effector: { type: "foot", side: lead },
            target: feet[lead],
            kind: "bear",
            start: "leadFootDown",
          },
          {
            effector: { type: "foot", side: trail },
            target: feet[trail],
            kind: "bear",
            start: "bothFeetDown",
          },
        ],
        keys: [
          { time: "pressed", posture: pressPose },
          { time: "leadFootDown", posture: stepPose },
          { time: "bothFeetDown", posture: transferPose },
          { time: "end", posture: finishPose },
        ],
        balance: "free",
        ends,
      }),
      {
        phases: [
          { name: "pull", length: pull, fixed: true, event: false },
          { name: "pressed", length: step, fixed: true },
          { name: "leadFootDown", length: follow, fixed: true },
          { name: "bothFeetDown", length: transfer, fixed: true },
          { name: "handsFree", length: settle, fixed: true },
        ],
      },
      { family: name, decisive: "bothFeetDown" },
    );
  }

  function ledgePlay(
    name: string,
    ledge: IAutoMovieMotionHumanOperand,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    policy: IAutoMovieMotionHumanPlay["law"]["policy"],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: ledge.type, name: "ledge" },
        parts: [],
        policy,
      },
      binding: { timing, operands: { ledge } },
    };
  }
}
