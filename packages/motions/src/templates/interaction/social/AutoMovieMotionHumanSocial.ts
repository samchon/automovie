import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSocial,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanTrace,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { faceShown } from "../../../internal/social-act/faceShown";
import { handGoal } from "../../../internal/social-act/handGoal";
import { AutoMovieMotionHumanJumping as Jumping } from "../../locomotion/walking/AutoMovieMotionHumanJumping";
import { AutoMovieMotionHumanGroup as Group } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import { AutoMovieMotionHumanMeeting as Meeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrappling as Grappling } from "../grappling/AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanTouch as Touch } from "../touch/AutoMovieMotionHumanTouch";
import { contactPlay } from "../../../internal/play/contactPlay";

type Operand = contactPlay.Operand;
type Play = contactPlay.Play;
type Role = contactPlay.Role;
type Timing = contactPlay.Timing;
const { sequence: contactSequence } = contactPlay;

type Actor = Omit<Role, "role">;
type Pair = readonly [Play, Play];
type Five = Omit<Touch.IFive, "kind" | "role">;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** A rise of the hand along the target's +Y, metres. */
function lifted(metres: number): IAutoMovieRigidTransform {
  return { position: { x: 0, y: metres, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/** Role plays are returned in cast order for placement on the participants' chains. */
export namespace AutoMovieMotionHumanSocial {
  export interface IPartner extends Timing {
    partner: string;
  }

  /**
   * Keep the authored speaking gap in the listener's ear frame. `shield` lays
   * that hand flat against its own cheek, beside the mouth.
   */
  export function whisper(
    props: IPartner & { offset: IAutoMovieRigidTransform; shield?: AutoMovieHumanSide },
  ): Play {
    const play: Play = { ...Touch.kiss({
      ...props, target: { type: "site", entity: props.partner, site: "earLeft" },
    }), name: "whisper" };
    const { shield } = props;
    if (shield === undefined) return play;
    return adding(play, [handGoal({
      side: shield, surface: "palm", shape: "flat", align: "contact",
      target: { type: "site", site: shield === "left" ? "cheekLeft" : "cheekRight" },
      start: "ready", end: "relax",
    })]);
  }

  /** The listener inclines the trunk toward the whisperer's face. */
  export function whisperListen(
    props: Timing & { toward: IAutoMovieMotionFrameTarget; angle: number },
  ): Play {
    return contactPlay("whisperListen", props, [{
      type: "trunkLean", props: {
        toward: { type: "target", target: props.toward }, angle: props.angle,
        start: "start", end: "end",
      },
    }], "ready", "relax");
  }

  /** How a kiss is framed by the hands and the face. */
  export interface IKissStyle {
    /** Channel weight of the puckered mouth, 0 to 1. */
    pucker: number;
    /** Seconds the eyes are already closing before the mouth arrives. */
    blinkLeadSeconds: number;
    /** Where both palms rest on the partner; no hands when absent. */
    framing?: keyof typeof KISS_FRAMINGS;
    /** Head turn toward the performer's left, degrees. */
    turnDegrees?: number;
    /** A second kiss on the other cheek, after this many crossing seconds. */
    crossSeconds?: number;
  }

  /** The partner's sites each hand takes, seen face to face. */
  export const KISS_FRAMINGS = {
    shoulders: { left: "shoulderRight", right: "shoulderLeft" },
    cheeks: { left: "cheekRight", right: "cheekLeft" },
    waist: { left: "lowerBack", right: "lowerBack" },
  } as const;

  /** Authored choices for the three kiss styles. */
  export const KISSES = {
    peck: { pucker: 0.45, blinkLeadSeconds: 0.15 },
    tender: { pucker: 0.6, blinkLeadSeconds: 0.15, framing: "cheeks", turnDegrees: 20 },
    greetingDouble: {
      pucker: 0.45, blinkLeadSeconds: 0.15, framing: "shoulders", crossSeconds: 0.5,
    },
  } as const satisfies Record<string, IKissStyle>;

  /** A kiss on the partner: the seconds before `ready` include the blink lead. */
  export type IKiss = IPartner & { style?: IKissStyle };

  /** Follow the left cheek until release. */
  export function cheekKiss(props: IKiss): Play {
    return kissing("cheekKiss", props, "cheekLeft", "cheekRight");
  }

  /** Follow the forehead until release. */
  export function foreheadKiss(props: IKiss): Play {
    return kissing("foreheadKiss", props, "forehead");
  }

  /** Follow the offered hand until release. */
  export function handKiss(props: IKiss & { hand: AutoMovieHumanSide }): Play {
    return kissing("handKiss", props, props.hand === "left" ? "palmLeft" : "palmRight");
  }

  /** Follow the partner's mouth until release. */
  export function lipKiss(props: IKiss): Play {
    return kissing("lipKiss", props, "mouth");
  }

  function kissing(name: string, props: IKiss, site: string, other?: string): Play {
    const { partner, style } = props;
    if (style === undefined) return { ...Touch.kiss({
      ...props, target: { type: "site", entity: partner, site },
    }), name };
    const turn = style.turnDegrees === undefined ? {} : { turn: style.turnDegrees };
    function mouth(at: string, start: string, time: string, holdEnd: string, end: string): Operand {
      return { type: "trunkHead", props: {
        goal: {
          effector: { type: "head", point: "mouth" },
          target: { type: "site", entity: partner, site: at },
          track: "live", align: "contact",
        },
        start, time, holdEnd, end, lean: true, ...turn,
      } };
    }
    const second = style.crossSeconds === undefined || other === undefined ? undefined : other;
    const parts: Operand[] = [
      faceShown("kissingFace", {
        mouthPucker: style.pucker, eyeBlinkLeft: 1, eyeBlinkRight: 1,
      }, { onset: "closing", hold: "ready", offset: "relax", end: "end" }),
      mouth(site, "start", "ready", second === undefined ? "relax" : "leave",
        second === undefined ? "end" : "across"),
    ];
    if (second !== undefined) parts.push(mouth(second, "across", "again", "relax", "end"));
    if (style.framing !== undefined) {
      const framing = KISS_FRAMINGS[style.framing];
      for (const side of SIDES)
        parts.push(handGoal({
          side, surface: "palm", align: "contact", touch: true,
          target: { type: "site", entity: partner, site: framing[side] },
          start: "ready", end: "relax",
        }));
    }
    return contactSequence(name, { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "closing", length: style.blinkLeadSeconds, fixed: true },
      { name: "ready", length: props.hold, fixed: true },
      ...(second === undefined ? [] : [
        { name: "leave", length: style.crossSeconds!, fixed: true },
        { name: "across", length: props.approach, fixed: true },
        { name: "again", length: props.hold, fixed: true },
      ]),
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, parts, "ready");
  }

  /** Append operations to the one input group of a contact play. */
  function adding(play: Play, operations: readonly Operand[]): Play {
    const binding = play.binding!;
    const groups = binding.groups!;
    return {
      ...play,
      binding: { ...binding, groups: { ...groups, contact: [...groups.contact!, ...operations] } },
    };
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
    /** Finger curl of the encouraging squeeze, degrees; no squeeze when absent. */
    squeezeCurl?: number;
    /** Degrees the head pitches forward in the warm nod; no nod when absent. */
    nodDegrees?: number;
  };

  /** Two palm strokes to the shoulder and back to clear of it. */
  export function shoulderPat(props: IPat): Play {
    const { side, target, liftMetres, squeezeCurl, nodDegrees } = props;
    const effector = { type: "hand" as const, side, surface: "palm" as const };
    const play: Play = liftMetres === undefined
      ? stroke("shoulderPat", props, props.away!, 2, "palm")
      : { ...Touch.touch({ ...props, hands: [{
          side, target, surface: "palm",
          ...(props.delay === undefined ? {} : { delay: props.delay }),
          repeat: {
            count: 2, cycleSeconds: props.hold / 2,
            stroke: {
              type: "between", from: { effector, target },
              to: { effector, target, offset: lifted(liftMetres) },
            },
          },
        }] }), name: "shoulderPat" };
    const extra: Operand[] = [];
    if (squeezeCurl !== undefined)
      extra.push({ type: "handShape", props: {
        side, shape: "relaxed", curl: squeezeCurl, start: "ready", end: "strokeEnd",
      } });
    if (nodDegrees !== undefined)
      extra.push({ type: "add", props: {
        angles: { head: [nodDegrees, 0, 0] }, start: "ready", end: "strokeEnd",
      } });
    return extra.length === 0 ? play : adding(play, extra);
  }

  /** Authored back-rub paths in the plane of the back site, metres. */
  export const BACK_RUBS = {
    circular: { type: "circle", radius: 0.065, turns: 3 },
    vertical: {
      type: "polyline",
      points: [
        { x: 0, y: 0, z: -0.065 }, { x: 0, y: 0, z: 0.065 }, { x: 0, y: 0, z: -0.065 },
        { x: 0, y: 0, z: 0.065 }, { x: 0, y: 0, z: -0.065 }, { x: 0, y: 0, z: 0.065 },
        { x: 0, y: 0, z: -0.065 },
      ],
    },
  } as const satisfies Record<string, IAutoMovieMotionHumanTrace.IPath>;

  /** A soothing rub on the partner's back while leaning in with softened brows. */
  export function backRub(props: Timing & {
    side: AutoMovieHumanSide;
    /** The back site, its +Y out of the back. */
    target: IAutoMovieMotionFrameTarget;
    path: IAutoMovieMotionHumanTrace.IPath;
    /** The partner's face frame the eyes rest on. */
    face: IAutoMovieMotionFrameTarget;
    leanDegrees: number;
  }): Play {
    return contactSequence("backRub", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "rub", length: props.hold, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, [
      { type: "traceAlong", props: {
        effector: { type: "hand", side: props.side, surface: "palm" },
        path: props.path, frame: props.target,
        touch: ["rub", "relax"], start: "start", end: "relax",
      } },
      { type: "trunkLean", props: {
        toward: { type: "target", target: props.target }, angle: props.leanDegrees,
        start: "start", end: "end",
      } },
      { type: "lookAt", props: {
        target: props.face, recruit: "eyes", start: "start", end: "end",
      } },
      faceShown("softenedBrows", { browInnerUp: 0.25, mouthSmileLeft: 0.1, mouthSmileRight: 0.1 }, {
        onset: "start", hold: "rub", offset: "relax", end: "end",
      }),
    ], "rub");
  }

  /**
   * Take the partner's hand and squeeze it `squeezes` times, each a closing and
   * an easing of the fingers, with a warm look and a nod.
   */
  export function handSqueeze(props: Timing & {
    side: AutoMovieHumanSide;
    partner: string;
    /** The partner's hand site, such as `palmLeft`. */
    hand: string;
    squeezes: number;
    squeezeSeconds: number;
    curlDegrees: number;
    face: IAutoMovieMotionFrameTarget;
    nodDegrees: number;
  }): Play {
    const { side, partner, squeezes, squeezeSeconds } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "taken", length: props.hold, fixed: true },
    ];
    const parts: Operand[] = [];
    for (let i = 1; i <= squeezes; ++i) {
      phases.push(
        { name: `squeeze${i}`, length: squeezeSeconds, fixed: true },
        { name: `eased${i}`, length: squeezeSeconds, fixed: true },
      );
      parts.push({ type: "handShape", props: {
        side, shape: "relaxed", curl: props.curlDegrees,
        start: `squeeze${i}`, end: `eased${i}`,
      } });
    }
    phases.push({ name: "relax", length: props.withdraw, fixed: true });
    return contactSequence("handSqueeze", { phases }, [
      handGoal({
        side, surface: "palm", align: "contact", touch: true,
        target: { type: "site", entity: partner, site: props.hand },
        start: "taken", end: "relax",
      }),
      Meeting.clasp({ partner, side, start: "taken", end: "relax" }),
      ...parts,
      { type: "lookAt", props: {
        target: props.face, recruit: "eyes", start: "start", end: "end",
      } },
      { type: "add", props: {
        angles: { head: [props.nodDegrees, 0, 0] }, start: "taken", end: "relax",
      } },
    ], "taken");
  }

  /** One fingertip sweep from the selected site. */
  export function flickOff(props: IPress & { to: IAutoMovieMotionFrameTarget }): Play {
    return stroke("flickOff", props, props.to, 1, "indexPad");
  }

  function stroke(
    name: string, props: IPress, to: IAutoMovieMotionFrameTarget, count: number, surface: "palm" | "indexPad",
  ): Play {
    const { side, target, delay } = props;
    const effector = { type: "hand" as const, side, surface };
    return { ...Touch.touch({ ...props, hands: [{
      side, target, surface,
      ...(delay === undefined ? {} : { delay }),
      repeat: {
        count, cycleSeconds: props.hold / count,
        stroke: { type: "between", from: { effector, target }, to: { effector, target: to } },
      },
    }] }), name };
  }

  /** Rest the palm on the moving target. */
  export function comfort(props: IPress): Play {
    return { ...Touch.touch({ ...props, hands: [{
      side: props.side, target: props.target, surface: "palm",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }] }), name: "comfort" };
  }

  /** Sustain a flat palm for the authored press interval. */
  export function firmPress(props: IPress): Play {
    return { ...Touch.touch({ ...props, hands: [{
      side: props.side, target: props.target, surface: "palm", shape: "flat",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }] }), name: "firmPress" };
  }

  /** One participant in a closed-fist greeting. */
  export function fistBump(props: Five & Pick<Touch.IFive, "role">): Play {
    return Touch.highFive({ ...props, kind: "fistBump" });
  }

  /** One participant in the low palm meeting. */
  export function lowFive(props: Five & Pick<Touch.IFive, "role">): Play {
    return Touch.highFive({ ...props, kind: "lowFive" });
  }

  /** The seal of a pinky promise: the bounces and the thumbs pressed together. */
  export interface IPinkySeal {
    bounces: number;
    /** Metres each bounce travels. */
    amplitudeMetres: number;
    /** Seconds the thumbs rest on one another. */
    stampSeconds: number;
  }

  /** Authored choice of the promise's hold and seal. */
  export const PINKY_PROMISE = {
    hold: 1.2,
    seal: { bounces: 2, amplitudeMetres: 0.04, stampSeconds: 0.35 },
  } as const;

  /**
   * Meet closed fists without requiring a finger hook. With `seal`, the little
   * finger pads meet, bounce together and the thumb pads stamp the promise.
   */
  export function pinkyPromise(
    props: Five & Pick<Touch.IFive, "role"> & { seal?: IPinkySeal },
  ): Play {
    const { seal, role } = props;
    if (seal === undefined) {
      const play = fistBump(props);
      return contactPlay("pinkyPromise", props, play.binding!.groups!.contact!, "meet", "rebound",
        { role, participants: props.participants });
    }
    const meeting = Meeting.share({
      kind: "handshake", width: props.width, dwell: props.hold,
      placement: { height: "chest", facing: "medial" },
      roles: props.participants.map((row) => ({
        name: row.role, subject: row.performer, side: "right",
      })),
    });
    const frame = meeting.frames[role]!;
    return contactSequence("pinkyPromise", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "meet", length: props.hold, fixed: true },
      { name: "stamp", length: seal.stampSeconds, fixed: true },
      { name: "rebound", length: props.withdraw, fixed: true },
    ] }, [
      { type: "reachArm", props: {
        side: "right", back: "end", stages: [
          {
            type: "goal", start: "meet", end: "stamp", touch: true,
            goal: {
              effector: { type: "hand", side: "right", surface: "littlePad" },
              target: frame, align: "frame",
            },
          },
          {
            type: "goal", start: "stamp", end: "rebound", touch: true,
            goal: {
              effector: { type: "hand", side: "right", surface: "thumbPad" },
              target: frame, align: "frame",
            },
          },
        ],
      } },
      { type: "of", props: {
        stroke: { type: "meeting", meeting, amplitude: seal.amplitudeMetres },
        effector: { type: "hand", side: "right", surface: "littlePad" },
        count: seal.bounces, cycleSeconds: props.hold / seal.bounces,
        start: "meet", end: "stamp",
      } },
    ], "meet", { role, participants: props.participants });
  }

  /** Both hands use the same negotiated meeting. */
  export function bump(props: Five): Pair {
    return [fistBump({ ...props, role: "initiator" }), fistBump({ ...props, role: "responder" })];
  }

  /** Meet held rims, or mime the toast with closed hands. */
  export function toast(props: Five): Pair {
    return [
      Touch.highFive({ ...props, kind: "toast", role: "initiator" }),
      Touch.highFive({ ...props, kind: "toast", role: "responder" }),
    ];
  }

  /** The two pairs have independent meeting geometry on one four-role clock. */
  export function toastOfFour(props: Timing & {
    first: Omit<Five, keyof Timing>; second: Omit<Five, keyof Timing>;
  }): readonly Play[] {
    const first = toast({ ...props, ...props.first });
    const second = toast({ ...props, ...props.second });
    const rows = [...props.first.participants, ...props.second.participants];
    const names = ["host", "guest", "third", "fourth"] as const;
    const participants = rows.map(({ performer, action }, index) => ({ performer, action, role: names[index]! }));
    return [...first, ...second].map((play, index) =>
      contactPlay("toastOfFour", props, play.binding!.groups!.contact!, "meet", "rebound",
        { role: names[index]!, participants }));
  }

  export interface IDuet extends Timing {
    first: Actor;
    second: Actor;
    /** Authored live approach reaction delay in seconds when tracking a moving partner. */
    delay?: number;
  }

  /** How an embrace is carried, beyond the palms on the back. */
  export interface IHugStyle {
    /** Which arms wrap; both when absent. */
    arms?: "both" | "right";
    /** Pats of the right palm on the back during the hold; none when absent. */
    pats?: { count: number; cycleSeconds: number; liftMetres: number };
    /** The side the head rests beside the partner's; upright when absent. */
    headSide?: AutoMovieHumanSide;
  }

  /** Authored choices of the five embraces, to spread into the props of {@link hug}. */
  export const HUGS = {
    warm: { hold: 2.2, arms: "both" },
    tight: { hold: 2.2, arms: "both", headSide: "left" },
    oneArm: { hold: 2.2, arms: "right" },
    reluctant: {
      hold: 2.2, arms: "both", pats: { count: 2, cycleSeconds: 0.45, liftMetres: 0.04 },
    },
    comforting: {
      hold: 2.2, arms: "both", headSide: "left",
      pats: { count: 2, cycleSeconds: 0.8, liftMetres: 0.05 },
    },
  } as const satisfies Record<string, IHugStyle & { hold: number }>;

  export type IHug = IDuet & IHugStyle & {
    /** Each performer's authored step into reach over the approach. */
    steps?: Record<"first" | "second", IAutoMovieMotionHumanBase.IRoute>;
  };

  /** Both partners reach across the upper and lower back. */
  export function hug(props: IHug): Pair {
    return embrace(props, "hug");
  }

  /** Each right palm rests on the opposite left shoulder. */
  export function shoulderClasp(props: IDuet): Pair {
    return embrace(props, "shoulderClasp");
  }

  function embrace(props: IHug, name: "hug" | "shoulderClasp"): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const delay = props.delay === undefined ? {} : { delay: props.delay };
    const { pats, headSide, steps } = props;
    function rolePlay(role: "first" | "second", entity: string): Play {
      const effector = { type: "hand" as const, side: "right" as const, surface: "palm" as const };
      const back: IAutoMovieMotionFrameTarget = {
        type: "site", entity, site: name === "hug" ? "upperBack" : "shoulderLeft",
      };
      const right: Touch.IHand = {
        side: "right", surface: "palm", ...delay, target: back,
        ...(pats === undefined ? {} : { repeat: {
          count: pats.count, cycleSeconds: pats.cycleSeconds,
          stroke: {
            type: "between", from: { effector, target: back },
            to: { effector, target: back, offset: lifted(pats.liftMetres) },
          },
        } }),
      };
      const left: Touch.IHand = {
        side: "left", surface: "palm", ...delay, target: { type: "site", entity, site: "lowerBack" },
      };
      const both = name === "hug" && props.arms !== "right";
      const reach = Touch.touch({ ...props, hands: both ? [right, left] : [right] });
      const parts: Operand[] = [...reach.binding!.groups!.contact!];
      if (headSide !== undefined) {
        // Each head passes the other on its own side, cheek to shoulder.
        const far = headSide === "left" ? "Right" : "Left";
        parts.push({ type: "trunkHead", props: {
          goal: {
            effector: { type: "head", point: `cheek${far}` },
            target: { type: "site", entity, site: `shoulder${far}` },
            track: "live", align: "contact",
          },
          start: "start", time: "ready", holdEnd: "relax", end: "end",
        } });
      }
      if (steps !== undefined)
        parts.push(AutoMovieMotionHumanBase.travel({ ...steps[role], start: "start", end: "ready" }));
      return contactPlay(name, props, parts, "ready", "relax", { role, participants });
    }
    return [rolePlay("first", props.second.performer), rolePlay("second", props.first.performer)];
  }

  /** Three synchronized fist strokes precede the reveal. */
  export function rockPaperScissors(props: IDuet & {
    strokes: readonly [IAutoMovieMotionHumanRepeat.IStroke, IAutoMovieMotionHumanRepeat.IStroke];
  }): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    function shake(role: string, stroke: IAutoMovieMotionHumanRepeat.IStroke): Play {
      return contactPlay("rockPaperScissors", props, [
        { type: "handShape", props: { side: "right", shape: "fist", start: "start", end: "reveal" } },
        { type: "of", props: {
          stroke, count: 3, cycleSeconds: props.hold / 3, start: "shake", end: "reveal",
          effector: { type: "hand", side: "right", surface: "fist" },
        } },
      ], "shake", "reveal", { role, participants });
    }
    return [shake("first", props.strokes[0]), shake("second", props.strokes[1])];
  }

  /** Seconds from go at which the clasp reaches each authored sway extreme. */
  export interface IReversal {
    second: number;
    toward: "one" | "other";
  }

  export type IBout = IAutoMovieMotionHumanSocial.IArmWrestle & {
    first: Actor;
    second: Actor;
  } & (
    | { sway: 0; reversals: readonly [] }
    | { reversals: readonly [IReversal, ...IReversal[]] }
  );

  /** Both opponents share the table and the directed line between elbows. */
  export function armWrestle(props: IBout): Pair {
    return [armWrestleRole(props, "first"), armWrestleRole(props, "second")];
  }

  /** The arm stays planted from set until the end of the pin. */
  export function armWrestleRole(props: IBout, role: "first" | "second"): Play {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const meeting: IAutoMovieMotionHumanMeeting.IShareArmWrestle = {
      kind: "armWrestle", over: props.table, surface: props.surface,
      elbows: { first: props.pads?.one ?? props.surface, second: props.pads?.other ?? props.surface },
      roles: participants.map((row) => ({ name: row.role, subject: row.performer, side: "right" })),
    };
    const palm = { type: "meeting", meeting, role } as const;
    const first = { ...palm, role: "first", contact: "elbow" } as const;
    const second = { ...palm, role: "second", contact: "elbow" } as const;
    const { approach, ready, struggle, press, hold, recover } = props.timing;
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "approach", length: approach, event: false },
      { name: "set", length: ready, fixed: true },
    ];
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [reach("set", palm, "go")];
    let previous = 0;
    let phase = "go";
    for (const [i, reversal] of props.reversals.entries()) {
      phases.push({ name: phase, length: reversal.second - previous, fixed: true });
      phase = "sway" + (i + 1);
      stages.push(reach(phase, turn(reversal.toward === "one" ? -props.sway : props.sway)));
      previous = reversal.second;
    }
    phases.push(
      { name: phase, length: struggle - previous, fixed: true },
      { name: "turn", length: press, fixed: true },
      { name: "pin", length: hold, fixed: true },
      { name: "relax", length: recover, fixed: true },
    );
    stages.push(reach("turn", palm),
      reach("pin", turn(props.winner === "one" ? -props.pin : props.pin), "relax"));
    return contactSequence("armWrestle", { phases }, [
      { type: "reachArm", props: {
        side: "right", back: "end", stages,
        brace: {
          start: "set", end: "relax",
          goal: {
            effector: { type: "elbow", side: "right" },
            target: role === "first" ? first : second, align: "frame",
          },
        },
      } },
      Meeting.clasp({
        partner: role === "first" ? props.second.performer : props.first.performer,
        side: "right", start: "set", end: "relax",
      }),
    ], "set", { role, participants });

    function turn(degrees: number): IAutoMovieMotionFrameTarget {
      return { type: "turn", of: palm, from: first, to: second, degrees };
    }

    function reach(start: string, target: IAutoMovieMotionFrameTarget, end?: string):
      IAutoMovieMotionHumanReach.IStage<string> {
      return {
        type: "goal", start, ...(end === undefined ? {} : { end }), touch: true,
        goal: { effector: { type: "hand", side: "right", surface: "palm" }, target, align: "frame" },
      };
    }
  }

  /** Pump the shared clasp without prescribing the thumb contest. */
  export function thumbWrestle(props: IDuet & { width: number; amplitude: number; count: number; pumpSeconds: number }): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const meeting = Meeting.share({
      kind: "handshake", width: props.width, dwell: props.hold,
      placement: { height: "waist", facing: "medial" },
      roles: participants.map((row) => ({ name: row.role, subject: row.performer, side: "right" })),
    });
    function pump(role: string, partner: string): Play {
      return contactSequence("thumbWrestle", {
        phases: [
          { name: "approach", length: props.approach, event: false, fixed: true },
          { name: "clasp", length: props.pumpSeconds, fixed: true },
          { name: "shakeEnd", length: props.hold - props.pumpSeconds, still: true, fixed: true },
          { name: "release", length: props.withdraw, fixed: true },
        ],
      }, [
        { type: "reachArm", props: {
          side: "right", back: "end", stages: [{
            type: "goal", start: "clasp", end: "release", touch: true,
            goal: {
              effector: { type: "hand", side: "right", surface: "palm" },
              target: meeting.frames[role]!, align: "frame",
            },
          }],
        } },
        Meeting.clasp({ partner, side: "right", start: "clasp", end: "release" }),
        { type: "of", props: {
          stroke: { type: "meeting", meeting, amplitude: props.amplitude },
          effector: { type: "hand", side: "right", surface: "palm" },
          count: props.count, cycleSeconds: props.pumpSeconds / props.count, start: "clasp", end: "shakeEnd",
        } },
      ], "clasp", { role, participants });
    }
    return [pump("first", props.second.performer), pump("second", props.first.performer)];
  }

  /** Each bearer and the borne person read the same load keys. */
  export function carry(props: Group.ICarry): readonly Play[] {
    return [
      Group.bearing(props, "bearer"), Group.borne(props),
      ...(props.partners.second === undefined ? [] : [Group.bearing(props, "second")]),
    ];
  }

  export interface IHelp extends Timing {
    helper: Actor;
    helped: Actor;
    side: AutoMovieHumanSide;
    /** Each support sequence spans start, clasp, standing and end. */
    support: Record<"helper" | "helped", IAutoMovieMotionHumanPartSupport<string>["props"]>;
  }

  /** Both performers keep the clasp through the transition to standing. */
  export function helpUp(props: IHelp): Pair {
    const participants = [{ ...props.helper, role: "helper" }, { ...props.helped, role: "helped" }];
    function rise(role: "helper" | "helped", partner: string): Play {
      const { side } = props;
      return contactPlay("helpUp", props, [
        { type: "support", props: props.support[role] },
        { type: "gripOn", props: {
          side, start: "start", time: "clasp", release: "standing", back: "end",
          target: { type: "site", entity: partner, site: side === "left" ? "palmLeft" : "palmRight" },
        } },
      ], "clasp", "standing", { role, participants });
    }
    return [rise("helper", props.helped.performer), rise("helped", props.helper.performer)];
  }

  export interface IWalk extends Timing {
    helped: Actor;
    helper: Actor;
    second: Actor;
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The shoulder, wrist and back sites are supplied by the cast. */
    sites: Record<"helper" | "second", { shoulder: string; wrist: string; back: string }>;
  }

  /** The helped person leads both helpers on one clock. */
  export function supportWalk(props: IWalk): readonly [Play, Play, Play] {
    return [supportedWalk(props), supportingWalk(props, "helper"), supportingWalk(props, "second")];
  }

  /** Rest each arm on a separate helper while walking on the entered support. */
  export function supportedWalk(props: IWalk): Play {
    return walk(props, "helped");
  }

  /** Follow the helped person's steps, gripping the wrist and supporting the back. */
  export function supportingWalk(props: IWalk, role: "helper" | "second"): Play {
    return walk(props, role);
  }

  function walk(props: IWalk, role: "helper" | "second" | "helped"): Play {
    const participants = [
      { ...props.helped, role: "helped" }, { ...props.helper, role: "helper" }, { ...props.second, role: "second" },
    ];
    const parts: Operand[] = [];
    if (role === "helped") {
      parts.push(AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }));
      for (const helper of ["helper", "second"] as const) {
        const partner = props[helper].performer;
        parts.push({ type: "meetingLink", props: {
          role: "lead", partner, start: "walk", end: "release", holds: [{
            kind: "bear", effector: { type: "forearm", side: helper === "helper" ? "left" : "right" },
            on: { type: "site", entity: partner, site: props.sites[helper].shoulder },
          }],
        } });
      }
    } else {
      const entity = props.helped.performer;
      const side = role === "helper" ? "left" : "right";
      parts.push({ type: "meetingLink", props: {
        role: "follow", partner: entity, anchor: props.helped.action, start: "walk", end: "release",
        holds: [
          { kind: "grip", effector: { type: "hand", side, surface: "grip" },
            on: { type: "site", entity, site: props.sites[role].wrist } },
          { kind: "bear", effector: { type: "hand", side: side === "left" ? "right" : "left", surface: "palm" },
            on: { type: "site", entity, site: props.sites[role].back } },
        ],
      } });
    }
    return contactPlay("supportWalk", props, parts, "walk", "release", { role, participants });
  }

  /** Finger curl of each hand hold and whether the hand closes on the partner's palm. */
  export const HAND_HOLDS = {
    palmToPalm: { curlDegrees: 20, clasps: true },
    interlacedFingers: { curlDegrees: 45, clasps: true },
    looseFingers: { curlDegrees: 8, clasps: false },
  } as const;

  export interface IHandHold extends Timing {
    /** `first` gives the right hand and `second` the left, side by side. */
    first: Actor;
    second: Actor;
    grip: keyof typeof HAND_HOLDS;
    /** Where the two hands meet, metres across. */
    width: number;
    /** Extra finger curl after the hold, and the seconds it lasts and eases. */
    squeeze?: { curlDegrees: number; seconds: number; afterSeconds: number };
  }

  /** Two people standing side by side join hands. */
  export function handHold(props: IHandHold): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const meeting = Meeting.share({
      kind: "handshake", width: props.width, dwell: props.hold,
      placement: { height: "waist", facing: "medial" },
      roles: [
        { name: "first", subject: props.first.performer, side: "right" },
        { name: "second", subject: props.second.performer, side: "left" },
      ],
    });
    const style = HAND_HOLDS[props.grip];
    const { squeeze } = props;
    function join(role: "first" | "second", partner: string): Play {
      const side = role === "first" ? "right" : "left";
      const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "joined", length: props.hold, fixed: true },
      ];
      const parts: Operand[] = [
        handGoal({
          side, surface: "palm", align: "frame", touch: true, target: meeting.frames[role]!,
          start: "joined", end: "relax",
        }),
        { type: "handShape", props: {
          side, shape: "relaxed", curl: style.curlDegrees, start: "joined", end: "relax",
        } },
      ];
      if (style.clasps)
        parts.push(Meeting.clasp({ partner, side, start: "joined", end: "relax" }));
      if (squeeze !== undefined) {
        phases.push(
          { name: "squeeze", length: squeeze.seconds, fixed: true },
          { name: "eased", length: squeeze.afterSeconds, fixed: true },
        );
        parts.push({ type: "handShape", props: {
          side, shape: "relaxed", curl: squeeze.curlDegrees, start: "squeeze", end: "eased",
        } });
      }
      phases.push({ name: "relax", length: props.withdraw, fixed: true });
      return contactSequence("handHold", { phases }, parts, "joined", { role, participants });
    }
    return [join("first", props.second.performer), join("second", props.first.performer)];
  }

  export interface IHandHoldWalk extends Timing {
    lead: Actor;
    follow: Actor;
    /** The leader's route; `hold` is the walking seconds. */
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The leader's palm site the follower's hand grips, such as `palmLeft`. */
    site: string;
    /** The follower's gripping hand. */
    side: AutoMovieHumanSide;
    grip: keyof typeof HAND_HOLDS;
  }

  /** Walk hand in hand: the follower keeps the leader's steps. */
  export function handHoldWalk(props: IHandHoldWalk): Pair {
    const participants = [{ ...props.lead, role: "lead" }, { ...props.follow, role: "follow" }];
    const style = HAND_HOLDS[props.grip];
    return [
      contactPlay("handHoldWalk", props, [
        AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }),
      ], "walk", "release", { role: "lead", participants }),
      contactPlay("handHoldWalk", props, [
        { type: "meetingLink", props: {
          role: "follow", partner: props.lead.performer, anchor: props.lead.action,
          start: "walk", end: "release",
          holds: [{
            kind: "grip", effector: { type: "hand", side: props.side, surface: "grip" },
            on: { type: "site", entity: props.lead.performer, site: props.site },
          }],
        } },
        { type: "handShape", props: {
          side: props.side, shape: "relaxed", curl: style.curlDegrees,
          start: "walk", end: "release",
        } },
      ], "walk", "release", { role: "follow", participants }),
    ];
  }

  export interface IArmInArmWalk extends Timing {
    host: Actor;
    guest: Actor;
    /** The host's route; `hold` is the walking seconds. */
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The host's site the guest's hand rests on, such as `upperArmLeft`. */
    arm: string;
    /** The guest's hand. */
    side: AutoMovieHumanSide;
  }

  /** The guest walks with a hand through the host's arm. */
  export function armInArmWalk(props: IArmInArmWalk): Pair {
    const participants = [{ ...props.host, role: "host" }, { ...props.guest, role: "guest" }];
    return [
      contactPlay("armInArmWalk", props, [
        AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }),
      ], "walk", "release", { role: "host", participants }),
      contactPlay("armInArmWalk", props, [
        { type: "meetingLink", props: {
          role: "follow", partner: props.host.performer, anchor: props.host.action,
          start: "walk", end: "release",
          holds: [{
            kind: "grip", effector: { type: "hand", side: props.side, surface: "grip" },
            on: { type: "site", entity: props.host.performer, site: props.arm },
          }],
        } },
      ], "walk", "release", { role: "guest", participants }),
    ];
  }

  export interface IHeadOnShoulder extends Timing {
    rester: Actor;
    supporter: Actor;
    /** The supporter's shoulder the head rests on. */
    shoulder: AutoMovieHumanSide;
    /** The supporter's arm goes around the rester. */
    armAround: boolean;
    /** The supporter's head comes to rest on the rester's. */
    supporterHeadRest: boolean;
  }

  /** Authored hold of the head at rest, seconds. */
  export const HEAD_ON_SHOULDER_HOLD = 4;

  /** One rests the head on the other's shoulder. */
  export function headOnShoulder(props: IHeadOnShoulder): Pair {
    const participants = [
      { ...props.rester, role: "rester" }, { ...props.supporter, role: "supporter" },
    ];
    const { shoulder } = props;
    const cheek = shoulder === "left" ? "cheekRight" : "cheekLeft";
    const resting: Operand[] = [{ type: "trunkHead", props: {
      goal: {
        effector: { type: "head", point: cheek },
        target: {
          type: "site", entity: props.supporter.performer,
          site: shoulder === "left" ? "shoulderLeft" : "shoulderRight",
        },
        track: "live", align: "contact",
      },
      start: "start", time: "ready", holdEnd: "relax", end: "end",
    } }];
    const supporting: Operand[] = [];
    if (props.armAround)
      supporting.push(handGoal({
        side: shoulder, surface: "palm", align: "contact", touch: true,
        target: { type: "site", entity: props.rester.performer, site: "upperBack" },
        start: "ready", end: "relax",
      }));
    if (props.supporterHeadRest)
      supporting.push({ type: "trunkHead", props: {
        goal: {
          effector: { type: "head", point: cheek },
          target: { type: "site", entity: props.rester.performer, site: "crown" },
          track: "live", align: "contact",
        },
        start: "start", time: "ready", holdEnd: "relax", end: "end",
      } });
    return [
      contactPlay("headOnShoulder", props, resting, "ready", "relax",
        { role: "rester", participants }),
      contactPlay("headOnShoulder", props, supporting, "ready", "relax",
        { role: "supporter", participants }),
    ];
  }

  /** Where a secret handshake beat meets, and with which part of the hand. */
  export const HAND_BEATS = {
    highFive: { kind: "highFive", surface: "palm", height: "eye", facing: "partner" },
    lowFive: { kind: "lowFive", surface: "palm", height: "hip", facing: "up" },
    fistBump: { kind: "fistBump", surface: "fist", height: "chest", facing: "up" },
    backhandSlap: { kind: "fistBump", surface: "handBack", height: "chest", facing: "up" },
    dap: { kind: "handshake", surface: "palm", height: "chest", facing: "medial" },
    explode: { kind: "fistBump", surface: "fist", height: "eye", facing: "up" },
  } as const;

  export interface ISecretHandshake extends Pick<Timing, "approach" | "withdraw"> {
    first: Actor;
    second: Actor;
    /** Ordered beats of the right hands, each with its seconds. */
    beats: readonly { beat: keyof typeof HAND_BEATS; seconds: number }[];
    /** Meeting width, metres. */
    width: number;
  }

  /** A sequence of hand meetings of the right hands. */
  export function secretHandshake(props: ISecretHandshake): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const beats = props.beats.map((row, i) => {
      const beat = HAND_BEATS[row.beat];
      const meeting = Meeting.share({
        kind: beat.kind, width: props.width, dwell: row.seconds,
        placement: { height: beat.height, facing: beat.facing },
        roles: participants.map((p) => ({ name: p.role, subject: p.performer, side: "right" })),
      });
      return { row, beat, meeting, name: `beat${i + 1}` };
    });
    function hand(role: string): Play {
      return contactSequence("secretHandshake", { phases: [
        { name: "approach", length: props.approach, fixed: true, event: false },
        ...beats.map((b) => ({ name: b.name, length: b.row.seconds, fixed: true })),
        { name: "relax", length: props.withdraw, fixed: true },
      ] }, [{ type: "reachArm", props: {
        side: "right", back: "end",
        stages: beats.map((b, i) => ({
          type: "goal" as const, start: b.name, end: beats[i + 1]?.name ?? "relax", touch: true,
          goal: {
            effector: { type: "hand" as const, side: "right" as const, surface: b.beat.surface },
            target: b.meeting.frames[role]!, align: "frame" as const,
          },
        })),
      } }], "beat1", { role, participants });
    }
    return [hand("first"), hand("second")];
  }

  /** A slap, a grasp, a pull in and a pat on the back. */
  export function dap(props: Pick<Timing, "approach" | "withdraw"> & {
    first: Actor;
    second: Actor;
    beats: { slap: number; grasp: number; pull: number; pat: number };
    width: number;
    leanDegrees: number;
  }): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const meeting = Meeting.share({
      kind: "handshake", width: props.width, dwell: props.beats.grasp,
      placement: { height: "chest", facing: "medial" },
      roles: participants.map((p) => ({ name: p.role, subject: p.performer, side: "right" })),
    });
    function greet(role: "first" | "second", partner: string): Play {
      return contactSequence("dap", { phases: [
        { name: "approach", length: props.approach, fixed: true, event: false },
        { name: "slap", length: props.beats.slap, fixed: true },
        { name: "grasp", length: props.beats.grasp, fixed: true },
        { name: "pull", length: props.beats.pull, fixed: true },
        { name: "pat", length: props.beats.pat, fixed: true },
        { name: "relax", length: props.withdraw, fixed: true },
      ] }, [
        { type: "reachArm", props: { side: "right", back: "end", stages: [{
          type: "goal", start: "slap", end: "relax", touch: true,
          goal: {
            effector: { type: "hand", side: "right", surface: "palm" },
            target: meeting.frames[role]!, align: "frame",
          },
        }] } },
        Meeting.clasp({ partner, side: "right", start: "grasp", end: "relax" }),
        { type: "trunkLean", props: {
          toward: { type: "target", target: { type: "site", entity: partner, site: "upperBack" } },
          angle: props.leanDegrees, start: "pull", end: "end",
        } },
        handGoal({
          side: "left", surface: "palm", align: "contact", touch: true,
          target: { type: "site", entity: partner, site: "upperBack" },
          start: "pat", end: "relax",
        }),
      ], "slap", { role, participants });
    }
    return [greet("first", props.second.performer), greet("second", props.first.performer)];
  }

  /** Authored rise of a chest bump, metres. */
  export const CHEST_BUMP_JUMP = 0.25;

  /**
   * Both jump toward the meeting and land on their own marks. `marks` are world
   * points short of one another by the chests.
   */
  export function chestBump(props: {
    first: Omit<Jumping.IJump, "apex">;
    second: Omit<Jumping.IJump, "apex">;
    jumpHeight: number;
  }): Pair {
    return [
      { ...Jumping.jump({ ...props.first, apex: props.jumpHeight }), name: "chestBump" },
      { ...Jumping.jump({ ...props.second, apex: props.jumpHeight }), name: "chestBump" },
    ];
  }

  /** Both hands of a high five, meeting at eye height. */
  export function highFive(props: Five): Pair {
    return [
      Touch.highFive({ ...props, kind: "highFive", role: "initiator" }),
      Touch.highFive({ ...props, kind: "highFive", role: "responder" }),
    ];
  }

  /** The helper steadies the helped onto a seat by the given hand. */
  export function helpSit(props: Timing & {
    helper: Actor;
    helped: Actor;
    side: AutoMovieHumanSide;
    seat: IAutoMovieMotionFrameTarget;
    /** Seconds from contact with the seat to being seated. */
    settleSeconds: number;
  }): Pair {
    const participants = [{ ...props.helper, role: "helper" }, { ...props.helped, role: "helped" }];
    const { side, helper, helped } = props;
    const grips = (partner: string): Operand => ({ type: "gripOn", props: {
      side, start: "start", time: "clasp", release: "seated", back: "end",
      target: { type: "site", entity: partner, site: side === "left" ? "palmLeft" : "palmRight" },
    } });
    const phases = { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "clasp", length: props.hold, fixed: true },
      { name: "seated", length: props.settleSeconds, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] };
    return [
      contactSequence("helpSit", phases, [grips(helped.performer)], "clasp",
        { role: "helper", participants }),
      contactSequence("helpSit", phases, [
        grips(helper.performer),
        AutoMovieMotionHumanBase.sitDown({
          times: { contact: "clasp", seated: "seated" }, seat: props.seat,
        }),
      ], "clasp", { role: "helped", participants }),
    ];
  }

  /** Hold the arm out for another to take, at the authored frame. */
  export function offerArm(props: Timing & {
    side: AutoMovieHumanSide;
    at: IAutoMovieMotionFrameTarget;
  }): Play {
    return contactPlay("offerArm", props, [handGoal({
      side: props.side, surface: "wrist", align: "frame", target: props.at,
      start: "ready", end: "relax",
    })], "ready", "relax");
  }

  /** One helper walks a person on the entered support. */
  export function supportWalkAlone(props: Timing & {
    helped: Actor;
    helper: Actor;
    route: IAutoMovieMotionHumanBase.IRoute;
    sites: { shoulder: string; wrist: string; back: string };
  }): Pair {
    const participants = [{ ...props.helped, role: "helped" }, { ...props.helper, role: "helper" }];
    const { helped, helper, sites } = props;
    return [
      contactPlay("supportWalk", props, [
        AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }),
        { type: "meetingLink", props: {
          role: "lead", partner: helper.performer, start: "walk", end: "release", holds: [{
            kind: "bear", effector: { type: "forearm", side: "left" },
            on: { type: "site", entity: helper.performer, site: sites.shoulder },
          }],
        } },
      ], "walk", "release", { role: "helped", participants }),
      contactPlay("supportWalk", props, [{ type: "meetingLink", props: {
        role: "follow", partner: helped.performer, anchor: helped.action,
        start: "walk", end: "release",
        holds: [
          { kind: "grip", effector: { type: "hand", side: "left", surface: "grip" },
            on: { type: "site", entity: helped.performer, site: sites.wrist } },
          { kind: "bear", effector: { type: "hand", side: "right", surface: "palm" },
            on: { type: "site", entity: helped.performer, site: sites.back } },
        ],
      } }], "walk", "release", { role: "helper", participants }),
    ];
  }

  /** Lift a child from under the arms to the authored rest at the hip or chest. */
  export function liftChild(props: Timing & {
    child: string;
    /** The child's gripping sites under each arm. */
    sites: { left: string; right: string };
    /** Frame of the lifted poses, such as the lifter's chest. */
    frame: IAutoMovieMotionFrameTarget;
    /** The child's pose once lifted, in `frame`. */
    pose: IAutoMovieRigidTransform;
  }): Play {
    return contactSequence("liftChild", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "gripped", length: props.hold, fixed: true },
      { name: "lifted", length: props.withdraw, fixed: true },
    ] }, [
      { type: "reachBoth", props: {
        left: gripping("left", props.child, props.sites.left),
        right: gripping("right", props.child, props.sites.right),
      } },
      { type: "custodyMove", props: {
        prop: props.child, lead: "right", frame: props.frame,
        path: [{ time: "gripped", pose: props.pose }, { time: "lifted", pose: props.pose }],
      } },
    ], "lifted");
  }

  /** Carry an infant astride the hip in the crook of one arm, swaying with the steps. */
  export function hipCarry(props: Timing & {
    infant: string;
    side: AutoMovieHumanSide;
    sway?: IAutoMovieMotionHumanCustody.ISway;
  }): Play {
    return contactPlay("hipCarry", props, [{
      type: "custodyCradle", props: {
        prop: props.infant, crook: props.side, time: "held",
        ...(props.sway === undefined ? {} : { sway: props.sway }),
      },
    }], "held", "relax");
  }

  /** Authored seconds between burping pats, about 1.4 a second. */
  export const BURP_PAT_SECONDS = 0.7;

  /** Pat a held infant's back with the free hand. */
  export function burpInfant(props: Timing & {
    infant: string;
    /** The holding arm; the other hand pats. */
    crook: AutoMovieHumanSide;
    /** The infant's back site, its +Y out of the back. */
    back: string;
    pats: number;
    liftMetres: number;
  }): Play {
    const side: AutoMovieHumanSide = props.crook === "left" ? "right" : "left";
    const effector = { type: "hand" as const, side, surface: "palm" as const };
    const target: IAutoMovieMotionFrameTarget = {
      type: "site", entity: props.infant, site: props.back,
    };
    const held = Touch.touch({ ...props, hands: [{
      side, surface: "palm", target,
      repeat: {
        count: props.pats, cycleSeconds: props.hold / props.pats,
        stroke: {
          type: "between", from: { effector, target },
          to: { effector, target, offset: lifted(props.liftMetres) },
        },
      },
    }] });
    return adding({ ...held, name: "burpInfant" }, [
      { type: "custodyCradle", props: { prop: props.infant, crook: props.crook, time: "start" } },
    ]);
  }

  /** Cradle the infant and rock it through the hold. */
  export function rockToSleep(props: Timing & {
    infant: string;
    crook: AutoMovieHumanSide;
    sway: IAutoMovieMotionHumanCustody.ISway;
  }): Play {
    return contactPlay("rockToSleep", props, [{
      type: "custodyCradle",
      props: { prop: props.infant, crook: props.crook, time: "held", sway: props.sway },
    }, faceShown("tenderEyes", { eyeSquintLeft: 0.2, eyeSquintRight: 0.2, mouthSmileLeft: 0.15,
      mouthSmileRight: 0.15 }, { onset: "start", hold: "held", offset: "relax", end: "end" })],
      "held", "relax");
  }

  function gripping<Side extends AutoMovieHumanSide>(side: Side, entity: string, site: string) {
    return {
      side,
      stages: [{
        type: "goal" as const, start: "gripped", end: "end", touch: true as const,
        goal: {
          effector: { type: "hand" as const, side, surface: "grip" as const },
          target: { type: "site" as const, entity, site }, align: "contact" as const,
        },
      }],
    };
  }

  /** Trunk turn of each way through a crowd, degrees toward the turn side. */
  export const CROWD_TURNS = {
    squeezeThrough: { turnDegrees: 70, politeNodDegrees: 8 },
    yieldAside: { turnDegrees: 45, politeNodDegrees: 12 },
    pushThrough: { turnDegrees: 20, politeNodDegrees: 0 },
  } as const;

  /**
   * Walk a crowd route with the trunk turned side on. `hands` states the frame
   * each hand holds on the way, such as before the chest.
   */
  export function crowdNavigate(props: Timing & {
    route: IAutoMovieMotionHumanBase.IRoute;
    turnSide: AutoMovieHumanSide;
    turnDegrees: number;
    politeNodDegrees: number;
    hands?: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>;
  }): Play {
    const degrees = props.turnSide === "left" ? props.turnDegrees : -props.turnDegrees;
    const parts: Operand[] = [
      AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }),
      { type: "trunkTurn", props: {
        by: { type: "yaw", degrees }, start: "walk", end: "release",
      } },
    ];
    if (props.politeNodDegrees > 0)
      parts.push({ type: "add", props: {
        angles: { head: [props.politeNodDegrees, 0, 0] }, start: "walk", end: "release",
      } });
    const { hands } = props;
    if (hands !== undefined)
      for (const side of SIDES)
        parts.push(handGoal({
          side, surface: "palm", align: "frame", target: hands[side],
          start: "walk", end: "release",
        }));
    return contactPlay("crowdNavigate", props, parts, "walk", "release");
  }

  /** Face worn when turning to a speaker. */
  export const ATTITUDES = {
    attentive: { browInnerUp: 0.2, browOuterUpLeft: 0.15, browOuterUpRight: 0.15 },
    surprised: { eyeWideLeft: 0.6, eyeWideRight: 0.6, browInnerUp: 0.6, jawOpen: 0.2 },
    annoyed: { browDownLeft: 0.5, browDownRight: 0.5, mouthPressLeft: 0.3, mouthPressRight: 0.3 },
    warm: { mouthSmileLeft: 0.4, mouthSmileRight: 0.4 },
  } as const;

  /** Turn eyes, head and then trunk to a speaker, the feet pivoting if allowed. */
  export function turnToSpeaker(props: Pick<Timing, "hold" | "withdraw"> & {
    speaker: IAutoMovieMotionFrameTarget;
    attitude: keyof typeof ATTITUDES;
    allowFootTurn: boolean;
    /** Seconds the eyes and head lead the trunk. */
    leadSeconds: number;
    /** Seconds the trunk takes to come round. */
    turnSeconds: number;
  }): Play {
    return contactSequence("turnToSpeaker", { phases: [
      { name: "glance", length: props.leadSeconds, fixed: true },
      { name: "turn", length: props.turnSeconds, fixed: true },
      { name: "held", length: props.hold, fixed: true },
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, [
      { type: "lookAt", props: {
        target: props.speaker, recruit: "head", start: "start", end: "end",
      } },
      { type: "trunkTurn", props: {
        by: { type: "target", target: props.speaker },
        ...(props.allowFootTurn ? { share: "hips", feet: "pivot" } : {}),
        start: "turn", end: "end",
      } },
      faceShown(props.attitude, ATTITUDES[props.attitude], {
        onset: "glance", hold: "turn", offset: "relax", end: "end",
      }),
    ], "turn");
  }

  /** The face of each recognition. */
  export const DOUBLE_TAKE_FACES = {
    surprise: { eyeWideLeft: 0.7, eyeWideRight: 0.7, browInnerUp: 0.6, jawOpen: 0.3 },
    confusion: { browDownLeft: 0.4, browOuterUpRight: 0.5, mouthPressLeft: 0.25 },
    fear: { eyeWideLeft: 0.9, eyeWideRight: 0.9, browInnerUp: 0.8, jawOpen: 0.25 },
    delight: { mouthSmileLeft: 0.7, mouthSmileRight: 0.7, browInnerUp: 0.3, jawOpen: 0.2 },
  } as const;

  /** Authored delay and recoil lean of each intensity. */
  export const DOUBLE_TAKES = {
    subtle: { delaySeconds: 0.32 },
    dramatic: { delaySeconds: 0.32, recoilDegrees: 8 },
    comedic: { delaySeconds: 0.32, recoilDegrees: 14 },
  } as const;

  /** Glance, look away, then snap back with a recognizing face. */
  export function doubleTake(props: {
    target: IAutoMovieMotionFrameTarget;
    awayTarget: IAutoMovieMotionFrameTarget;
    reactionFace: keyof typeof DOUBLE_TAKE_FACES;
    glanceSeconds: number;
    awaySeconds: number;
    delaySeconds: number;
    snapSeconds: number;
    holdSeconds: number;
    recoilDegrees?: number;
  }): Play {
    const look = (target: IAutoMovieMotionFrameTarget, start: string, end: string): Operand => ({
      type: "lookAt", props: { target, recruit: "head", start, end },
    });
    const parts: Operand[] = [
      look(props.target, "start", "away"),
      look(props.awayTarget, "away", "snap"),
      look(props.target, "snap", "end"),
      faceShown(props.reactionFace, DOUBLE_TAKE_FACES[props.reactionFace], {
        onset: "snap", hold: "held", offset: "relax", end: "end",
      }),
    ];
    if (props.recoilDegrees !== undefined)
      parts.push({ type: "trunkLean", props: {
        toward: { type: "heading", azimuth: 180 }, angle: props.recoilDegrees, share: "spine",
        start: "snap", end: "end",
      } });
    return contactSequence("doubleTake", { phases: [
      { name: "glance", length: props.glanceSeconds, fixed: true },
      { name: "away", length: props.awaySeconds, fixed: true },
      { name: "beat", length: props.delaySeconds, fixed: true },
      { name: "snap", length: props.snapSeconds, fixed: true },
      { name: "held", length: props.holdSeconds, fixed: true },
      { name: "relax", length: props.snapSeconds, fixed: true },
    ] }, parts, "snap");
  }

  /** Metres past the edge each peek shows. */
  export const PEEK_EXPOSURES = {
    minimal: { exposureMetres: 0.04 },
    halfHead: { exposureMetres: 0.09 },
    fullHead: { exposureMetres: 0.18 },
  } as const;

  /** Authored seconds a peek or an eavesdrop is held. */
  export const COVERT_HOLDS = { peek: 1.8, eavesdrop: 2.5 } as const;

  /**
   * Lean the head past an edge and watch. The edge frame's +X points past the
   * edge; the retreat takes `withdraw` seconds, short for a quick retreat.
   */
  export function peek(props: Timing & {
    edge: IAutoMovieMotionFrameTarget;
    target: IAutoMovieMotionFrameTarget;
    /** The cheek that shows. */
    side: AutoMovieHumanSide;
    exposureMetres: number;
  }): Play {
    return contactPlay("peek", props, [
      { type: "trunkHead", props: {
        goal: {
          effector: { type: "head", point: props.side === "left" ? "cheekLeft" : "cheekRight" },
          target: props.edge, align: "frame",
          offset: {
            position: { x: props.exposureMetres, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        start: "start", time: "ready", holdEnd: "relax", end: "end", lean: true,
      } },
      { type: "lookAt", props: {
        target: props.target, recruit: "eyes", start: "ready", end: "relax",
      } },
    ], "ready", "relax");
  }

  /** Bring the side of the head to a surface and listen. */
  export function eavesdrop(props: Timing & {
    surface: IAutoMovieMotionFrameTarget;
    /** The listening side of the head. */
    ear: AutoMovieHumanSide;
  }): Play {
    return contactPlay("eavesdrop", props, [
      { type: "trunkHead", props: {
        goal: {
          effector: { type: "head", point: props.ear === "left" ? "templeLeft" : "templeRight" },
          target: props.surface, align: "contact",
        },
        start: "start", time: "ready", holdEnd: "relax", end: "end", lean: true,
      } },
    ], "ready", "relax");
  }

  /** Cast two independent blocking choices against the same stage cue. */
  export function grappling(props: IDuet & {
    blocking: Record<"initiator" | "responder", Pick<Grappling.ICue, "blocking" | "contact">>;
  }): Pair {
    const participants = [{ ...props.first, role: "initiator" }, { ...props.second, role: "responder" }];
    return [
      Grappling.grapple({ ...props, ...props.blocking.initiator, participants, role: "initiator" }),
      Grappling.grapple({ ...props, ...props.blocking.responder, participants, role: "responder" }),
    ];
  }
}
