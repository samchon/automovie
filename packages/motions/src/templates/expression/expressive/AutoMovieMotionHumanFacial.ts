import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { faceEnvelope } from "../../../internal/facial-expression/faceEnvelope";
import { facialRecipe } from "../../../internal/facial-expression/facialRecipe";
import type { IFacialSided } from "../../../internal/facial-expression/IFacialSided";
import { sidedRecipe } from "../../../internal/facial-expression/sidedRecipe";
import { stagedPlay } from "../../../internal/facial-expression/stagedPlay";
import { blinkOperations } from "../../../internal/oculomotor/blinkOperations";
import type { IBlinkStroke } from "../../../internal/oculomotor/IBlinkStroke";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";

/**
 * Acting beats of the face, each a play of its own over the entered posture or
 * a carrier.
 *
 * A beat rises over `rise` seconds, holds for `hold` and leaves over `leave`.
 * The shape of each named face is an exported preset of channel weights, sizes
 * in degrees and seconds, all authored choices, spread into the parameters. A
 * head movement is added to the entered attitude and the eyes follow a stated
 * target. A named instant: `peak` opens the hold and `leave` opens the exit.
 *
 * @example
 *   A polite smile.
 *   ```ts
 *   AutoMovieMotionHumanFacial.joy(AutoMovieMotionHumanFacial.JOY.polite);
 *   ```
 */
export namespace AutoMovieMotionHumanFacial {
  /** The seconds and share every beat states. */
  export interface IBeat extends IAutoMovieMotionHumanTemplateParams {
    /**
     * The share of the face that shows, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** Seconds in which the face comes. */
    readonly rise: number;

    /** Seconds it stays. */
    readonly hold: number;

    /** Seconds in which it goes. */
    readonly leave: number;
  }

  /** The head over a beat, in clinical degrees added to the entered attitude. */
  export interface IHead {
    /** Positive bends the chin down, negative lifts it. */
    readonly pitch?: number;

    /** Tilt toward {@link toward}. */
    readonly roll?: number;

    /** Turn toward {@link toward}. */
    readonly yaw?: number;

    /** The side the tilt and the turn go to; required when either is stated. */
    readonly toward?: AutoMovieHumanSide;
  }

  /** A train of closures of the lids inside the hold. */
  export interface IBlinkTrain extends IBlinkStroke {
    /** The closures, a whole number of at least one. */
    readonly count: number;

    /** Seconds of open eyes between two. */
    readonly gap: number;
  }

  /** What a beat moves besides the face. */
  export interface IAccompaniment {
    /** The head. */
    readonly head?: IHead;

    /** Forward bend of the chest in degrees; negative fills it. */
    readonly chest?: number;

    /** Rise of both shoulders in degrees; negative lets them drop. */
    readonly shoulders?: number;

    /** Repeated dips of the head during the hold. */
    readonly nod?: { readonly degrees: number; readonly count: number };

    /** Blinks in the middle of the hold, which lengthen it by their own time. */
    readonly blink?: IBlinkTrain;

    /** What the eyes stay on throughout. */
    readonly gaze?: IAutoMovieMotionFrameTarget;
  }

  /** A beat of a face that is alike on both sides or written side by side. */
  export interface IShaped extends IBeat, IAccompaniment {
    /** The weight of each channel at full intensity. */
    readonly channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;
  }

  /** A beat of a face that differs between the two sides. */
  export interface ISided extends IBeat, IAccompaniment {
    /** The weights of each side. */
    readonly shape: IFacialSided;

    /** The leading side, the person's own. */
    readonly side: AutoMovieHumanSide;
  }

  /** A beat that states its target. */
  export type IAimed = IShaped & { readonly gaze: IAutoMovieMotionFrameTarget };

  /** A smile that reaches the eyes, a polite one, an open grin or a faint one. */
  export function joy(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("joy", props);
  }

  /** A one-sided smile with closed lips. */
  export function smirk(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("smirk", props);
  }

  /** Oblique grief brows, a falling mouth and a lowered gaze. */
  export function sadness(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("sadness", props);
  }

  /** Drawn brows, narrowed eyes and a tense mouth. */
  export function anger(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("anger", props);
  }

  /** The chin down and the eyes up on a target without looking away. */
  export function glare(props: IAimed): IAutoMovieMotionHumanPlay {
    return beat("glare", props);
  }

  /** Wide eyes, knitted brows and lips stretched sideways. */
  export function fear(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("fear", props);
  }

  /** A fast rise of the brows and a dropped jaw that does not last. */
  export function surprise(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("surprise", props);
  }

  /** A wrinkled nose and a raised upper lip, turned a little away. */
  export function disgust(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("disgust", props);
  }

  /** One corner of the mouth tightened and the chin a little up. */
  export function contempt(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("contempt", props);
  }

  /** Uneven brows and a tilted head. The side is that of the drawn brow. */
  export function confusion(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("confusion", props);
  }

  /** A steady, narrowed look for work that needs it. */
  export function concentration(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("concentration", props);
  }

  /** One brow up and the other down. The side is that of the raised brow. */
  export function skepticism(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("skepticism", props);
  }

