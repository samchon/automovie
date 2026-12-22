import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import type { ICarriage } from "../../../internal/carriage/ICarriage";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { LENS_FACES } from "../../../internal/showcase/LENS_FACES";
import { LENS_HANDS } from "../../../internal/showcase/LENS_HANDS";
import { lensHand } from "../../../internal/showcase/lensHand";
import { stancePlay } from "../../../internal/stance/stancePlay";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanPortrait as Portrait } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPortrait";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * Poses for a camera: a model's stance, a turn that shows a garment from all sides,
 * and a selfie.
 *
 * Breathing and blinking go on under every pose; they are layers of the performer.
 */
export namespace AutoMovieMotionHumanShowcase {
  /** The faces a pose may name. */
  export const FACES = LENS_FACES;

  /** The places of a free hand a pose may name. */
  export const HANDS = LENS_HANDS;

  /** What the poses for a camera share. */
  export interface IPose extends IAutoMovieMotionHumanTemplateParams {
    /**
     * Seconds into the pose.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Seconds it is kept.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /**
     * Seconds out of it. The pose stays to the action's end when absent.
     *
     * @exclusiveMinimum 0
     */
    retract?: number;

    /** The face, by name or by the author; at rest when absent. */
    expression?: keyof typeof LENS_FACES | IAutoMovieExpressionRecipe;

    /** Degrees the chin goes down, negative up; level with the lens when absent. */
    chin?: number;

    /** The shoulder the head tilts toward, and the degrees; upright when absent. */
    tilt?: { toward: AutoMovieHumanSide; degrees: number };

    /** One free hand on the hip, at the collar or beside the face; it hangs when absent. */
    hand?: lensHand.IProps;

    /** How often a hand with the accent `wave` goes over and back while the pose is kept, and the degrees at the wrist; it is still when absent. */
    waves?: { count: number; degrees: number };
  }

  /** The parameters of {@link modelShowcasePose}. */
  export interface IModelPose extends IPose {
    /** The lens. */
    lens: IAutoMovieMotionFrameTarget;

    /** The side the chest turns to. The leg on that side is behind and bears. */
    toward: AutoMovieHumanSide;

    /** Degrees of the chest off the line to the lens; about 45 for a three-quarter view. */
    turn: number;

    /** How far the hips go over the bearing foot, in half-widths of the hips. */
    share: number;

    /** Degrees the shoulders tilt against the hips. */
    line: number;

    /** Degrees an arm that hangs is let out from the waist; none when absent. */
    daylight?: number;
  }

  /**
   * Stand for a lens like a model: the weight on the back leg, the chest turned
   * off, the face on the lens and one hand placed.
   *
   * @param props The lens, the turn, the weight, the hand, the face and the times.
   * @returns The play. The pose is there from `stroke` to `strokeLeave`, or to the
   *   end without `retract`.
   */
  export function modelShowcasePose(props: IModelPose): IAutoMovieMotionHumanPlay {
    const { lens, toward, turn, share, line, daylight, hand } = props;
    const window = windowOf(props);
    return posed("modelShowcasePose", props, lens, [
      ...Portrait.contrapposto<string>({ ...window, over: toward, share, line }),
      Portrait.turn<string>({ ...window, lens, degrees: toward === "left" ? turn : -turn }),
      ...(daylight === undefined ? [] : (["left", "right"] as const).filter((side) => side !== hand?.side)
        .map((side) => Portrait.daylight<string>({ ...window, side, degrees: daylight }))),
    ]);
  }

  /** A model's poses. The author names the lens. The numbers are authored choices. */
  export const MODEL_SHOWCASE_POSE = {
    /** One hand on the hip behind. */
    editorial: {
      toward: "left", turn: 45, share: 0.7, line: 6, chin: 3, daylight: 8, expression: "confident",
      hand: { side: "left", accent: "hip" }, approach: 0.9, hold: 3, retract: 0.8,
    },

    /** One hand at the collar, the turn smaller. */
    lapel: {
      toward: "right", turn: 30, share: 0.5, line: 4, chin: 5, daylight: 6, expression: "confident",
      hand: { side: "left", accent: "collar" }, approach: 0.8, hold: 3, retract: 0.8,
    },
  } as const satisfies Record<string, Omit<IModelPose, "lens">>;

