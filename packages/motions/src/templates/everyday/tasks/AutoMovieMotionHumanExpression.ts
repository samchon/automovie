import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExpressionKey,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanSelfAction,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";

import { faceEnvelope } from "../../../internal/facial-expression/faceEnvelope";
import { facialRecipe } from "../../../internal/facial-expression/facialRecipe";
import { laidPlace } from "../../../internal/gesture/laidPlace";
import { eyelid } from "../../../internal/social-act/eyelid";
import { handGoal } from "../../../internal/social-act/handGoal";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanFaceExpression } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceExpression";
import { AutoMovieMotionHumanSpeech } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanSpeech";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Self-directed gestures and vocal expressions over the entered support. */
export namespace AutoMovieMotionHumanExpression {
  /** A whole beat in seconds and the time to its maximum within that beat. */
  export interface IPulse<A extends Angles = Angles> {
    duration: number;
    /** A ranged length can vary the peak without shifting the next beat. */
    peak: IAutoMovieMotionHumanPhases.Length;
    angles: A;
  }
  export interface IPhrase<A extends Angles> extends Phrase {
    pulses: readonly [IPulse<A>, ...IPulse<A>[]];
  }
  /** The hand that goes to a place of the body while the sound lasts. */
  export interface IHandAt {
    /** The hand. */
    side: AutoMovieHumanSide;

    /** The place it goes to. */
    region: AutoMovieHumanoidRegion;
  }
  /** A face that stays with the phrase, at full weight between its two ends. */
  export interface IVoiceFace {
    /** The face. Absent: none. */
    face?: IAutoMovieExpressionRecipe;

    /**
     * A line voiced from the first sound of the phrase. Absent: none. A face
     * that writes the mouth, jaw or tongue under the line needs the
     * performer's facial mix policy.
     */
    speech?: IAutoMovieMotionSpeechLine;
  }

  /** The pulses of a laugh with the face and the hand that go with it. */
  export interface ILaugh
    extends IPhrase<Heave & Required<Pick<Angles, "jaw">>>, IVoiceFace {
    /** A hand over the mouth or on the belly. Absent: the hands stay. */
    hand?: IHandAt;
  }

  /** Pulse the jaw, shoulders and chest on each voiced note. */
  export function laugh(p: ILaugh): IAutoMovieMotionHumanPlay {
    const { phases, work } = pulses(p, "voice", "note", "recover");
    return play(
      "laugh",
      { phases },
      "voice",
      "recover",
      [
        ...work,
        ...faceOver(p.face, "voice", "recover"),
        ...handAt(p.hand, "voice", "recover"),
        ...speaking(p.speech, "voice"),
      ],
      p.hand === undefined ? [] : [p.hand.side],
    );
  }

  /** The sobs, the face and the hands of a crying phrase. */
  export interface ICry extends IPhrase<Heave>, IVoiceFace {
    /** What the hands do through the sobs. */
    hands: CryHands;
  }

  /**
   * The hands of a crying phrase: left alone, both on the face, one over its own
   * cheek, or one wiping the eye of its own side with the tissue it holds, out to the outer
   * corner on every sob and back to the inner one before the next.
   */
  export type CryHands =
    | { action: "none" | "coverFace" }
    | { action: "coverCheek"; side: AutoMovieHumanSide }
    | {
      action: "wipeEyes"; side: AutoMovieHumanSide;
      /** The held tissue and the site of it that wipes, +Y out of it. */
      tissue: { prop: string; site: string };
    };

  /** Keep the hands at their work throughout the authored sequence of sobs. */
  export function cry(p: ICry): IAutoMovieMotionHumanPlay {
    const { phases, work } = pulses(p, "cover", "sob", "release");
    const shown: Operation[] = [
      ...work,
      ...faceOver(p.face, "cover", "release"),
      ...speaking(p.speech, "cover"),
    ];
    if (p.hands.action === "wipeEyes") {
      const { side, tissue } = p.hands;
      const effector = { type: "held", ...tissue } as const;
      // Every beat opens at the inner corner and is at the outer one on its sob.
      const instants: readonly string[] = phases.slice(1).flatMap(({ name }) =>
        name === undefined ? [] : [name],
      );
      const wiping = play(
        "cry",
        { phases },
        "cover",
        "release",
        [
          ...shown,
          AutoMovieMotionHumanReach.arm<string>({
            side,
            back: "end",
            stages: instants.map((time, i) => ({
              type: "goal",
              start: time,
              end: time,
              goal: {
                effector,
                target: eyelid(
                  side,
                  i % 2 === 0 ? -eyelid.CORNER : eyelid.CORNER,
                ),
                align: "contact",
              },
            })),
          }),
        ],
        [],
      );
      return {
        ...wiping,
        law: {
          ...wiping.law,
          base: AutoMovieMotionHumanBase.entered({
            require: { held: [{ side, prop: tissue.prop }] },
          }),
        },
      };
    }
    const hands: AutoMovieHumanSide[] = "side" in p.hands
      ? [p.hands.side]
      : p.hands.action === "coverFace"
        ? ["left", "right"]
        : [];
    return play("cry", { phases }, "cover", "release", [
      ...shown,
      ...hands.map((side) => AutoMovieMotionHumanReach.face<string>({
        side, region: sided("cheek", side), contact: "cover", start: "cover", end: "release",
      })),
    ], hands);
  }

  export type VocalKind = "scream" | "shout" | "callOut" | "sing";

  /** The authored jaw and head pose, including any upper-body recruitment. */
  export interface IVocalize extends Phrase, IVoiceFace {
    kind: VocalKind;
    hold: number;
    angles: Angles & Required<Pick<Angles, "jaw" | "head">>;

    /** The hands cupped beside the mouth. Absent: none. */
    cupped?: AutoMovieHumanSide | "both";
  }

  /** Reach the voiced posture at the sound cue and release it at recovery. */
  export function vocalize(p: IVocalize): IAutoMovieMotionHumanPlay {
    const hands: AutoMovieHumanSide[] = p.cupped === undefined
      ? []
      : p.cupped === "both"
        ? ["left", "right"]
        : [p.cupped];
    return play(p.kind, visit(p, "voice", "recover"), "voice", "recover", [
      pose(p.angles, "start", "voice", "recover", "end"),
      ...faceOver(p.face, "voice", "recover"),
      ...hands.flatMap((side) => handAt(
        { side, region: side === "left" ? "cheekLeft" : "cheekRight" }, "voice", "recover",
      )),
      ...speaking(p.speech, "voice"),
    ], hands);
  }

  export type PainSite = "head" | "chest" | "back" | "neck";

  /** A hurt place of the author's own: a region of the skin, or a frame measured from one. */
  export interface IHurtPlace {
    /** Where the hand lies. It follows the place. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** The part of the hand that lies on it; the palm when absent. */
    readonly surface?: IAutoMovieMotionHumanHand.Surface;
  }