  /** Soft wide eyes, parted lips and a lifted chin. */
  export function awe(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("awe", props);
  }

  /** Eyes squeezed shut, cheeks up and nose wrinkled. */
  export function painWince(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("painWince", props);
  }

  /** Low lids, a slack jaw and a sinking head. */
  export function exhaustion(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("exhaustion", props);
  }

  /** Lids half closed with a drifting look, disengaged. */
  export function boredom(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("boredom", props);
  }

  /** A held-back smile and a look down to the side. The side is where the eyes go. */
  export function embarrassment(props: ISided): IAutoMovieMotionHumanPlay {
    return sidedBeat("embarrassment", props);
  }

  /** Narrowed eyes with raised cheeks. */
  export function squint(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("squint", props);
  }

  /** Eyes opened wide with raised brows. */
  export function wideEyed(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("wideEyed", props);
  }

  /** Nostrils flared and jaw set, with an inhale. */
  export function nostrilFlare(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("nostrilFlare", props);
  }

  /** A sulk with the lips pushed out and the inner brows raised. */
  export function pout(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("pout", props);
  }

  /** The tongue shown, playfully. */
  export function tongueOut(props: IShaped): IAutoMovieMotionHumanPlay {
    return beat("tongueOut", props);
  }

  /** The parameters of {@link relief}. */
  export interface IRelief extends IBeat {
    /** Seconds the breath goes out with the eyes closed. */
    readonly exhale: number;

    /** The face of the closing breath. */
    readonly release: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** The face that follows it. */
    readonly channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** Fall of both shoulders in degrees; none when absent. */
    readonly shoulders?: number;
  }

  /**
   * Let tension go: the eyes close on a long breath out, the shoulders drop and
   * a soft smile opens.
   */
  export function relief(props: IRelief): IAutoMovieMotionHumanPlay {
    const { intensity, rise, exhale, hold, leave, manner, shoulders } = props;
    return stagedPlay("relief", [
      { name: "rise", length: rise },
      { name: "exhale", length: exhale },
      { name: "peak", length: hold },
      { name: "leave", length: leave },
    ], [
      faceEnvelope(facialRecipe("reliefBreath", props.release), intensity, "start", "exhale", "exhale", "peak"),
      faceEnvelope(facialRecipe("reliefSmile", props.channels), intensity, "exhale", "peak", "leave", "end"),
      ...(shoulders === undefined ? [] : [AutoMovieMotionHumanPose.add<string>({
        angles: { leftShoulder: [0, -shoulders, 0], rightShoulder: [0, -shoulders, 0] },
        start: "exhale",
        end: "end",
        rise: { start: "exhale", end: "peak" },
        fall: { start: "leave", end: "end" },
      })]),
    ], manner);
  }

  /** The parameters of {@link tearfulTremble}. */
  export interface ITearful extends IBeat {
    /** The grief that stays on the face, at full intensity. */
    readonly channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** Blinks after the tremors. */
    readonly blink?: IBlinkTrain;

    /** The face of one side of the tremor. */
    readonly quiver: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** The face of the other side of the tremor. */
    readonly ease: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;

    /** Tremors during the hold, a whole number of at least one. */
    readonly tremors: number;

    /** Seconds of one swallow key; absent, no swallow. */
    readonly swallow?: number;
  }

