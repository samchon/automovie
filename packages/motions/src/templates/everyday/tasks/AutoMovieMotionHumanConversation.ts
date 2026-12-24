import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGazeAlternation,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";

import { pacedCount } from "../../../internal/carriage/pacedCount";
import { faceEnvelope } from "../../../internal/facial-expression/faceEnvelope";
import { facialRecipe } from "../../../internal/facial-expression/facialRecipe";
import { stagedPlay } from "../../../internal/facial-expression/stagedPlay";
import { AutoMovieMotionHumanSpeech } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanSpeech";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Directs a participant's attention during conversation. */
export namespace AutoMovieMotionHumanConversation {
  /**
   * Looks at one partner and away through their shared turns.
   *
   * Each turn opens on the partner's face. Give a turn an anchor to keep its
   * looks when other turns change.
   *
   * @param props The participant, the partner, the habit of looking, such as
   *   `AutoMovieMotionHumanLook.CONVERSATION`, and the turns in film order.
   * @returns The participant's gaze on the film clock.
   */
  export function gaze(
    props: IAutoMovieMotionHumanLook.IGlances,
  ): IAutoMovieMotionGazeAlternation {
    return AutoMovieMotionHumanLook.glances(props);
  }

  /**
   * Directs a participant's gaze across a group conversation.
   *
   * The speaker looks at the addressee and everyone else at the speaker. Split a
   * continuous utterance into turns when the speaker changes addressee.
   *
   * @param props The participant, the habit of looking and the turns with their
   *   addressees.
   * @returns The participant's gaze on the film clock.
   */
  export function groupGaze(
    props: IAutoMovieMotionHumanLook.IGroupGlances,
  ): IAutoMovieMotionGazeAlternation {
    return AutoMovieMotionHumanLook.groupGlances(props);
  }

  /** The posture and the small repeated movements of one side of a talk. */
  export interface IAttitude {
    /** Seconds in which the attitude is taken up and let go. */
    readonly ease: number;

    /** Forward bend of the chest in degrees; negative leans back. */
    readonly lean: number;

    /** Tilt of the head toward `toward`, in degrees; none when absent. */
    readonly tilt?: { readonly degrees: number; readonly toward: AutoMovieHumanSide };

    /** Dips of the head in degrees; none when absent. */
    readonly nod?: { readonly degrees: number } & Pace;

    /** Strokes of the forearms in degrees; none when absent. */
    readonly beat?: { readonly degrees: number; readonly hands: AutoMovieHumanSide | "both" } & Pace;

    /** A hand held near a place of the face; none when absent. */
    readonly hand?: {
      readonly side: AutoMovieHumanSide;
      readonly region: AutoMovieHumanoidRegion;
    };

    /** The face of the attitude; none when absent. */
    readonly face?: IAutoMovieExpressionRecipe;
  }

  /** So many times a minute for as long as the talk lasts, or so many times in all. */
  export type Pace =
    | { readonly perMinute: number; readonly count?: undefined }
    | { readonly count: number; readonly perMinute?: undefined };

  /**
   * A talk or a listening of one participant toward another. The function's name gives
   * the attitude. Each part stated here takes the place of the same part of it, and
   * `null` leaves that part out.
   */
  export interface ITalk
    extends
      IAutoMovieMotionHumanTemplateParams,
      Partial<Pick<IAttitude, "ease" | "lean">> {
    readonly tilt?: IAttitude["tilt"] | null;
    readonly nod?: IAttitude["nod"] | null;
    readonly beat?: IAttitude["beat"] | null;
    readonly hand?: IAttitude["hand"] | null;
    readonly face?: IAttitude["face"] | null;

    /** The person or place spoken or listened to. */
    readonly partner: IAutoMovieMotionFrameTarget;

    /** Seconds it lasts between taking up and letting go. */
    readonly duration: number;

    /**
     * The line spoken, from the moment the attitude is taken up. A nod or an
     * answer on one of its words is another action that starts on a speech cue.
     * A face that writes the mouth, jaw or tongue under the line needs the
     * performer's facial mix policy.
     */
    readonly speech?: IAutoMovieMotionSpeechLine;
  }