  /**
   * The guarding posture, and a named place or one of the author's own. The lower back
   * takes the back of the hand and its orientation there.
   */
  export type IPainClutch = Phrase & {
    hand: AutoMovieHumanSide;
    hold: number;
    guard: Angles;
  } & ({ site: "back"; turn: number } | { site: Exclude<PainSite, "back"> } | { site: IHurtPlace });

  /** Hold the sore place with the palm, or the hand's back at the lumbar site. */
  export function painClutch(p: IPainClutch): IAutoMovieMotionHumanPlay {
    const side = p.hand;
    const left = side === "left";
    const contact = p.site === "back"
      ? AutoMovieMotionHumanGrip.handBack<string>({
          side,
          site: "lowerBack",
          turn: p.turn,
          contact: "grip",
          release: "release",
          back: "end",
        })
      : typeof p.site !== "string"
        ? guard({ side, ...p.site })
        : AutoMovieMotionHumanGrip.on<string>({
            side,
            time: "grip",
            release: "release",
            back: "end",
            target: {
              type: "site",
              site: p.site === "chest"
                ? "sternum"
                : p.site === "head"
                  ? left
                    ? "templeLeft"
                    : "templeRight"
                  : left
                    ? "neckLeft"
                    : "neckRight",
            },
          });
    return play(
      "painClutch",
      visit(p, "grip", "release"),
      "grip",
      "release",
      [pose(p.guard, "start", "grip", "release", "end"), contact],
      [side],
    );
  }

  /** Each roll passes through successive authored directions around its peak. */
  export interface IRoll
    extends Phrase, Pick<IAutoMovieMotionHumanSelfAction.IParams, "manner"> {
    kind: "neckRoll" | "shoulderRoll";
    orbits: readonly [IOrbit, ...IOrbit[]];
    settle: number;
  }

  export interface IOrbit {
    enter: Omit<IPulse, "peak">;
    peak: Omit<IPulse, "peak">;
    leave: IPulse;
  }

  /** A roll, a repeated fist pump, or an overhead posture held at the stroke. */
  export type ISelfAction = IRoll
    | (IPhrase<Angles> & { kind: "fistPump"; hand: AutoMovieHumanSide; settle: number })
    | (Phrase & { kind: "stretch" | "victory"; hold: number; angles: Angles });