  /**
   * Hold back tears: the chin and lower lip quiver for the stated tremors, the
   * lids blink as stated and a swallow catches in the throat.
   *
   * The hold is the time of the tremors, so `hold` is the length of one tremor.
   */
  export function tearfulTremble(props: ITearful): IAutoMovieMotionHumanPlay {
    const { tremors, hold, rise, leave, intensity, manner } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [{ name: "rise", length: rise }];
    const keys: { time: string; recipe: typeof props.quiver }[] = [];
    for (let index = 1; index <= tremors; ++index) {
      phases.push(
        { name: `quiver${index}`, length: hold / 2 },
        { name: `ease${index}`, length: hold / 2 },
      );
      keys.push(
        { time: `quiver${index}`, recipe: props.quiver },
        { time: `ease${index}`, recipe: props.ease },
      );
    }
    const extras: IAutoMovieMotionHumanOperand<string>[] = [];
    if (props.blink !== undefined) {
      const { count, gap, ...stroke } = props.blink;
      const train = blinkOperations("blink", stroke, { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, count, gap, "catch");
      phases.push(...train.phases);
      extras.push(train.part);
    }
    phases.push({ name: "catch", length: 0 });
    if (props.swallow !== undefined) {
      const times = ["gulp0", "gulp1", "gulp2", "gulp3", "gulp4"] as const;
      phases.push(...times.map((name) => ({ name, length: props.swallow! })));
      extras.push(...AutoMovieMotionHumanFaceAct.oralHabit<string>({ kind: "gulp", times, intensity }));
    }
    phases.push({ name: "leave", length: leave });
    return stagedPlay("tearfulTremble", phases, [
      faceEnvelope(facialRecipe("tearful", props.channels), intensity, "start", "quiver1", "leave", "end"),
      {
        type: "expression",
        props: {
          priority: "micro",
          face: {
            type: "keys",
            keys: [
              { time: "start", target: facialRecipe("still", props.ease), weight: 0 },
              ...keys.map((key) => ({
                time: key.time,
                target: facialRecipe("tremor", key.recipe),
                weight: intensity,
              })),
              { time: "leave", target: facialRecipe("still", props.ease), weight: 0 },
            ],
          },
        },
      },
      ...extras,
    ], manner);
  }

  /** The parameters of {@link eyeRoll}. */
  export interface IEyeRoll extends IAutoMovieMotionHumanTemplateParams {
    /** The way the eyes travel over the top. */
    readonly direction: "leftToRight" | "rightToLeft";

    /**
     * The share of the roll that shows, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** Seconds from one of the four stations to the next. */
    readonly step: number;

    /** Degrees the head tilts against the roll. */
    readonly counterTilt: number;
  }

  /** Roll the eyes up and over, with the brows lifting at the top. */
  export function eyeRoll(props: IEyeRoll): IAutoMovieMotionHumanPlay {
    const { direction, intensity, step, counterTilt, manner } = props;
    const first: AutoMovieHumanSide = direction === "leftToRight" ? "left" : "right";
    const last: AutoMovieHumanSide = direction === "leftToRight" ? "right" : "left";
    const gaze = (side: AutoMovieHumanSide) => facialRecipe(`eyeRoll-${side}`, side === "left"
      ? { eyeLookOutLeft: 0.8, eyeLookInRight: 0.8 }
      : { eyeLookOutRight: 0.8, eyeLookInLeft: 0.8 });
    const top = facialRecipe("eyeRollTop", {
      eyeLookUpLeft: 0.9, eyeLookUpRight: 0.9, browOuterUpLeft: 0.35, browOuterUpRight: 0.35,
    });
    return stagedPlay("eyeRoll", [
      { name: "toSide", length: step },
      { name: "toTop", length: step },
      { name: "over", length: step },
      { name: "home", length: step },
    ], [
      {
        type: "expression",
        props: {
          face: {
            type: "keys",
            keys: [
              { time: "start", target: gaze(first), weight: 0 },
              { time: "toTop", target: gaze(first), weight: intensity },
              { time: "over", target: top, weight: intensity },
              { time: "home", target: gaze(last), weight: intensity },
              { time: "end", target: gaze(last), weight: 0 },
            ],
          },
        },
      },
      AutoMovieMotionHumanLook.tilt<string>({
        start: "start", end: "end", rise: { start: "start", end: "over" },
        fall: { start: "over", end: "end" }, roll: counterTilt, toward: first,
      }),
    ], manner);
  }

  /** The parameters of {@link gulp}. */
  export interface IGulp extends IAutoMovieMotionHumanTemplateParams {
    /**
     * The share of the swallow that shows, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** Seconds from one of the five keys of the swallow to the next. */
    readonly step: number;

    /** The side the eyes dart to during it; none when absent. */
    readonly dart?: AutoMovieHumanSide;
  }

  /** A nervous swallow with its small dip of the head. */
  export function gulp(props: IGulp): IAutoMovieMotionHumanPlay {
    const times = ["gulp0", "gulp1", "gulp2", "gulp3", "gulp4"] as const;
    return stagedPlay("gulp", times.map((name) => ({ name, length: props.step })), [
      ...AutoMovieMotionHumanFaceAct.oralHabit<string>({
        kind: "gulp", times, intensity: props.intensity,
      }),
      ...(props.dart === undefined ? [] : [faceEnvelope(
        facialRecipe("dart", props.dart === "left"
          ? { eyeLookOutLeft: 0.5, eyeLookInRight: 0.5 }
          : { eyeLookOutRight: 0.5, eyeLookInLeft: 0.5 }),
        props.intensity, "gulp0", "gulp1", "gulp3", "gulp4",
      )]),
    ], props.manner);
  }

  function beat(name: string, props: IShaped): IAutoMovieMotionHumanPlay {
    return compose(name, props, facialRecipe(name, props.channels));
  }

  function sidedBeat(name: string, props: ISided): IAutoMovieMotionHumanPlay {
    return compose(name, props, sidedRecipe(name, props.side, props.shape));
  }

  function compose(
    name: string,
    props: IBeat & IAccompaniment,
    target: ReturnType<typeof facialRecipe>,
  ): IAutoMovieMotionHumanPlay {
    const { intensity, rise, hold, leave, manner, head, chest, shoulders, nod, blink, gaze } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "rise", length: rise },
      { name: "peak", length: blink === undefined ? hold : hold / 2 },
    ];
    const operations: IAutoMovieMotionHumanOperand<string>[] = [
      faceEnvelope(target, intensity, "start", "peak", "leave", "end"),
    ];
    if (blink !== undefined) {
      const { count, gap, ...stroke } = blink;
      const train = blinkOperations("blink", stroke, { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, count, gap, "settle");
      phases.push(...train.phases, { name: "settle", length: hold / 2 });
      operations.push(train.part);
    }
    phases.push({ name: "leave", length: leave });
    const joints = {
      ...(head?.pitch === undefined ? {} : { head: [head.pitch, 0, 0] as const }),
      ...(chest === undefined ? {} : { chest: [chest, 0, 0] as const }),
      ...(shoulders === undefined ? {} : {
        leftShoulder: [0, shoulders, 0] as const,
        rightShoulder: [0, shoulders, 0] as const,
      }),
    };
    if (Object.keys(joints).length > 0)
      operations.push(AutoMovieMotionHumanPose.add<string>({
        angles: joints, start: "start", end: "end",
        rise: { start: "start", end: "peak" }, fall: { start: "leave", end: "end" },
      }));
    if (head?.roll !== undefined || head?.yaw !== undefined)
      operations.push(AutoMovieMotionHumanLook.tilt<string>({
        start: "start", end: "end",
        rise: { start: "start", end: "peak" }, fall: { start: "leave", end: "end" },
        roll: head.roll ?? 0,
        ...(head.yaw === undefined ? {} : { yaw: head.yaw }),
        ...(head.toward === undefined ? {} : { toward: head.toward }),
      }));
    if (nod !== undefined)
      operations.push(AutoMovieMotionHumanPose.add<string>({
        angles: { head: [nod.degrees, 0, 0] }, start: "peak", end: "leave",
        repeat: { count: nod.count },
      }));
    if (gaze !== undefined)
      operations.push(AutoMovieMotionHumanLook.at<string>({
        target: gaze, start: "start", end: "end", recruit: "eyes",
      }));
    return stagedPlay(name, phases, operations, manner);
  }

