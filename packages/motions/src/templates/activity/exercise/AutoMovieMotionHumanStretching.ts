import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanStretch,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { longStance } from "../../../internal/play/longStance";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Stretches of a standing body, from an entered long sit and from a supine rest. */
export namespace AutoMovieMotionHumanStretching {
  /** Retain both heel contacts while folding out of a long sit. */
  export function seatedFold(
    props: IAutoMovieMotionHumanFloorStretch.IFold,
  ): IAutoMovieMotionHumanPlay {
    return fold("seatedFold", props);
  }

  /** Place the opposite sole against the extended leg's inner thigh. */
  export function hurdlerStretch(
    props: IAutoMovieMotionHumanFloorStretch.IHurdler,
  ): IAutoMovieMotionHumanPlay {
    return fold("hurdlerStretch", props, props);
  }

  /** The partner takes the calf at reachEnd1 and lets go at release. */
  export function pnfHamstring(
    props: IAutoMovieMotionHumanFloorStretch.IPnf,
  ): IAutoMovieMotionHumanPlay {
    function raised(hip: number): IAutoMovieMotionHumanExerciseKey.IShape {
      return { [props.side]: { hip, knee: 0 } };
    }
    const first = raised(props.initial);
    const second = raised(props.relaxed);
    return supported("pnfHamstring", "reachEnd2", [
      { name: "raise", length: props.raise },
      { name: "reachEnd1", length: props.acquire },
      { name: "contract", length: props.contract },
      { name: "relax", length: props.deepen },
      { name: "reachEnd2", length: props.hold },
      { name: "release", length: props.release },
    ], {
      ends: "lying",
      contacts: [{ effector: { type: "back" } }],
      keys: [
        { time: "reachEnd1", posture: first, stop: true },
        { time: "relax", posture: first, stop: true },
        { time: "reachEnd2", posture: second, stop: true },
        ...(props.hold === 0 ? [] : [{ time: "release", posture: second, stop: true }]),
        { time: "end", posture: "entered", stop: true },
      ],
    });
  }

  /** Authored range and timing for a standing lateral bend. */
  export interface ILateral {
    kind: Extract<IAutoMovieMotionHumanStretch.Kind, "neckSide" | "overheadSide">;
    side: AutoMovieHumanSide;
    /** Share of the joint range toward the opposite shoulder. */
    share: number;
    enter: number;
    hold: number;
    release: number;
    manner?: IAutoMovieMotionManner;
  }

  /** The overhead pose also names the arm elevation and elbow flexion in degrees. */
  export interface IOverhead extends ILateral {
    kind: "overheadSide";
    shoulder: number;
    elbow: number;
  }