  /** Keep each orbit or pump on the authored clock, then recover to entry. */
  export function selfAction(p: ISelfAction): IAutoMovieMotionHumanPlay {
    if ("orbits" in p) {
      const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
        { name: "approach", length: p.approach, event: false },
      ];
      const work: Operation[] = [];
      let start = "strokeStart";
      for (const [i, orbit] of p.orbits.entries()) {
        const lead = "rollIn" + (i + 1);
        const peak = "rollPeak" + (i + 1);
        const trail = "rollOut" + (i + 1);
        const end = i + 1 === p.orbits.length ? "strokeEnd" : "orbit" + (i + 2);
        const finish = {
          type: "split",
          of: orbit.leave.duration,
          lead: orbit.leave.peak,
          exact: true,
        } as const;
        phases.push(
          { name: start, length: orbit.enter.duration },
          { name: lead, length: orbit.peak.duration },
          { name: peak, length: { ...finish, take: "lead" } },
          { name: trail, length: { ...finish, take: "rest" } },
        );
        work.push(
          pose(orbit.enter.angles, start, lead, lead, peak),
          pose(orbit.peak.angles, lead, peak, peak, trail),
          pose(orbit.leave.angles, peak, trail, trail, end),
        );
        start = end;
      }
      phases.push(
        { name: "strokeEnd", length: p.settle },
        { name: "recover", length: p.recover },
      );
      return play(
        p.kind,
        { phases, ...(p.manner === undefined ? {} : { manner: p.manner }) },
        "strokeStart",
        "recover",
        work,
        [],
      );
    }
    if (p.kind === "fistPump") {
      const { phases, work } = pulses(
        { ...p, recover: p.settle },
        "strokeStart",
        "pump",
        "strokeEnd",
      );
      phases.push({ name: "recover", length: p.recover });
      work.push(
        AutoMovieMotionHumanHand.shape<string>({
          side: p.hand,
          shape: "fist",
          start: "start",
          end: "end",
        }),
      );
      return play(p.kind, { phases }, "strokeStart", "recover", work, [p.hand]);
    }
    const hands: AutoMovieHumanSide[] = ["left", "right"];
    return play(p.kind, { ...visit(p, "strokeStart", "strokeEnd"), names: { strokeEnd: "recover" } },
      "strokeStart", "recover", [
        pose(p.angles, "start", "strokeStart", "strokeEnd", "end"),
        ...hands.map((side) => AutoMovieMotionHumanHand.shape<string>({
          side, shape: p.kind === "victory" ? "fist" : "flat", start: "start", end: "end",
        })),
      ], hands);
  }

  /** The seconds and the sizes of a sigh. */
  export interface ISigh {
    /** Seconds of the breath in. */
    inhale: number;

    /** Seconds at the top. */
    pause: number;

    /** Seconds of the long breath out. */
    exhale: number;

    /** Seconds back to the entered posture. */
    recover: number;

    /** Degrees the chest fills and the shoulders rise. */
    lift: number;

    /** Degrees the chest and the head fall below the entry on the way out. */
    slump: number;

    /** The face of the breath out. */
    face: IAutoMovieExpressionRecipe;
  }

  /** A deliberate sigh: a deep breath in, a pause and a long slumping breath out. */
  export function sigh(p: ISigh): IAutoMovieMotionHumanPlay {
    return play(
      "sigh",
      {
        phases: [
          { name: "inhale", length: p.inhale },
          { name: "apex", length: p.pause },
          { name: "exhale", length: p.exhale },
          { name: "recover", length: p.recover },
        ],
      },
      "apex",
      "recover",
      [
        pose(
          {
            chest: [-p.lift, 0, 0],
            leftShoulder: [0, p.lift, 0],
            rightShoulder: [0, p.lift, 0],
          },
          "start",
          "apex",
          "apex",
          "exhale",
        ),
        pose(
          {
            chest: [p.slump, 0, 0],
            head: [p.slump, 0, 0],
            leftShoulder: [0, -p.slump, 0],
            rightShoulder: [0, -p.slump, 0],
          },
          "apex",
          "recover",
          "recover",
          "end",
        ),
        faceEnvelope(p.face, 1, "apex", "exhale", "recover", "end"),
      ],
      [],
    );
  }

  /** The seconds, sizes and face of a gasp. */
  export interface IGasp {
    /** Seconds of the sharp breath in. */
    rush: number;

    /** Seconds held. */
    hold: number;

    /** Seconds back. */
    recover: number;

    /** Degrees the chest fills and the shoulders rise. */
    lift: number;

    /** Degrees the head draws back. */
    recoil: number;

    /** The face. */
    face: IAutoMovieExpressionRecipe;

    /** A free hand flying to the mouth or the breastbone. Absent: none. */
    hand?: IHandAt;
  }

  /** A sharp shocked breath in, held and let go. */
  export function gasp(p: IGasp): IAutoMovieMotionHumanPlay {
    return play(
      "gasp",
      {
        phases: [
          { name: "rush", length: p.rush },
          { name: "frozen", length: p.hold, still: true },
          { name: "recover", length: p.recover },
        ],
      },
      "frozen",
      "recover",
      [
        pose(
          {
            chest: [-p.lift, 0, 0],
            head: [-p.recoil, 0, 0],
            leftShoulder: [0, p.lift, 0],
            rightShoulder: [0, p.lift, 0],
          },
          "start",
          "frozen",
          "recover",
          "end",
        ),
        faceEnvelope(p.face, 1, "start", "frozen", "recover", "end"),
        ...handAt(p.hand, "frozen", "recover"),
      ],
      p.hand === undefined ? [] : [p.hand.side],
    );
  }

  /** The seconds, sizes and face of a yawn. */
  export interface IYawn {
    /** Seconds in which the yawn builds. */
    build: number;

    /** Seconds at the widest. */
    hold: number;

    /** Seconds in which it closes. */
    close: number;

    /** Degrees the chest fills. */
    lift: number;

    /** Degrees the head tips back. */
    tip: number;

    /** The face at its widest. */
    face: IAutoMovieExpressionRecipe;

    /** The hand that covers the mouth. Absent: none. */
    cover?: AutoMovieHumanSide;
  }

  /** A slow yawn with its deep breath and the head tipping back. */
  export function yawn(p: IYawn): IAutoMovieMotionHumanPlay {
    return play("yawn", { phases: [
      { name: "build", length: p.build },
      { name: "wide", length: p.hold },
      { name: "close", length: p.close },
    ] }, "wide", "close", [
      pose({ chest: [-p.lift, 0, 0], head: [-p.tip, 0, 0] }, "start", "wide", "close", "end"),
      faceEnvelope(p.face, 1, "start", "wide", "close", "end"),
      ...handAt(p.cover === undefined ? undefined : { side: p.cover, region: "mouth" }, "wide", "close"),
    ], p.cover === undefined ? [] : [p.cover]);
  }

  /** A stretch of both arms overhead that a yawn may peak with. */
  export interface IMorningStretch {
    /** Seconds up to the top. */
    rise: number;

    /** Seconds at the top. */
    hold: number;

    /** Seconds back down. */
    fall: number;

    /** The posture at the top. */
    angles: Angles;

    /** The yawn that peaks with the arms. Absent: none. */
    face?: IAutoMovieExpressionRecipe;
  }

  /** Both arms up, the trunk drawn back and the yawn peaking with them. */
  export function morningStretchAndYawn(
    p: IMorningStretch,
  ): IAutoMovieMotionHumanPlay {
    const hands: AutoMovieHumanSide[] = ["left", "right"];
    return play("morningStretchAndYawn", { phases: [
      { name: "rise", length: p.rise },
      { name: "top", length: p.hold },
      { name: "fall", length: p.fall },
    ] }, "top", "fall", [
      pose(p.angles, "start", "top", "fall", "end"),
      ...hands.map((side) => AutoMovieMotionHumanHand.shape<string>({
        side, shape: "flat", start: "start", end: "end",
      })),
      ...(p.face === undefined ? [] : [faceEnvelope(p.face, 1, "start", "top", "fall", "end")]),
    ], hands);
  }

  /** The bursts of a cough or of a throat clearing. */
  export interface ICough {
    /** Seconds of the breath taken before the first burst. */
    inhale: number;

    /** Bursts, a whole number of at least one. */
    count: number;

    /** Seconds in which one burst jolts forward. */
    burst: number;

    /** Seconds in which it falls back before the next. */
    settle: number;

    /** Seconds back after the last. */
    recover: number;

    /** Degrees the chest and head jolt forward at each burst. */
    jolt: number;

    /** The face through the bursts. */
    face: IAutoMovieExpressionRecipe;

    /** The hand held before the mouth. Absent: none. */
    cover?: AutoMovieHumanSide;
  }

  /** A breath, then one or more jolting coughs behind a hand. */
  export function cough(p: ICough): IAutoMovieMotionHumanPlay {
    return jolts("cough", p);
  }

  /** A restrained pair of small pulses with the chin tucked. */
  export function clearThroat(p: ICough): IAutoMovieMotionHumanPlay {
    return jolts("clearThroat", p);
  }

  /** The three stages of a sneeze. */
  export interface ISneeze {
    /** Seconds in which it builds. */
    build: number;

    /** Seconds of the whip. */
    burst: number;

    /** Seconds of the sniffle and the way back. */
    recover: number;

    /** The posture drawn back while it builds. */
    back: Angles;

    /** The posture whipped forward by the burst. */
    whip: Angles;

    /** Sneezes in a row, a whole number of at least one. */
    count: number;

    /** The face of the build. */
    face: IAutoMovieExpressionRecipe;

    /** The face of the burst, with the eyes shut. */
    burstFace: IAutoMovieExpressionRecipe;

    /** The hand that takes the burst. Absent: none. */
    cover?: AutoMovieHumanSide;
  }

  /** A slow build back, a sharp forward whip with the eyes shut and a settle. */
  export function sneeze(p: ISneeze): IAutoMovieMotionHumanPlay {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    const work: Operation[] = [];
    const keys: IAutoMovieMotionHumanExpressionKey<string>[] = [];
    for (let index = 1; index <= p.count; ++index) {
      const build = `build${index}`;
      const whip = `whip${index}`;
      const rest = `recover${index}`;
      const next = index === p.count ? "end" : `build${index + 1}`;
      phases.push(
        { name: build, length: p.build },
        { name: whip, length: p.burst },
        { name: rest, length: p.recover },
      );
      work.push(
        pose(p.back, build, whip, whip, rest),
        pose(p.whip, whip, rest, rest, next),
      );
      keys.push(
        { time: build, target: p.face, weight: 0 },
        { time: whip, target: p.face, weight: 1 },
        { time: rest, target: p.burstFace, weight: 1 },
      );
    }
    keys.push({ time: "end", target: p.burstFace, weight: 0 });
    return play("sneeze", { phases }, "whip1", `recover${p.count}`, [
      ...work,
      AutoMovieMotionHumanFaceExpression.expression({ face: { type: "keys", keys } }),
      ...handAt(p.cover === undefined ? undefined : { side: p.cover, region: "mouth" }, "whip1", `recover${p.count}`),
    ], p.cover === undefined ? [] : [p.cover]);
  }

  /** The jolt of one hiccup. */
  export interface IHiccup {
    /** Seconds of the sharp rise. */
    jolt: number;

    /** Seconds of the snap shut. */
    snap: number;

    /** Seconds of the settle. */
    settle: number;

    /** Degrees the chest, shoulders and head jump. */
    lift: number;

    /** The startled face. */
    face: IAutoMovieExpressionRecipe;

    /** The blink of the snap. */
    blink: IAutoMovieExpressionRecipe;

    /** The embarrassed hand to the mouth. Absent: none. */
    cover?: AutoMovieHumanSide;
  }

  /** A sharp upward jolt of the chest and shoulders with a startled blink. */
  export function hiccup(p: IHiccup): IAutoMovieMotionHumanPlay {
    return play(
      "hiccup",
      {
        phases: [
          { name: "jolt", length: p.jolt },
          { name: "snap", length: p.snap },
          { name: "settle", length: p.settle },
        ],
      },
      "snap",
      "settle",
      [
        pose(
          {
            chest: [-p.lift, 0, 0],
            head: [-p.lift, 0, 0],
            leftShoulder: [0, p.lift, 0],
            rightShoulder: [0, p.lift, 0],
          },
          "start",
          "snap",
          "snap",
          "settle",
        ),
        AutoMovieMotionHumanFaceExpression.expression({
          face: {
            type: "keys",
            keys: [
              { time: "start", target: p.face, weight: 0 },
              { time: "snap", target: p.face, weight: 1 },
              { time: "settle", target: p.blink, weight: 1 },
              { time: "end", target: p.blink, weight: 0 },
            ],
          },
        }),
        ...handAt(p.cover === undefined ? undefined : { side: p.cover, region: "mouth" }, "snap", "settle"),
      ],
      p.cover === undefined ? [] : [p.cover],
    );
  }

  /** One hand on a hurt place. */
  export interface IHurtHand extends IHurtPlace {
    readonly side: AutoMovieHumanSide;
  }

  /** Hurt at places of the author's own, with the hands that guard them. */
  export interface IHurt {
    state: "hurt";

    /** The hands, each on its own place; none when the hands do not go there. */
    hands: readonly IHurtHand[];
  }

  /** A state of pain or distress and the hands that guard it. */
  export type IDistress = Phrase & {
    /** The guarding posture. */
    guard: Angles;

    /** The face. */
    face: IAutoMovieExpressionRecipe;
  } & (
    | { state: "stomachClutch" | "choking"; hold: number }
    | { state: "kneeInjury" | "ankleInjury"; side: AutoMovieHumanSide; hold: number }
    | (IBouts & { state: "coughingFit"; side: AutoMovieHumanSide })
    | (IBouts & { state: "nauseaRetch" })
    | (IHurt & { hold: number })
    | (IHurt & IBouts)
  );

  /** The repeated heaves that last as long as the state does. */
  export interface IBouts {
    /** Heaves, a whole number of at least one. */
    bouts: number;

    /** The posture each heave adds to the guard. */
    heave: Angles;

    /** Seconds in which one heave comes. */
    heaveSeconds: number;

    /** Seconds in which it eases before the next. */
    easeSeconds: number;
  }

  /**
   * Both hands on the hurt place over a guarding posture, one on either side of it: the
   * stomach, the throat, an injured knee or ankle. A person who retches has a hand on each
   * knee. A coughing fit raises a hand before the mouth and jolts the trunk on every bout,
   * and so does retching. `hurt` guards any other place with the hands it lists, and lasts
   * as long as `hold` or as its bouts.
   */
  export function painAndDistressStates(
    p: IDistress,
  ): IAutoMovieMotionHumanPlay {
    const hands: readonly IHurtHand[] = guarding(p);
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "approach", length: p.approach },
    ];
    const work: Operation[] = [];
    if ("bouts" in p) {
      for (let index = 1; index <= p.bouts; ++index) {
        phases.push(
          {
            name: index === 1 ? "grip" : `heave${index}`,
            length: p.heaveSeconds,
          },
          { name: `ease${index}`, length: p.easeSeconds },
        );
        work.push(
          pose(
            p.heave,
            index === 1 ? "grip" : `heave${index}`,
            `ease${index}`,
            `ease${index}`,
            index === p.bouts ? "release" : `heave${index + 1}`,
          ),
        );
      }
    } else phases.push({ name: "grip", length: p.hold });
    phases.push({ name: "release", length: p.recover });
    return play(
      "painAndDistressStates",
      { phases },
      "grip",
      "release",
      [
        pose(p.guard, "start", "grip", "release", "end"),
        ...work,
        faceEnvelope(p.face, 1, "start", "grip", "release", "end"),
        ...hands.map(guard),
      ],
      hands.map(({ side }) => side),
    );
  }

  type Angles = IAutoMovieMotionHumanPose.Angles;

  type Operation = IAutoMovieMotionHumanOperand;

  type Timing = IAutoMovieMotionHumanPhases.ISequence<string, string>;

  type Phrase = { approach: number; recover: number };

  function play(
    name: string, timing: Timing, decisive: string, cut: string,
    work: readonly Operation[], free: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({ require: { free } }),
        parts: [{ type: "inputs", name: "expression", over: ["base"] }],
        policy: {
          decisive,
          interrupts: {
            any: [
              { window: { start: cut, end: 1 }, kind: "inertialize", entry: 0 },
            ],
          },
        },
      },
      binding: { timing, groups: { expression: work } },
    };
  }

  function pose(
    angles: Angles,
    start: string,
    peak: string,
    leave: string,
    end: string,
  ): Operation {
    return AutoMovieMotionHumanPose.add<string>({
      angles,
      start,
      end,
      rise: { start, end: peak },
      fall: { start: leave, end },
    });
  }

  type Heave = Required<Pick<Angles, "chest" | "leftShoulder" | "rightShoulder">>;

  function pulses(
    p: IPhrase<Angles>, first: string, stem: string, last: string,
  ): { phases: IAutoMovieMotionHumanPhases.IPhase[]; work: Operation[] } {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "approach", length: p.approach, event: false },
    ];
    const work: Operation[] = [];
    let start = first;
    for (const [index, pulse] of p.pulses.entries()) {
      const peak = stem + (index + 1);
      const end = index + 1 === p.pulses.length
        ? last
        : "beatStart" + (index + 2);
      const beat = {
        type: "split",
        of: pulse.duration,
        lead: pulse.peak,
        exact: true,
      } as const;
      phases.push(
        {
          name: start,
          length: { ...beat, take: "lead" },
          event: start === first,
        },
        { name: peak, length: { ...beat, take: "rest" } },
      );
      work.push(pose(pulse.angles, start, peak, peak, end));
      start = end;
    }
    phases.push({ name: last, length: p.recover });
    return { phases, work };
  }

  /** The speak part of a voiced line, from the instant `start`. */
  function speaking(
    speech: IAutoMovieMotionSpeechLine | undefined,
    start: string,
  ): Operation[] {
    return speech === undefined
      ? []
      : [AutoMovieMotionHumanSpeech.speak({ start, speech })];
  }

  function visit(
    p: Phrase & { hold: number },
    first: string,
    last: string,
  ): Timing {
    return {
      phases: [
        { name: "approach", length: p.approach, event: false },
        { name: first, length: p.hold, still: true },
        { name: last, length: p.recover },
      ],
    };
  }

  /** A face at full weight from the first instant to the last, or none. */
  function faceOver(
    face: IAutoMovieExpressionRecipe | undefined, first: string, last: string,
  ): Operation[] {
    return face === undefined
      ? []
      : [faceEnvelope(face, 1, "start", first, last, "end")];
  }

  /** A hand to its place from the first instant to the last, or none. */
  function handAt(
    hand: IHandAt | undefined, first: string, last: string,
  ): Operation[] {
    return hand === undefined
      ? []
      : [
          AutoMovieMotionHumanReach.face<string>({
            side: hand.side,
            region: hand.region,
            contact: "cover",
            start: first,
            end: last,
          }),
        ];
  }

  function jolts(name: string, p: ICough): IAutoMovieMotionHumanPlay {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "inhale", length: p.inhale },
    ];
    const work: Operation[] = [];
    for (let index = 1; index <= p.count; ++index) {
      phases.push(
        { name: `jolt${index}`, length: p.burst },
        { name: `settle${index}`, length: p.settle },
      );
      work.push(
        pose(
          { chest: [p.jolt, 0, 0], head: [p.jolt, 0, 0] },
          `jolt${index}`,
          `settle${index}`,
          `settle${index}`,
          index === p.count ? "recover" : `jolt${index + 1}`,
        ),
      );
    }
    phases.push({ name: "recover", length: p.recover });
    return play(name, { phases }, "jolt1", "recover", [
      ...work,
      faceEnvelope(p.face, 1, "start", "jolt1", "recover", "end"),
      ...handAt(p.cover === undefined ? undefined : { side: p.cover, region: "mouth" }, "jolt1", "recover"),
    ], p.cover === undefined ? [] : [p.cover]);
  }

  /** One hand lies on its place from `grip` to `release`. */
  function guard({ side, target, surface = "palm" }: IHurtHand): Operation {
    return handGoal({
      side,
      surface,
      target,
      align: "contact",
      touch: true,
      start: "grip",
      end: "release",
    });
  }

  /** The hands of a state, each on its own side of the place. */
  function guarding(p: IDistress): readonly IHurtHand[] {
    if (p.state === "hurt") return p.hands;
    if (p.state === "coughingFit")
      return [{ side: p.side, target: { type: "site", site: "mouth" } }];
    return (["left", "right"] as const).map((side) => ({
      side,
      target: clutched(p, side),
    }));
  }

  /** Where each hand of a state that takes both lies. */
  function clutched(
    p: Exclude<IDistress, { state: "hurt" | "coughingFit" }>, side: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTarget {
    switch (p.state) {
      // The palms on either flank of the stomach, the fingers over it toward each other.
      case "stomachClutch":
        return laidPlace(side, {
          region: side === "left" ? "spleen" : "liver",
          link: "chest",
          normal: { x: 0, y: 0, z: 1 },
          fingers: { x: -1, y: -0.1, z: 0 },
        });
      // The palms on either side of the throat, the fingers round the neck.
      case "choking":
        return laidPlace(side, {
          region: sided("neck", side),
          link: "chest",
          normal: { x: 0.8, y: 0, z: 0.6 },
          fingers: { x: 0, y: 0.5, z: -0.87 },
        });
      case "kneeInjury":
      case "ankleInjury": {
        const knee: boolean = p.state === "kneeInjury";
        return {
          type: "place",
          name: "segmentSkin",
          bone: `${p.side}${knee ? "UpperLeg" : "LowerLeg"}`,
          child: `${p.side}${knee ? "LowerLeg" : "Foot"}`,
          outward: { x: side === "left" ? 1 : -1, y: 0, z: 0 },
          inset: knee ? 0.1 : 0.25,
        };
      }
      case "nauseaRetch":
        return { type: "site", site: sided("knee", side) };
    }
  }

  /** Faces of voiced and breathing acts. The weights are authored choices. */
  export const FACES = {
    /** A warm, eye-crinkling laugh. */
    warm: facialRecipe("warmLaugh", {
      mouthSmileLeft: 0.8, mouthSmileRight: 0.8, cheekSquintLeft: 0.7, cheekSquintRight: 0.7,
      eyeSquintLeft: 0.45, eyeSquintRight: 0.45, browInnerUp: 0.2,
    }),
    /** A small pleased laugh. */
    chuckle: facialRecipe("chuckle", {
      mouthSmileLeft: 0.55, mouthSmileRight: 0.55, cheekSquintLeft: 0.45, cheekSquintRight: 0.45,
      eyeSquintLeft: 0.3, eyeSquintRight: 0.3,
    }),
    /** A helpless belly laugh. */
    belly: facialRecipe("bellyLaugh", {
      mouthSmileLeft: 0.9, mouthSmileRight: 0.9, cheekSquintLeft: 0.9, cheekSquintRight: 0.9,
      eyeSquintLeft: 0.9, eyeSquintRight: 0.9, browInnerUp: 0.35,
    }),
    /** A nervous one. */
    nervous: facialRecipe("nervousLaugh", {
      mouthSmileLeft: 0.5, mouthSmileRight: 0.5, eyeSquintLeft: 0.6, eyeSquintRight: 0.6,
      browInnerUp: 0.45,
    }),
    /** A scornful puff. */
    scoff: facialRecipe("scoff", {
      mouthSmileLeft: 0.4, noseSneerLeft: 0.35, mouthDimpleLeft: 0.4,
    }),
    /** A quiet weeping face. */
    weep: facialRecipe("weep", {
      browInnerUp: 0.85, mouthFrownLeft: 0.6, mouthFrownRight: 0.6, chinDimple: 0.5,
      eyeSquintLeft: 0.4, eyeSquintRight: 0.4,
    }),
    /** A sob with the eyes squeezed. */
    sob: facialRecipe("sob", {
      browInnerUp: 0.9, eyeSquintLeft: 0.85, eyeSquintRight: 0.85, eyeBlinkLeft: 0.7,
      eyeBlinkRight: 0.7, mouthFrownLeft: 0.75, mouthFrownRight: 0.75, mouthStretchLeft: 0.4,
      mouthStretchRight: 0.4, chinDimple: 0.55,
    }),
    /** A small sniff with the upper lip lifting. */
    sniffle: facialRecipe("sniffle", {
      noseSneerLeft: 0.3, noseSneerRight: 0.3, mouthUpperUpLeft: 0.2, mouthUpperUpRight: 0.2,
      eyeSquintLeft: 0.25, eyeSquintRight: 0.25,
    }),
    /** A strained shout. */
    shout: facialRecipe("shout", {
      mouthUpperUpLeft: 0.7, mouthUpperUpRight: 0.7, mouthLowerDownLeft: 0.6, mouthLowerDownRight: 0.6,
      nostrilDilateLeft: 0.6, nostrilDilateRight: 0.6, browDownLeft: 0.7, browDownRight: 0.7,
      neckTensionLeft: 0.85, neckTensionRight: 0.85, jawOpen: 0.75,
    }),
    /** A scream of terror. */
    scream: facialRecipe("scream", {
      browInnerUp: 0.85, eyeWideLeft: 0.85, eyeWideRight: 0.85, mouthStretchLeft: 0.6,
      mouthStretchRight: 0.6, neckTensionLeft: 0.85, neckTensionRight: 0.85, jawOpen: 0.95,
    }),
    /** A sung note. */
    sing: facialRecipe("sing", { jawOpen: 0.6, mouthFunnel: 0.3, browInnerUp: 0.3 }),
    /** A yawn at its widest. */
    yawn: facialRecipe("yawn", {
      jawOpen: 0.9, mouthFunnel: 0.4, eyeSquintLeft: 0.8, eyeSquintRight: 0.8,
      eyeBlinkLeft: 0.6, eyeBlinkRight: 0.6, browInnerUp: 0.3,
    }),
    /** A hard squeeze of a cough. */
    cough: facialRecipe("cough", {
      eyeSquintLeft: 0.7, eyeSquintRight: 0.7, eyeBlinkLeft: 0.6, eyeBlinkRight: 0.6,
      browDownLeft: 0.4, browDownRight: 0.4, jawOpen: 0.3,
    }),
    /** A barely parted mouth. */
    throat: facialRecipe("clearThroat", { jawOpen: 0.08, mouthPressLeft: 0.2, mouthPressRight: 0.2 }),
    /** The face before a sneeze. */
    sneezeBuild: facialRecipe("sneezeBuild", {
      eyeSquintLeft: 0.6, eyeSquintRight: 0.6, noseSneerLeft: 0.5, noseSneerRight: 0.5,
      jawOpen: 0.35, browInnerUp: 0.3,
    }),
    /** The burst of a sneeze with the eyes shut. */
    sneezeBurst: facialRecipe("sneezeBurst", {
      eyeBlinkLeft: 1, eyeBlinkRight: 1, cheekSquintLeft: 0.7, cheekSquintRight: 0.7, jawOpen: 0.1,
    }),
    /** The wide eyes of a hiccup. */
    hiccup: facialRecipe("hiccup", { eyeWideLeft: 0.3, eyeWideRight: 0.3, jawOpen: 0.2 }),
    /** The quick blink after it. */
    hiccupBlink: facialRecipe("hiccupBlink", { eyeBlinkLeft: 1, eyeBlinkRight: 1 }),
    /** A choking strain. */
    choke: facialRecipe("choke", {
      eyeWideLeft: 0.8, eyeWideRight: 0.8, jawOpen: 0.4, browInnerUp: 0.7,
      neckTensionLeft: 0.85, neckTensionRight: 0.85,
    }),
    /** A sharp intake of shock. */
    gaspShock: facialRecipe("gaspShock", {
      eyeWideLeft: 0.85, eyeWideRight: 0.85, browInnerUp: 0.8, browOuterUpLeft: 0.8,
      browOuterUpRight: 0.8, jawOpen: 0.55, mouthFunnel: 0.25,
    }),
    /** A gasp of fear. */
    gaspFear: facialRecipe("gaspFear", {
      eyeWideLeft: 0.85, eyeWideRight: 0.85, browInnerUp: 0.85, browDownLeft: 0.3,
      browDownRight: 0.3, jawOpen: 0.45, mouthStretchLeft: 0.4, mouthStretchRight: 0.4,
    }),
    /** A gasp of delight. */
    gaspDelight: facialRecipe("gaspDelight", {
      eyeWideLeft: 0.7, eyeWideRight: 0.7, browInnerUp: 0.8, browOuterUpLeft: 0.6,
      browOuterUpRight: 0.6, jawOpen: 0.55, mouthSmileLeft: 0.4, mouthSmileRight: 0.4,
    }),
    /** A soft relieved breath out. */
    sighRelieved: facialRecipe("sighRelieved", { mouthSmileLeft: 0.3, mouthSmileRight: 0.3, mouthFunnel: 0.15 }),
    /** A sharp annoyed one. */
    sighExasperated: facialRecipe("sighExasperated", {
      browDownLeft: 0.35, browDownRight: 0.35, mouthFunnel: 0.2, eyeLookUpLeft: 0.6, eyeLookUpRight: 0.6,
    }),
    /** A weary one. */
    sighWeary: facialRecipe("sighWeary", { eyeBlinkLeft: 0.7, eyeBlinkRight: 0.7, jawOpen: 0.1 }),
    /** A wistful one. */
    sighWistful: facialRecipe("sighWistful", { eyeLookDownLeft: 0.4, eyeLookDownRight: 0.4, mouthFunnel: 0.15 }),
    /** A retching grimace. */
    retch: facialRecipe("retch", {
      mouthUpperUpLeft: 0.5, mouthUpperUpRight: 0.5, browDownLeft: 0.5, browDownRight: 0.5,
      eyeSquintLeft: 0.7, eyeSquintRight: 0.7, jawOpen: 0.4, tongueOut: 0.2,
    }),
    /** A pained squeeze. */
    pain: facialRecipe("pain", {
      browDownLeft: 0.7, browDownRight: 0.7, eyeSquintLeft: 0.8, eyeSquintRight: 0.8,
      cheekSquintLeft: 0.6, cheekSquintRight: 0.6, mouthStretchLeft: 0.5, mouthStretchRight: 0.5,
      jawOpen: 0.2,
    }),
  } as const;

  /** Sighs by mood. The seconds and degrees are authored choices. */
  export const SIGHS = {
    relieved: {
      inhale: 0.7,
      pause: 0.15,
      exhale: 1.4,
      recover: 0.5,
      lift: 4,
      slump: 3,
      face: FACES.sighRelieved,
    },
    exasperated: {
      inhale: 0.6,
      pause: 0.15,
      exhale: 1,
      recover: 0.4,
      lift: 5,
      slump: 3,
      face: FACES.sighExasperated,
    },
    weary: {
      inhale: 0.8,
      pause: 0.15,
      exhale: 1.6,
      recover: 0.6,
      lift: 4,
      slump: 4,
      face: FACES.sighWeary,
    },
    wistful: {
      inhale: 0.9,
      pause: 0.15,
      exhale: 1.5,
      recover: 0.7,
      lift: 3.5,
      slump: 2,
      face: FACES.sighWistful,
    },
  } as const satisfies Record<string, ISigh>;

  /** Gasps by cause. The seconds and degrees are authored choices. */
  export const GASPS = {
    shock: {
      rush: 0.2,
      hold: 0.45,
      recover: 0.6,
      lift: 5,
      recoil: 4,
      face: FACES.gaspShock,
    },
    fear: {
      rush: 0.18,
      hold: 0.6,
      recover: 0.7,
      lift: 5,
      recoil: 6,
      face: FACES.gaspFear,
    },
    delight: {
      rush: 0.25,
      hold: 0.3,
      recover: 0.5,
      lift: 4,
      recoil: 2,
      face: FACES.gaspDelight,
    },
  } as const satisfies Record<string, IGasp>;

  /** A yawn. Authored choices. */
  export const YAWN = {
    build: 1.5,
    hold: 0.8,
    close: 1,
    lift: 5,
    tip: 8,
    face: FACES.yawn,
  } as const satisfies IYawn;

  /** The stretch of waking. Authored choices. */
  export const MORNING_STRETCH = {
    rise: 1.6,
    hold: 1,
    fall: 1.4,
    angles: {
      leftUpperArm: [160, 0, 0],
      rightUpperArm: [160, 0, 0],
      chest: [-6, 0, 0],
      head: [-8, 0, 0],
    },
    face: FACES.yawn,
  } as const satisfies IMorningStretch;

  /** Coughs by severity and a throat clearing. Authored choices. */
  export const COUGHS = {
    mild: {
      inhale: 0.2,
      count: 1,
      burst: 0.15,
      settle: 0.15,
      recover: 0.4,
      jolt: 8,
      face: FACES.cough,
    },
    dry: {
      inhale: 0.2,
      count: 2,
      burst: 0.13,
      settle: 0.13,
      recover: 0.5,
      jolt: 10,
      face: FACES.cough,
    },
    fit: {
      inhale: 0.25,
      count: 3,
      burst: 0.12,
      settle: 0.12,
      recover: 0.8,
      jolt: 14,
      face: FACES.cough,
    },
    throat: {
      inhale: 0.15,
      count: 2,
      burst: 0.09,
      settle: 0.09,
      recover: 0.4,
      jolt: 4,
      face: FACES.throat,
    },
  } as const satisfies Record<string, ICough>;

  /** A sneeze. Authored choices. */
  export const SNEEZE = {
    build: 0.95,
    burst: 0.18,
    recover: 0.8,
    count: 1,
    back: { head: [-15, 0, 0], chest: [-7.5, 0, 0] },
    whip: {
      head: [14, 0, 0],
      chest: [14, 0, 0],
      leftShoulder: [0, 3.5, 0],
      rightShoulder: [0, 3.5, 0],
    },
    face: FACES.sneezeBuild,
    burstFace: FACES.sneezeBurst,
  } as const satisfies ISneeze;

  /** A hiccup. Authored choices. */
  export const HICCUP = {
    jolt: 0.1,
    snap: 0.25,
    settle: 0.35,
    lift: 4,
    face: FACES.hiccup,
    blink: FACES.hiccupBlink,
  } as const satisfies IHiccup;

  /**
   * Pulse phrases of the laugh styles, each burst smaller and longer than the
   * one before. The seconds and degrees are authored choices.
   */
  export const LAUGHS = {
    chuckle: {
      approach: 0.15,
      recover: 0.6,
      face: FACES.chuckle,
      pulses: [
        {
          duration: 0.28,
          peak: 0.12,
          angles: {
            jaw: [8, 0, 0],
            chest: [3, 0, 0],
            leftShoulder: [0, 3, 0],
            rightShoulder: [0, 3, 0],
          },
        },
        {
          duration: 0.3,
          peak: 0.13,
          angles: {
            jaw: [7, 0, 0],
            chest: [2.5, 0, 0],
            leftShoulder: [0, 2.5, 0],
            rightShoulder: [0, 2.5, 0],
          },
        },
        {
          duration: 0.34,
          peak: 0.15,
          angles: {
            jaw: [5, 0, 0],
            chest: [2, 0, 0],
            leftShoulder: [0, 2, 0],
            rightShoulder: [0, 2, 0],
          },
        },
      ],
    },
    giggle: {
      approach: 0.15,
      recover: 0.5,
      face: FACES.chuckle,
      pulses: [
        {
          duration: 0.18,
          peak: 0.08,
          angles: {
            jaw: [10, 0, 0],
            chest: [2, 0, 0],
            leftShoulder: [0, 8, 0],
            rightShoulder: [0, 8, 0],
          },
        },
        {
          duration: 0.18,
          peak: 0.08,
          angles: {
            jaw: [9, 0, 0],
            chest: [2, 0, 0],
            leftShoulder: [0, 8, 0],
            rightShoulder: [0, 8, 0],
          },
        },
        {
          duration: 0.2,
          peak: 0.09,
          angles: {
            jaw: [8, 0, 0],
            chest: [2, 0, 0],
            leftShoulder: [0, 7, 0],
            rightShoulder: [0, 7, 0],
          },
        },
        {
          duration: 0.22,
          peak: 0.1,
          angles: {
            jaw: [6, 0, 0],
            chest: [2, 0, 0],
            leftShoulder: [0, 5, 0],
            rightShoulder: [0, 5, 0],
          },
        },
      ],
    },
    warmLaugh: {
      approach: 0.15,
      recover: 0.7,
      face: FACES.warm,
      pulses: [
        {
          duration: 0.22,
          peak: 0.09,
          angles: {
            jaw: [18, 0, 0],
            chest: [5, 0, 0],
            leftShoulder: [0, 6, 0],
            rightShoulder: [0, 6, 0],
          },
        },
        {
          duration: 0.23,
          peak: 0.1,
          angles: {
            jaw: [16, 0, 0],
            chest: [4.5, 0, 0],
            leftShoulder: [0, 5, 0],
            rightShoulder: [0, 5, 0],
          },
        },
        {
          duration: 0.25,
          peak: 0.11,
          angles: {
            jaw: [14, 0, 0],
            chest: [3.5, 0, 0],
            leftShoulder: [0, 4, 0],
            rightShoulder: [0, 4, 0],
          },
        },
        {
          duration: 0.28,
          peak: 0.12,
          angles: {
            jaw: [10, 0, 0],
            chest: [2.5, 0, 0],
            leftShoulder: [0, 3, 0],
            rightShoulder: [0, 3, 0],
          },
        },
      ],
    },
    bellyLaugh: {
      approach: 0.15,
      recover: 0.8,
      face: FACES.belly,
      pulses: [
        {
          duration: 0.26,
          peak: 0.11,
          angles: {
            jaw: [24, 0, 0],
            chest: [10, 0, 0],
            leftShoulder: [0, 8, 0],
            rightShoulder: [0, 8, 0],
          },
        },
        {
          duration: 0.27,
          peak: 0.12,
          angles: {
            jaw: [22, 0, 0],
            chest: [9, 0, 0],
            leftShoulder: [0, 8, 0],
            rightShoulder: [0, 8, 0],
          },
        },
        {
          duration: 0.28,
          peak: 0.12,
          angles: {
            jaw: [20, 0, 0],
            chest: [8, 0, 0],
            leftShoulder: [0, 7, 0],
            rightShoulder: [0, 7, 0],
          },
        },
        {
          duration: 0.32,
          peak: 0.14,
          angles: {
            jaw: [16, 0, 0],
            chest: [6, 0, 0],
            leftShoulder: [0, 5, 0],
            rightShoulder: [0, 5, 0],
          },
        },
      ],
    },
    nervousLaugh: {
      approach: 0.15,
      recover: 0.3,
      face: FACES.nervous,
      pulses: [
        {
          duration: 0.2,
          peak: 0.09,
          angles: {
            jaw: [9, 0, 0],
            chest: [3, 0, 0],
            leftShoulder: [0, 6, 0],
            rightShoulder: [0, 6, 0],
          },
        },
        {
          duration: 0.2,
          peak: 0.09,
          angles: {
            jaw: [7, 0, 0],
            chest: [2.5, 0, 0],
            leftShoulder: [0, 5, 0],
            rightShoulder: [0, 5, 0],
          },
        },
      ],
    },
    scoff: {
      approach: 0.15,
      recover: 0.4,
      face: FACES.scoff,
      pulses: [
        {
          duration: 0.34,
          peak: 0.1,
          angles: {
            jaw: [6, 0, 0],
            chest: [4, 0, 0],
            leftShoulder: [0, 5, 0],
            rightShoulder: [0, 5, 0],
          },
        },
      ],
    },
  } as const satisfies Record<string, ILaugh>;

  /** Sobbing phrases by style. The seconds and degrees are authored choices. */
  export const CRIES = {
    sniffle: {
      approach: 0.4,
      recover: 0.6,
      face: FACES.sniffle,
      hands: { action: "none" },
      pulses: [
        {
          duration: 0.6,
          peak: 0.15,
          angles: {
            chest: [-3, 0, 0],
            leftShoulder: [0, 4, 0],
            rightShoulder: [0, 4, 0],
          },
        },
      ],
    },
    quietWeep: {
      approach: 0.6,
      recover: 1,
      face: FACES.weep,
      hands: { action: "coverCheek", side: "right" },
      pulses: [
        {
          duration: 1.2,
          peak: 0.5,
          angles: {
            chest: [6, 0, 0],
            leftShoulder: [0, 4, 0],
            rightShoulder: [0, 4, 0],
          },
        },
        {
          duration: 1.4,
          peak: 0.6,
          angles: {
            chest: [7, 0, 0],
            leftShoulder: [0, 4, 0],
            rightShoulder: [0, 4, 0],
          },
        },
      ],
    },
    sob: {
      approach: 0.5,
      recover: 0.9,
      face: FACES.sob,
      hands: { action: "coverCheek", side: "right" },
      pulses: [
        {
          duration: 0.45,
          peak: 0.15,
          angles: {
            chest: [-5, 0, 0],
            leftShoulder: [0, 10, 0],
            rightShoulder: [0, 10, 0],
          },
        },
        {
          duration: 0.3,
          peak: 0.12,
          angles: {
            chest: [-4, 0, 0],
            leftShoulder: [0, 8, 0],
            rightShoulder: [0, 8, 0],
          },
        },
        {
          duration: 0.8,
          peak: 0.3,
          angles: {
            chest: [10, 0, 0],
            leftShoulder: [0, 3, 0],
            rightShoulder: [0, 3, 0],
          },
        },
      ],
    },
    breakdown: {
      approach: 0.8,
      recover: 1.2,
      face: FACES.sob,
      hands: { action: "coverFace" },
      pulses: [
        {
          duration: 0.6,
          peak: 0.2,
          angles: {
            chest: [18, 0, 0],
            leftShoulder: [0, 10, 0],
            rightShoulder: [0, 10, 0],
          },
        },
        {
          duration: 0.7,
          peak: 0.25,
          angles: {
            chest: [20, 0, 0],
            leftShoulder: [0, 9, 0],
            rightShoulder: [0, 9, 0],
          },
        },
        {
          duration: 0.9,
          peak: 0.3,
          angles: {
            chest: [16, 0, 0],
            leftShoulder: [0, 8, 0],
            rightShoulder: [0, 8, 0],
          },
        },
      ],
    },
  } as const satisfies Record<string, ICry>;

  /** Voiced acts by kind. The seconds and degrees are authored choices. */
  export const VOCALS = {
    shout: {
      kind: "shout",
      approach: 0.35,
      hold: 0.9,
      recover: 0.6,
      angles: { jaw: [24, 0, 0], head: [-6, 0, 0], chest: [-4, 0, 0] },
      face: FACES.shout,
    },
    scream: {
      kind: "scream",
      approach: 0.25,
      hold: 1.2,
      recover: 0.8,
      angles: { jaw: [29, 0, 0], head: [-10, 0, 0], chest: [-6, 0, 0] },
      face: FACES.scream,
    },
    callOut: {
      kind: "callOut",
      approach: 0.4,
      hold: 1,
      recover: 0.6,
      cupped: "both",
      angles: { jaw: [18, 0, 0], head: [-4, 0, 0], chest: [-4, 0, 0] },
      face: FACES.shout,
    },
    sing: {
      kind: "sing",
      approach: 0.5,
      hold: 2,
      recover: 0.8,
      angles: { jaw: [14, 0, 0], head: [-5, 0, 0], chest: [-5, 0, 0] },
      face: FACES.sing,
    },
  } as const satisfies Record<VocalKind, IVocalize>;

  /** Guarding postures of the distress states. Authored choices. */
  export const DISTRESS = {
    stomachClutch: {
      state: "stomachClutch",
      approach: 0.6,
      hold: 2,
      recover: 0.8,
      face: FACES.pain,
      guard: { spine: [20, 0, 0], chest: [18, 0, 0], head: [8, 0, 0] },
    },
    choking: {
      state: "choking",
      approach: 0.3,
      hold: 2.5,
      recover: 0.6,
      face: FACES.choke,
      guard: { neck: [12, 0, 0], head: [-6, 0, 0] },
    },
    kneeInjury: {
      state: "kneeInjury",
      side: "right",
      approach: 0.8,
      hold: 2.5,
      recover: 1,
      face: FACES.pain,
      guard: { spine: [40, 0, 0], chest: [25, 0, 0] },
    },
    ankleInjury: {
      state: "ankleInjury",
      side: "right",
      approach: 0.9,
      hold: 2.5,
      recover: 1,
      face: FACES.pain,
      guard: { spine: [45, 0, 0], chest: [28, 0, 0] },
    },
    coughingFit: {
      state: "coughingFit",
      side: "right",
      bouts: 4,
      heaveSeconds: 0.25,
      easeSeconds: 0.25,
      approach: 0.4,
      recover: 1,
      face: FACES.cough,
      guard: { chest: [8, 0, 0], head: [6, 0, 0] },
      heave: { chest: [12, 0, 0], head: [8, 0, 0] },
    },
    nauseaRetch: {
      state: "nauseaRetch",
      bouts: 3,
      heaveSeconds: 0.45,
      easeSeconds: 0.45,
      approach: 0.9,
      recover: 1.2,
      face: FACES.retch,
      guard: { spine: [30, 0, 0], chest: [20, 0, 0], head: [15, 0, 0] },
      heave: { spine: [10, 0, 0], chest: [8, 0, 0] },
    },
  } as const satisfies Record<string, IDistress>;
}