  /** The smiles. The numbers are authored choices. */
  export const JOY = {
    /** Eyes crinkle with the mouth. */
    genuine: {
      intensity: 0.75, rise: 0.3, hold: 1.5, leave: 0.65,
      channels: {
        mouthSmileLeft: 0.75, mouthSmileRight: 0.75, cheekSquintLeft: 0.65, cheekSquintRight: 0.65,
        eyeSquintLeft: 0.45, eyeSquintRight: 0.45, mouthDimpleLeft: 0.2, mouthDimpleRight: 0.2,
        jawOpen: 0.12,
      },
    },
    /** The mouth alone, for form's sake. */
    polite: {
      intensity: 0.75, rise: 0.3, hold: 1.5, leave: 0.5,
      channels: {
        mouthSmileLeft: 0.55, mouthSmileRight: 0.55, mouthClose: 0.4,
        cheekSquintLeft: 0.05, cheekSquintRight: 0.05,
      },
    },
    /** Open and radiant, with the chin lifted. */
    grin: {
      intensity: 0.75, rise: 0.3, hold: 1.5, leave: 0.7,
      channels: {
        mouthSmileLeft: 0.9, mouthSmileRight: 0.9, cheekSquintLeft: 0.8, cheekSquintRight: 0.8,
        jawOpen: 0.28, mouthUpperUpLeft: 0.25, mouthUpperUpRight: 0.25,
      },
      head: { pitch: -4 },
    },
    /** A faint closed smile for attentive listening. */
    warmSubtle: {
      intensity: 0.75, rise: 0.4, hold: 1.5, leave: 0.8,
      channels: {
        mouthSmileLeft: 0.4, mouthSmileRight: 0.4, cheekSquintLeft: 0.3, cheekSquintRight: 0.3,
      },
    },
  } as const satisfies Record<string, IShaped>;

  /** One-sided smiles; the side is the scene's. Authored choices. */
  export const SMIRK = {
    /** Amused at the other. */
    playful: {
      intensity: 0.7, rise: 0.2, hold: 1.2, leave: 0.35,
      shape: {
        leading: { mouthSmile: 0.65, mouthDimple: 0.45, cheekSquint: 0.25 },
        following: { eyeWide: 0.15 },
        central: { mouthClose: 0.5 },
      },
    },
    /** Pleased with oneself. */
    smug: {
      intensity: 0.7, rise: 0.2, hold: 1.2, leave: 0.35,
      shape: {
        leading: { mouthSmile: 0.65, mouthDimple: 0.45, cheekSquint: 0.25 },
        following: { eyeSquint: 0.15 },
        central: { mouthClose: 0.5 },
      },
      head: { pitch: -4 },
    },
    /** Knowing and dry. */
    wry: {
      intensity: 0.7, rise: 0.2, hold: 1.2, leave: 0.35,
      shape: {
        leading: { mouthSmile: 0.65, mouthDimple: 0.45, cheekSquint: 0.25 },
        following: { eyeSquint: 0.15 },
        central: { mouthClose: 0.5 },
      },
    },
  } as const satisfies Record<string, Omit<ISided, "side">>;

