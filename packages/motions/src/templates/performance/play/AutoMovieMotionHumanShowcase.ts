import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICarriage } from "../../../internal/carriage/ICarriage";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { LENS_FACES } from "../../../internal/showcase/LENS_FACES";
import { LENS_HANDS } from "../../../internal/showcase/LENS_HANDS";
import { lensHand } from "../../../internal/showcase/lensHand";
import type { IStance } from "../../../internal/stance/IStance";
import { stancePlay } from "../../../internal/stance/stancePlay";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanPortrait as Portrait } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPortrait";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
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

    /**
     * One free hand: on the hip, at the collar or beside the face by the name of an accent,
     * or at a place of the author's with the author's fingers. It hangs when absent.
     */
    hand?: lensHand.IProps;

    /** How often that hand waves over and back while the pose is kept, and the degrees at the wrist; it is still when absent. */
    waves?: { count: number; degrees: number };
  }

  /** The parameters of {@link modelShowcasePose}. */
  export interface IModelPose extends IPose {
    /** The lens. */
    lens: IAutoMovieMotionFrameTarget;

    /** The side the chest turns to. The leg on that side bears. */
    toward: AutoMovieHumanSide;

    /** That leg's foot set back before it bears, and brought home with the pose; both feet stay where they stand when absent. */
    step?: IStepBack;

    /** Degrees of the chest off the line to the lens; about 45 for a three-quarter view. */
    turn: number;

    /** How far the hips go over the bearing foot, 0 between the feet and 1 over it. */
    share: number;

    /** Degrees the shoulders tilt against the hips. */
    line: number;

    /** Degrees an arm that hangs is let out from the waist; none when absent. */
    daylight?: number;
  }

  /** The bearing foot set back. */
  export interface IStepBack extends Pick<IStance.IStep, "lift" | "load"> {
    /**
     * How far back, in shoulder half-widths.
     *
     * @exclusiveMinimum 0
     */
    back: number;

    /** How far out to its own side, in shoulder half-widths; straight back when absent. */
    out?: number;
  }

  /**
   * Stand for a lens like a model: the weight on one leg, set back if asked, the chest
   * turned off, the face on the lens and one hand placed.
   *
   * @param props The lens, the turn, the feet, the weight, the hand, the face and the times.
   * @returns The play. The pose is there from `stroke` to `strokeLeave`, or to the
   *   end without `retract`. A foot that steps back leaves the floor at `loaded`, and goes home
   *   from `released`.
   */
  export function modelShowcasePose(
    props: IModelPose,
  ): IAutoMovieMotionHumanPlay {
    const { lens, toward, step, turn, share, line, daylight, hand } = props;
    const window = windowOf(props);
    const feet: IStance.IFeet = {
      weight: { side: toward, share },
      ...(step === undefined ? {} : {
        step: { side: toward, out: step.out ?? 0, ahead: -step.back, lift: step.lift, load: step.load },
      }),
    };
    return posed("modelShowcasePose", props, lens, [
      // The spine bends to the right for a positive angle, so the shoulder falls over the hip that bears.
      AutoMovieMotionHumanPose.add<string>({
        start: window.start, end: window.end, rise: { start: window.start, end: window.reached },
        ...(window.leave === window.end ? {} : { fall: { start: window.leave, end: window.end } }),
        angles: { spine: [0, toward === "left" ? -line : line, 0] },
      }),
      Portrait.turn<string>({ ...window, lens, degrees: toward === "left" ? turn : -turn }),
      ...(daylight === undefined ? [] : (["left", "right"] as const).filter((
        side,
      ) => side !== hand?.side)
        .map((side) => Portrait.daylight<string>({ ...window, side, degrees: daylight }))),
    ], feet);
  }

  /** A model's poses. The author names the lens. The numbers are authored choices. */
  export const MODEL_SHOWCASE_POSE = {
    /** The left foot set back under the weight, and one hand on that hip. */
    editorial: {
      toward: "left", step: { back: 0.9, lift: 0.03, load: 0.3 }, turn: 45, share: 0.7, line: 6, chin: 3, daylight: 8, expression: "confident",
      hand: { side: "left", accent: "hip" }, approach: 0.9, hold: 3, retract: 0.8,
    },

    /** Both feet where they stand, one hand at the collar, the turn smaller. */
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
     * Where the turn goes, in order, each farther round than the one before.
     *
     * @minItems 1
     */
    stops: readonly ITurnStop[];

    /** How the arms are held out, such as `raise` for the degrees out from the body. */
    arms: IAutoMovieMotionHumanExerciseKey.ILimb;

    /**
     * Metres a stepping foot clears the floor.
     *
     * @exclusiveMinimum 0
     */
    lift: number;
  }

  /** One facing of a turn, reached in two steps. */
  export interface ITurnStop {
    /**
     * Degrees the body has turned from where it began; 360 is once round.
     *
     * @exclusiveMinimum 0
     */
    degrees: number;

    /**
     * Seconds of each of the two steps.
     *
     * @exclusiveMinimum 0
     */
    step: number;

    /** The body stands still there; it goes straight on when absent. */
    pause?: ITurnPause;
  }

  /** What is shown while a turn stands still. */
  export interface ITurnPause {
    /**
     * Seconds it stands.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;

    /** The head turns to the lens on the last step and stays on it until the body goes on. It faces with the body when absent. */
    lens?: true;

    /** The face, by name or by the author, which comes on the last step; at rest when absent. */
    expression?: keyof typeof LENS_FACES | IAutoMovieExpressionRecipe;
  }

  /**
   * Turn round on the spot with the arms held out, standing still where the author says.
   *
   * Each stop is reached in two steps. The leading foot opens to the new facing, and the
   * other one is set beside it.
   *
   * @param props The lens, the way round, the stops, the arms and the times.
   * @returns The play. The feet leave for a stop at `turn1` and `follow1`, and so on, and the body
   *   stands at `pause1`. After the last stop the arms come down from `close`.
   */
  export function turnaroundShowcase(
    props: ITurnaround,
  ): IAutoMovieMotionHumanPlay {
    const { lens, toward, open, stops, arms, lift, manner } = props;
    const sign: number = toward === "left" ? 1 : -1;
    const phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "opening", length: open, fixed: true, event: false },
      ...stops.flatMap((
        { step, pause },
        i,
      ): readonly IAutoMovieMotionHumanPhases.IPhase<string>[] => [
        { name: `turn${i + 1}`, length: step, fixed: true },
        { name: `follow${i + 1}`, length: step, fixed: true },
        ...(pause === undefined ? [] : [{ name: `pause${i + 1}`, length: pause.seconds, fixed: true, still: true } as const]),
      ]),
      { name: "close", length: open, fixed: true },
    ];
    /** The body goes on from a stop, and it has arrived at one. */
    const goes = (i: number): string => i === stops.length - 1
      ? "close"
      : `turn${i + 2}`;
    const comes = (i: number): string => stops[i]!.pause === undefined
      ? goes(i)
      : `pause${i + 1}`;
    // Beside the middle of the spot, which is read as the turn starts.
    const foot = (
      side: AutoMovieHumanSide,
      degrees: number,
    ): IAutoMovieMotionFrameTarget => ({
      type: "proportional",
      of: {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        yaw: degrees * sign,
      },
      x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    });
    const contacts = (
      side: AutoMovieHumanSide,
    ): readonly IAutoMovieMotionHumanBase.ISupportContact<string>[] => {
      // The leading foot goes first and lands as the other one leaves.
      const lead: boolean = side === toward;
      const leaves = (i: number): string => lead
        ? `turn${i + 1}`
        : `follow${i + 1}`;
      return [
        { effector: { type: "foot", side }, start: "start", end: leaves(0) },
        ...stops.map(({ degrees }, i) => ({
          effector: { type: "foot" as const, side }, target: foot(side, degrees), lift,
          start: lead ? `follow${i + 1}` : comes(i), end: i === stops.length - 1 ? "end" : leaves(i + 1),
        })),
      ];
    };
    const shape = (degrees: number): IAutoMovieMotionHumanExerciseKey.IShape =>
      ({ trunk: { yaw: degrees * sign }, both: arms });
    const last: number = stops[stops.length - 1]!.degrees;
    return supportedPlay({
      name: "turnaroundShowcase", phases, decisive: comes(0),
      ...(manner === undefined ? {} : { manner }),
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: [...contacts("left"), ...contacts("right")],
        keys: [
          { time: "start", posture: "entered", stop: true },
          { time: "turn1", posture: shape(0), stop: true },
          ...stops.flatMap(({ degrees, pause }, i) => pause === undefined
            ? [{ time: goes(i), posture: shape(degrees), ...(i === stops.length - 1 ? { stop: true as const } : {}) }]
            : [{ time: comes(i), posture: shape(degrees), stop: true as const }, { time: goes(i), posture: shape(degrees), stop: true as const }]),
          { time: "end", posture: { trunk: { yaw: last * sign } }, stop: true },
        ],
        ends: "standing",
      }),
      work: [
        AutoMovieMotionHumanLook.at<string>({ target: lens, recruit: "head", start: "start", end: "turn1" }),
        ...stops.flatMap((
          { pause },
          i,
        ): readonly IAutoMovieMotionHumanOperand<string>[] => [
          ...(pause?.lens === undefined ? [] : [AutoMovieMotionHumanLook.at<string>({
            target: lens, recruit: "head", start: `follow${i + 1}`, end: i === stops.length - 1 ? "end" : goes(i),
          })]),
          ...(pause?.expression === undefined ? [] : [AutoMovieMotionHumanFaceAct.express<string>({
            target: faceOf(pause.expression), intensity: 1, onset: `follow${i + 1}`, hold: comes(i),
            offset: goes(i), end: i === stops.length - 1 ? "end" : `follow${i + 2}`,
          })]),
        ]),
      ],
    });
  }

  /** Turns that show a garment. The author names the lens. The numbers are authored choices. */
  export const TURNAROUND_SHOWCASE = {
    /** Once round to the left with a stop at each side, at the back and at the front, where it ends with a smile. */
    allSides: {
      toward: "left", open: 0.6, arms: { raise: 28, shoulder: 8, elbow: 15 }, lift: 0.04,
      stops: [
        { degrees: 90, step: 0.55, pause: { seconds: 0.6 } },
        { degrees: 180, step: 0.55, pause: { seconds: 0.6 } },
        { degrees: 270, step: 0.55, pause: { seconds: 0.6 } },
        { degrees: 360, step: 0.55, pause: { seconds: 0.6, lens: true, expression: "smile" } },
      ],
    },
  } as const satisfies Record<string, Omit<ITurnaround, "lens">>;

  /** The parameters of {@link portraitSelfiePose}. */
  export interface ISelfie extends IPose {
    /**
     * What films: a camera that stands by itself, a phone in the hand, or a phone on a
     * stick in the hand. The phone films with the camera above its screen, and the
     * stick's clamp is set by the scene. `place` is where the phone's screen or the
     * stick's grip is held, such as that of {@link phoneAt} or {@link stickAt}.
     */
    camera:
      | { type: "stand"; lens: IAutoMovieMotionFrameTarget }
      | { type: "phone"; phone: string; side: AutoMovieHumanSide; place: IAutoMovieMotionFrameTarget }
      | { type: "stick"; stick: string; phone: string; side: AutoMovieHumanSide; place: IAutoMovieMotionFrameTarget };

    /**
     * Degrees the trunk leans toward the lens; upright when absent.
     *
     * @exclusiveMinimum 0
     */
    lean?: number;
  }

  /**
   * Pose for a selfie, leaning to the lens with the head tilted and the free hand
   * beside the face.
   *
   * @param props The camera, the lean, the head, the free hand, the face and the times.
   * @returns The play. The pose is there from `stroke` to `strokeLeave`, or to the
   *   end without `retract`.
   */
  export function portraitSelfiePose(
    props: ISelfie,
  ): IAutoMovieMotionHumanPlay {
    const { camera, lean, retract } = props;
    const window = windowOf(props);
    const lens: IAutoMovieMotionFrameTarget = camera.type === "stand"
      ? camera.lens
      : { type: "site", entity: camera.phone, site: "screen" };
    return posed("portraitSelfiePose", props, lens, [
      ...(lean === undefined ? [] : [AutoMovieMotionHumanTrunk.lean<string>({
        start: window.start, end: window.end, rise: { start: "start", end: "stroke" },
        ...(retract === undefined ? {} : { fall: { start: window.leave, end: "end" } }),
        // A camera in the hand goes with the trunk, so the lean to it is straight ahead.
        toward: camera.type === "stand" ? { type: "target", target: lens } : { type: "heading", azimuth: 0 },
        angle: lean,
      })]),
      ...(camera.type === "stand" ? [] : [AutoMovieMotionHumanReach.arm<string>({
        side: camera.side, ...(retract === undefined ? {} : { back: "end" }),
        stages: [{
          type: "goal", start: "stroke", end: window.leave,
          goal: {
            effector: camera.type === "phone"
              ? { type: "held", prop: camera.phone, site: "screen" }
              : { type: "held", prop: camera.stick, site: "grip" },
            target: camera.place, align: "frame",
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

  /** The straight line from the shoulder on which an arm holds a camera. */
  export interface IArmLine {
    /** Its way on the performer's heading: `x` to the hand's own side, `y` up and `z` ahead. */
    way: IAutoMovieVector3;

    /**
     * The share of the arm's length from the shoulder to what is held.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     * @todo Waits for a distance at which a named part of a body fills a stated share of the
     *   picture of a lens. That share then replaces the length of the arm here, and an arm
     *   that is too short is reported.
     */
    share: number;
  }

  /** A stance with the face on the lens, one hand placed, and more over it. The feet stay as they stand when none are given. */
  function posed(
    name: string,
    props: IPose,
    lens: IAutoMovieMotionFrameTarget,
    more: NonNullable<stancePlay.IProps["more"]>,
    feet?: IStance.IFeet,
  ): IAutoMovieMotionHumanPlay {
    const { approach, hold, retract, manner, expression, chin, tilt, hand, waves } = props;
    const waving: ICarriage.ISwing[] = hand === undefined || waves === undefined
      ? []
      : [
          {
            angles: hand.side === "left"
              ? { leftHand: [0, waves.degrees, 0] }
              : { rightHand: [0, waves.degrees, 0] },
            repeat: { count: waves.count, opposite: true },
          },
        ];
    return stancePlay({
      name,
      stance: {
        approach, hold, swings: waving,
        ...(retract === undefined ? {} : { retract }), ...(manner === undefined ? {} : { manner }),
        ...(feet === undefined ? {} : { feet }),
        ...(expression === undefined ? {} : { body: { face: faceOf(expression) } }),
      },
      hands: hand === undefined ? [] : [lensHand(hand)],
      ...(hand === undefined || !("accent" in hand) || hand.accent !== "hip" ? {} : {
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
    return {
      start: "start",
      reached: "stroke",
      leave: retract === undefined ? "end" : "strokeLeave",
      end: "end",
    };
  }

  function faceOf(
    expression: keyof typeof LENS_FACES | IAutoMovieExpressionRecipe,
  ): IAutoMovieExpressionRecipe {
    return typeof expression === "string" ? LENS_FACES[expression] : expression;
  }

  /** Lines for a selfie. The numbers are authored choices. */
  export const ARM_LINE = {
    /** Ahead and above the eyes, the arm nearly straight. */
    high: { way: { x: 0.13, y: 0.65, z: 1 }, share: 0.95 },

    /** A stick that rises ahead of a bent arm. */
    stick: { way: { x: 0.1, y: 0.45, z: 1 }, share: 0.75 },
  } as const satisfies Record<string, IArmLine>;

  /**
   * The screen of a phone on a line from the shoulder, its face turned to the performer's.
   *
   * @param side The hand that holds it.
   * @param line Where the arm holds it.
   * @returns The frame of the screen, read live.
   */
  export function phoneAt(
    side: AutoMovieHumanSide,
    line: IArmLine,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "aimed", at: stickAt(side, line), toward: { type: "site", site: "noseBridge" },
      // The width of the screen runs to the performer's right.
      roll: {
        type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
        facing: { z: { x: -1, y: 0, z: 0 }, y: { x: 0, y: 1, z: 0 } },
      },
    };
  }

  /**
   * The grip of a stick on a line from the shoulder, the stick going on along it.
   *
   * @param side The hand that holds it.
   * @param line Where the arm holds it.
   * @returns The frame of the grip, read live: +Z along the line, and +Y, the side of its button, up.
   */
  export function stickAt(
    side: AutoMovieHumanSide,
    { way, share }: IArmLine,
  ): IAutoMovieMotionFrameTarget {
    const from: IAutoMovieMotionFrameTarget = {
      type: "place",
      name: "shoulder",
      side,
    };
    return {
      type: "extended",
      limb: "arm",
      side,
      share,
      of: {
        type: "proportional",
        of: { type: "link", link: "chest" },
        axes: "heading",
        x: { from },
        y: { from },
        z: { from },
        facing: {
          z: { ...way, x: side === "left" ? way.x : -way.x },
          y: { x: 0, y: 1, z: 0 },
        },
      },
    };
  }
}
