import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanSocial,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionSpeechLine,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import { besides } from "../../../internal/gesture/besides";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { FOLDED_FINGER } from "../../../internal/hand/FOLDED_FINGER";
import { emblemDigits } from "../../../internal/hand/emblemDigits";
import { contactPlay } from "../../../internal/play/contactPlay";
import { jumpPlay } from "../../../internal/play/jumpPlay";
import { modifyPlay } from "../../../internal/play/modifyPlay";
import { signRound } from "../../../internal/play/signRound";
import { faceShown } from "../../../internal/social-act/faceShown";
import { handGoal } from "../../../internal/social-act/handGoal";
import { linkedWalk } from "../../../internal/social-act/linkedWalk";
import { place } from "../../../internal/social-act/place";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanTrace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanSpeech } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanSpeech";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanGroup as Group } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import { AutoMovieMotionHumanMeeting as Meeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import type { AutoMovieMotionHumanJumping as Jumping } from "../../locomotion/walking/AutoMovieMotionHumanJumping";
import { AutoMovieMotionHumanPlay } from "../../performance/play/AutoMovieMotionHumanPlay";
import { AutoMovieMotionHumanGrappling as Grappling } from "../grappling/AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanTouch as Touch } from "../touch/AutoMovieMotionHumanTouch";

type Operand = contactPlay.Operand;
type Role = contactPlay.Role;
type Timing = contactPlay.Timing;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;
/** Flexion, abduction and twist of one joint. */
type Angles = NonNullable<IAutoMovieMotionHumanPose.Angles["leftUpperArm"]>;
type Digits = readonly IAutoMovieMotionHumanHand.ISequenceDigit[];
const { clock, roles, sequence: contactSequence } = contactPlay;
const { other } = AutoMovieMotionHumanSide;

type Actor = Omit<Role, "role">;
type Pair = readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay];
type Five = Omit<Touch.IFive, "kind" | "role">;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Role plays are returned in cast order for placement on the participants' chains. */
export namespace AutoMovieMotionHumanSocial {
  export interface IPartner extends Timing {
    partner: string;
  }

  export interface IWhisper extends IPartner {
    /** The partner's ear the mouth comes to. */
    ear: AutoMovieHumanSide;
    /** The speaking gap in the ear's frame. */
    offset: IAutoMovieRigidTransform;
    /** The hand cupped beside the own mouth; none when absent. */
    shield?: AutoMovieHumanSide;
    /** What is whispered from the moment the mouth is at the ear. */
    line?: IAutoMovieMotionSpeechLine;
  }

  /** Authored bend of every finger joint of the hollow hand beside a whispering mouth. */
  const SHIELD_CURL_DEGREES = 12;

  /** Bring the mouth to the partner's ear and keep the authored speaking gap. */
  export function whisper(props: IWhisper): IAutoMovieMotionHumanPlay {
    const { ear, line, partner, shield } = props;
    const play: IAutoMovieMotionHumanPlay = { ...Touch.kiss({
      ...props, target: place(sided("ear", ear), partner),
    }), name: "whisper" };
    const parts: Operand[] = [];
    if (shield !== undefined) {
      const medial = shield === "left" ? -1 : 1;
      // The palm stands a hand breadth beside the mouth, facing it, fingers up and hollowed.
      parts.push(
        AutoMovieMotionHumanHand.shape({
          side: shield,
          shape: "flat",
          curl: SHIELD_CURL_DEGREES,
          start: "start",
          end: "end",
        }),
        handGoal({
          side: shield,
          surface: "palm",
          align: "frame",
          start: "ready",
          end: "relax",
          target: {
            type: "proportional",
            of: place("mouth"),
            axes: "heading",
            x: { shares: { handBreadth: -medial } },
            facing: { y: { x: medial, y: 0, z: 0 }, z: { x: 0, y: 1, z: 0 } },
          },
        }),
      );
    }
    if (line !== undefined)
      parts.push(AutoMovieMotionHumanSpeech.speak({ start: "ready", speech: line }));
    return parts.length === 0 ? play : adding(play, parts);
  }

  /** The listener inclines the trunk toward the whisperer and offers the ear. */
  export function whisperListen(props: Timing & {
    toward: IAutoMovieMotionFrameTarget;
    angle: number;
    /** The side the head tips to, and by how many degrees. */
    tilt: { toward: AutoMovieHumanSide; degrees: number };
  }): IAutoMovieMotionHumanPlay {
    return contactPlay(
      "whisperListen",
      props,
      [
        AutoMovieMotionHumanTrunk.lean({
          toward: { type: "target", target: props.toward },
          angle: props.angle,
          start: "start",
          end: "end",
        }),
        AutoMovieMotionHumanLook.tilt({
          roll: props.tilt.degrees,
          toward: props.tilt.toward,
          start: "start",
          end: "end",
        }),
      ],
      "ready",
      "relax",
    );
  }

  /** How a kiss is framed by the hands and the face. */
  export interface IKissStyle {
    /** Channel weight of the puckered mouth, 0 to 1. */
    pucker: number;
    /** Seconds the eyes are already closing before the mouth arrives. */
    blinkLeadSeconds: number;
    /** Where both palms rest on the partner; no hands when absent. */
    framing?: keyof typeof KISS_FRAMINGS;
    /** Roll of the head toward the performer's left, degrees; two who both roll left pass noses. */
    tiltDegrees?: number;
  }

  /** The partner's sites each hand takes, seen face to face. */
  export const KISS_FRAMINGS = {
    shoulders: { left: "shoulderRight", right: "shoulderLeft" },
    cheeks: { left: "cheekRight", right: "cheekLeft" },
    waist: { left: "hipRight", right: "hipLeft" },
  } as const;

  /** Authored choices for the kiss styles. */
  export const KISSES = {
    peck: { pucker: 0.45, blinkLeadSeconds: 0.15 },
    tender: {
      pucker: 0.6,
      blinkLeadSeconds: 0.15,
      framing: "cheeks",
      tiltDegrees: 12,
    },
    passionate: {
      pucker: 0.55,
      blinkLeadSeconds: 0.15,
      framing: "waist",
      tiltDegrees: 12,
    },
    greeting: { pucker: 0.45, blinkLeadSeconds: 0.15, framing: "shoulders" },
  } as const satisfies Record<string, IKissStyle>;

  /** Authored seconds in which a double greeting kiss crosses to the other cheek. */
  export const KISS_CROSS_SECONDS = 0.5;

  /** A kiss on the partner. */
  export type IKiss = IPartner & { style?: IKissStyle };

  /** A kiss on the cheek, or one on each with `crossSeconds`. */
  export type ICheekKiss = IKiss & { cheek: AutoMovieHumanSide } & (
    | { crossSeconds?: never }
    | {
        style: IKissStyle;
        /** Seconds the head takes from the first cheek to the other. */
        crossSeconds: number;
      }
  );

  /** Follow the partner's cheek until release, then the other cheek when asked. */
  export function cheekKiss(props: ICheekKiss): IAutoMovieMotionHumanPlay {
    const { cheek, crossSeconds } = props;
    return kissing(
      "cheekKiss",
      props,
      sided("cheek", cheek),
      crossSeconds === undefined
        ? undefined
        : { site: sided("cheek", other(cheek)), seconds: crossSeconds },
    );
  }

  /** Follow the forehead until release. */
  export function foreheadKiss(props: IKiss): IAutoMovieMotionHumanPlay {
    return kissing("foreheadKiss", props, "forehead");
  }

  /** Follow the partner's mouth until release. */
  export function lipKiss(props: IKiss): IAutoMovieMotionHumanPlay {
    return kissing("lipKiss", props, "mouth");
  }

  /** Authored nod of a face that receives a kiss, degrees; the chin comes up. */
  export const KISSED_CHIN_DEGREES = -6;

  /** Receive a kiss: the chin comes up and the eyes close just before the touch. */
  export function receiveKiss(props: Timing & {
    /** Seconds the eyes are already closing before the touch. */
    blinkLeadSeconds: number;
    /** Pitch of the head, degrees, negative for a raised chin. */
    chinDegrees: number;
  }): IAutoMovieMotionHumanPlay {
    return contactSequence(
      "receiveKiss",
      clock(props, [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "closing", length: props.blinkLeadSeconds, fixed: true },
        { name: "ready", length: props.hold, fixed: true },
        { name: "relax", length: props.withdraw, fixed: true },
      ]),
      [
        faceShown(
          "closedEyes",
          { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
          {
            onset: "closing",
            hold: "ready",
            offset: "relax",
            end: "end",
          },
        ),
        AutoMovieMotionHumanPose.add({
          angles: { head: [props.chinDegrees, 0, 0] },
          start: "start",
          end: "end",
        }),
      ],
      "ready",
    );
  }

  export interface IHandKiss extends Timing {
    kisser: Actor;
    /** Who gives the hand. */
    offerer: Actor;
    /** The hand given, palm down, and the hand that takes it from below. */
    side: AutoMovieHumanSide;
    taking: AutoMovieHumanSide;
    /** Seconds the taken hand rises while the kisser bows. */
    liftSeconds: number;
    bowDegrees: number;
    /** Width of the joined palms, metres. */
    width: number;
    style: Pick<IKissStyle, "pucker" | "blinkLeadSeconds">;
  }