  /** Grief from faint to deep. Authored choices. */
  export const SADNESS = {
    /** Quietly low. */
    melancholy: {
      intensity: 0.7, rise: 0.55, hold: 2, leave: 0.85,
      channels: {
        browInnerUpLeft: 0.75, browInnerUpRight: 0.75, browDownLeft: 0.25, browDownRight: 0.25,
        mouthFrownLeft: 0.65, mouthFrownRight: 0.65, mouthLowerDownLeft: 0.15, mouthLowerDownRight: 0.15,
        chinDimple: 0.45, eyeDroopLeft: 0.3, eyeDroopRight: 0.3, eyeLookDownLeft: 0.4, eyeLookDownRight: 0.4,
      },
      head: { pitch: 6 },
    },
    /** Defeated, the head hanging. */
    dejected: {
      intensity: 0.7, rise: 0.65, hold: 2, leave: 1,
      channels: {
        browInnerUpLeft: 0.6, browInnerUpRight: 0.6, mouthFrownLeft: 0.65, mouthFrownRight: 0.65,
        mouthShrugLower: 0.45, eyeDroopLeft: 0.4, eyeDroopRight: 0.4,
        eyeLookDownLeft: 0.6, eyeLookDownRight: 0.6,
      },
      head: { pitch: 10 },
      blink: { count: 1, gap: 0, close: 0.18, dwell: 0.3, open: 0.26 },
    },
    /** Fresh loss. */
    grief: {
      intensity: 0.85, rise: 0.7, hold: 2, leave: 1,
      channels: {
        browInnerUpLeft: 0.9, browInnerUpRight: 0.9, browDownLeft: 0.25, browDownRight: 0.25,
        mouthFrownLeft: 0.65, mouthFrownRight: 0.65, mouthLowerDownLeft: 0.3, mouthLowerDownRight: 0.3,
        chinDimple: 0.45, mouthShrugLower: 0.45, eyeSquintLeft: 0.4, eyeSquintRight: 0.4, jawOpen: 0.1,
        eyeLookDownLeft: 0.5, eyeLookDownRight: 0.5,
      },
      head: { pitch: 10 },
      blink: { count: 1, gap: 0, close: 0.18, dwell: 0.35, open: 0.26 },
    },
  } as const satisfies Record<string, IShaped>;

  /** Anger from held to bared. Authored choices. */
  export const ANGER = {
    /** Lips pressed and jaw set. */
    simmering: {
      intensity: 0.8, rise: 0.3, hold: 1.5, leave: 0.5,
      channels: {
        browDownLeft: 0.85, browDownRight: 0.85, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        mouthPressLeft: 0.65, mouthPressRight: 0.65, neckTensionLeft: 0.4, neckTensionRight: 0.4,
      },
      head: { pitch: 5 },
    },
    /** Flared and staring. */
    fierce: {
      intensity: 0.8, rise: 0.22, hold: 1.5, leave: 0.5,
      channels: {
        browDownLeft: 0.85, browDownRight: 0.85, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        eyeWideLeft: 0.3, eyeWideRight: 0.3, nostrilDilateLeft: 0.55, nostrilDilateRight: 0.55,
        mouthPressLeft: 0.65, mouthPressRight: 0.65, neckTensionLeft: 0.5, neckTensionRight: 0.5,
      },
      head: { pitch: 6 },
    },
    /** Teeth bared. */
    snarl: {
      intensity: 0.8, rise: 0.18, hold: 1.5, leave: 0.5,
      channels: {
        browDownLeft: 0.85, browDownRight: 0.85, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        nostrilDilateLeft: 0.55, nostrilDilateRight: 0.55, mouthUpperUpLeft: 0.65, mouthUpperUpRight: 0.65,
        mouthLowerDownLeft: 0.5, mouthLowerDownRight: 0.5, jawOpen: 0.25,
        neckTensionLeft: 0.6, neckTensionRight: 0.6,
      },
      head: { pitch: 8 },
    },
  } as const satisfies Record<string, IShaped>;

  /** A locked stare; the target is the scene's. Authored choices. */
  export const GLARE = {
    intensity: 0.75, rise: 0.25, hold: 2.5, leave: 0.4,
    channels: {
      browDownLeft: 0.65, browDownRight: 0.65, eyeSquintLeft: 0.5, eyeSquintRight: 0.5,
      mouthPressLeft: 0.35, mouthPressRight: 0.35,
    },
    head: { pitch: 10 },
  } as const satisfies Omit<IShaped, "gaze">;

  /** Alarm from unease to terror. Authored choices. */
  export const FEAR = {
    /** Wary. */
    uneasy: {
      intensity: 0.8, rise: 0.2, hold: 1.5, leave: 0.6,
      channels: {
        browInnerUp: 0.5, eyeWideLeft: 0.4, eyeWideRight: 0.4, mouthStretchLeft: 0.35, mouthStretchRight: 0.35,
      },
    },
    /** Afraid. */
    frightened: {
      intensity: 0.8, rise: 0.15, hold: 1.5, leave: 0.6,
      channels: {
        browInnerUp: 0.85, browOuterUpLeft: 0.55, browOuterUpRight: 0.55, browDownLeft: 0.35, browDownRight: 0.35,
        eyeWideLeft: 0.85, eyeWideRight: 0.85, eyeSquintLeft: 0.25, eyeSquintRight: 0.25,
        mouthStretchLeft: 0.75, mouthStretchRight: 0.75, jawOpen: 0.4,
        neckTensionLeft: 0.5, neckTensionRight: 0.5,
      },
    },
    /** Overcome. */
    terror: {
      intensity: 0.8, rise: 0.12, hold: 1.5, leave: 0.6,
      channels: {
        browInnerUp: 1, browOuterUpLeft: 0.7, browOuterUpRight: 0.7, browDownLeft: 0.35, browDownRight: 0.35,
        eyeWideLeft: 1, eyeWideRight: 1, eyeSquintLeft: 0.25, eyeSquintRight: 0.25,
        mouthStretchLeft: 0.9, mouthStretchRight: 0.9, jawOpen: 0.55,
        neckTensionLeft: 0.7, neckTensionRight: 0.7,
      },
    },
  } as const satisfies Record<string, IShaped>;