  /** Easy talk with an open forearm now and then. */
  export function speakConversational(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude(
      "speakConversational",
      SPEECH_ATTITUDES.conversational,
      props,
    );
  }

  /** Explaining with both forearms framing the point. */
  export function speakExplain(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("speakExplain", SPEECH_ATTITUDES.explaining, props);
  }

  /** Forceful delivery leaning in with decisive strokes. */
  export function speakEmphatic(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("speakEmphatic", SPEECH_ATTITUDES.emphatic, props);
  }

  /** Arguing face to face. */
  export function speakArgue(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("speakArgue", SPEECH_ATTITUDES.arguing, props);
  }

  /** A low aside, leaning toward the listener behind a shielding hand. */
  export function speakConfidential(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("speakConfidential", SPEECH_ATTITUDES.confidential, props);
  }

  /** A presenter's measured address. */
  export function speakFormalAddress(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("speakFormalAddress", SPEECH_ATTITUDES.formal, props);
  }

  /** Engaged listening with small nods. */
  export function activeListen(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("activeListen", LISTEN_ATTITUDES.active, props);
  }

  /** Listening with a raised brow and a head held aside. */
  export function skepticalListen(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("skepticalListen", LISTEN_ATTITUDES.skeptical, props);
  }

  /** Listening with a tilted head and a sympathetic brow. */
  export function empatheticListen(props: ITalk): IAutoMovieMotionHumanPlay {
    return attitude("empatheticListen", LISTEN_ATTITUDES.empathetic, props);
  }

  /** The parameters of {@link boredListen}. */
  export interface IBoredListen extends ITalk {
    /** The hand that props the chin, with the head over to that side; slumped without a hand when absent. */
    readonly propped?: AutoMovieHumanSide;
  }

  /** Listening without interest, slumped or with the chin on a hand. */
  export function boredListen(props: IBoredListen): IAutoMovieMotionHumanPlay {
    const { propped, ...talk } = props;
    const { bored, boredPropped } = LISTEN_ATTITUDES;
    return attitude(
      "boredListen",
      propped === undefined
        ? bored
        : {
            ...boredPropped,
            tilt: { ...boredPropped.tilt, toward: propped },
            hand: { ...boredPropped.hand, side: propped },
          },
      talk,
    );
  }

  /** The parameters of {@link ponderingThink}. */
  export interface IPonder extends IAutoMovieMotionHumanTemplateParams {
    /** Seconds the thought lasts before it resolves. */
    readonly duration: number;

    /** Seconds in which the eyes drift off and the hand comes up; 0.4 when absent. */
    readonly seekSeconds?: number;

    /** Seconds in which the answer comes to the face and the chin; 0.4 when absent. */
    readonly ahaSeconds?: number;

    /** Seconds in which both let go; 0.4 when absent. */
    readonly restSeconds?: number;

    /** The faces of the thought and of its answer; {@link PONDER_FACE} when absent. */
    readonly face?: IPonderFace;

    /** The side the eyes drift up to. */
    readonly side: AutoMovieHumanSide;

    /** What the thinking hand does; no hand when absent. */
    readonly hand?: {
      readonly side: AutoMovieHumanSide;
      readonly region: "chin" | "templeLeft" | "templeRight";
    };

    /** Degrees the chin lifts when the answer comes; 8 when absent. */
    readonly lift?: number;
  }

  /** Channel weights from 0 to 1 of a thought and of the answer that ends it. */
  export interface IPonderFace {
    /** How far the eyes drift to the side. */
    readonly aside: number;

    /** How far they drift up. */
    readonly up: number;

    /** How far the brows are drawn down over the thought. */
    readonly frown: number;

    /** How far they rise with the answer. */
    readonly raise: number;
  }

  /** Authored face of a thought that finds its answer. */
  export const PONDER_FACE = {
    aside: 0.55,
    up: 0.55,
    frown: 0.25,
    raise: 0.5,
  } as const satisfies IPonderFace;