  function kissing(
    name: string, props: IKiss, site: string, second?: { site: string; seconds: number },
  ): IAutoMovieMotionHumanPlay {
    const { partner, style } = props;
    if (style === undefined)
      return { ...Touch.kiss({ ...props, target: place(site, partner) }), name };
    const parts: Operand[] = [
      closedEyes(style.pucker),
      mouthAt(
        site,
        partner,
        "start",
        "ready",
        second === undefined ? "relax" : "leave",
        second === undefined ? "end" : "again",
      ),
    ];
    if (second !== undefined)
      parts.push(mouthAt(second.site, partner, "leave", "again", "relax", "end"));
    if (style.tiltDegrees !== undefined)
      parts.push(AutoMovieMotionHumanLook.tilt({
        roll: style.tiltDegrees, toward: "left", start: "start", end: "end",
      }));
    if (style.framing !== undefined)
      for (const side of SIDES)
        parts.push(handGoal({
          side, surface: "palm", align: "contact", touch: true,
          target: place(KISS_FRAMINGS[style.framing][side], partner),
          start: "ready", end: "relax",
        }));
    return contactSequence(name, clock(props, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "closing", length: style.blinkLeadSeconds, fixed: true },
      { name: "ready", length: props.hold, fixed: true },
      ...(second === undefined ? [] : [
        { name: "leave", length: second.seconds, fixed: true },
        { name: "again", length: props.hold, fixed: true },
      ]),
      { name: "relax", length: props.withdraw, fixed: true },
    ]), parts, "ready");
  }

  function closedEyes(pucker: number): Operand {
    return faceShown(
      "kissingFace",
      {
        mouthPucker: pucker,
        eyeBlinkLeft: 1,
        eyeBlinkRight: 1,
      },
      { onset: "closing", hold: "ready", offset: "relax", end: "end" },
    );
  }

  function mouthAt(
    site: string, partner: string, start: string, time: string, holdEnd: string, end: string,
  ): Operand {
    return AutoMovieMotionHumanTrunk.head({
      goal: {
        effector: { type: "head", point: "mouth" },
        target: place(site, partner),
        track: "live",
        align: "contact",
      },
      start,
      time,
      holdEnd,
      end,
      lean: true,
    });
  }

  /** Authored bow over a kissed hand, degrees, and the seconds it takes. */
  export const HAND_KISS = { bowDegrees: 25, liftSeconds: 0.6 } as const;

  /**
   * One gives a hand palm down; the other takes it from below, lifts it and bows
   * until the mouth rests on its back.
   */
  export function handKiss(props: IHandKiss): Pair {
    const { kisser, offerer, side, taking } = props;
    const participants = roles({ offerer, kisser });
    const palms = (height: "waist" | "chest") => Meeting.share({
      kind: "kissHand",
      width: props.width,
      dwell: props.hold,
      placement: { height, facing: "down" },
      roles: [
        { name: "offerer", subject: offerer.performer, side },
        { name: "kisser", subject: kisser.performer, side: taking },
      ],
    });
    const [low, high] = [palms("waist"), palms("chest")];
    const phases = clock(props, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "taken", length: props.liftSeconds, fixed: true },
      { name: "closing", length: props.style.blinkLeadSeconds, fixed: true },
      { name: "ready", length: props.hold, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ]);
    function joined(role: "offerer" | "kisser"): Operand {
      const hand = role === "offerer" ? side : taking;
      const at = (
        start: string,
        end: string,
        meeting: IAutoMovieMotionHumanMeeting.IShared,
      ) => ({
        type: "goal" as const,
        start,
        end,
        touch: true as const,
        goal: {
          effector: {
            type: "hand" as const,
            side: hand,
            surface: "palm" as const,
          },
          target: meeting.frames[role]!,
          align: "frame" as const,
        },
      });
      return AutoMovieMotionHumanReach.arm({
        side: hand,
        back: "end",
        stages: [at("taken", "closing", low), at("closing", "relax", high)],
      });
    }
    return [
      contactSequence(
        "handKiss",
        phases,
        [
          joined("kisser"),
          closedEyes(props.style.pucker),
          mouthAt(
            sided("handBack", side),
            offerer.performer,
            "taken",
            "ready",
            "relax",
            "end",
          ),
          AutoMovieMotionHumanTrunk.lean({
            toward: { type: "heading", azimuth: 0 },
            angle: props.bowDegrees,
            share: "hips",
            start: "taken",
            end: "end",
          }),
        ],
        "ready",
        { role: "kisser", participants },
      ),
      contactSequence("handKiss", phases, [joined("offerer")], "ready", {
        role: "offerer",
        participants,
      }),
    ];
  }

  export interface IPress extends Timing {
    side: AutoMovieHumanSide;
    target: IAutoMovieMotionFrameTarget;
    /** Authored live approach reaction delay in seconds when tracking a moving partner. */
    delay?: number;
  }

  /** A shoulder pat: give the clearance as `away` or lift along the target's +Y. */
  export type IPat = IPress & (
    | { away: IAutoMovieMotionFrameTarget; liftMetres?: never }
    | { away?: never; liftMetres: number }
  ) & {
    /** Pats spread evenly over `hold`. */
    count: number;
    /** The hand closes on the shoulder once after the last pat; no squeeze when absent. */
    squeeze?: { curlDegrees: number; seconds: number };
    /** Degrees the head dips in one warm nod; no nod when absent. */
    nodDegrees?: number;
  };

  /** Palm strokes to the shoulder and back to clear of it. */
  export function shoulderPat(props: IPat): IAutoMovieMotionHumanPlay {
    const { side, target, count, squeeze, nodDegrees, delay } = props;
    const parts = strokes({
      side,
      surface: "palm",
      target,
      count,
      to: props.liftMetres === undefined
        ? { target: props.away }
        : { target, offset: lifted(props.liftMetres) },
      start: "ready",
      end: squeeze === undefined ? "strokeEnd" : "squeeze",
      stay: "strokeEnd",
      ...(delay === undefined ? {} : { delay }),
    });
    if (squeeze !== undefined)
      parts.push(AutoMovieMotionHumanHand.shape({
        side, shape: "relaxed", curl: squeeze.curlDegrees, start: "squeeze", end: "strokeEnd",
      }));
    if (nodDegrees !== undefined)
      parts.push(nod(nodDegrees, "ready", "strokeEnd"));
    return contactSequence("shoulderPat", clock(props, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "ready", length: props.hold, fixed: true },
      ...(squeeze === undefined ? [] : [{ name: "squeeze", length: squeeze.seconds, fixed: true }]),
      { name: "strokeEnd", length: props.withdraw, fixed: true },
    ]), parts, "ready");
  }

  /** A rub: its path in the plane of the back site and the seconds it takes. */
  export interface IRub {
    path: IAutoMovieMotionHumanTrace.IPath;
    seconds: number;
  }

  /** Authored back rubs: three rounds, or three strokes down and up, near 0.9 a second. */
  export const BACK_RUBS = {
    circular: {
      path: { type: "circle", radius: 0.065, turns: 3 },
      seconds: 3.3,
    },
    vertical: {
      path: {
        type: "polyline",
        points: [
          { x: 0, y: 0, z: -0.065 },
          { x: 0, y: 0, z: 0.065 },
          { x: 0, y: 0, z: -0.065 },
          { x: 0, y: 0, z: 0.065 },
          { x: 0, y: 0, z: -0.065 },
          { x: 0, y: 0, z: 0.065 },
          { x: 0, y: 0, z: -0.065 },
        ],
      },
      seconds: 3.3,
    },
  } as const satisfies Record<string, IRub>;

  /** A soothing rub on the partner's back while leaning in. */
  export function backRub(props: Omit<Timing, "hold"> & {
    side: AutoMovieHumanSide;
    /** The back site, its +Y out of the back. */
    target: IAutoMovieMotionFrameTarget;
    rub: IRub;
    leanDegrees: number;
  }): IAutoMovieMotionHumanPlay {
    return contactSequence(
      "backRub",
      clock(props, [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "rub", length: props.rub.seconds, fixed: true },
        { name: "relax", length: props.withdraw, fixed: true },
      ]),
      [
        rubbing(props.side, props.target, props.rub.path, "rub", "relax"),
        leaning(props.target, props.leanDegrees, "start", "end"),
      ],
      "rub",
    );
  }

  /** Fingers that press and ease, `count` times. */
  export interface IHandAccent {
    digits: Digits;
    count: number;
    /** Seconds of one press; the easing takes as long. */
    seconds: number;
  }

  /** How the fingers of a hand lie that is joined to another one. */
  export type IHoldFingers =
    /** They close round the other hand until they meet it. */
    | { type: "wrapped" }
    /** They lie between those of the other hand; `outermost` has its index finger on the thumbs' side. */
    | { type: "interlaced"; outermost: "first" | "second" }
    /** They hang at rest and hold nothing: the palms alone meet. */
    | { type: "loose" }
    /** They keep authored angles. */
    | { type: "posed"; digits: Digits };

  /** Fingers that keep authored angles and press and ease from them. */
  export interface IPulsedFingers {
    type: "pulsed";
    digits: Digits;
    accent: IHandAccent;
  }

  /**
   * Fingers that lie round another hand, authored flexion of the three joints in degrees.
   *
   * @todo The compiler lacks a grip whose force rises and falls over a window. It then
   *   replaces these angles and those of `HAND_ACCENTS`: the fingers close until they meet
   *   the other hand, and an accent states the force of its press.
   */
  const ROUND_HAND = [
    finger("thumb", 20, 15, 10),
    finger("index", 45, 40, 15),
    finger("middle", 45, 40, 15),
    finger("ring", 50, 45, 15),
    finger("little", 50, 45, 15),
  ] as const satisfies Digits;

  /**
   * Fingers that lie between those of another hand and press on it, authored flexion of the
   * three joints and spread in degrees. {@link HAND_HOLDS} states laced fingers that only hold.
   *
   * @todo The compiler lacks a grip whose force rises and falls over a window. The joining
   *   `interlaced` with that force then replaces these angles.
   */
  export const LACED_DIGITS = [
    finger("thumb", 20, 15, 10),
    finger("index", 60, 45, 20, 8),
    finger("middle", 60, 45, 20, 8),
    finger("ring", 60, 45, 20, 8),
    finger("little", 60, 45, 20, 8),
  ] as const satisfies Digits;

  /** The fingers of each hand hold. */
  export const HAND_HOLDS = {
    palmToPalm: { type: "wrapped" },
    interlacedFingers: { type: "interlaced", outermost: "first" },
    looseFingers: { type: "loose" },
  } as const satisfies Record<string, IHoldFingers>;

  /** Authored finger accents of joined hands. */
  export const HAND_ACCENTS = {
    squeeze: {
      digits: [
        finger("thumb", 30, 25, 20), finger("index", 60, 55, 25), finger("middle", 60, 55, 25),
        finger("ring", 65, 60, 25), finger("little", 65, 60, 25),
      ],
      count: 1, seconds: 0.4,
    },
    /** The thumb sweeps across the back of the other hand. */
    thumbStroke: { digits: [finger("thumb", 35, 40, 30)], count: 2, seconds: 0.45 },
  } as const satisfies Record<string, IHandAccent>;

  /**
   * Take the partner's hand and squeeze it, with a nod. `on` says whether the
   * hand closes over the back of the partner's hand or on the palm.
   */
  export function handSqueeze(props: Timing & {
    side: AutoMovieHumanSide;
    partner: string;
    /** The partner's hand. */
    hand: AutoMovieHumanSide;
    on: "palm" | "handBack";
    accent: IHandAccent;
    nodDegrees: number;
  }): IAutoMovieMotionHumanPlay {
    const { side, partner } = props;
    const target = place(sided(props.on, props.hand), partner);
    const pulse = pulsing(side, ROUND_HAND, props.accent, "taken", "relax");
    return contactSequence(
      "handSqueeze",
      clock(props, [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "taken", length: props.hold, fixed: true },
        ...pulse.phases,
        { name: "relax", length: props.withdraw, fixed: true },
      ]),
      [
        handGoal({
          side,
          surface: "palm",
          align: "contact",
          touch: true,
          target,
          start: "taken",
          end: "relax",
        }),
        pulse.fingers,
        nod(props.nodDegrees, "taken", "relax"),
      ],
      "taken",
    );
  }

  /** One fingertip sweep from the selected site. */
  export function flickOff(
    props: IPress & { to: IAutoMovieMotionFrameTarget },
  ): IAutoMovieMotionHumanPlay {
    const { side, target, delay } = props;
    const effector = {
      type: "hand" as const,
      side,
      surface: "indexPad" as const,
    };
    return { ...Touch.touch({ ...props, hands: [{
      side, target, surface: "indexPad",
      ...(delay === undefined ? {} : { delay }),
      repeat: {
        count: 1,
        stroke: { type: "between", from: { effector, target }, to: { effector, target: props.to } },
      },
    }] }), name: "flickOff" };
  }

  /** Rest the palm on the moving target. */
  export function comfort(props: IPress): IAutoMovieMotionHumanPlay {
    return { ...Touch.touch({ ...props, hands: [{
      side: props.side, target: props.target, surface: "palm",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }] }), name: "comfort" };
  }

  /**
   * Sustain a flat palm for the authored press interval.
   *
   * @todo The compiler lacks the force of a touch on another body. The press then states its
   *   newtons, and the lean of the one and the give of the other follow from them.
   */
  export function firmPress(props: IPress): IAutoMovieMotionHumanPlay {
    return { ...Touch.touch({ ...props, hands: [{
      side: props.side, target: props.target, surface: "palm", shape: "flat",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }] }), name: "firmPress" };
  }

  /** One participant in a closed-fist greeting. */
  export function fistBump(
    props: Five & Pick<Touch.IFive, "role">,
  ): IAutoMovieMotionHumanPlay {
    return Touch.highFive({ ...props, kind: "fistBump" });
  }

  /** One participant in the low palm meeting. */
  export function lowFive(
    props: Five & Pick<Touch.IFive, "role">,
  ): IAutoMovieMotionHumanPlay {
    return Touch.highFive({ ...props, kind: "lowFive" });
  }

  /** The seal of a pinky promise: the bounces and the thumbs pressed together. */
  export interface IPinkySeal {
    bounces: number;
    /** Metres each bounce travels. */
    amplitudeMetres: number;
    /** Seconds the thumbs take to come together after the bounces. */
    stampSeconds: number;
    /** Seconds the thumbs rest on one another. */
    pressSeconds: number;
    /** The hooked little finger over a closed hand. */
    hook: Digits;
  }

  /**
   * The hooked little finger over a closed hand, authored flexion in degrees.
   *
   * @todo The compiler lacks a hand goal that reads the fingers of a closure: it fits the wrist
   *   to the pad of the open finger and bends that finger afterwards. The joining `hooked` of
   *   the little fingers in `handClose` then replaces all angles but the thumb's.
   */
  export const PINKY_HOOK = [
    finger("thumb", 5, 5, 5),
    finger("index", ...FOLDED_FINGER),
    finger("middle", ...FOLDED_FINGER),
    finger("ring", ...FOLDED_FINGER),
    finger("little", 35, 55, 45),
  ] as const satisfies Digits;

  /** Authored choice of the promise's hold and seal. */
  export const PINKY_PROMISE = {
    hold: 1.2,
    seal: {
      bounces: 2,
      amplitudeMetres: 0.03,
      stampSeconds: 0.35,
      pressSeconds: 0.35,
      hook: PINKY_HOOK,
    },
  } as const;

  /**
   * One role of a pinky promise. The initiator holds the hooked little finger out
   * and bounces it; the responder hooks onto it, follows it and presses the thumb
   * pad on the other thumb.
   */
  export function pinkyPromise(props: Timing & Pick<Touch.IFive, "role" | "participants"> & {
    seal: IPinkySeal;
  }): IAutoMovieMotionHumanPlay {
    const { seal, role, participants } = props;
    const [initiator, responder] = participants;
    const leads = role === "initiator";
    const { side } = leads ? initiator : responder;
    const effector = {
      type: "hand" as const,
      side,
      surface: "littlePad" as const,
    };
    // The hook hangs at the forearm's end with the finger pad turned to the partner.
    const offered: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: { type: "place", name: "carry", side },
      axes: "heading",
      facing: {
        y: { x: 0, y: 0, z: 1 },
        z: { x: side === "left" ? -1 : 1, y: 0, z: 0 },
      },
    };
    const hooked = place(
      sided("littlePad", initiator.side),
      initiator.performer,
    );
    const parts: Operand[] = [
      leads
        ? handGoal({
            side,
            surface: "littlePad",
            align: "frame",
            target: offered,
            start: "meet",
            end: "rebound",
          })
        : handGoal({
            side,
            surface: "littlePad",
            align: "contact",
            target: hooked,
            touch: true,
            start: "meet",
            end: "rebound",
          }),
      AutoMovieMotionHumanHand.sequence({
        side,
        start: "start",
        back: "end",
        keys: [
          { time: "meet", digits: seal.hook },
          { time: "stamp", digits: seal.hook },
          {
            time: "pressed",
            digits: leads
              ? seal.hook
              : [
                  ...seal.hook.filter(({ digit }) => digit !== "thumb"),
                  {
                    type: "contact",
                    digit: "thumbPad",
                    target: place(
                      sided("thumbPad", initiator.side),
                      initiator.performer,
                    ),
                  },
                ],
          },
          { time: "rebound", digits: seal.hook },
        ],
      }),
    ];
    if (leads)
      parts.push(AutoMovieMotionHumanRepeat.of({
        effector, count: seal.bounces, start: "meet", end: "stamp",
        stroke: {
          type: "between", from: { effector, target: offered },
          to: { effector, target: {
            ...offered, y: { metres: -seal.amplitudeMetres },
          } },
        },
      }));
    return contactSequence(
      "pinkyPromise",
      clock(props, [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "meet", length: props.hold, fixed: true },
        { name: "stamp", length: seal.stampSeconds, fixed: true },
        { name: "pressed", length: seal.pressSeconds, fixed: true },
        { name: "rebound", length: props.withdraw, fixed: true },
      ]),
      parts,
      "meet",
      { role, participants },
    );
  }

  /** Both hands use the same negotiated meeting. */
  export function bump(props: Five): Pair {
    return [
      fistBump({ ...props, role: "initiator" }),
      fistBump({ ...props, role: "responder" }),
    ];
  }

  /** Meet held rims, or mime the toast with closed hands. */
  export function toast(props: Five): Pair {
    return [
      Touch.highFive({ ...props, kind: "toast", role: "initiator" }),
      Touch.highFive({ ...props, kind: "toast", role: "responder" }),
    ];
  }

  /** Two people of a toast, with their glasses, the width of their meeting and where it is. */
  export type IToastPair = Omit<Five, keyof Timing>;

  /**
   * Any number of pairs meet their glasses at one second, each pair at a place of its own.
   * The plays follow the pairs in order, and the roles are `guest1`, `guest2` and so on.
   */
  export function toastAll(props: Timing & {
    pairs: readonly [IToastPair, ...IToastPair[]];
  }): readonly IAutoMovieMotionHumanPlay[] {
    return toasting(
      "toastAll",
      props,
      props.pairs,
      (index) => `guest${index + 1}`,
    );
  }

  /** The two pairs have independent meeting geometry on one four-role clock. */
  export function toastOfFour(props: Timing & {
    first: IToastPair; second: IToastPair;
  }): readonly IAutoMovieMotionHumanPlay[] {
    const names = ["host", "guest", "third", "fourth"] as const;
    return toasting(
      "toastOfFour",
      props,
      [props.first, props.second],
      (index) => names[index]!,
    );
  }

  export interface IDuet extends Timing {
    first: Actor;
    second: Actor;
    /** Authored live approach reaction delay in seconds when tracking a moving partner. */
    delay?: number;
  }

  /** One arm of an embrace. */
  export interface IHugArm {
    side: AutoMovieHumanSide;
    /** The partner's region under the palm. */
    on: AutoMovieHumanoidRegion;
    /** The partner's region the forearm lies on, such as the shoulder it passes over. */
    along?: AutoMovieHumanoidRegion;
  }

  /** How an embrace is carried, beyond the palms on the back. */
  export interface IHugStyle {
    /** Each partner's arms; both palms on the back when absent. */
    arms?: Record<"first" | "second", readonly [IHugArm] | readonly [IHugArm, IHugArm]>;
    /** Clearance left between the two chests, metres; not stated when absent. */
    chestGapMetres?: number;
    /** Degrees each leans to the other from the hips; upright when absent. */
    leanDegrees?: number;
    /** Pats of each first arm spread evenly over the hold; none when absent. */
    pats?: { count: number; liftMetres: number };
    /** The first partner's rubbing palm, instead of resting it; none when absent. */
    rub?: { side: AutoMovieHumanSide; path: IAutoMovieMotionHumanTrace.IPath };
    /** Side to side rocking of the pair; none when absent. */
    sway?: { degrees: number; count: number };
    /** The side the head rests beside the partner's; upright when absent. */
    headSide?: AutoMovieHumanSide;
  }

  function toasting(
    name: string, timing: Timing, pairs: readonly IToastPair[], roleOf: (
      index: number,
    ) => string,
  ): readonly IAutoMovieMotionHumanPlay[] {
    const participants = pairs.flatMap((pair) => [...pair.participants])
      .map(({ performer, action }, index) => ({ performer, action, role: roleOf(index) }));
    return pairs.flatMap((pair) => [...toast({ ...timing, ...pair })]).map(
      (play, index) =>
        contactPlay(
          name,
          timing,
          play.binding!.groups!.contact!,
          "meet",
          "rebound",
          { role: roleOf(index), participants },
        ),
    );
  }

  /** The right arm over the partner's shoulder, the left one under the arm. */
  const OVER_AND_UNDER = [
    { side: "right", on: "upperBack", along: "shoulderLeft" },
    { side: "left", on: "lowerBack", along: "ribsRight" },
  ] as const satisfies readonly [IHugArm, IHugArm];

  /** Authored choices of the five embraces, to spread into the props of {@link hug}. */
  export const HUGS = {
    warm: {
      hold: 2.2, arms: { first: OVER_AND_UNDER, second: OVER_AND_UNDER }, chestGapMetres: 0.04,
    },
    tight: {
      hold: 2.2, arms: { first: OVER_AND_UNDER, second: OVER_AND_UNDER }, chestGapMetres: 0.02,
      headSide: "left", sway: { degrees: 3, count: 2 },
    },
    /** Side by side, the first partner's right shoulder at the second's left one. */
    oneArm: {
      hold: 1.4, leanDegrees: 6,
      arms: {
        first: [{ side: "right", on: "shoulderRight" }], second: [{ side: "left", on: "shoulderLeft" }],
      },
    },
    reluctant: {
      hold: 1.1, chestGapMetres: 0.15, leanDegrees: 14,
      pats: { count: 2, liftMetres: 0.04 },
    },
    comforting: {
      hold: 3.3, chestGapMetres: 0.03, headSide: "left", sway: { degrees: 4, count: 2 },
      arms: {
        first: [{ side: "right", on: "headBack", along: "shoulderLeft" }, { side: "left", on: "upperBack" }],
        // One palm at each side of the back: two on one place would lie in each other.
        second: [{ side: "right", on: "kidneyLeft" }, { side: "left", on: "kidneyRight" }],
      },
      rub: { side: "left", path: BACK_RUBS.circular.path },
    },
  } as const satisfies Record<string, IHugStyle & { hold: number }>;

  export type IHug = IDuet & IHugStyle & {
    /** Each performer's authored step into reach over the approach. */
    steps?: Record<"first" | "second", IAutoMovieMotionHumanBase.IRoute>;
  };

  /** Both palms on the partner's back, the right one higher. */
  const BACK_PALMS = [
    { side: "right", on: "upperBack" },
    { side: "left", on: "lowerBack" },
  ] as const satisfies readonly [IHugArm, IHugArm];

  /** Both partners reach across each other's back. */
  export function hug(props: IHug): Pair {
    return embrace("hug", {
      ...props,
      arms: props.arms ?? { first: BACK_PALMS, second: BACK_PALMS },
    });
  }

  /** Each palm rests on the partner's opposite shoulder, a right one on the left shoulder. */
  export function shoulderClasp(props: IDuet & {
    /** The hand each lays on the other. */
    side: AutoMovieHumanSide;
  }): Pair {
    const { side, ...duet } = props;
    const arms: readonly [IHugArm] = [
      { side, on: side === "right" ? "shoulderLeft" : "shoulderRight" },
    ];
    return embrace("shoulderClasp", {
      ...duet,
      arms: { first: arms, second: arms },
    });
  }

  /** One player of {@link rockPaperScissors}. */
  export type IPlayer = Actor & Pick<signRound.IProps, "side" | "sign" | "fist" | "signs">;

  /** The parameters of {@link rockPaperScissors}. Both players share everything but hand, sign and its shape. */
  export interface IRound
    extends
      Pick<signRound.IProps, "pumps" | "raised" | "lowered" | "anvil">,
      IAutoMovieMotionHumanTemplateParams {
    readonly first: IPlayer;
    readonly second: IPlayer;

    /** The faces once each player has seen both signs; none when absent. */
    readonly faces?: Readonly<Record<"win" | "lose" | "tie", IAutoMovieExpressionRecipe>>;

    readonly seconds: IRound.ISeconds;
  }

  /** Companion types of {@link IRound}. */
  export namespace IRound {
    export interface ISeconds {
      /**
       * To the raised fist.
       *
       * @exclusiveMinimum 0
       */
      readonly raise: number;

      /**
       * Of a fist on its way down.
       *
       * @exclusiveMinimum 0
       */
      readonly down: number;

      /**
       * Of a fist on its way up again.
       *
       * @exclusiveMinimum 0
       */
      readonly up: number;

      /**
       * Of the last way down, on which the sign opens.
       *
       * @exclusiveMinimum 0
       */
      readonly show: number;

      /**
       * The eyes are on the other's hand.
       *
       * @exclusiveMinimum 0
       */
      readonly glance: number;

      /**
       * The eyes and the face go to the other.
       *
       * @exclusiveMinimum 0
       */
      readonly react: number;

      /**
       * The sign stays up after that.
       *
       * @exclusiveMinimum 0
       */
      readonly hold: number;

      /**
       * Until the hands are back.
       *
       * @exclusiveMinimum 0
       */
      readonly withdraw: number;
    }
  }

  /**
   * Play a round of rock, paper, scissors: the fists pump together and open into the two
   * signs at one instant.
   *
   * Both signs are there at `reveal`. The eyes go to the other's hand then, and at `seen`
   * to the other's face, where the outcome shows.
   *
   * @param props The players with their signs, the pumps, the places of the hands, the
   *   faces and the times.
   * @returns The two plays, first and second.
   */
  export function rockPaperScissors(props: IRound): Pair {
    const { first, second, faces, manner, seconds, ...round } = props;
    const participants = roles({
      first: { performer: first.performer, action: first.action },
      second: { performer: second.performer, action: second.action },
    });
    function rolePlay(
      role: "first" | "second",
      player: IPlayer,
      partner: IPlayer,
    ): IAutoMovieMotionHumanPlay {
      const { performer: _, action: __, ...hand } = player;
      const { sign } = hand;
      const { clock, operations } = handPhrase({
        beats: [
          ...signRound({ ...round, ...hand, seconds }),
          { name: "seen", approach: seconds.glance, hands: [] },
          {
            name: "reacted",
            approach: seconds.react,
            hold: seconds.hold,
            hands: [],
          },
        ],
        retract: seconds.withdraw,
        ...(manner === undefined ? {} : { manner }),
      });
      const outcome = sign === partner.sign
        ? "tie"
        : BEATEN[sign] === partner.sign
          ? "win"
          : "lose";
      return contactSequence("rockPaperScissors", clock, [
        ...operations,
        AutoMovieMotionHumanLook.at<string>({
          target: place(sided("palm", partner.side), partner.performer), recruit: "head", start: "reveal", end: "seen",
        }),
        ...besides({
          start: "seen", reached: "reacted", leave: "reactedLeave",
          gaze: { target: place("noseBridge", partner.performer), recruit: "head" },
          ...(faces === undefined ? {} : { face: faces[outcome] }),
        }),
      ], "reveal", { role, participants });
    }
    return [
      rolePlay("first", first, second),
      rolePlay("second", second, first),
    ];
  }

  function embrace(
    name: string,
    props: IHug & Required<Pick<IHug, "arms">>,
  ): Pair {
    const participants = roles({ first: props.first, second: props.second });
    const delay = props.delay === undefined ? {} : { delay: props.delay };
    const { pats, steps, sway } = props;
    function rolePlay(
      role: "first" | "second",
      entity: string,
    ): IAutoMovieMotionHumanPlay {
      const arms: readonly IHugArm[] = props.arms[role];
      const rub = role === "first" ? props.rub : undefined;
      const parts: Operand[] = [];
      for (const [index, { side, on }] of arms.entries()) {
        const target = place(on, entity);
        if (rub?.side === side)
          parts.push(rubbing(side, target, rub.path, "ready", "relax"));
        else if (pats !== undefined && index === 0)
          parts.push(...strokes({
            side, surface: "palm", target, count: pats.count,
            to: { target, offset: lifted(pats.liftMetres) }, start: "ready", end: "relax",
            stay: "relax", ...delay,
          }));
        else parts.push(handGoal({
          side, surface: "palm", target, align: "contact", touch: true,
          start: "ready", end: "relax", ...delay,
        }));
      }
      const laid = arms.flatMap(({ side, along }) =>
        along === undefined
          ? []
          : [
              {
                kind: "bear" as const,
                effector: { type: "forearm" as const, side },
                on: place(along, entity),
              },
            ],
      );
      if (laid.length > 0)
        parts.push(Meeting.link({
          role: "lead", partner: entity, start: "ready", end: "relax", holds: laid,
        }));
      if (props.chestGapMetres !== undefined)
        parts.push(AutoMovieMotionHumanBase.nestle({
          partner: entity, region: "sternum", partnerRegion: "sternum", gap: props.chestGapMetres,
          start: "ready", end: "relax",
        }));
      if (props.leanDegrees !== undefined)
        parts.push(AutoMovieMotionHumanTrunk.lean({
          toward: { type: "target", target: place("sternum", entity) }, angle: props.leanDegrees,
          share: "hips", start: "start", end: "end",
        }));
      if (sway !== undefined)
        parts.push(AutoMovieMotionHumanPose.add({
          angles: { spine: [0, role === "first" ? sway.degrees : -sway.degrees, 0] },
          repeat: { count: sway.count, opposite: true }, start: "ready", end: "relax",
        }));
      if (props.headSide !== undefined) {
        // Each head passes the other on its own side, cheek to shoulder.
        const far = other(props.headSide);
        parts.push(headRest(far, place(sided("shoulder", far), entity)));
      }
      if (steps !== undefined)
        parts.push(AutoMovieMotionHumanBase.travel({ ...steps[role], start: "start", end: "ready" }));
      return contactPlay(name, props, parts, "ready", "relax", {
        role,
        participants,
      });
    }
    return [
      rolePlay("first", props.second.performer),
      rolePlay("second", props.first.performer),
    ];
  }

  /** What each sign beats. */
  const BEATEN = {
    rock: "scissors",
    scissors: "paper",
    paper: "rock",
  } as const;

  const { SIGN_ROUND } = AutoMovieMotionHumanPlay;

  const ROUND = {
    ...SIGN_ROUND,
    faces: {
      win: GESTURE_FACES.grin,
      lose: GESTURE_FACES.wincing,
      tie: GESTURE_FACES.sly,
    },
    seconds: { ...SIGN_ROUND.seconds, glance: 0.45, react: 0.3, withdraw: 0.7 },
  } as const;

  /** Rounds in the free air and on the palm of the other hand. The numbers are authored choices. */
  export const ROUNDS = {
    open: ROUND,

    /**
     * The palm of the other hand crosses under the fist, whose palm lies half a hand breadth
     * over its lower edge.
     */
    onPalm: {
      ...ROUND,
      raised: { ...SIGN_ROUND.raised, out: 0.1, up: 0, ahead: 0.95 },
      lowered: {
        out: 0.1, ahead: 0.95,
        from: { frame: {
          type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
          y: { shares: { forearm: -0.45, handBreadth: 0.5 } },
        } },
      },
      anvil: { out: -0.1, up: -0.45, ahead: 0.95, fingers: { x: -1, y: 0, z: 0.4 }, palm: { x: 0, y: 1, z: 0 } },
    },
  } as const satisfies Record<string, Omit<IRound, "first" | "second">>;

  /** Seconds from go at which the clasp reaches each authored sway extreme. */
  export interface IReversal {
    second: number;
    toward: "one" | "other";
  }

  export type IBout = IAutoMovieMotionHumanSocial.IArmWrestle & {
    first: Actor;
    second: Actor;
    /** The arm both wrestle with. */
    side: AutoMovieHumanSide;
  } & (
    | { sway: 0; reversals: readonly [] }
    | { reversals: readonly [IReversal, ...IReversal[]] }
  );

  /** Both opponents share the table and the directed line between elbows. */
  export function armWrestle(props: IBout): Pair {
    return [armWrestleRole(props, "first"), armWrestleRole(props, "second")];
  }

  /** The arm stays planted from set until the end of the pin. */
  export function armWrestleRole(
    props: IBout,
    role: "first" | "second",
  ): IAutoMovieMotionHumanPlay {
    const { side } = props;
    const participants = [
      { ...props.first, role: "first" },
      { ...props.second, role: "second" },
    ];
    const meeting: IAutoMovieMotionHumanMeeting.IShareArmWrestle = {
      kind: "armWrestle",
      over: props.table,
      surface: props.surface,
      elbows: {
        first: props.pads?.one ?? props.surface,
        second: props.pads?.other ?? props.surface,
      },
      roles: participants.map((row) => ({
        name: row.role,
        subject: row.performer,
        side,
      })),
    };
    const palm = { type: "meeting", meeting, role } as const;
    const first = { ...palm, role: "first", contact: "elbow" } as const;
    const second = { ...palm, role: "second", contact: "elbow" } as const;
    const { approach, ready, struggle, press, hold, recover } = props.timing;
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "approach", length: approach, event: false },
      { name: "set", length: ready, fixed: true },
    ];
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [
      reach("set", palm, "go"),
    ];
    let previous = 0;
    let phase = "go";
    // Every second of the struggle counts from go, so a phase is what the one before leaves.
    const since = (second: number) =>
      ({
        type: "split",
        of: second,
        lead: previous,
        take: "rest",
        exact: true,
      }) as const;
    for (const [i, reversal] of props.reversals.entries()) {
      phases.push({ name: phase, length: since(reversal.second), fixed: true });
      phase = "sway" + (i + 1);
      stages.push(reach(phase, tilt(reversal.toward, props.sway)));
      previous = reversal.second;
    }
    phases.push(
      { name: phase, length: since(struggle), fixed: true },
      { name: "turn", length: press, fixed: true },
      { name: "pin", length: hold, fixed: true },
      { name: "relax", length: recover, fixed: true },
    );
    stages.push(
      reach("turn", palm),
      reach("pin", tilt(props.winner, props.pin), "relax"),
    );
    return contactSequence(
      "armWrestle",
      { phases },
      [
        AutoMovieMotionHumanReach.arm({
          side,
          back: "end",
          stages,
          brace: {
            start: "set",
            end: "relax",
            goal: {
              effector: { type: "elbow", side },
              target: role === "first" ? first : second,
              align: "frame",
            },
          },
        }),
        Meeting.clasp({
          partner: role === "first"
            ? props.second.performer
            : props.first.performer,
          side,
          start: "set",
          end: "relax",
        }),
      ],
      "set",
      { role, participants },
    );

    /** The clasp tips the way the leading palm presses, which is the other way for left hands. */
    function tilt(
      toward: "one" | "other",
      degrees: number,
    ): IAutoMovieMotionFrameTarget {
      const back = (toward === "one") === (side === "right");
      return {
        type: "turn",
        of: palm,
        from: first,
        to: second,
        degrees: back ? -degrees : degrees,
      };
    }

    function reach(start: string, target: IAutoMovieMotionFrameTarget, end?: string):
      IAutoMovieMotionHumanReach.IStage<string> {
      return {
        type: "goal",
        start,
        ...(end === undefined ? {} : { end }),
        touch: true,
        goal: {
          effector: { type: "hand", side, surface: "palm" },
          target,
          align: "frame",
        },
      };
    }
  }

  /** Pump the shared clasp without prescribing the thumb contest. */
  export function thumbWrestle(props: IDuet & {
    /** The hand both wrestle with. */
    side: AutoMovieHumanSide;
    width: number; amplitude: number; count: number; pumpSeconds: number;
  }): Pair {
    const { side } = props;
    const participants = [
      { ...props.first, role: "first" },
      { ...props.second, role: "second" },
    ];
    const meeting = Meeting.share({
      kind: "handshake",
      width: props.width,
      dwell: props.hold,
      placement: { height: "waist", facing: "medial" },
      roles: participants.map((row) => ({
        name: row.role,
        subject: row.performer,
        side,
      })),
    });
    const pumped = {
      type: "split",
      of: props.hold,
      lead: props.pumpSeconds,
      exact: true,
    } as const;
    function pump(role: string, partner: string): IAutoMovieMotionHumanPlay {
      return contactSequence(
        "thumbWrestle",
        clock(props, [
          {
            name: "approach",
            length: props.approach,
            event: false,
            fixed: true,
          },
          { name: "clasp", length: { ...pumped, take: "lead" }, fixed: true },
          {
            name: "shakeEnd",
            length: { ...pumped, take: "rest" },
            still: true,
            fixed: true,
          },
          { name: "release", length: props.withdraw, fixed: true },
        ]),
        [
          AutoMovieMotionHumanReach.arm({
            side,
            back: "end",
            stages: [
              {
                type: "goal",
                start: "clasp",
                end: "release",
                touch: true,
                goal: {
                  effector: { type: "hand", side, surface: "palm" },
                  target: meeting.frames[role]!,
                  align: "frame",
                },
              },
            ],
          }),
          Meeting.clasp({ partner, side, start: "clasp", end: "release" }),
          AutoMovieMotionHumanRepeat.of({
            stroke: { type: "meeting", meeting, amplitude: props.amplitude },
            effector: { type: "hand", side, surface: "palm" },
            count: props.count,
            start: "clasp",
            end: "shakeEnd",
          }),
        ],
        "clasp",
        { role, participants },
      );
    }
    return [
      pump("first", props.second.performer),
      pump("second", props.first.performer),
    ];
  }

  /** Each bearer and the borne person read the same load keys. */
  export function carry(
    props: Group.ICarry,
  ): readonly IAutoMovieMotionHumanPlay[] {
    return [
      Group.bearing(props, "bearer"),
      Group.borne(props),
      ...(props.partners.second === undefined ? [] : [Group.bearing(props, "second")]),
    ];
  }

  export interface IHelp extends Timing {
    helper: Actor;
    helped: Actor;
    /** The hand each gives the other. */
    side: AutoMovieHumanSide;
    /** What the helped person rises from. */
    from:
      | { type: "seat" }
      | {
          type: "floor";
          /** The foot that takes the weight first. */
          lead: AutoMovieHumanSide;
          /** Seconds from the clasp to the feet, before the legs straighten. */
          gatherSeconds: number;
          /** The body gathered over the feet, and the body risen from there. */
          postures: Record<"gathered" | "standing",
            IAutoMovieMotionHumanBase.ISupportKey<string>["posture"]>;
        };
    /** The helper's counterweight: degrees the knees bend and the body leans away. */
    counter: { kneeDegrees: number; leanDegrees: number };
  }

  /**
   * Authored counterweight of a helper who pulls a grown person up.
   *
   * @todo The compiler lacks the load of a grip on another body. The lean and the bend then
   *   follow from the weight that the grip takes over, and the helped person rises by it.
   */
  export const HELP_COUNTER = { kneeDegrees: 60, leanDegrees: 10 } as const;

  /** Authored postures of a person helped off the floor: a deep squat, then upright. */
  export const HELP_POSTURES = {
    gathered: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } },
    standing: { trunk: { pitch: 0 } },
  } as const;

  /** Both performers keep the clasp through the transition to standing. */
  export function helpUp(props: IHelp): Pair {
    const { side, from, counter } = props;
    const participants = roles({ helper: props.helper, helped: props.helped });
    const phases = clock(props, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...(from.type === "seat" ? [{ name: "clasp", length: props.hold, fixed: true }] : [
        { name: "clasp", length: from.gatherSeconds, fixed: true },
        { name: "gathered", length: props.hold, fixed: true },
      ]),
      { name: "standing", length: props.withdraw, fixed: true },
    ]);
    const grips = (partner: string): Operand => AutoMovieMotionHumanGrip.on({
      side,
      start: "start",
      time: "clasp",
      release: "standing",
      back: "end",
      target: place(sided("palm", side), partner),
    });
    return [
      contactSequence(
        "helpUp",
        phases,
        [
          grips(props.helped.performer),
          AutoMovieMotionHumanTrunk.crouch({
            depth: { type: "knee", degrees: counter.kneeDegrees },
            pitch: 0,
            start: "start",
            end: "standing",
            rise: { start: "start", end: "clasp" },
            fall: { start: "clasp", end: "standing" },
          }),
          AutoMovieMotionHumanTrunk.lean({
            toward: { type: "heading", azimuth: 180 },
            angle: counter.leanDegrees,
            share: "ankles",
            start: "clasp",
            end: "standing",
          }),
        ],
        "clasp",
        { role: "helper", participants },
      ),
      contactSequence(
        "helpUp",
        phases,
        [
          from.type === "seat"
            ? AutoMovieMotionHumanBase.standUp({
                times: { seatOff: "clasp", standing: "standing" },
                push: "none",
              })
            : AutoMovieMotionHumanBase.getUp({
                start: "clasp",
                lead: from.lead,
                route: [
                  {
                    stage: "squat",
                    time: "gathered",
                    posture: from.postures.gathered,
                  },
                  {
                    stage: "stood",
                    time: "standing",
                    posture: from.postures.standing,
                  },
                ],
              }),
          grips(props.helper.performer),
        ],
        "clasp",
        { role: "helped", participants },
      ),
    ];
  }

  export interface IWalk extends Timing {
    helped: Actor;
    helper: Actor;
    second: Actor;
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The shoulder, wrist and back sites are supplied by the cast. */
    sites: Record<"helper" | "second", IWalkSites>;
  }

  /** The helper's shoulder that bears, and the wrist and back of the helped person. */
  export interface IWalkSites {
    shoulder: string;
    wrist: string;
    back: string;
  }

  /** The places of one helper who walks at each side of the helped person. */
  export const WALK_SITES = {
    left: { shoulder: "shoulderRight", wrist: "wristLeft", back: "backLeft" },
    right: { shoulder: "shoulderLeft", wrist: "wristRight", back: "backRight" },
  } as const satisfies Record<AutoMovieHumanSide, IWalkSites>;

  /** The helped person leads both helpers on one clock. */
  export function supportWalk(
    props: IWalk,
  ): readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay] {
    return [
      supportedWalk(props),
      supportingWalk(props, "helper"),
      supportingWalk(props, "second"),
    ];
  }

  /** Rest each arm on a separate helper while walking on the entered support. */
  export function supportedWalk(props: IWalk): IAutoMovieMotionHumanPlay {
    return ledWalk(
      props,
      helpersOf(props),
      roles({
        helped: props.helped,
        helper: props.helper,
        second: props.second,
      }),
    );
  }

  /** Follow the helped person's steps, gripping the wrist and supporting the back. */
  export function supportingWalk(
    props: IWalk,
    role: "helper" | "second",
  ): IAutoMovieMotionHumanPlay {
    return followedWalk(
      props,
      helpersOf(props)[role === "helper" ? 0 : 1],
      roles({
        helped: props.helped,
        helper: props.helper,
        second: props.second,
      }),
    );
  }

  /**
   * One helper walks a person at the given side. The route's gait states how the
   * helped person limps.
   */
  export function supportWalkAlone(props: Timing & Pick<IWalk, "helped" | "helper" | "route"> & {
    /** The side of the helped person the helper walks at. */
    side: AutoMovieHumanSide;
  }): Pair {
    const { helped, helper, side } = props;
    const participants = roles({ helped, helper });
    const row = {
      role: "helper",
      side,
      performer: helper.performer,
      sites: WALK_SITES[side],
    };
    return [
      ledWalk(props, [row], participants),
      followedWalk(props, row, participants),
    ];
  }

  export interface IHandHold extends Timing {
    first: Actor;
    second: Actor;
    /** The hand `first` gives; `second`, who stands at that side, gives the other one. */
    side: AutoMovieHumanSide;
    /** The fingers of both hands; `HAND_HOLDS` states three. A pulse comes after the hold. */
    fingers: IHoldFingers | IPulsedFingers;
    /** Where the two hands meet, metres across. */
    width: number;
  }

  /** Two people standing side by side join hands. */
  export function handHold(props: IHandHold): Pair {
    const participants = roles({ first: props.first, second: props.second });
    const given = { first: props.side, second: other(props.side) };
    const meeting = Meeting.share({
      kind: "handshake",
      width: props.width,
      dwell: props.hold,
      placement: { height: "waist", facing: "medial" },
      roles: [
        { name: "first", subject: props.first.performer, side: given.first },
        { name: "second", subject: props.second.performer, side: given.second },
      ],
    });
    function join(role: "first" | "second"): IAutoMovieMotionHumanPlay {
      const side = given[role];
      const { phases, held } = joinedFingers({
        role,
        fingers: props.fingers,
        from: "joined",
        to: "relax",
        hands: {
          first: { performer: props.first.performer, side: given.first },
          second: { performer: props.second.performer, side: given.second },
        },
      });
      return contactSequence(
        "handHold",
        clock(props, [
          {
            name: "approach",
            length: props.approach,
            fixed: true,
            event: false,
          },
          { name: "joined", length: props.hold, fixed: true },
          ...phases,
          { name: "relax", length: props.withdraw, fixed: true },
        ]),
        [
          AutoMovieMotionHumanReach.arm({
            side,
            back: "end",
            stages: [
              {
                type: "goal",
                start: "joined",
                end: "relax",
                touch: true,
                goal: {
                  effector: { type: "hand", side, surface: "palm" },
                  target: meeting.frames[role]!,
                  align: "frame",
                },
              },
            ],
          }),
          held,
        ],
        "joined",
        { role, participants },
      );
    }
    return [join("first"), join("second")];
  }

  export interface IHandHoldWalk extends Timing {
    lead: Actor;
    follow: Actor;
    /** The leader's route; `hold` is the walking seconds and `armSwing` the joined swing. */
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The leader's hand; the follower walks at that side and gives the other one. */
    side: AutoMovieHumanSide;
    fingers: IHoldFingers;
  }

  /** Authored share of the usual arm swing left to a couple walking hand in hand. */
  export const HAND_WALK_SWING = 0.65;

  /** Walk hand in hand: the follower keeps the leader's steps. */
  export function handHoldWalk(props: IHandHoldWalk): Pair {
    const { lead, follow, side } = props;
    const given = other(side);
    return linkedWalk({
      name: "handHoldWalk",
      props,
      lead: { role: "lead", ...lead },
      follow: { role: "follow", ...follow },
      held: [
        {
          kind: "grip",
          effector: { type: "hand", side, surface: "grip" },
          on: place(sided("palm", given), follow.performer),
        },
      ],
      holds: [
        {
          kind: "grip",
          effector: { type: "hand", side: given, surface: "grip" },
          on: place(sided("palm", side), lead.performer),
        },
      ],
      leading: [walkingFingers("first")],
      following: [walkingFingers("second")],
    });
    function walkingFingers(role: "first" | "second"): Operand {
      return joinedFingers({
        role,
        fingers: props.fingers,
        from: "walk",
        to: "release",
        hands: {
          first: { performer: lead.performer, side },
          second: { performer: follow.performer, side: given },
        },
      }).held;
    }
  }

  export interface IArmInArmWalk extends Timing {
    host: Actor;
    guest: Actor;
    /** The host's route; `hold` is the walking seconds. */
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The host's bent arm; the guest walks at that side and gives the other one. */
    side: AutoMovieHumanSide;
  }

  /**
   * The host carries the bent forearm across the waist and the guest's forearm
   * lies through its crook, the hand resting on the host's forearm.
   */
  export function armInArmWalk(props: IArmInArmWalk): Pair {
    const { host, guest, side } = props;
    const given = other(side);
    return linkedWalk({
      name: "armInArmWalk",
      props,
      lead: { role: "host", ...host },
      follow: { role: "guest", ...guest },
      held: [
        {
          kind: "bear",
          effector: { type: "forearm", side },
          on: place(sided("forearm", given), guest.performer),
        },
      ],
      holds: [
        {
          kind: "bear",
          effector: { type: "forearm", side: given },
          on: place(sided("elbow", side), host.performer),
        },
        {
          kind: "bear",
          effector: { type: "hand", side: given, surface: "palm" },
          on: place(sided("forearm", side), host.performer),
        },
      ],
      leading: [bentArm(side, "walk", "release")],
    });
  }

  export interface IHeadOnShoulder extends Timing {
    rester: Actor;
    supporter: Actor;
    /** The supporter's shoulder the head rests on; the rester is at that side. */
    shoulder: AutoMovieHumanSide;
    /**
     * Degrees the rester's trunk leans to the supporter and the head rolls on, beyond what
     * the cheek needs to come to the shoulder; none when absent.
     */
    lean?: { trunkDegrees: number; headDegrees: number };
    /** Degrees the supporter's shoulder sinks under the head. */
    giveDegrees: number;
    /** The supporter's arm goes around the rester's far shoulder. */
    armAround: boolean;
    /** The supporter's head comes to rest on the rester's. */
    supporterHeadRest: boolean;
  }

  interface IHelper {
    role: string;
    performer: string;
    /** The side of the helped person this helper takes. */
    side: AutoMovieHumanSide;
    sites: IWalkSites;
  }

  function helpersOf(props: IWalk): readonly [IHelper, IHelper] {
    return [
      {
        role: "helper",
        side: "left",
        performer: props.helper.performer,
        sites: props.sites.helper,
      },
      {
        role: "second",
        side: "right",
        performer: props.second.performer,
        sites: props.sites.second,
      },
    ];
  }

  function ledWalk(
    props: Timing & Pick<IWalk, "route">, helpers: readonly IHelper[], participants: readonly Role[],
  ): IAutoMovieMotionHumanPlay {
    return contactPlay("supportWalk", props, [
      AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }),
      ...helpers.map(({ performer, side, sites }): Operand => Meeting.link({
        role: "lead", partner: performer, start: "walk", end: "release", holds: [{
          kind: "bear", effector: { type: "forearm", side }, on: place(sites.shoulder, performer),
        }],
      })),
    ], "walk", "release", { role: "helped", participants });
  }

  function followedWalk(
    props: Timing & Pick<IWalk, "helped">, helper: IHelper, participants: readonly Role[],
  ): IAutoMovieMotionHumanPlay {
    const { role, side, sites } = helper;
    const { performer, action } = props.helped;
    return contactPlay(
      "supportWalk",
      props,
      [
        Meeting.link({
          role: "follow",
          partner: performer,
          anchor: action,
          start: "walk",
          end: "release",
          holds: [
            {
              kind: "grip",
              effector: { type: "hand", side, surface: "grip" },
              on: place(sites.wrist, performer),
            },
            {
              kind: "bear",
              effector: { type: "hand", side: other(side), surface: "palm" },
              on: place(sites.back, performer),
            },
          ],
        }),
      ],
      "walk",
      "release",
      { role, participants },
    );
  }

  /** Authored hold in seconds and give in degrees of a head at rest. */
  export const HEAD_ON_SHOULDER = { hold: 4, giveDegrees: 3 } as const;

  /**
   * One rests the head on the other's shoulder, which gives a little.
   *
   * The spine and the neck bend as far as the cheek needs. A taller rester sinks into the
   * knees and a shorter one comes up on the toes.
   */
  export function headOnShoulder(props: IHeadOnShoulder): Pair {
    const { rester, supporter, shoulder, lean } = props;
    const participants = roles({ rester, supporter });
    // The rester's body leans to its own other side, where the supporter is.
    const toward = other(shoulder);
    const resting: Operand[] = [
      headRest(
        toward,
        place(sided("shoulder", shoulder), supporter.performer),
        ["lower", "rise"],
      ),
    ];
    if (lean !== undefined)
      resting.push(
        AutoMovieMotionHumanTrunk.lean({
          toward: { type: "heading", azimuth: toward === "left" ? 90 : -90 },
          angle: lean.trunkDegrees, share: "spine", start: "start", end: "end",
        }),
        AutoMovieMotionHumanLook.tilt({
          roll: lean.headDegrees, toward, start: "start", end: "end",
        }),
      );
    const supporting: Operand[] = [
      AutoMovieMotionHumanPose.add({
        angles: {
          [shoulder === "left" ? "leftShoulder" : "rightShoulder"]: [
            0,
            -props.giveDegrees,
            0,
          ],
        },
        start: "ready",
        end: "end",
      }),
    ];
    if (props.armAround)
      supporting.push(handGoal({
        side: shoulder, surface: "palm", align: "contact", touch: true,
        target: place(sided("shoulder", shoulder), rester.performer),
        start: "ready", end: "relax",
      }));
    if (props.supporterHeadRest)
      supporting.push(headRest(shoulder, place("crown", rester.performer)));
    return [
      contactPlay("headOnShoulder", props, resting, "ready", "relax", {
        role: "rester",
        participants,
      }),
      contactPlay("headOnShoulder", props, supporting, "ready", "relax", {
        role: "supporter",
        participants,
      }),
    ];
  }

  /** What the two hands do in one beat of a secret handshake. */
  export type IHandBeat =
    /** Palms or fists meet in the middle. */
    | {
        type: "meet"; kind: "highFive" | "lowFive" | "fistBump" | "handshake";
        surface: "palm" | "fist";
        placement: IAutoMovieMotionHumanMeeting.ISharePlacement;
      }
    /** The first holds the hand out, and the second's hand taps a place of the first on that side. */
    | {
        type: "tap";
        surface: IAutoMovieMotionHumanHand.Surface;
        on: "handBack" | "palm" | "wrist" | "forearm" | "elbow" | "upperArm" | "shoulder" | "chest" | "hip";
      }
    /** The bent elbows touch. */
    | { type: "elbows" }
    /** The fingers leave one shape, or an emblem, for another, `seconds` after the beat. */
    | {
        type: "fingers";
        from: Digits | IAutoMovieMotionHumanHandShape.Emblem;
        to: Digits;
        seconds: number;
      };

  /** Authored beats. A greeting's energy is its `manner`. */
  export const HAND_BEATS = {
    highFive: {
      type: "meet", kind: "highFive", surface: "palm", placement: Touch.FIVE_PLACEMENTS.highFive,
    },
    lowFive: {
      type: "meet", kind: "lowFive", surface: "palm", placement: Touch.FIVE_PLACEMENTS.lowFive,
    },
    fistBump: {
      type: "meet", kind: "fistBump", surface: "fist", placement: Touch.FIVE_PLACEMENTS.fistBump,
    },
    dap: {
      type: "meet", kind: "handshake", surface: "palm", placement: { height: "chest", facing: "medial" },
    },
    backhandSlap: { type: "tap", surface: "handBack", on: "handBack" },
    elbowBump: { type: "elbows" },
    /** The pad of the middle finger slides off the thumb's into the palm. */
    fingerSnap: {
      type: "fingers", seconds: 0.08, from: "snap",
      to: [finger("thumb", 30, 35, 20), finger("index", 25, 30, 15), finger("middle", 85, 80, 40)],
    },
    /** The fist springs open after a bump. */
    explode: {
      type: "fingers", seconds: 0.2,
      from: [
        finger("thumb", 40, 45, 40), finger("index", ...FOLDED_FINGER), finger("middle", ...FOLDED_FINGER),
        finger("ring", ...FOLDED_FINGER), finger("little", ...FOLDED_FINGER),
      ],
      to: [
        finger("thumb", 0, 0, 0), finger("index", 0, 5, 0, 12), finger("middle", 0, 5, 0, 12),
        finger("ring", 0, 5, 0, 12), finger("little", 0, 5, 0, 12),
      ],
    },
  } as const satisfies Record<string, IHandBeat>;

  export interface ISecretHandshake extends Omit<Timing, "hold"> {
    first: Actor;
    second: Actor;
    /** The hand both use. */
    side: AutoMovieHumanSide;
    /** Ordered beats of these hands, each with its seconds. */
    beats: readonly { beat: IHandBeat; seconds: number }[];
    /** Meeting width, metres. */
    width: number;
  }

  /** A sequence of beats of one hand of each, one running into the next. */
  export function secretHandshake(props: ISecretHandshake): Pair {
    const { first, second, side } = props;
    const participants = roles({ first, second });
    const beats = props.beats.map((row, i) => ({
      ...row,
      start: `beat${i + 1}`,
      end: i + 1 === props.beats.length ? "relax" : `beat${i + 2}`,
    }));
    const phases = clock(props, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      ...beats.flatMap(({ beat, seconds, start }): Phase[] => [
        { name: start, length: seconds, fixed: true },
        ...(beat.type === "fingers"
          ? [{ name: `${start}Open`, length: beat.seconds, fixed: true }] : []),
      ]),
      { name: "relax", length: props.withdraw, fixed: true },
    ]);
    const shares = beats.map(({ beat, seconds }) =>
      beat.type !== "meet"
        ? undefined
        : Meeting.share({
            kind: beat.kind,
            width: props.width,
            dwell: seconds,
            placement: beat.placement,
            roles: participants.map((p) => ({
              name: p.role,
              subject: p.performer,
              side,
            })),
          }),
    );
    function play(role: "first" | "second"): IAutoMovieMotionHumanPlay {
      const partner = role === "first" ? second.performer : first.performer;
      const extra: Operand[] = [];
      const stages = beats.map((
        { beat, start, end },
        i,
      ): IAutoMovieMotionHumanReach.IStage<string> => {
        const at = (
          surface: IAutoMovieMotionHumanHand.Surface, target: IAutoMovieMotionFrameTarget,
          align: "contact" | "frame", touch: boolean,
        ): IAutoMovieMotionHumanReach.IStage<string> => ({
          type: "goal", start, end, ...(touch ? { touch: true } : {}),
          goal: { effector: { type: "hand", side, surface }, target, align },
        });
        const free = { type: "place", name: "carry", side } as const;
        if (beat.type === "meet")
          return at(beat.surface, shares[i]!.frames[role]!, "frame", true);
        if (beat.type === "tap")
          return role === "first" ? at("palm", free, "frame", false)
            : at(beat.surface, place(sided(beat.on, side), partner), "contact", true);
        if (beat.type === "elbows") {
          extra.push(Meeting.link({
            role: "lead", partner, start, end, holds: [{
              kind: "bear", effector: { type: "elbow", side }, on: place(sided("elbow", side), partner),
            }],
          }));
          return at("palm", place(sided("chest", other(side))), "contact", true);
        }
        const opened = beats[i + 1];
        const from = typeof beat.from === "string" ? emblemDigits(side, beat.from) : beat.from;
        extra.push(AutoMovieMotionHumanHand.sequence({
          side, start: i === 0 ? "start" : beats[i - 1]!.start,
          back: opened === undefined ? "end" : opened.end, keys: [
            { time: start, digits: from }, { time: `${start}Open`, digits: from },
            { time: end, digits: beat.to },
          ],
        }));
        return at("palm", free, "frame", false);
      });
      return contactSequence("secretHandshake", phases, [
        AutoMovieMotionHumanReach.arm({ side, back: "end", stages }), ...extra,
      ], "beat1", { role, participants });
    }
    return [play("first"), play("second")];
  }

  /** Pats that last as long as their own count takes. */
  export interface IPats {
    /** Pats, one after the other. */
    count: number;
    /** Seconds from one pat to the next. */
    cycleSeconds: number;
    /** Metres the palm lifts between them. */
    liftMetres: number;
  }

  export interface IDap extends Omit<Timing, "hold"> {
    first: Actor;
    second: Actor;
    /** The hand both slap and grasp with; the other one pats. */
    side: AutoMovieHumanSide;
    beats: { slap: number; grasp: number; pull: number };
    /** Pats of the free hand on the back, one after the other. */
    pats: IPats;
    width: number;
    leanDegrees: number;
  }

  /**
   * A slap, a thumb-over grasp and a pull in, the grasped hands staying between
   * the two chests while the free hand pats the back.
   */
  export function dap(props: IDap): Pair {
    const { pats, side } = props;
    const shoulder = sided("shoulder", side);
    const participants = roles({ first: props.first, second: props.second });
    const meeting = Meeting.share({
      kind: "handshake",
      width: props.width,
      dwell: props.beats.grasp,
      placement: { height: "chest", facing: "medial" },
      roles: participants.map((p) => ({
        name: p.role,
        subject: p.performer,
        side,
      })),
    });
    function greet(
      role: "first" | "second",
      partner: string,
    ): IAutoMovieMotionHumanPlay {
      const back = place("upperBack", partner);
      return contactSequence("dap", clock(props, [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "slap", length: props.beats.slap, fixed: true },
        { name: "grasp", length: props.beats.grasp, fixed: true },
        { name: "pull", length: props.beats.pull, fixed: true },
        { name: "pat", length: patting(pats), fixed: true },
        { name: "relax", length: props.withdraw, fixed: true },
      ]), [
        AutoMovieMotionHumanReach.arm({ side, back: "end", stages: [{
          type: "goal", start: "slap", end: "relax", touch: true,
          goal: {
            effector: { type: "hand", side, surface: "palm" },
            target: meeting.frames[role]!, align: "frame",
          },
        }] }),
        Meeting.clasp({ partner, side, start: "grasp", end: "relax" }),
        AutoMovieMotionHumanTrunk.lean({
          toward: { type: "target", target: back }, angle: props.leanDegrees, share: "hips",
          start: "pull", end: "end",
        }),
        AutoMovieMotionHumanBase.nestle({
          partner, region: shoulder, partnerRegion: shoulder, gap: 0,
          start: "pat", end: "relax",
        }),
        ...strokes({
          side: other(side), surface: "palm", target: back, count: pats.count,
          to: { target: back, offset: lifted(pats.liftMetres) },
          start: "pat", end: "relax", stay: "relax",
        }),
      ], "slap", { role, participants });
    }
    return [
      greet("first", props.second.performer),
      greet("second", props.first.performer),
    ];
  }

  /** The jump of a chest bump and what the arms add to the posture. */
  export interface IChestBumpStyle {
    /** Rise of the jump, metres. */
    jumpHeight: number;
    /** Each upper arm in the air, degrees. */
    arms: Angles;
    /** The raised fist after the landing, degrees of its upper arm and forearm. */
    fist: { upper: Angles; lower: Angles };
  }

  /** Authored rise of a chest bump, metres, and its arms, degrees. */
  export const CHEST_BUMP = {
    jumpHeight: 0.25,
    arms: [-15, 55, 0],
    fist: { upper: [60, 20, 0], lower: [100, 0, 0] },
  } as const satisfies IChestBumpStyle;

  /**
   * Both jump toward the meeting with the arms wide, touch chests at the top and
   * land on their own marks with a fist raised. Walk the two steps in before it.
   */
  export function chestBump(props: IChestBumpStyle & {
    first: Omit<Jumping.IJump, "apex" | "rotation"> & { partner: string };
    second: Omit<Jumping.IJump, "apex" | "rotation"> & { partner: string };
    /** The hand that pumps after the landing. */
    pump: AutoMovieHumanSide;
  }): Pair {
    const { arms, fist, pump } = props;
    function leap(
      { partner, to, on, foot, push, recover, manner }: Omit<Jumping.IJump, "apex" | "rotation"> & { partner: string },
    ): IAutoMovieMotionHumanPlay {
      const jump = jumpPlay.parts({
        feet: foot,
        apex: props.jumpHeight,
        landing: { recover, ...(on === undefined ? {} : { on }) },
        to: {
          type: "world",
          transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      });
      const { flight } = jump;
      return {
        name: "chestBump",
        law: {
          type: "human", timing: { type: "input" },
          base: { type: "input", name: "push", operation: "flightTakeoff" },
          parts: [
            { type: "inputs", name: "leap", over: ["base"], chained: true },
            { type: "inputs", name: "greeting" },
          ],
          policy: { decisive: "takeoff" },
        },
        binding: {
          // The chests meet at the apex of the flight.
          timing: {
            phases: [
              { name: "push", length: push, event: false },
              { name: "takeoff", length: { type: "operation", operation: flight, end: "apex" }, fixed: true },
              { name: "bump", length: { type: "operation", operation: flight, start: "apex" }, fixed: true },
              { name: "touchdown", length: recover },
            ],
            names: { end: "settled" },
            ...(manner === undefined ? {} : { manner }),
          },
          operands: { push: jump.push },
          groups: { leap: jump.leap, greeting: [
            AutoMovieMotionHumanPose.add({
              angles: { leftUpperArm: arms, rightUpperArm: arms },
              start: "start", end: "touchdown", rise: { start: "start", end: "takeoff" },
              fall: { start: "bump", end: "touchdown" },
            }),
            AutoMovieMotionHumanBase.nestle({
              partner, region: "sternum", partnerRegion: "sternum", gap: 0,
              start: "bump", end: "touchdown",
            }),
            AutoMovieMotionHumanHand.shape({
              side: pump, shape: "fist", start: "touchdown", end: "end",
            }),
            AutoMovieMotionHumanPose.add({
              angles: pump === "left"
                ? { leftUpperArm: fist.upper, leftLowerArm: fist.lower }
                : { rightUpperArm: fist.upper, rightLowerArm: fist.lower },
              start: "touchdown", end: "end",
            }),
          ] },
        },
      };
    }
    return [leap(props.first), leap(props.second)];
  }

  /** Both hands of a high five, meeting at eye height. */
  export function highFive(props: Five): Pair {
    return [
      Touch.highFive({ ...props, kind: "highFive", role: "initiator" }),
      Touch.highFive({ ...props, kind: "highFive", role: "responder" }),
    ];
  }

  /** Authored crouch of a helper who lowers a grown person onto a seat. */
  export const HELP_SIT_CROUCH = { kneeDegrees: 70, pitchDegrees: 15 } as const;

  /**
   * The helper lowers the helped person onto a seat with one palm under the
   * elbow and the other behind the upper back, bending the knees along.
   */
  export function helpSit(props: Timing & {
    helper: Actor;
    helped: Actor;
    /** The helped person's elbow, held by the helper's facing hand. */
    elbow: AutoMovieHumanSide;
    seat: IAutoMovieMotionFrameTarget;
    /** Seconds from contact with the seat to being seated. */
    settleSeconds: number;
    /** Degrees the helper's knees bend along with the helped person and the trunk tips. */
    crouch: { kneeDegrees: number; pitchDegrees: number };
  }): Pair {
    const { helper, helped, elbow } = props;
    const participants = roles({ helper, helped });
    const under = other(elbow);
    const phases = clock(props, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "steadied", length: props.hold, fixed: true },
      { name: "contact", length: props.settleSeconds, fixed: true },
      { name: "seated", length: props.withdraw, fixed: true },
    ]);
    const palm = (side: AutoMovieHumanSide, site: string): Operand => handGoal({
      side,
      surface: "palm",
      align: "contact",
      touch: true,
      target: place(site, helped.performer),
      start: "steadied",
      end: "seated",
    });
    return [
      contactSequence(
        "helpSit",
        phases,
        [
          palm(under, sided("elbow", elbow)),
          palm(elbow, "upperBack"),
          AutoMovieMotionHumanTrunk.crouch({
            depth: { type: "knee", degrees: props.crouch.kneeDegrees },
            pitch: props.crouch.pitchDegrees,
            start: "steadied",
            end: "end",
            rise: { start: "steadied", end: "contact" },
            fall: { start: "seated", end: "end" },
          }),
        ],
        "contact",
        { role: "helper", participants },
      ),
      contactSequence(
        "helpSit",
        phases,
        [
          AutoMovieMotionHumanBase.sitDown({
            times: { forward: "steadied", contact: "contact", seated: "seated" },
            seat: props.seat,
          }),
        ],
        "contact",
        { role: "helped", participants },
      ),
    ];
  }

  /**
   * Turn a little to the guest and hold out the crook of the arm, the forearm
   * across the waist, with an inviting nod.
   */
  export function offerArm(props: Timing & {
    side: AutoMovieHumanSide;
    toward: IAutoMovieMotionFrameTarget;
    nodDegrees: number;
  }): IAutoMovieMotionHumanPlay {
    return contactPlay(
      "offerArm",
      props,
      [
        bentArm(props.side, "ready", "relax"),
        AutoMovieMotionHumanTrunk.turn({
          by: { type: "target", target: props.toward },
          share: "spine",
          start: "start",
          end: "end",
        }),
        nod(props.nodDegrees, "ready", "relax"),
      ],
      "ready",
      "relax",
    );
  }

  /**
   * How a child is held against the bearer.
   *
   * @todo The compiler lacks a borne leg that closes round the bearer until it meets it, as
   *   `clings` has it for the hands. It then replaces the angles of `legs`.
   */
  export const CHILD_HOLDS = {
    /** Chest to chest, the bearer's hands under the child's arms. */
    lifted: {
      rests: "abdomen", on: "sternum", turn: 180, pitch: 0, legs: [70, 60, 25], straddles: true,
      clings: ["shoulderRight", "shoulderLeft"],
      holds: [
        { grips: { type: "borne", region: "ribsRight" } },
        { grips: { type: "borne", region: "ribsLeft" } },
      ],
    },
    /** Astride the left hip, the left forearm under the seat. */
    hipLeft: {
      rests: "thighInnerLeft", on: "hipLeft", turn: -90, pitch: 0, legs: [80, 60, 30],
      straddles: true, clings: ["chestLeft", "shoulderLeft"],
      holds: [{ grips: { type: "borne", region: "seat" } }, null],
    },
    /** Astride the right hip, the right forearm under the seat. */
    hipRight: {
      rests: "thighInnerRight", on: "hipRight", turn: 90, pitch: 0, legs: [80, 60, 30],
      straddles: true, clings: ["shoulderRight", "chestRight"],
      holds: [null, { grips: { type: "borne", region: "seat" } }],
    },
  } as const satisfies Record<string, IAutoMovieMotionHumanBearing.ICoupleKey>;

  /** Lift a child from under the arms to the chest, then set the feet down again. */
  export function liftChild(props: Omit<Group.ICarry, "key">): Pair {
    const carried = { ...props, key: CHILD_HOLDS.lifted };
    return [
      { ...Group.bearing(carried, "bearer"), name: "liftChild" },
      { ...Group.borne(carried), name: "liftChild" },
    ];
  }

  /** Authored lean away from a child on the hip, degrees. */
  export const HIP_CARRY_LEAN_DEGREES = 8;

  /**
   * Carry a child astride one hip on an arm under the seat, leaning to the other
   * side. It overlays the walk of the bearer.
   */
  export function hipCarry(props: Omit<Group.ICarry, "key"> & {
    side: AutoMovieHumanSide;
    leanDegrees: number;
  }): Pair {
    const { side, leanDegrees, ...load } = props;
    const carried = {
      ...load,
      key: side === "left" ? CHILD_HOLDS.hipLeft : CHILD_HOLDS.hipRight,
    };
    return [
      { ...modifyPlay(Group.bearing(carried, "bearer"), { posture: {
        angles: { spine: [0, side === "left" ? -leanDegrees : leanDegrees, 0] },
        start: "start", end: "end",
      } }), name: "hipCarry" },
      { ...Group.borne(carried), name: "hipCarry" },
    ];
  }

  /** Authored seconds between burping pats, about 1.4 a second. */
  export const BURP_PAT_SECONDS = 0.7;

  /**
   * Bring an infant held by its seat upright against the shoulder, its mouth
   * over the shoulder's edge, and pat its back with the free hand.
   */
  export function burpInfant(props: Omit<Timing, "hold"> & {
    /** An infant with `seat`, `mouth` and `back` sites, held by its seat. */
    infant: string;
    /** The shoulder it lies on and the hand that holds its seat. */
    shoulder: AutoMovieHumanSide;
    pats: IPats;
  }): IAutoMovieMotionHumanPlay {
    const { infant, shoulder, pats } = props;
    const back = place("back", infant);
    const upright: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: { type: "place", name: "shoulder", side: shoulder },
      yaw: 180,
    };
    const against = {
      site: "mouth",
      target: place(sided("shoulder", shoulder)),
    };
    return contactSequence("burpInfant", clock(props, [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "patting", length: patting(pats), fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ]), [
      AutoMovieMotionHumanCustody.move({
        prop: infant, lead: shoulder, frame: { type: "root" },
        path: [
          { time: "patting", pose: upright, against }, { time: "end", pose: upright, against },
        ],
      }),
      ...strokes({
        side: other(shoulder), surface: "palm", target: back, count: pats.count,
        to: { target: back, offset: lifted(pats.liftMetres) },
        start: "patting", end: "relax", stay: "relax",
      }),
    ], "patting");
  }

  /** Cradle the infant in the crook of one arm and rock it through the hold. */
  export function rockToSleep(props: Timing & {
    infant: string;
    crook: AutoMovieHumanSide;
    sway: IAutoMovieMotionHumanCustody.ISway;
  }): IAutoMovieMotionHumanPlay {
    return contactPlay(
      "rockToSleep",
      props,
      [
        AutoMovieMotionHumanCustody.cradle({
          prop: props.infant,
          crook: props.crook,
          time: "held",
          sway: props.sway,
        }),
      ],
      "held",
      "relax",
    );
  }

  /** One way through people, by what the arms and the trunk do. */
  export type ICrowdWay =
    /**
     * Side on through a gap: the leading palm goes ahead at chest height, the other
     * lies on the own waist, and the head dips in apology. The route's `facing`
     * holds the body side on and its `elbows` keeps the elbows in.
     */
    | {
        mode: "squeezeThrough"; lead: AutoMovieHumanSide;
        nods: { count: number; degrees: number };
      }
    /**
     * Step aside and let someone by: the shoulder nearer to them turns away. The
     * route is the side step, the body facing as it entered.
     */
    | { mode: "yieldAside"; from: AutoMovieHumanSide; turnDegrees: number; nodDegrees: number }
    /** Push on behind the leading forearm, the trunk leaning into it. */
    | { mode: "pushThrough"; lead: AutoMovieHumanSide; leanDegrees: number };

  /** Walk a crowd route in one of the three ways. */
  export function crowdNavigate(props: Timing & {
    route: IAutoMovieMotionHumanBase.IRoute;
    way: ICrowdWay;
  }): IAutoMovieMotionHumanPlay {
    const { route, way } = props;
    const parts: Operand[] = [
      AutoMovieMotionHumanBase.travel({
        ...route,
        start: "walk",
        end: "release",
      }),
    ];
    if (way.mode === "yieldAside")
      parts.push(
        AutoMovieMotionHumanTrunk.turn({
          by: { type: "yaw", degrees: way.from === "left" ? way.turnDegrees : -way.turnDegrees },
          share: "spine", start: "walk", end: "end",
        }),
        nod(way.nodDegrees, "walk", "release"),
      );
    else {
      const shoulder = {
        type: "place",
        name: "shoulder",
        side: way.lead,
      } as const;
      // The way lies at the leading side of somebody who goes side on.
      const ahead = way.lead === "left" ? 1 : -1;
      parts.push(
        way.mode === "squeezeThrough"
          ? handGoal({
              side: way.lead,
              surface: "palm",
              shape: "flat",
              align: "frame",
              target: {
                type: "proportional",
                of: shoulder,
                axes: "heading",
                x: { shares: { forearm: ahead } },
                facing: { y: { x: ahead, y: 0, z: 0 }, z: { x: 0, y: 1, z: 0 } },
              },
              start: "walk",
              end: "release",
            })
          : handGoal({
              side: way.lead,
              surface: "palm",
              align: "contact",
              touch: true,
              target: place(sided("shoulder", other(way.lead))),
              start: "walk",
              end: "release",
            }),
      );
      if (way.mode === "squeezeThrough")
        parts.push(
          handGoal({
            side: other(way.lead), surface: "palm", align: "contact", touch: true,
            target: place("abdomen"), start: "walk", end: "release",
          }),
          AutoMovieMotionHumanPose.add({
            angles: { head: [way.nods.degrees, 0, 0] }, repeat: { count: way.nods.count },
            start: "walk", end: "release",
          }),
        );
      else
        parts.push(AutoMovieMotionHumanTrunk.lean({
          toward: { type: "heading", azimuth: 0 }, angle: way.leanDegrees, share: "ankles",
          start: "walk", end: "release",
        }));
    }
    return contactPlay("crowdNavigate", props, parts, "walk", "release");
  }

  /** Face worn when turning to a speaker. */
  export const ATTITUDES = {
    attentive: {
      browInnerUp: 0.2,
      browOuterUpLeft: 0.15,
      browOuterUpRight: 0.15,
    },
    surprised: {
      eyeWideLeft: 0.6,
      eyeWideRight: 0.6,
      browInnerUp: 0.6,
      jawOpen: 0.2,
    },
    annoyed: {
      browDownLeft: 0.5,
      browDownRight: 0.5,
      mouthPressLeft: 0.3,
      mouthPressRight: 0.3,
    },
    warm: { mouthSmileLeft: 0.4, mouthSmileRight: 0.4 },
  } as const;

  /**
   * Turn to a speaker: a blink, the eyes, the head after them, then the trunk.
   * The feet pivot too when the speaker is behind the reach of the spine.
   *
   * @todo The compiler refuses `feet` of a trunk turn, soles that turn on the floor with
   *   the hips. `body: "pivot"` then plays as it stands.
   */
  export function turnToSpeaker(props: Omit<Timing, "approach"> & {
    speaker: IAutoMovieMotionFrameTarget;
    /** The face put on, such as one of `ATTITUDES`. */
    attitude: Parameters<typeof faceShown>[1];
    body: "spine" | "pivot";
    /** Seconds the eyes and the head lead the trunk. */
    leadSeconds: number;
    /** Of these, the seconds the lids take to shut; they are open again when the trunk starts. */
    shutSeconds: number;
    /** Seconds the trunk takes to come round. */
    turnSeconds: number;
  }): IAutoMovieMotionHumanPlay {
    const by = { type: "target" as const, target: props.speaker };
    const lead = {
      type: "split",
      of: props.leadSeconds,
      lead: props.shutSeconds,
      exact: true,
    } as const;
    return contactSequence("turnToSpeaker", clock(props, [
      { name: "glance", length: { ...lead, take: "lead" }, fixed: true },
      { name: "shut", length: { ...lead, take: "rest" }, fixed: true },
      { name: "turn", length: props.turnSeconds, fixed: true },
      { name: "held", length: props.hold, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ]), [
      // Read as a sudden signal, the gaze moves the eyes ahead of the head.
      AutoMovieMotionHumanLook.at({
        target: props.speaker, recruit: "head", cue: "signal", start: "start", end: "end",
      }),
      AutoMovieMotionHumanTrunk.turn({
        by, share: props.body === "pivot" ? "hips" : "spine",
        ...(props.body === "pivot" ? { feet: "pivot" } : {}), start: "turn", end: "end",
      }),
      faceShown("turningBlink", { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, {
        onset: "glance", hold: "shut", offset: "shut", end: "turn",
      }),
      faceShown("turnedFace", props.attitude, {
        onset: "glance", hold: "turn", offset: "relax", end: "end",
      }),
    ], "turn");
  }

  /** The face of each recognition. */
  export const DOUBLE_TAKE_FACES = {
    surprise: {
      eyeWideLeft: 0.7,
      eyeWideRight: 0.7,
      browInnerUp: 0.6,
      jawOpen: 0.3,
    },
    confusion: {
      browDownLeft: 0.4,
      browOuterUpRight: 0.5,
      mouthPressLeft: 0.25,
    },
    fear: {
      eyeWideLeft: 0.9,
      eyeWideRight: 0.9,
      browInnerUp: 0.8,
      jawOpen: 0.25,
    },
    delight: {
      mouthSmileLeft: 0.7,
      mouthSmileRight: 0.7,
      browInnerUp: 0.3,
      jawOpen: 0.2,
    },
  } as const;

  /** Authored seconds of a double take, all but how long it stares. */
  export const DOUBLE_TAKE_SECONDS = {
    glanceSeconds: 0.5,
    awaySeconds: 0.5,
    shutSeconds: 0.16,
    openSeconds: 0.16,
    snapSeconds: 0.18,
    settleSeconds: 0.18,
    releaseSeconds: 0.5,
  } as const;

  /**
   * Pass over something, look away, blink as it registers, then snap back a
   * little too far and stare.
   */
  export function doubleTake(props: IAutoMovieMotionHumanTemplateParams & {
    target: IAutoMovieMotionFrameTarget;
    awayTarget: IAutoMovieMotionFrameTarget;
    /** The recognizing face, such as one of `DOUBLE_TAKE_FACES`. */
    face: Parameters<typeof faceShown>[1];
    /** Seconds the first look passes over it. */
    glanceSeconds: number;
    /** Seconds spent looking away before it registers. */
    awaySeconds: number;
    /** Seconds the registering blink takes to close. */
    shutSeconds: number;
    /** Seconds it takes to open again. */
    openSeconds: number;
    /** Seconds the head takes to snap past the target. */
    snapSeconds: number;
    /** Seconds it takes to come back onto the target. */
    settleSeconds: number;
    /** Seconds of the stare. */
    holdSeconds: number;
    /** Seconds in which the face and the look let go. */
    releaseSeconds: number;
    /** Degrees the head swings past the target, positive to the performer's left. */
    overshootDegrees: number;
    /** Degrees the trunk recoils; none when absent. */
    recoilDegrees?: number;
  }): IAutoMovieMotionHumanPlay {
    const look = (
      target: IAutoMovieMotionFrameTarget,
      start: string,
      end: string,
    ): Operand => AutoMovieMotionHumanLook.at({
      target,
      recruit: "head",
      start,
      end,
    });
    const parts: Operand[] = [
      look(props.target, "start", "away"),
      look(props.awayTarget, "away", "snap"),
      look(props.target, "snap", "end"),
      faceShown(
        "registeringBlink",
        { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
        {
          onset: "beat",
          hold: "shut",
          offset: "shut",
          end: "snap",
        },
      ),
      faceShown("recognition", props.face, {
        onset: "snap",
        hold: "settled",
        offset: "relax",
        end: "end",
      }),
      AutoMovieMotionHumanPose.add({
        angles: { head: [0, 0, props.overshootDegrees] },
        start: "snap",
        end: "settled",
        rise: { start: "snap", end: "held" },
        fall: { start: "held", end: "settled" },
      }),
    ];
    if (props.recoilDegrees !== undefined)
      parts.push(AutoMovieMotionHumanTrunk.lean({
        toward: { type: "heading", azimuth: 180 }, angle: props.recoilDegrees, share: "spine",
        start: "snap", end: "end",
      }));
    return contactSequence(
      "doubleTake",
      clock(props, [
        { name: "glance", length: props.glanceSeconds, fixed: true },
        { name: "away", length: props.awaySeconds, fixed: true },
        { name: "beat", length: props.shutSeconds, fixed: true },
        { name: "shut", length: props.openSeconds, fixed: true },
        { name: "snap", length: props.snapSeconds, fixed: true },
        { name: "held", length: props.settleSeconds, fixed: true },
        { name: "settled", length: props.holdSeconds, fixed: true },
        { name: "relax", length: props.releaseSeconds, fixed: true },
      ]),
      parts,
      "snap",
    );
  }

  /** Metres past the edge each peek shows. */
  export const PEEK_EXPOSURES = {
    minimal: 0.04,
    halfHead: 0.09,
    fullHead: 0.18,
  } as const;

  /** Authored seconds a peek is held and ducked back from, and a listener stays. */
  export const COVERT_SECONDS = {
    peek: 1.8,
    duckBack: 0.3,
    eavesdrop: 2.5,
  } as const;

  /**
   * Steady a hand on an edge, lean the head past it and watch. The edge frame's
   * +X points past the edge; the head ducks back in `withdraw` seconds.
   */
  export function peek(props: Timing & {
    edge: IAutoMovieMotionFrameTarget;
    /** The hand on the cover and where it rests. */
    hand: { side: AutoMovieHumanSide; on: IAutoMovieMotionFrameTarget };
    target: IAutoMovieMotionFrameTarget;
    /** The cheek that shows. */
    side: AutoMovieHumanSide;
    exposureMetres: number;
  }): IAutoMovieMotionHumanPlay {
    return contactPlay(
      "peek",
      props,
      [
        AutoMovieMotionHumanTrunk.head({
          goal: {
            effector: {
              type: "head",
              point: props.side === "left" ? "cheekLeft" : "cheekRight",
            },
            target: props.edge,
            align: "frame",
            offset: {
              position: { x: props.exposureMetres, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          start: "start",
          time: "ready",
          holdEnd: "relax",
          end: "end",
          lean: true,
        }),
        handGoal({
          side: props.hand.side,
          surface: "palm",
          align: "contact",
          touch: true,
          target: props.hand.on,
          start: "ready",
          end: "relax",
        }),
        AutoMovieMotionHumanLook.at({
          target: props.target,
          recruit: "eyes",
          start: "ready",
          end: "relax",
        }),
      ],
      "ready",
      "relax",
    );
  }

  /** Lean the ear on a surface, steadied by a palm beside it, and listen. */
  export function eavesdrop(props: Timing & {
    /** The place under the ear and the one under the palm. */
    surface: IAutoMovieMotionFrameTarget;
    palm: { side: AutoMovieHumanSide; on: IAutoMovieMotionFrameTarget };
    /** The listening ear. */
    ear: AutoMovieHumanSide;
  }): IAutoMovieMotionHumanPlay {
    return contactPlay(
      "eavesdrop",
      props,
      [
        AutoMovieMotionHumanTrunk.head({
          goal: {
            effector: {
              type: "head",
              point: props.ear === "left" ? "earLeft" : "earRight",
            },
            target: props.surface,
            align: "contact",
          },
          start: "start",
          time: "ready",
          holdEnd: "relax",
          end: "end",
          lean: true,
        }),
        handGoal({
          side: props.palm.side,
          surface: "palm",
          align: "contact",
          touch: true,
          target: props.palm.on,
          start: "ready",
          end: "relax",
        }),
      ],
      "ready",
      "relax",
    );
  }

  /** Cast two independent blocking choices against the same stage cue. */
  export function grappling(props: IDuet & {
    blocking: Record<"initiator" | "responder", Pick<Grappling.ICue, "blocking" | "contact">>;
  }): Pair {
    const participants = [
      { ...props.first, role: "initiator" },
      { ...props.second, role: "responder" },
    ];
    return [
      Grappling.grapple({
        ...props,
        ...props.blocking.initiator,
        participants,
        role: "initiator",
      }),
      Grappling.grapple({
        ...props,
        ...props.blocking.responder,
        participants,
        role: "responder",
      }),
    ];
  }
}

/** A rise of the hand along the target's +Y, metres. */
function lifted(metres: number): IAutoMovieRigidTransform {
  return {
    position: { x: 0, y: metres, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

function finger(
  digit: "thumb" | "index" | "middle" | "ring" | "little",
  near: number, middle: number, far: number, spread?: number,
) {
  return {
    type: "pose" as const,
    digit,
    flexion: [near, middle, far] as const,
    ...(spread === undefined ? {} : { spread }),
  };
}

/** Append operations to the one input group of a contact play. */
function adding(
  play: IAutoMovieMotionHumanPlay,
  operations: readonly Operand[],
): IAutoMovieMotionHumanPlay {
  const binding = play.binding!;
  const groups = binding.groups!;
  return {
    ...play,
    binding: {
      ...binding,
      groups: { ...groups, contact: [...groups.contact!, ...operations] },
    },
  };
}

/** One dip of the head. */
function nod(degrees: number, start: string, end: string): Operand {
  return AutoMovieMotionHumanPose.add({
    angles: { head: [degrees, 0, 0] },
    repeat: { count: 1 },
    start,
    end,
  });
}

function leaning(
  target: IAutoMovieMotionFrameTarget, angle: number, start: string, end: string,
): Operand {
  return AutoMovieMotionHumanTrunk.lean({
    toward: { type: "target", target },
    angle,
    start,
    end,
  });
}

function rubbing(
  side: AutoMovieHumanSide, frame: IAutoMovieMotionFrameTarget,
  path: IAutoMovieMotionHumanTrace.IPath, start: string, end: string,
): Operand {
  return AutoMovieMotionHumanTrace.along({
    effector: { type: "hand", side, surface: "palm" },
    path,
    frame,
    touch: [start, end],
    start: "start",
    end,
  });
}

/** A phase as long as its pats. */
function patting(
  { count, cycleSeconds }: { count: number; cycleSeconds: number },
) {
  return {
    type: "paced",
    amount: count,
    pace: { amount: 1, seconds: cycleSeconds },
  } as const;
}

/** A palm that taps a place `count` times from `start` to `end` and stays on it until `stay`. */
function strokes(props: {
  side: AutoMovieHumanSide;
  surface: "palm";
  target: IAutoMovieMotionFrameTarget;
  to: { target: IAutoMovieMotionFrameTarget; offset?: IAutoMovieRigidTransform };
  count: number;
  start: string;
  end: string;
  stay: string;
  delay?: number;
}): Operand[] {
  const { side, surface, target, to, start, delay } = props;
  const effector = { type: "hand" as const, side, surface };
  return [
    handGoal({
      side,
      surface,
      target,
      align: "contact",
      touch: true,
      start,
      end: props.stay,
      ...(delay === undefined ? {} : { delay }),
    }),
    AutoMovieMotionHumanRepeat.of({
      effector,
      count: props.count,
      start,
      end: props.end,
      stroke: {
        type: "between",
        from: { effector, target },
        to: { effector, ...to },
      },
    }),
  ];
}

/** Lay the cheek of one side on a place, with the knees and heels where the spine falls short. */
function headRest(
  side: AutoMovieHumanSide, target: IAutoMovieMotionFrameTarget, recourse?: readonly ("rise" | "lower")[],
): Operand {
  return AutoMovieMotionHumanTrunk.head({
    goal: {
      effector: {
        type: "head",
        point: side === "left" ? "cheekLeft" : "cheekRight",
      },
      target,
      track: "live",
      align: "contact",
    },
    start: "start",
    time: "ready",
    holdEnd: "relax",
    end: "end",
    ...(recourse === undefined ? {} : { recourse }),
  });
}

/** The bent arm of a host: the palm on the own waist brings the forearm across it. */
function bentArm(
  side: AutoMovieHumanSide,
  start: string,
  end: string,
): Operand {
  return handGoal({
    side,
    surface: "palm",
    align: "contact",
    touch: true,
    target: place("abdomen"),
    start,
    end,
  });
}

/** The fingers of a hand that is joined to another one from `from` to `to`, with the phases of their pulse. */
function joinedFingers({ role, hands, fingers, from, to }: {
  /** Whose fingers they are. */
  role: "first" | "second";
  /** The two joined hands. */
  hands: Record<"first" | "second", IAutoMovieMotionHumanHand.IJoinedHand>;
  fingers: AutoMovieMotionHumanSocial.IHoldFingers | AutoMovieMotionHumanSocial.IPulsedFingers;
  from: string;
  to: string;
}): { phases: Phase[]; held: Operand } {
  const { side } = hands[role];
  if (fingers.type === "wrapped" || fingers.type === "interlaced") {
    const { performer: partner, side: partnerSide } = hands[role === "first"
      ? "second"
      : "first"];
    return { phases: [], held: Meeting.clasp({
      partner, partnerSide, side, start: from, end: to,
      ...(fingers.type === "interlaced"
        ? { fingers: { type: "interlaced", first: hands[fingers.outermost] } } : {}),
    }) };
  }
  if (fingers.type === "loose")
    return { phases: [], held: AutoMovieMotionHumanHand.shape({ side, shape: "relaxed", start: "start", end: "end" }) };
  const pulse = pulsing(
    side,
    fingers.digits,
    fingers.type === "pulsed" ? fingers.accent : undefined,
    from,
    to,
  );
  return { phases: pulse.phases, held: pulse.fingers };
}

/** Joined fingers held from `from` to `to`, pressing and easing in phases of their own. */
function pulsing(
  side: AutoMovieHumanSide, held: Digits,
  accent: { digits: Digits; count: number; seconds: number } | undefined, from: string, to: string,
): { phases: Phase[]; fingers: Operand } {
  const phases: Phase[] = [];
  const keys: IAutoMovieMotionHumanHand.ISequenceKey<string>[] = [
    { time: from, digits: held },
  ];
  if (accent !== undefined)
    for (let i = 1; i <= accent.count; ++i) {
      phases.push(
        { name: `press${i}`, length: accent.seconds, fixed: true },
        { name: `eased${i}`, length: accent.seconds, fixed: true },
      );
      keys.push(
        { time: `press${i}`, digits: held },
        { time: `eased${i}`, digits: accent.digits },
      );
    }
  keys.push({ time: to, digits: held });
  return {
    phases,
    fingers: AutoMovieMotionHumanHand.sequence({
      side,
      start: "start",
      back: "end",
      keys,
    }),
  };
}