  /** Surprise, which does not last. Authored choices. */
  export const SURPRISE = {
    /** Raised brows. */
    mild: {
      intensity: 0.8, rise: 0.15, hold: 0.45, leave: 0.35,
      channels: {
        browInnerUp: 0.55, browOuterUpLeft: 0.55, browOuterUpRight: 0.55, eyeWideLeft: 0.5,
        eyeWideRight: 0.5, jawOpen: 0.25,
      },
    },
    /** A start. */
    startled: {
      intensity: 0.8, rise: 0.12, hold: 0.45, leave: 0.35,
      channels: {
        browInnerUp: 0.85, browOuterUpLeft: 0.85, browOuterUpRight: 0.85, eyeWideLeft: 0.85,
        eyeWideRight: 0.85, jawOpen: 0.5,
      },
      head: { pitch: -4 },
    },
    /** Frozen. */
    stunned: {
      intensity: 0.8, rise: 0.1, hold: 0.6, leave: 0.35,
      channels: {
        browInnerUp: 0.85, browOuterUpLeft: 0.85, browOuterUpRight: 0.85, eyeWideLeft: 0.85,
        eyeWideRight: 0.85, jawOpen: 0.65,
      },
      head: { pitch: -5 },
    },
  } as const satisfies Record<string, IShaped>;

  /** Aversion from distaste to revulsion. Authored choices. */
  export const DISGUST = {
    /** A wrinkle of the nose. */
    distaste: {
      intensity: 0.75, rise: 0.25, hold: 1.2, leave: 0.4,
      channels: {
        noseSneerLeft: 0.5, noseSneerRight: 0.5, mouthUpperUpLeft: 0.35, mouthUpperUpRight: 0.35,
      },
    },
    /** Put off. */
    disgust: {
      intensity: 0.75, rise: 0.2, hold: 1.2, leave: 0.4,
      channels: {
        noseSneerLeft: 0.85, noseSneerRight: 0.85, mouthUpperUpLeft: 0.65, mouthUpperUpRight: 0.65,
        nasolabialDeepenLeft: 0.6, nasolabialDeepenRight: 0.6, eyeSquintLeft: 0.5, eyeSquintRight: 0.5,
        browDownLeft: 0.4, browDownRight: 0.4, mouthFrownLeft: 0.35, mouthFrownRight: 0.35,
      },
      head: { pitch: -3 },
    },
    /** Sickened. */
    revulsion: {
      intensity: 0.75, rise: 0.18, hold: 1.2, leave: 0.4,
      channels: {
        noseSneerLeft: 0.9, noseSneerRight: 0.9, mouthUpperUpLeft: 0.75, mouthUpperUpRight: 0.75,
        nasolabialDeepenLeft: 0.7, nasolabialDeepenRight: 0.7, eyeSquintLeft: 0.6, eyeSquintRight: 0.6,
        browDownLeft: 0.5, browDownRight: 0.5, mouthFrownLeft: 0.4, mouthFrownRight: 0.4,
        tongueOut: 0.2, jawOpen: 0.1,
      },
      head: { pitch: -6 },
    },
  } as const satisfies Record<string, IShaped>;

  /** The turn away a recoil adds; state its `toward`. Authored choice. */
  export const DISGUST_RECOIL = { pitch: -3, yaw: 12 } as const satisfies IHead;

  /** Scorn on one side; the side is the scene's. Authored choices. */
  export const CONTEMPT = {
    intensity: 0.7, rise: 0.25, hold: 1.4, leave: 0.4,
    shape: {
      leading: { mouthDimple: 0.7, mouthSmile: 0.35, noseSneer: 0.25, eyeDroop: 0.3 },
      following: { eyeDroop: 0.3 },
      central: {},
    },
    head: { pitch: -5 },
  } as const satisfies Omit<ISided, "side">;

  /** A puzzled face; the side and the tilt are the scene's. Authored choices. */
  export const CONFUSION = {
    intensity: 0.7, rise: 0.3, hold: 1.5, leave: 0.4,
    shape: {
      leading: { browDown: 0.55, eyeSquint: 0.35 },
      following: { browOuterUp: 0.25, browInnerUp: 0.4, eyeSquint: 0.35 },
      central: { jawOpen: 0.12, mouthPucker: 0.15 },
    },
  } as const satisfies Omit<ISided, "side">;