  /** The parameters of {@link turnaroundShowcase}. */
  export interface ITurnaround extends IAutoMovieMotionHumanTemplateParams {
    /** The lens. The performer faces it as the turn starts. */
    lens: IAutoMovieMotionFrameTarget;

    /** The side the turn goes to. */
    toward: AutoMovieHumanSide;

    /**
     * Seconds the arms take to open and to close.
     *
     * @exclusiveMinimum 0
     */
    open: number;

    /**
     * Seconds of a quarter turn, made in two steps.
     *
     * @exclusiveMinimum 0
     */
    quarter: number;

    /**
     * Seconds the body stands still at each side, at the back and at the front again.
     *
     * @exclusiveMinimum 0
     */
    pause: number;

    /** How the arms are held out, such as `raise` for the degrees out from the body. */
    arms: IAutoMovieMotionHumanExerciseKey.ILimb;

    /**
     * Metres a stepping foot clears the floor.
     *
     * @exclusiveMinimum 0
     */
    lift: number;

    /** The face at the front, by name or by the author; a smile when absent. */
    expression?: keyof typeof LENS_FACES | IAutoMovieExpressionRecipe;
  }

  /**
   * Turn round once on the spot with the arms held out, stopping at the side, the
   * back, the other side and the front.
   *
   * Each quarter is two steps. The leading foot opens to the new facing, and the
   * other one is set beside it.
   *
   * @param props The lens, the way round, the times, the arms and the face.
   * @returns The play. It stands at `pause1` to `pause4` and is over with the arms down.
   */
  export function turnaroundShowcase(props: ITurnaround): IAutoMovieMotionHumanPlay {
    const { lens, toward, open, quarter, pause, arms, lift, expression = "smile", manner } = props;
    const sign: number = toward === "left" ? 1 : -1;
    const quarters: readonly number[] = [1, 2, 3, 4];
    const phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "opening", length: open, fixed: true, event: false },
      ...quarters.flatMap((n) => [
        { name: `turn${n}`, length: { type: "part" as const, of: quarter, share: 0.5 }, fixed: true },
        { name: `follow${n}`, length: { type: "part" as const, of: quarter, share: 0.5 }, fixed: true },
        { name: `pause${n}`, length: pause, fixed: true, still: true },
      ]),
      { name: "close", length: open, fixed: true },
    ];
    const next = (n: number): string => n === 4 ? "close" : `turn${n + 1}`;
    // Beside the middle of the spot, which is read as the turn starts.
    const foot = (side: AutoMovieHumanSide, n: number): IAutoMovieMotionFrameTarget => ({
      type: "proportional",
      of: { type: "proportional", of: { type: "root" }, axes: "heading", yaw: n * 90 * sign },
      x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    });
    const contacts = (side: AutoMovieHumanSide): readonly IAutoMovieMotionHumanBase.ISupportContact<string>[] => {
      // The leading foot goes first and lands as the other one leaves.
      const lead: boolean = side === toward;
      const leaves = (n: number): string => lead ? `turn${n}` : `follow${n}`;
      return [
        { effector: { type: "foot", side }, start: "start", end: leaves(1) },
        ...quarters.map((n) => ({
          effector: { type: "foot" as const, side }, target: foot(side, n), lift,
          start: lead ? `follow${n}` : `pause${n}`, end: n === 4 ? "end" : leaves(n + 1),
        })),
      ];
    };
    const shape = (yaw: number): IAutoMovieMotionHumanExerciseKey.IShape =>
      ({ trunk: { yaw: yaw * sign }, both: arms });
    return supportedPlay({
      name: "turnaroundShowcase", phases, decisive: "pause2",
      ...(manner === undefined ? {} : { manner }),
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: [...contacts("left"), ...contacts("right")],
        keys: [
          { time: "start", posture: "entered", stop: true },
          { time: "turn1", posture: shape(0), stop: true },
          ...quarters.flatMap((n) => [
            { time: `follow${n}`, posture: shape((n - 0.5) * 90) },
            { time: `pause${n}`, posture: shape(n * 90), stop: true },
            { time: next(n), posture: shape(n * 90), stop: true },
          ]),
          { time: "end", posture: { trunk: { yaw: 360 * sign } }, stop: true },
        ],
        ends: "standing",
      }),
      work: [
        AutoMovieMotionHumanLook.at<string>({ target: lens, recruit: "head", start: "start", end: "turn1" }),
        AutoMovieMotionHumanLook.at<string>({ target: lens, recruit: "head", start: "follow4", end: "end" }),
        AutoMovieMotionHumanFaceAct.express<string>({
          target: faceOf(expression), intensity: 1, onset: "follow4", hold: "pause4", offset: "close", end: "end",
        }),
      ],
    });
  }

  /** The parameters of {@link portraitSelfiePose}. */
  export interface ISelfie extends IPose {
    /**
     * What films: a camera that stands by itself, a phone in the hand, or a phone on a
     * stick in the hand. The phone films with the camera above its screen, and the
     * stick's clamp is set by the scene. `place` is where the phone's screen or the
     * stick's grip is held; `phoneAt` or `stickAt` of the side when absent.
     */
    camera:
      | { type: "stand"; lens: IAutoMovieMotionFrameTarget }
      | { type: "phone"; phone: string; side: AutoMovieHumanSide; place?: IAutoMovieMotionFrameTarget }
      | { type: "stick"; stick: string; phone: string; side: AutoMovieHumanSide; place?: IAutoMovieMotionFrameTarget };

    /** Degrees the trunk leans toward the lens, above 0. */
    lean: number;
  }

  /**
   * Pose for a selfie, leaning to the lens with the head tilted and the free hand
   * beside the face.
   *
   * @param props The camera, the lean, the head, the free hand, the face and the times.
   * @returns The play. The pose is there from `stroke` to `strokeLeave`, or to the
   *   end without `retract`.
   */
  export function portraitSelfiePose(props: ISelfie): IAutoMovieMotionHumanPlay {
    const { camera, lean, retract } = props;
    const window = windowOf(props);
    const lens: IAutoMovieMotionFrameTarget = camera.type === "stand"
      ? camera.lens
      : { type: "site", entity: camera.phone, site: "screen" };
    return posed("portraitSelfiePose", props, lens, [
      AutoMovieMotionHumanTrunk.lean<string>({
        start: window.start, end: window.end, rise: { start: "start", end: "stroke" },
        ...(retract === undefined ? {} : { fall: { start: window.leave, end: "end" } }),
        // A camera in the hand goes with the trunk, so the lean to it is straight ahead.
        toward: camera.type === "stand" ? { type: "target", target: lens } : { type: "heading", azimuth: 0 },
        angle: lean,
      }),
      ...(camera.type === "stand" ? [] : [AutoMovieMotionHumanReach.arm<string>({
        side: camera.side, ...(retract === undefined ? {} : { back: "end" }),
        stages: [{
          type: "goal", start: "stroke", end: window.leave,
          goal: {
            effector: camera.type === "phone"
              ? { type: "held", prop: camera.phone, site: "screen" }
              : { type: "held", prop: camera.stick, site: "grip" },
            target: camera.place ?? (camera.type === "phone" ? phoneAt(camera.side) : stickAt(camera.side)),
            align: "frame",
          },
        }],
      })]),
    ]);
  }

  /** Selfies. The author names the camera and the free hand's side. The numbers are authored choices. */
  export const PORTRAIT_SELFIE_POSE = {
    /** A wink with the head tilted. */
    playful: { lean: 6, chin: 4, tilt: { toward: "right", degrees: 12 }, expression: "winkRight", approach: 0.7, hold: 2, retract: 0.6 },

    /** A wide smile. */
    bright: { lean: 4, chin: 2, tilt: { toward: "left", degrees: 6 }, expression: "grin", approach: 0.7, hold: 2, retract: 0.6 },
  } as const satisfies Record<string, Omit<ISelfie, "camera">>;

  /** A stance with the face on the lens, one hand placed, and more over it. */
  function posed(
    name: string,
    props: IPose,
    lens: IAutoMovieMotionFrameTarget,
    more: NonNullable<stancePlay.IProps["more"]>,
  ): IAutoMovieMotionHumanPlay {
    const { approach, hold, retract, manner, expression, chin, tilt, hand, waves } = props;
    const waving: ICarriage.ISwing[] = hand?.accent !== "wave" || waves === undefined ? [] : [{
      angles: hand.side === "left" ? { leftHand: [0, waves.degrees, 0] } : { rightHand: [0, waves.degrees, 0] },
      repeat: { count: waves.count, opposite: true },
    }];
    return stancePlay({
      name,
      stance: {
        approach, hold, swings: waving,
        ...(retract === undefined ? {} : { retract }), ...(manner === undefined ? {} : { manner }),
        ...(expression === undefined ? {} : { body: { face: faceOf(expression) } }),
      },
      hands: hand === undefined ? [] : [lensHand(hand)],
      ...(hand?.accent !== "hip" ? {} : {
        arms: { [hand.side]: { elbow: AutoMovieMotionHumanBend.arm(hand.side, "hips", 1, 0) } },
      }),
      more: [
        ...more,
        ...Portrait.face<string>({
          ...windowOf(props), lens,
          ...(chin === undefined ? {} : { chin }), ...(tilt === undefined ? {} : { tilt }),
        }),
      ],
    });
  }

  /** The window of a pose on the instants of its stance. */
  function windowOf({ retract }: Pick<IPose, "retract">): Portrait.IWindow {
    return { start: "start", reached: "stroke", leave: retract === undefined ? "end" : "strokeLeave", end: "end" };
  }

  function faceOf(expression: keyof typeof LENS_FACES | IAutoMovieExpressionRecipe): IAutoMovieExpressionRecipe {
    return typeof expression === "string" ? LENS_FACES[expression] : expression;
  }

  /**
   * The screen of a phone at arm's length, a little above the eyes and out to its
   * side, back at the face. The numbers are authored choices.
   *
   * @param side The hand that holds it.
   * @returns The frame of the screen.
   */
  export function phoneAt(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
    const shoulder: IAutoMovieMotionFrameTarget = { type: "site", site: side === "left" ? "shoulderLeft" : "shoulderRight" };
    const sign: number = side === "left" ? 1 : -1;
    return {
      type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
      x: { from: shoulder, shares: { shoulderHalfWidth: 0.3 * sign } },
      y: { from: { type: "site", site: "forehead" }, shares: { forearm: 0.2 } },
      z: { from: shoulder, shares: { upperArm: 0.85, forearm: 0.8 } },
      // The screen looks back; its width runs to the performer's right.
      facing: { y: { x: -0.45 * sign, y: -0.25, z: -1 }, z: { x: -1, y: 0, z: 0 }, exact: "y" },
    };
  }

  /**
   * The grip of a stick before the shoulder, the stick rising ahead. The numbers
   * are authored choices.
   *
   * @param side The hand that holds it.
   * @returns The frame of the grip.
   */
  export function stickAt(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
    const shoulder: IAutoMovieMotionFrameTarget = { type: "site", site: side === "left" ? "shoulderLeft" : "shoulderRight" };
    const sign: number = side === "left" ? 1 : -1;
    return {
      type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
      x: { from: shoulder, shares: { shoulderHalfWidth: 0.2 * sign } },
      y: { from: shoulder, shares: { forearm: -0.1 } },
      z: { from: shoulder, shares: { upperArm: 0.7, forearm: 0.6 } },
      // The stick runs along +Z of its grip, and its button and clamp face up and back.
      facing: { z: { x: 0.1 * sign, y: 0.45, z: 1 }, y: { x: 0, y: 1, z: -0.45 } },
    };
  }
}