  /** Think it over with the eyes up and aside, then lift the chin with the answer. */
  export function ponderingThink(props: IPonder): IAutoMovieMotionHumanPlay {
    const { duration, face: { aside, up, frown, raise } = PONDER_FACE, side, hand, lift = 8, manner } = props;
    const { seekSeconds = 0.4, ahaSeconds = 0.4, restSeconds = 0.4 } = props;
    const gaze = side === "left"
      ? { eyeLookOutLeft: aside, eyeLookInRight: aside }
      : { eyeLookOutRight: aside, eyeLookInLeft: aside };
    return stagedPlay("ponderingThink", [
      { name: "seek", length: seekSeconds },
      { name: "think", length: duration },
      { name: "aha", length: ahaSeconds },
      { name: "rest", length: restSeconds },
    ], [
      faceEnvelope(facialRecipe("ponder", {
        ...gaze, eyeLookUpLeft: up, eyeLookUpRight: up, browDownLeft: frown, browDownRight: frown,
      }), 1, "start", "think", "aha", "rest"),
      faceEnvelope(facialRecipe("aha", {
        browInnerUp: raise, browOuterUpLeft: raise, browOuterUpRight: raise,
      }), 1, "aha", "rest", "rest", "end", "micro"),
      AutoMovieMotionHumanPose.add<string>({
        angles: { head: [-lift, 0, 0] }, start: "aha", end: "end",
        rise: { start: "aha", end: "rest" }, fall: { start: "rest", end: "end" },
      }),
      ...(hand === undefined ? [] : [AutoMovieMotionHumanReach.face<string>({
        side: hand.side, region: hand.region, contact: "touch", start: "think", end: "aha",
      })]),
    ], manner);
  }

  function attitude(
    name: string,
    form: IAttitude,
    props: ITalk,
  ): IAutoMovieMotionHumanPlay {
    const { partner, duration, speech, manner, ease = form.ease, lean = form.lean } = props;
    const { tilt = form.tilt, nod = form.nod, beat = form.beat, hand = form.hand, face = form.face } = props;
    const times = ({ count, perMinute }: Pace): number => count ??
      pacedCount(perMinute, duration);
    const operations: IAutoMovieMotionHumanOperand<string>[] = [
      AutoMovieMotionHumanLook.at<string>({
        target: partner,
        start: "start",
        end: "end",
        recruit: "head",
      }),
      AutoMovieMotionHumanPose.add<string>({
        angles: { chest: [lean, 0, 0] },
        start: "start",
        end: "end",
        rise: { start: "start", end: "talk" },
        fall: { start: "release", end: "end" },
      }),
    ];
    if (tilt)
      operations.push(AutoMovieMotionHumanLook.tilt<string>({
        start: "start", end: "end", rise: { start: "start", end: "talk" },
        fall: { start: "release", end: "end" }, roll: tilt.degrees, toward: tilt.toward,
      }));
    if (nod)
      operations.push(AutoMovieMotionHumanPose.add<string>({
        angles: { head: [nod.degrees, 0, 0] }, start: "talk", end: "release",
        repeat: { count: times(nod) },
      }));
    if (beat) {
      const arm = [beat.degrees, 0, 0] as const;
      operations.push(
        AutoMovieMotionHumanPose.add<string>({
          angles: beat.hands === "both"
            ? { leftLowerArm: arm, rightLowerArm: arm }
            : beat.hands === "left"
              ? { leftLowerArm: arm }
              : { rightLowerArm: arm },
          start: "talk",
          end: "release",
          repeat: { count: times(beat) },
        }),
      );
    }
    if (hand)
      operations.push(AutoMovieMotionHumanReach.face<string>({
        side: hand.side, region: hand.region, contact: "cover", start: "talk", end: "release",
      }));
    if (face)
      operations.push(faceEnvelope(face, 1, "start", "talk", "release", "end"));
    if (speech !== undefined)
      operations.push(AutoMovieMotionHumanSpeech.speak({ start: "talk", speech }));
    return stagedPlay(
      name,
      [
        { name: "settle", length: ease },
        { name: "talk", length: duration },
        { name: "release", length: ease },
      ],
      operations,
      manner,
    );
  }