  /** Degrees of head tilt that go with {@link CONFUSION}. Authored choice. */
  export const CONFUSION_TILT = 10;

  /** Effort from calm to strained. Authored choices. */
  export const CONCENTRATION = {
    /** Steady work. */
    calm: {
      intensity: 1, rise: 0.3, hold: 3, leave: 0.4,
      channels: {
        browDownLeft: 0.4, browDownRight: 0.4, eyeSquintLeft: 0.3, eyeSquintRight: 0.3,
        mouthPressLeft: 0.25, mouthPressRight: 0.25,
      },
    },
    /** Hard thought. */
    intense: {
      intensity: 1, rise: 0.3, hold: 3, leave: 0.4,
      channels: {
        browDownLeft: 0.55, browDownRight: 0.55, eyeSquintLeft: 0.4, eyeSquintRight: 0.4,
        mouthPressLeft: 0.35, mouthPressRight: 0.35,
      },
    },
    /** The tongue out at a corner. */
    strained: {
      intensity: 1, rise: 0.3, hold: 3, leave: 0.4,
      channels: {
        browDownLeft: 0.55, browDownRight: 0.55, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
        tongueOut: 0.1, tongueTipLeft: 0.3, mouthPressLeft: 0.3, mouthPressRight: 0.3,
      },
    },
  } as const satisfies Record<string, IShaped>;

  /** Doubt with one raised brow; the side is the scene's. Authored choices. */
  export const SKEPTICISM = {
    intensity: 0.75, rise: 0.35, hold: 1.6, leave: 0.4,
    shape: {
      leading: { browOuterUp: 0.8, browInnerUp: 0.35, mouthDimple: 0.3, mouthPress: 0.35, eyeLookOut: 0.25 },
      following: { browDown: 0.45, eyeSquint: 0.4, mouthPress: 0.35, eyeLookIn: 0.25 },
      central: { chinDimple: 0.25 },
    },
    head: { pitch: 3 },
  } as const satisfies Omit<ISided, "side">;

  /** Wonder, slower and softer than surprise. Authored choices. */
  export const AWE = {
    intensity: 0.7, rise: 0.8, hold: 2.5, leave: 0.8,
    channels: {
      browInnerUp: 0.45, browOuterUpLeft: 0.35, browOuterUpRight: 0.35, eyeWideLeft: 0.45,
      eyeWideRight: 0.45, jawOpen: 0.25, mouthSmileLeft: 0.15, mouthSmileRight: 0.15,
    },
    head: { pitch: -8 },
    chest: -3,
  } as const satisfies IShaped;

  /** A squeeze of pain, sharp, held or gritted. Authored choices. */
  export const PAIN_WINCE = {
    /** A sudden stab. */
    sharpWince: {
      intensity: 0.85, rise: 0.12, hold: 0.6, leave: 0.35,
      channels: {
        eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9, eyeSquintLeft: 0.9, eyeSquintRight: 0.9,
        cheekSquintLeft: 0.85, cheekSquintRight: 0.85, browDownLeft: 0.8, browDownRight: 0.8,
        noseSneerLeft: 0.65, noseSneerRight: 0.65, mouthUpperUpLeft: 0.55, mouthUpperUpRight: 0.55,
        mouthStretchLeft: 0.65, mouthStretchRight: 0.65, jawOpen: 0.3,
        neckTensionLeft: 0.7, neckTensionRight: 0.7,
      },
      head: { pitch: 4 },
    },
    /** A long ache. */
    sustainedAche: {
      intensity: 0.85, rise: 0.3, hold: 2, leave: 0.5,
      channels: {
        eyeBlinkLeft: 0.5, eyeBlinkRight: 0.5, eyeSquintLeft: 0.7, eyeSquintRight: 0.7,
        browInnerUp: 0.5, browDownLeft: 0.5, browDownRight: 0.5, mouthFrownLeft: 0.45, mouthFrownRight: 0.45,
        jawOpen: 0.2,
      },
      head: { pitch: 5 },
    },
    /** Teeth gritted. */
    gritTeeth: {
      intensity: 0.85, rise: 0.15, hold: 1.2, leave: 0.4,
      channels: {
        eyeSquintLeft: 0.8, eyeSquintRight: 0.8, browDownLeft: 0.8, browDownRight: 0.8,
        mouthPressLeft: 0.7, mouthPressRight: 0.7, mouthStretchLeft: 0.5, mouthStretchRight: 0.5,
        neckTensionLeft: 0.7, neckTensionRight: 0.7,
      },
    },
  } as const satisfies Record<string, IShaped>;

  /** Weariness. Authored choices; a nod is what a nodding-off adds. */
  export const EXHAUSTION = {
    intensity: 0.75, rise: 0.8, hold: 3, leave: 0.8,
    channels: {
      eyeDroopLeft: 0.6, eyeDroopRight: 0.6, jawOpen: 0.12, mouthFrownLeft: 0.2, mouthFrownRight: 0.2,
    },
    head: { pitch: 6 },
    blink: { count: 1, gap: 0, close: 0.18, dwell: 0.35, open: 0.26 },
  } as const satisfies IShaped;