  /**
   * Both feet stay planted while the upper body bends away from the named side.
   *
   * @todo Waits for a full forward raise of an arm that keeps its neutral twist. Then the author
   *   of an overhead bend also chooses whether the arms rise sideways, as now, or ahead.
   */
  export function stretch(
    props: IOverhead | (ILateral & { kind: "neckSide" }),
  ): IAutoMovieMotionHumanPlay {
    const bend: IAutoMovieMotionHumanPose.IJointShape = {
      abduction: {
        type: "jointRange",
        share: props.side === "left" ? props.share : -props.share,
      },
    };
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: props.kind === "neckSide"
        ? { neck: bend, head: bend }
        : {
            spine: bend, chest: bend,
            // The arms rise sideways: raised forward, an arm turns about its
            // own axis and could not keep its neutral twist overhead.
            leftUpperArm: { abduction: props.shoulder },
            rightUpperArm: { abduction: props.shoulder },
            leftLowerArm: { flexion: props.elbow },
            rightLowerArm: { flexion: props.elbow },
          },
    };
    return supported("stretch", "reachEnd", [
      { name: "enter", length: props.enter },
      { name: "reachEnd", length: props.hold, still: true },
      { name: "release", length: props.release },
    ], {
      ends: "standing",
      contacts: [
        { effector: { type: "foot", side: "left" } },
        { effector: { type: "foot", side: "right" } },
      ],
      keys: [
        { time: "reachEnd", posture, stop: true },
        ...(props.hold === 0 ? [] : [{ time: "release", posture, stop: true }]),
        { time: "end", posture: "entered", stop: true },
      ],
    }, props.manner);
  }

  /** What every standing stretch below states. */
  export interface IHeld extends IAutoMovieMotionHumanTemplateParams {
    /** The head, the trunk, the face and the gaze in the pose; still when absent. */
    readonly body?: besides.IBody;
  }

  /**
   * Stretch the calf of the leg that steps behind: its knee stays straight and
   * its heel down while the front knee bends and the body inclines over the front
   * foot, nearer the line of the leg behind.
   *
   * @param props The leg, the stance, the front knee, the incline and the times.
   * @returns The play. The foot is down behind at `stepped`, the stretch stands from
   *   `posed` to `posedLeave`, and the foot is back at `closed`.
   */
  export function calfStretch(props: ICalf): IAutoMovieMotionHumanPlay {
    const { side, backThighs, kneeDegrees, leanDegrees, body, manner } = props;
    return supportedPlay({
      name: "calfStretch", ...(manner === undefined ? {} : { manner }),
      ...longStance({
        ...props, strideThighs: -backThighs,
        posture: {
          pitch: leanDegrees, yaw: 0,
          joints: {
            [`${AutoMovieMotionHumanSide.other(side)}LowerLeg`]: { flexion: kneeDegrees },
            [`${side}LowerLeg`]: { flexion: 0 },
          },
        },
      }),
      work: besides({ ...body, ...POSED }),
    });
  }

  /** The parameters of {@link calfStretch}. */
  export interface ICalf extends IHeld, longStance.IStance {
    /** The leg that steps behind and is stretched. */
    readonly side: AutoMovieHumanSide;

    /** Thigh lengths the foot steps behind. */
    readonly backThighs: number;

    /** Degrees the front knee bends. */
    readonly kneeDegrees: number;

    /**
     * Degrees the pelvis and the trunk incline ahead together. The thigh behind goes as
     * much less far behind the hip.
     */
    readonly leanDegrees: number;
  }

  /**
   * Lean sideways over the front one of two straight legs, with the arms in one
   * line and the eyes on the upper hand: the triangle.
   *
   * @param props The front leg, the stance, the lean and the times.
   * @returns The play. The foot is down ahead at `stepped`, the pose stands from
   *   `posed` to `posedLeave`, and the foot is back at `closed`.
   */
  export function trianglePose(props: ITriangle): IAutoMovieMotionHumanPlay {
    const { side, leanDegrees, body, manner } = props;
    const level: IAutoMovieMotionHumanPose.IJointShape = { abduction: 90 };
    const straight: IAutoMovieMotionHumanPose.IJointShape = { flexion: 0 };
    return supportedPlay({
      name: "trianglePose", ...(manner === undefined ? {} : { manner }),
      ...longStance({
        ...props,
        posture: {
          // The pelvis opens to the side of the back foot.
          pitch: 0, yaw: side === "left" ? -90 : 90,
          joints: {
            leftUpperArm: level, rightUpperArm: level, leftLowerArm: straight, rightLowerArm: straight,
            leftLowerLeg: straight, rightLowerLeg: straight,
          },
        },
      }),
      work: [
        // Ahead is sideways for the opened trunk.
        AutoMovieMotionHumanTrunk.lean<string>({
          toward: { type: "heading", azimuth: 0 }, angle: leanDegrees, share: "rhythm",
          start: "stepped", end: "stepBack",
          rise: { start: "stepped", end: "posed" }, fall: { start: "posedLeave", end: "stepBack" },
        }),
        ...besides({
          gaze: {
            target: { type: "site", site: sided("middleTip", AutoMovieMotionHumanSide.other(side)) }, recruit: "head",
          },
          ...body, ...POSED,
        }),
      ],
    });
  }

  /** The parameters of {@link trianglePose}. */
  export interface ITriangle extends IHeld, longStance.IStance {
    /** The foot that steps ahead, over which the trunk leans. */
    readonly side: AutoMovieHumanSide;

    /** Thigh lengths the foot steps ahead. */
    readonly strideThighs: number;

    /** Degrees the toes of the back foot turn out. */
    readonly turnOutDegrees: number;

    /** Degrees the trunk leans over the front leg, shared by the hips and the spine. */
    readonly leanDegrees: number;
  }

  /**
   * Stretch the front of a thigh: standing on the other leg, the heel is drawn up
   * behind, the toes pointed, and the hand of the same side holds the foot there.
   *
   * @param props The leg, how far it bends and the times.
   * @returns The play. The foot leaves at `lifted`, the stretch stands from `posed` to
   *   `posedLeave`, and the foot lands at `landed`.
   */
  export function quadricepsStretch(
    props: IQuadriceps,
  ): IAutoMovieMotionHumanPlay {
    const { side, kneeShare, pointShare, hipDegrees, holdSeconds, pace, body, manner } = props;
    const stands: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: 0,
      joints: {
        [`${side}UpperLeg`]: { flexion: -hipDegrees, abduction: 0 },
        [`${side}LowerLeg`]: {
          flexion: { type: "jointRange", share: kneeShare },
        },
        [`${side}Foot`]: { flexion: { type: "jointRange", share: -pointShare } },
        [`${stands}LowerLeg`]: { flexion: 0 },
      },
    };
    const { operations } = handPhrase({
      beats: [{
        name: "posed", hold: holdSeconds,
        hands: [{
          side, fingers: "fist", touch: true,
          // The fingers close round the foot from its outer edge, so the forearm comes down beside it.
          at: {
            type: "proportional", of: { type: "site", site: sided("footTop", side) }, axes: "of",
            facing: { y: { x: 0, y: 1, z: 0 }, z: { x: side === "left" ? -1 : 1, y: 0, z: 0 } },
          },
        }],
      }],
      back: "landed",
    });
    return supportedPlay({
      name: "quadricepsStretch",
      ...(manner === undefined ? {} : { manner }),
      decisive: "posed",
      phases: [
        { name: "shift", length: pace.shift },
        { name: "lifted", length: pace.raise },
        { name: "posed", length: holdSeconds, still: true },
        { name: "posedLeave", length: pace.lower },
        { name: "landed", length: pace.settle },
      ],
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: [
          { effector: { type: "foot", side: stands } },
          { effector: { type: "foot", side }, end: "lifted" },
          { effector: { type: "foot", side }, start: "landed" },
        ],
        keys: [
          { time: "posed", posture, stop: true },
          { time: "posedLeave", posture, stop: true },
          { time: "end", posture: "entered", stop: true },
        ],
        ends: "standing",
      }),
      work: [...operations, ...besides({ ...body, ...POSED })],
    });
  }

  /** The parameters of {@link quadricepsStretch}. */
  export interface IQuadriceps extends IHeld {
    /** The leg that is bent and the hand that holds its foot. */
    readonly side: AutoMovieHumanSide;

    /**
     * The share of its own full bend the knee is drawn to, the heel toward the seat.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly kneeShare: number;

    /**
     * The share of its own full point the ankle is drawn to, the top of the foot up to the hand.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly pointShare: number;

    /** Degrees the thigh goes behind the hip. */
    readonly hipDegrees: number;

    /**
     * Seconds the stretch stands.
     *
     * @exclusiveMinimum 0
     */
    readonly holdSeconds: number;

    /** Seconds onto the standing leg, of the foot up or down, and back onto both. Each is longer than 0. */
    readonly pace: Readonly<Record<"shift" | "raise" | "lower" | "settle", number>>;
  }

  /**
   * Stretch the back of a shoulder: the arm goes across the chest and the other
   * palm presses it in at the elbow.
   *
   * @param props The arm, how far across it goes and the times.
   * @returns The play. The stretch stands from `posed` to `posedLeave`.
   */
  export function crossBodyStretch(
    props: ICrossBody,
  ): IAutoMovieMotionHumanPlay {
    const { side, across, ahead, enter, holdSeconds, release, body, manner } = props;
    return gesturePlay(
      "crossBodyStretch",
      handPhrase({
        beats: [
          {
            name: "posed",
            approach: enter,
            hold: holdSeconds,
            hands: [
              {
                side,
                fingers: "eased",
                at: {
                  from: { side: "shoulder" },
                  out: -across,
                  up: 0,
                  ahead,
                  fingers: { x: -1, y: 0, z: 0 },
                  palm: { x: 0, y: 0, z: -1 },
                },
              },
              {
                side: AutoMovieMotionHumanSide.other(side),
                fingers: "eased",
                touch: true,
                at: { type: "site", site: sided("elbow", side) },
              },
            ],
          },
        ],
        retract: release,
        ...(manner === undefined ? {} : { manner }),
      }),
      "posed",
      besides({ ...body, ...POSED }),
    );
  }

  /** The parameters of {@link crossBodyStretch}. */
  export interface ICrossBody extends IHeld {
    /** The arm that is stretched. */
    readonly side: AutoMovieHumanSide;

    /** Shoulder half-widths its palm goes across from its own shoulder; the other shoulder is 2 away. */
    readonly across: number;

    /** Forearm lengths the palm stays ahead of the shoulder. */
    readonly ahead: number;

    /** Seconds or steady pace into the stretch. */
    readonly enter: IAutoMovieMotionHumanReachTiming;

    /**
     * Seconds the stretch stands.
     *
     * @exclusiveMinimum 0
     */
    readonly holdSeconds: number;

    /** Seconds or steady pace out of it. */
    readonly release: IAutoMovieMotionHumanReachTiming;
  }

  function fold(
    name: string,
    { bend, enter, hold, release }: IAutoMovieMotionHumanFloorStretch.IFold,
    hurdle?: IAutoMovieMotionHumanFloorStretch.IHurdler,
  ): IAutoMovieMotionHumanPlay {
    const [pitch, lumbar, thoracic] = bend;
    const bent: AutoMovieHumanSide = hurdle?.side === "left" ? "right" : "left";
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch,
      joints: {
        spine: { flexion: lumbar },
        chest: { flexion: thoracic },
        ...(hurdle === undefined
          ? { leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 } }
          : { [`${hurdle.side}LowerLeg`]: { flexion: 0 }, [`${bent}UpperLeg`]: { abduction: hurdle.open } }),
      },
    };
    return supported(name, "reached", [
      { name: "enter", length: enter },
      { name: "reached", length: hold },
      { name: "release", length: release },
    ], {
      ends: "seated",
      contacts: [
        { effector: { type: "pelvis", point: "seat" } },
        ...(["left", "right"] as const).flatMap(
          (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] =>
            hurdle !== undefined && side === bent ? [] : [
              { effector: { type: "foot", side, point: "heel" } },
            ],
        ),
      ],
      ...(hurdle === undefined ? {} : {
        selfContacts: [{
          effector: { type: "foot", side: bent, point: "sole" },
          on: { type: "site", site: hurdle.side === "left" ? "thighInnerLeft" : "thighInnerRight" },
          start: "reached", end: "release",
        }],
      }),
      keys: [
        { time: "reached", posture, stop: true },
        ...(hold === 0 ? [] : [{ time: "release", posture, stop: true }]),
        { time: "end", posture: "entered", stop: true },
      ],
    });
  }

  function supported(
    name: string,
    decisive: string,
    phases: readonly IAutoMovieMotionHumanPhases.IPhase[],
    support: Omit<IAutoMovieMotionHumanBase.ISupport<string>, "phases">,
    manner?: IAutoMovieMotionManner,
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
          phases: manner === undefined
            ? phases.map((phase) => ({ ...phase, fixed: true }))
            : phases,
          ...(manner === undefined ? {} : { manner }),
        },
        operands: { body: AutoMovieMotionHumanBase.support<string>(support) },
      },
    };
  }

  /** The sizes of the standing stretches. The numbers are authored choices. */
  export const STANDING = {
    calf: {
      backThighs: 1.5,
      liftMetres: 0.05,
      kneeDegrees: 45,
      leanDegrees: 20,
    },
    triangle: {
      strideThighs: 2,
      liftMetres: 0.05,
      turnOutDegrees: 80,
      leanDegrees: 55,
    },
    quadriceps: { kneeShare: 1, pointShare: 1, hipDegrees: 0 },
    crossBody: { across: 2.8, ahead: 0.7 },
  } as const;

  const POSED = { reached: "posed", leave: "posedLeave" } as const;
}