  /**
   * The attitudes of speaking, each that of the function of its name. The degrees, rates
   * and seconds are authored choices.
   */
  export const SPEECH_ATTITUDES = {
    conversational: {
      ease: 0.5,
      lean: 2,
      nod: { degrees: 4, perMinute: 40 },
      beat: { degrees: 18, perMinute: 40, hands: "right" },
    },
    explaining: {
      ease: 0.5,
      lean: 3,
      nod: { degrees: 4, perMinute: 40 },
      beat: { degrees: 25, perMinute: 80, hands: "both" },
    },
    emphatic: {
      ease: 0.4,
      lean: 8,
      nod: { degrees: 7, perMinute: 80 },
      beat: { degrees: 30, perMinute: 80, hands: "right" },
      face: facialRecipe("emphatic", {
        browDownLeft: 0.3,
        browDownRight: 0.3,
        mouthStretchLeft: 0.15,
        mouthStretchRight: 0.15,
      }),
    },
    arguing: {
      ease: 0.3,
      lean: 10,
      nod: { degrees: 8, perMinute: 100 },
      beat: { degrees: 32, perMinute: 100, hands: "both" },
      face: facialRecipe("arguing", {
        browDownLeft: 0.6,
        browDownRight: 0.6,
        noseSneerLeft: 0.2,
        noseSneerRight: 0.2,
        neckTensionLeft: 0.35,
        neckTensionRight: 0.35,
      }),
    },
    confidential: {
      ease: 0.6,
      lean: 9,
      hand: { side: "right", region: "cheekRight" },
      face: facialRecipe("confidential", {
        browDownLeft: 0.25,
        browDownRight: 0.25,
      }),
    },
    formal: {
      ease: 0.8,
      lean: -1,
      nod: { degrees: 2, perMinute: 40 },
      beat: { degrees: 15, perMinute: 60, hands: "both" },
    },
  } as const satisfies Record<string, IAttitude>;

  /**
   * The attitudes of listening, each that of the function of its name. The degrees, rates
   * and seconds are authored choices.
   */
  export const LISTEN_ATTITUDES = {
    active: {
      ease: 0.7,
      lean: 6,
      nod: { degrees: 6, perMinute: 60 },
      face: facialRecipe("attentive", {
        mouthSmileLeft: 0.2,
        mouthSmileRight: 0.2,
        eyeWideLeft: 0.1,
        eyeWideRight: 0.1,
      }),
    },
    skeptical: {
      ease: 0.8,
      lean: -4,
      tilt: { degrees: 10, toward: "right" },
      nod: { degrees: 5, perMinute: 20 },
      face: facialRecipe("skeptical", {
        browOuterUpLeft: 0.7,
        browInnerUpLeft: 0.3,
        browDownRight: 0.4,
        eyeSquintRight: 0.4,
        mouthPressLeft: 0.3,
        mouthPressRight: 0.3,
      }),
    },
    empathetic: {
      ease: 0.8,
      lean: 4,
      tilt: { degrees: 8, toward: "left" },
      nod: { degrees: 4, perMinute: 60 },
      face: facialRecipe("sympathy", {
        browInnerUp: 0.55,
        mouthSmileLeft: 0.15,
        mouthSmileRight: 0.15,
      }),
    },
    bored: {
      ease: 1,
      lean: 8,
      tilt: { degrees: 8, toward: "right" },
      face: facialRecipe("listlessness", {
        eyeDroopLeft: 0.45,
        eyeDroopRight: 0.45,
        mouthShrugLower: 0.2,
      }),
    },
    boredPropped: {
      ease: 1,
      lean: 14,
      tilt: { degrees: 10, toward: "right" },
      hand: { side: "right", region: "chin" },
      face: facialRecipe("listlessness", {
        eyeDroopLeft: 0.45,
        eyeDroopRight: 0.45,
        mouthShrugLower: 0.2,
      }),
    },
  } as const satisfies Record<string, IAttitude>;
}