  /** Dips of the head of a person nodding off. Authored choice. */
  export const MICRO_NOD = { degrees: 7, count: 2 } as const;

  /** A held-back smile. Authored choices. */
  export const EMBARRASSMENT = {
    intensity: 0.7, rise: 0.3, hold: 1.8, leave: 0.5,
    shape: {
      leading: { mouthSmile: 0.45, mouthPress: 0.5, eyeLookDown: 0.6, eyeLookOut: 0.5 },
      following: { mouthSmile: 0.45, mouthPress: 0.5, eyeLookDown: 0.6, eyeLookIn: 0.5 },
      central: {},
    },
    head: { pitch: 10 },
    blink: { count: 2, gap: 0.22, close: 0.075, dwell: 0.02, open: 0.155 },
  } as const satisfies Omit<ISided, "side">;

  /** Waiting without interest; the side is where the eyes drift. Authored choices. */
  export const BOREDOM = {
    intensity: 0.7, rise: 0.8, hold: 3, leave: 0.8,
    shape: {
      leading: { eyeDroop: 0.55, mouthFrown: 0.15, eyeLookOut: 0.3 },
      following: { eyeDroop: 0.55, mouthFrown: 0.15, eyeLookIn: 0.3 },
      central: { mouthShrugLower: 0.2 },
    },
    blink: { count: 1, gap: 0, close: 0.18, dwell: 0.25, open: 0.26 },
  } as const satisfies Omit<ISided, "side">;

  /** Closing breath and soft smile of relief. Authored choices. */
  export const RELIEF = {
    intensity: 0.75, rise: 0.3, exhale: 0.7, hold: 1.2, leave: 0.6,
    release: { eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9, jawOpen: 0.15, mouthFunnel: 0.25 },
    channels: {
      mouthSmileLeft: 0.35, mouthSmileRight: 0.35, cheekSquintLeft: 0.25, cheekSquintRight: 0.25,
    },
    shoulders: 5,
  } as const satisfies IRelief;

  /** Restrained tears. Authored choices; `hold` is the seconds of one tremor. */
  export const TEARFUL_TREMBLE = {
    intensity: 0.8, rise: 0.6, hold: 0.14, leave: 0.6, tremors: 14,
    channels: {
      browInnerUp: 0.8, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
      eyeLookUpLeft: 0.25, eyeLookUpRight: 0.25,
    },
    quiver: { chinDimple: 0.35, mouthShrugLower: 0.3, mouthLowerDownLeft: 0.25, mouthLowerDownRight: 0.25 },
    ease: { chinDimple: 0.15, mouthShrugLower: 0.12, mouthLowerDownLeft: 0.1, mouthLowerDownRight: 0.1 },
    blink: { count: 3, gap: 0.1, close: 0.06, dwell: 0.02, open: 0.12 },
    swallow: 0.12,
  } as const satisfies ITearful;

  /** Seconds and degrees of an eye roll. Authored choices. */
  export const EYE_ROLL = { intensity: 1, step: 0.18, counterTilt: 6 } as const;

  /** Playful beats. Authored choices. */
  export const PLAYFUL_BEATS = {
    /** A sulk with the lips out. */
    pout: {
      intensity: 1, rise: 0.3, hold: 1.2, leave: 0.3,
      channels: { mouthPucker: 0.55, mouthShrugLower: 0.5, browInnerUp: 0.3 },
      head: { pitch: 6 },
    },
    /** A cheeky tongue. */
    tongueOut: {
      intensity: 1, rise: 0.25, hold: 0.8, leave: 0.25,
      channels: { tongueOut: 0.7, jawOpen: 0.25, mouthSmileLeft: 0.3, mouthSmileRight: 0.3, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 },
      head: { pitch: 3 },
    },
  } as const satisfies Record<string, IShaped>;

  /** Short reaction beats. Authored choices. */
  export const REACTIONS = {
    /** Suspicious. */
    squint: {
      intensity: 1, rise: 0.25, hold: 1, leave: 0.3,
      channels: {
        eyeSquintLeft: 0.75, eyeSquintRight: 0.75, cheekSquintLeft: 0.35, cheekSquintRight: 0.35,
        browDownLeft: 0.3, browDownRight: 0.3,
      },
      head: { pitch: 2 },
    },
    /** Shocked. */
    wideEyed: {
      intensity: 1, rise: 0.1, hold: 0.8, leave: 0.3,
      channels: {
        eyeWideLeft: 0.85, eyeWideRight: 0.85, browInnerUp: 0.55, browOuterUpLeft: 0.55, browOuterUpRight: 0.55,
      },
    },
    /** A flare on a sharp breath in. */
    nostrilFlare: {
      intensity: 1, rise: 0.15, hold: 0.6, leave: 0.3,
      channels: {
        nostrilDilateLeft: 0.85, nostrilDilateRight: 0.85, mouthPressLeft: 0.4, mouthPressRight: 0.4,
        neckTensionLeft: 0.45, neckTensionRight: 0.45,
      },
      chest: -2,
    },
  } as const satisfies Record<string, IShaped>;
}
