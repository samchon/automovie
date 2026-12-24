import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { faceFrame } from "../../../internal/gesture/faceFrame";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handGesture } from "../../../internal/gesture/handGesture";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { handPlace } from "../../../internal/gesture/handPlace";
import { ledPhrase } from "../../../internal/gesture/ledPhrase";
import { twoStepGesture } from "../../../internal/gesture/twoStepGesture";
import { wornBeat } from "../../../internal/habit/wornBeat";
import { PINCHING } from "../../../internal/hand/PINCHING";
import { handDigits } from "../../../internal/hand/handDigits";
import { materialGrip } from "../../../internal/play/materialGrip";
import { sided } from "../../../internal/social-act/sided";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

type Hand = IHandPhrase.IHand;
type Beat = IHandPhrase.IBeat;
type Gesture = handGesture.IGesture;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * What people do with their own hair, clothes and skin without thinking about it.
 *
 * Each act plays over whatever stand, seat or walk the performer entered on. Glasses, hats,
 * ties and other worn props move with the hand, and so does a lock of hair, a scarf or
 * another soft thing whose place the act is given. Hair and cloth that no parameter names
 * stay, and the hands go along them. Named manners are exported values spread into the
 * parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanHabit.tuckHair({
 *     ...AutoMovieMotionHumanHabit.TUCKS.shy, hand: "right", approach: 0.4,
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanHabit {
  /**
   * Sweep a lock of hair from the temple over the ear and behind it.
   *
   * @param props The hand, the cant of the head and the times.
   * @returns The play. The fingers are at the temple at `gathered`, over the ear at
   *   `stroke` and behind it on the neck at `tucked`.
   */
  export function tuckHair(props: ITuckHair): IAutoMovieMotionHumanPlay {
    const { hand, locks = {}, over = PLACES.overEar, fingers = FINGERS.sweeping, tiltDegrees, sweep, finish, approach, hold, retract, manner, body } = props;
    const sides: readonly AutoMovieHumanSide[] = hand === "both"
      ? SIDES
      : [hand];
    const each = (
      at: (side: AutoMovieHumanSide) => Omit<Hand, "side">,
    ): readonly Hand[] =>
      sides.map((side) => ({ side, surface: "indexPad", ...at(side) }));
    return gesturePlay(
      "tuckHair",
      ledPhrase(
        {
          beats: [
            {
              name: "gathered",
              hands: each((side) => ({
                at: site(sided("temple", side)),
                touch: true,
                fingers,
              })),
              ...(approach === undefined ? {} : { approach }),
            },
            {
              name: "stroke",
              approach: sweep,
              hands: each(() => ({ at: over })),
            },
            {
              name: "tucked",
              approach: finish,
              hands: each((side) => ({
                at: site(sided("neck", side)),
                touch: true,
              })),
              ...(hold === undefined ? {} : { hold }),
            },
          ],
          ...(retract === undefined ? {} : { retract }),
          ...(manner === undefined ? {} : { manner }),
        },
        ledFrom(sides, locks, "gathered", "tucked"),
      ),
      "stroke",
      besides({
        ...body,
        reached: "gathered",
        leave: hold === undefined ? "tucked" : "tuckedLeave",
        ...(hand === "both" ? {} : { angles: { ...body?.angles, head: [0, toward(hand, tiltDegrees), 0] } }),
      }),
    );
  }

  /** The place of a lock of hair, a soft cord or cloth, that each hand holds. */
  export type Locks = Readonly<Partial<Record<AutoMovieHumanSide, ledPhrase.ISoftHold>>>;

  /** The parameters of {@link tuckHair}. */
  export interface ITuckHair extends Gesture {
    /** The hand, and the ear on its side; `both` sweeps behind both ears. */
    readonly hand: AutoMovieHumanSide | "both";

    /**
     * The lock each hand takes at the temple and lets go behind the ear, such as a cord
     * whose root is anchored to the head. The hair stays when absent.
     */
    readonly locks?: Locks;

    /** Where each hand passes the ear; `PLACES.overEar` when absent. */
    readonly over?: IHandPlace;

    /** How the fingers are bent; `FINGERS.sweeping` when absent. */
    readonly fingers?: handDigits.Fingers;

    /** Degrees the head bends toward that hand; it stays upright for both. */
    readonly tiltDegrees: number;

    /**
     * Seconds from the temple over the ear.
     *
     * @exclusiveMinimum 0
     */
    readonly sweep: number;

    /**
     * Seconds from there down behind it.
     *
     * @exclusiveMinimum 0
     */
    readonly finish: number;
  }

  /** The hands that have a lock keep it from one beat to another. */
  function ledFrom(
    sides: readonly AutoMovieHumanSide[],
    locks: Locks,
    from: string,
    to: string,
  ): readonly ledPhrase.ILead[] {
    return sides.flatMap((side) => {
      const lock = locks[side];
      return lock === undefined ? [] : [{ ...lock, side, from, to }];
    });
  }

  /** Tucks by their mood. The numbers are authored choices. */
  export const TUCKS = {
    practical: { tiltDegrees: 6, sweep: 0.3, finish: 0.2 },
    shy: {
      tiltDegrees: 10,
      sweep: 0.45,
      finish: 0.35,
      hold: 0.3,
      body: { face: GESTURE_FACES.sheepish },
    },
    flirtatious: {
      tiltDegrees: 8,
      sweep: 0.6,
      finish: 0.5,
      hold: 0.4,
      body: { face: GESTURE_FACES.sly },
    },
  } as const satisfies Record<string, Omit<ITuckHair, "hand">>;

  /**
   * Toss the hair back: the head dips and whips round and up.
   *
   * Hair staged as soft cords anchored to the head swings after it by its own weight.
   *
   * @param props The side, the angles and the times.
   * @returns The play. The head is lowest at `dipped`, thrown at `stroke` and settles from
   *   `strokeLeave` on.
   */
  export function hairFlip(props: IHairFlip): IAutoMovieMotionHumanPlay {
    const { toward: side, dipDegrees, turnDegrees, tiltDegrees, liftDegrees, dip, whip, hold, settle, manner, body } = props;
    return gesturePlay(
      "hairFlip",
      handPhrase({
        beats: [
          { name: "dipped", hands: [], approach: dip },
          { name: "stroke", hands: [], approach: whip, hold },
        ],
        retract: settle,
        ...(manner === undefined ? {} : { manner }),
      }),
      "stroke",
      [
        AutoMovieMotionHumanPose.add<string>({
          angles: { head: [dipDegrees, 0, 0] },
          start: "start",
          end: "stroke",
          rise: { start: "start", end: "dipped" },
          fall: { start: "dipped", end: "stroke" },
        }),
        AutoMovieMotionHumanPose.add<string>({
          angles: {
            head: [
              -liftDegrees,
              toward(side, tiltDegrees),
              side === "left" ? turnDegrees : -turnDegrees,
            ],
          },
          start: "dipped",
          end: "end",
          rise: { start: "dipped", end: "stroke" },
          fall: { start: "strokeLeave", end: "end" },
        }),
        ...besides({ ...body, start: "dipped", reached: "stroke", leave: "strokeLeave" }),
      ],
    );
  }

  /** The parameters of {@link hairFlip}. */
  export interface IHairFlip extends Pick<Gesture, "manner" | "body"> {
    /** The side the face is thrown to. */
    readonly toward: AutoMovieHumanSide;

    /** Degrees the head goes down first. */
    readonly dipDegrees: number;

    /** Degrees it is thrown round, bent to that side and thrown up. */
    readonly turnDegrees: number;
    readonly tiltDegrees: number;
    readonly liftDegrees: number;

    /**
     * Seconds down.
     *
     * @exclusiveMinimum 0
     */
    readonly dip: number;

    /**
     * Seconds of the throw.
     *
     * @exclusiveMinimum 0
     */
    readonly whip: number;

    /**
     * Seconds the head stays there.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;
  }

  /** Tosses by their mood. The numbers are authored choices. */
  export const FLIPS = {
    confident: {
      dipDegrees: 12,
      turnDegrees: 30,
      tiltDegrees: 10,
      liftDegrees: 8,
      dip: 0.25,
      whip: 0.28,
      hold: 0.35,
      settle: 0.5,
      body: { face: GESTURE_FACES.sly },
    },
    impatient: {
      dipDegrees: 8,
      turnDegrees: 25,
      tiltDegrees: 6,
      liftDegrees: 5,
      dip: 0.15,
      whip: 0.28,
      hold: 0.15,
      settle: 0.35,
      body: { face: GESTURE_FACES.impatient },
    },
  } as const satisfies Record<string, Omit<IHairFlip, "toward">>;

  /**
   * Comb the hair back with the fingers, from the forehead over the crown to the neck.
   *
   * @param props The hands and the times.
   * @returns The play. The fingers are at the hairline at `open`, on the crown at `stroke`
   *   and at the back of the neck at `swept`.
   */
  export function brushHairBack(props: IBrushHair): IAutoMovieMotionHumanPlay {
    const { sides, locks = {}, beside = PLACES.besideCrown, fingers = FINGERS.combing, comb, rest, finish, approach, hold, retract, manner, body } = props;
    /** One hand goes over the middle of the head, two go beside each other. */
    const each = (
      middle: AutoMovieHumanoidRegion,
      aside: (side: AutoMovieHumanSide) => Hand["at"],
      touch: true | undefined,
    ): readonly Hand[] =>
      sides.map((side) => ({
        side,
        surface: "middlePad",
        fingers,
        ...(sides.length === 1 ? { at: site(middle), touch: true } : { at: aside(side), ...(touch === undefined ? {} : { touch }) }),
      }));
    return gesturePlay(
      "brushHairBack",
      ledPhrase(
        {
          beats: [
            {
              name: "open",
              hands: each(
                "forehead",
                (side) => site(sided("temple", side)),
                true,
              ),
              ...(approach === undefined ? {} : { approach }),
            },
            {
              name: "stroke",
              approach: comb,
              hands: each("crown", () => beside, undefined),
              ...(rest === undefined ? {} : { hold: rest }),
            },
            {
              name: "swept",
              approach: finish,
              hands: each("nape", (side) => site(sided("neck", side)), true),
              ...(hold === undefined ? {} : { hold }),
            },
          ],
          ...(retract === undefined ? {} : { retract }),
          ...(manner === undefined ? {} : { manner }),
        },
        ledFrom(sides, locks, "open", "swept"),
      ),
      "stroke",
      besides({
        ...body,
        reached: "open",
        leave: hold === undefined ? "swept" : "sweptLeave",
      }),
    );
  }

  /** The parameters of {@link brushHairBack}. */
  export interface IBrushHair extends Gesture {
    /**
     * The hands.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];

    /** The lock each hand takes at the hairline and lets go at the neck; the hair stays when absent. */
    readonly locks?: Locks;

    /** Where each of two hands is at the crown; `PLACES.besideCrown` when absent. */
    readonly beside?: IHandPlace;

    /** How the fingers are bent; `FINGERS.combing` when absent. */
    readonly fingers?: handDigits.Fingers;

    /**
     * Seconds from the hairline to the crown.
     *
     * @exclusiveMinimum 0
     */
    readonly comb: number;

    /**
     * Seconds the hands grip the hair on the crown; they go straight on when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly rest?: number;

    /**
     * Seconds from there to the neck.
     *
     * @exclusiveMinimum 0
     */
    readonly finish: number;
  }

  /** Hands through the hair by their mood. The numbers are authored choices. */
  export const BRUSHES = {
    casual: { comb: 0.45, finish: 0.4, body: { angles: { head: [-6, 0, 0] } } },
    stressed: {
      comb: 0.4,
      rest: 0.9,
      finish: 0.5,
      hold: 0.6,
      body: { angles: { head: [10, 0, 0] }, face: GESTURE_FACES.aching },
    },
    grooming: {
      comb: 0.7,
      finish: 0.6,
      body: { angles: { head: [-10, 0, 0] }, face: GESTURE_FACES.smile },
    },
  } as const satisfies Record<string, Omit<IBrushHair, "sides">>;

  /**
   * Gather the hair behind the head, wind a tie around it and draw it tight.
   *
   * @param props The place of the tail, the tie, the turns and the times.
   * @returns The play. The hands sweep in from the temples at `gathered` and have the hair
   *   at `held`. The tie is taken at `tieTaken`, goes around from `wrapping` to `wrapped`
   *   and sits at `tied`. Both hands draw the tail apart at `tugged`.
   */
  export function tieHairUp(props: ITieHairUp): IAutoMovieMotionHumanPlay {
    const { hand, tie, parts = HAIR_TIE, tail, lock, fingers = FINGERS.gathering, wraps, pace, body, manner } = props;
    const helper: AutoMovieHumanSide = other(hand);
    const pinched: string = parts.grips[hand];
    const root: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: site(tail.region),
      transform: {
        position: { x: 0, y: tail.rootMetres, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const temple = (side: AutoMovieHumanSide): Stage => ({
      type: "goal",
      start: "gathered",
      touch: true,
      goal: {
        effector: palm(side),
        target: site(sided("temple", side)),
        align: "contact",
      },
    });
    const free = (
      side: AutoMovieHumanSide,
      place: IHandPlace,
      start: string,
      end: string,
    ): Stage => ({
      type: "goal",
      start,
      end,
      goal: {
        effector: palm(side),
        target: handPlace(side, place),
        align: "frame",
      },
    });
    const winder: IAutoMovieMotionHumanEffector = tie === undefined
      ? { type: "hand", side: hand, surface: "grip" }
      : { type: "held", prop: tie, site: pinched };
    const wound: readonly Stage[] = [
      {
        type: "goal",
        start: "wrapping",
        goal: { effector: winder, target: root, align: "frame" },
      },
      {
        type: "trace",
        effector: winder,
        frame: root,
        start: "wrapping",
        end: "wrapped",
        align: "frame",
        path: {
          type: "circle",
          radius: tail.radius,
          start: 0,
          turns: hand === "right" ? wraps : -wraps,
        },
      },
    ];
    const tug: Stage = free(hand, tail.apart, "tugged", "tuggedLeave");
    const phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "prepare", length: pace.approach },
      { name: "gathered", length: pace.sweep },
      { name: "held", length: tie === undefined ? pace.way : pace.take },
      ...(tie === undefined ? [] : [{ name: "tieTaken", length: pace.way }]),
      {
        name: "wrapping",
        length: {
          type: "paced",
          amount: wraps,
          pace: { amount: 1, seconds: pace.wrap },
        },
      },
      { name: "wrapped", length: pace.seat },
      { name: "tied", length: pace.tug },
      { name: "tugged", length: pace.hold },
      { name: "tuggedLeave", length: pace.retract },
    ];
    const winding: readonly IAutoMovieMotionHumanOperand<string>[] = tie === undefined
      ? [
          AutoMovieMotionHumanReach.arm<string>({
            side: hand,
            back: "end",
            stages: [
              temple(hand),
              free(hand, tail.gather, "held", "held"),
              ...wound,
              free(hand, tail.gather, "tied", "tied"),
              tug,
            ],
          }),
        ]
      : [
          AutoMovieMotionHumanReach.arm<string>({
            side: hand,
            stages: [temple(hand), free(hand, tail.gather, "held", "held")],
          }),
          AutoMovieMotionHumanGrip.on<string>({
            target: { type: "site", entity: tie, site: pinched },
            side: hand,
            start: "held",
            time: "tieTaken",
            release: "tied",
            stages: wound,
            place: {
              via: parts.wear,
              target: { type: "wear", on: site(tail.region) },
            },
          }),
          AutoMovieMotionHumanReach.arm<string>({
            side: hand,
            start: "tied",
            back: "end",
            stages: [tug],
          }),
        ];
    return gesturePlay("tieHairUp", {
      clock: { phases, ...(manner === undefined ? {} : { manner }) },
      operations: [
        ...winding,
        ...(lock === undefined ? [
          AutoMovieMotionHumanReach.arm<string>({
            side: helper, back: "end",
            stages: [temple(helper), free(helper, tail.gather, "held", "tied"), free(helper, tail.apart, "tugged", "tuggedLeave")],
          }),
          AutoMovieMotionHumanHand.sequence<string>({
            side: helper, start: "gathered", back: "end",
            keys: ["held", "tuggedLeave"].map((time) => ({ time, digits: handDigits(helper, fingers), stop: true })),
          }),
        ] : [
          AutoMovieMotionHumanReach.arm<string>({ side: helper, stages: [temple(helper)] }),
          materialGrip({
            ...lock, side: helper, start: "gathered", release: "tuggedLeave", back: "end",
            stages: [
              { time: "held", to: handPlace(helper, tail.gather, "grip") }, { time: "tied", to: handPlace(helper, tail.gather, "grip") },
              { time: "tugged", to: handPlace(helper, tail.apart, "grip") }, { time: "tuggedLeave", to: handPlace(helper, tail.apart, "grip") },
            ],
          }),
        ]),
      ],
    }, "tied", besides({ ...body, reached: "gathered", leave: "tuggedLeave" }));
  }

  /** The parameters of {@link tieHairUp}. */
  export interface ITieHairUp extends Pick<Gesture, "manner" | "body"> {
    /** The hand that winds the tie; the other one keeps the hair. */
    readonly hand: AutoMovieHumanSide;

    /**
     * The tie, wherever it is: on the other wrist, between the lips or on a table. The
     * winding is mimed when absent.
     */
    readonly tie?: string;

    /** The places of the tie; {@link HAIR_TIE} when absent. */
    readonly parts?: IHairTieParts;

    /** Where the tail is, such as one of {@link TAILS}. */
    readonly tail: ITail;

    /**
     * The hair that the other hand holds from `held` to `tuggedLeave`, such as a cord
     * anchored to the back of the head; it stays when absent.
     *
     * @todo Waits for a soft thing that is bound by another one from an instant on. Then the
     *   tie keeps the tail once the hand lets go.
     */
    readonly lock?: ledPhrase.ISoftHold;

    /** How the fingers of that hand are bent where it holds no lock; `FINGERS.gathering` when absent. */
    readonly fingers?: handDigits.Fingers;

    /**
     * How often the tie goes around.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly wraps: number;

    readonly pace: ITiePace;
  }

  /** The places of a hair tie. */
  export interface IHairTieParts {
    /** Where the hand of each side pinches it to stretch it. */
    readonly grips: Readonly<Record<AutoMovieHumanSide, string>>;

    /** The middle of its ring, which lies around the tail. */
    readonly wear: string;
  }

  /** The places of the archetypes' hair tie. */
  export const HAIR_TIE = {
    grips: { left: "stretchGripLeft", right: "stretchGripRight" },
    wear: "hairWear",
  } as const satisfies IHairTieParts;

  /** A tail of hair behind the head. */
  export interface ITail {
    /** The place on the head it leaves. */
    readonly region: "nape" | "headBack" | "crown";

    /** Metres off the skin where the tie is wound. */
    readonly rootMetres: number;

    /**
     * Metres of the winding hand from the middle of the tail.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** Where each hand holds the hair together. */
    readonly gather: IHandPlace;

    /** Where each hand ends as both halves are drawn apart. */
    readonly apart: IHandPlace;
  }

  /** Seconds of the parts of a tie. Each is longer than 0. */
  export interface ITiePace {
    /** To the temples. */
    readonly approach: number;

    /** From there to the tail. */
    readonly sweep: number;

    /** To the tie; not used by a mimed one. */
    readonly take: number;

    /** Back to the tail. */
    readonly way: number;

    /** Of one turn around it. */
    readonly wrap: number;

    /** Until the tie sits. */
    readonly seat: number;

    /** To draw the halves apart. */
    readonly tug: number;

    /** The hands stay so. */
    readonly hold: number;

    /** Back to rest. */
    readonly retract: number;
  }

  /** A quick tie. The numbers are authored choices. */
  export const TIE_PACE = {
    approach: 0.5,
    sweep: 0.8,
    take: 0.6,
    way: 0.5,
    wrap: 0.45,
    seat: 0.3,
    tug: 0.25,
    hold: 0.2,
    retract: 0.6,
  } as const satisfies ITiePace;

  const TAILED = {
    fingers: { x: -0.8, y: 0.5, z: -0.2 },
    palm: { x: -0.4, y: -0.2, z: 1 },
  } as const;

  /** Tails low on the neck, behind the head and high on it. The numbers are authored choices. */
  export const TAILS = {
    low: {
      region: "nape",
      rootMetres: 0.03,
      radius: 0.03,
      gather: { from: { region: "nape" }, out: 0.25, ahead: -0.2, ...TAILED },
      apart: { from: { region: "nape" }, out: 0.5, ahead: -0.25, ...TAILED },
    },
    mid: {
      region: "headBack",
      rootMetres: 0.03,
      radius: 0.03,
      gather: {
        from: { region: "headBack" },
        out: 0.25,
        ahead: -0.2,
        ...TAILED,
      },
      apart: { from: { region: "headBack" }, out: 0.5, ahead: -0.25, ...TAILED },
    },
    high: {
      region: "crown",
      rootMetres: 0.03,
      radius: 0.03,
      gather: {
        from: { region: "crown" },
        out: 0.25,
        up: 0.2,
        ahead: -0.1,
        fingers: { x: -0.8, y: 0.6, z: 0 },
        palm: { x: -0.6, y: -0.8, z: 0.1 },
      },
      apart: {
        from: { region: "crown" },
        out: 0.5,
        up: 0.25,
        ahead: -0.1,
        fingers: { x: -0.8, y: 0.6, z: 0 },
        palm: { x: -0.6, y: -0.8, z: 0.1 },
      },
    },
  } as const satisfies Record<string, ITail>;

  // ----------------------------------------------------------------- worn things

  /** Times of a hand on something worn, and what the rest of the body does. */
  export interface IAdjusted extends IAutoMovieMotionHumanTemplateParams {
    /** The hand. */
    readonly hand: AutoMovieHumanSide;

    /**
     * Seconds to it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of the move itself.
     *
     * @exclusiveMinimum 0
     */
    readonly move: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;

    /** The head, the face and the eyes, there as the hand is on the item; still when absent. */
    readonly body?: besides.IBody;

    /**
     * Seconds the body stays so once the hand is back, and the seconds it eases; it goes
     * back with the hand when absent.
     */
    readonly after?: { readonly hold: number; readonly ease: number };
  }

  /**
   * Handle a pair of glasses: push them up, set them straight, look over them, take them
   * off and fold them, or chew on one of their ends.
   *
   * A pair that stays on is held at `glassesTaken` and sits at `glassesPlaced`. A pair that
   * is folded comes off at `cleared`, is at the chest at `lowered` and folds at `folded1`
   * and `folded2`. A chewed end is at the lips at `chewed`.
   *
   * @param props What is done, the glasses and the times.
   * @returns The play. Glasses that are taken off or chewed on stay in the hand.
   */
  export function adjustGlasses(props: IGlasses): IAutoMovieMotionHumanPlay {
    if (props.type === "mimed") return handGesture("adjustGlasses", props, [{
      side: props.hand, surface: "indexPad", fingers: "count1", touch: true, at: site("noseBridge"),
    }]);
    if (props.type === "chewTempleTip") return chewed(props);
    if (props.type === "removeAndFold") return folded(props);
    const { glasses, parts: { bridge, temples } = GLASSES, seat } = props;
    const straight: boolean = props.type === "straightenTemples";
    return adjusted("adjustGlasses", props, {
      name: "glasses",
      prop: glasses,
      seat,
      on: "noseBridge",
      ...(straight ? { grip: temples[props.hand], second: temples[other(props.hand)] } : { grip: bridge }),
    });
  }

  /** The places and joints of a pair of glasses. */
  export interface IGlassesParts {
    /** Where one hand takes them, at the bridge. */
    readonly bridge: string;

    /** Where a hand takes the rim, and the temple, of each side. */
    readonly rims: Readonly<Record<AutoMovieHumanSide, string>>;
    readonly temples: Readonly<Record<AutoMovieHumanSide, string>>;

    /** The joint that folds each temple in. */
    readonly hinges: Readonly<Record<AutoMovieHumanSide, string>>;
  }

  /** The places and joints of the archetypes' spectacles. */
  export const GLASSES = {
    bridge: "hold",
    rims: { left: "rimLeft", right: "rimRight" },
    temples: { left: "templeLeft", right: "templeRight" },
    hinges: { left: "leftHinge", right: "rightHinge" },
  } as const satisfies IGlassesParts;

  /** The parameters of {@link adjustGlasses}. */
  export type IGlasses = ISlideGlasses | IMimeGlasses | IFoldGlasses | IChewGlasses;

  /** The bridge pinched and pushed up or down the nose, or both temples set level. */
  export interface ISlideGlasses extends IAdjusted {
    readonly type: "pushBridge" | "peerOver" | "straightenTemples";

    /** The worn glasses, whose site `wear` lies on the nose. */
    readonly glasses: string;

    /** Where they are held; {@link GLASSES} when absent. */
    readonly parts?: Pick<IGlassesParts, "bridge" | "temples">;

    /** Where their nose socket ends: up at the bridge, or down the nose to look over them. */
    readonly seat: IAutoMovieMotionFrameTarget;
  }

  /** The finger on the bridge of the nose, with no glasses in the scene. */
  export interface IMimeGlasses extends Gesture {
    readonly type: "mimed";

    readonly hand: AutoMovieHumanSide;
    readonly hold: number;
  }

  /** The glasses off the face and both temples folded in before the chest. */
  export interface IFoldGlasses extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "removeAndFold";

    readonly glasses: string;

    /** Their places and joints; {@link GLASSES} when absent. */
    readonly parts?: IGlassesParts;

    /** The hand that takes the rim on its side and keeps the glasses; the other one folds. */
    readonly hand: AutoMovieHumanSide;

    /** Where their bridge is as the temples clear the ears, and before the chest, +Y ahead of the front. */
    readonly cleared: IAutoMovieMotionFrameTarget;
    readonly lowered: IAutoMovieMotionFrameTarget;

    /** Degrees each hinge turns. */
    readonly foldDegrees: number;

    /** The temple that lies inside once both are in, which folds first; the left one when absent. */
    readonly first?: AutoMovieHumanSide;

    /** Seconds to the rim, off the face, down, to a temple, of each fold and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "clear" | "lower" | "grasp" | "fold" | "withdraw", number>>;

    readonly body?: besides.IBody;
  }

  /** The end of a temple of glasses that the hand holds, between the lips. */
  export interface IChewGlasses extends Omit<IAdjusted, "reach" | "after"> {
    readonly type: "chewTempleTip";

    /** The glasses in the hand. */
    readonly glasses: string;

    /** The site of the end that goes to the lips, such as `templeTipRight`. */
    readonly tip: string;

    /**
     * Seconds it stays there.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;
  }

  /** What the head and the eyes do with the glasses. The numbers are authored choices. */
  export const OVER_GLASSES = {
    /** The chin down and the eyes up. */
    peer: {
      angles: { head: [10, 0, 0] },
      face: {
        name: "habitPeering", bases: [],
        channels: { eyeLookUpLeft: 0.6, eyeLookUpRight: 0.6, browOuterUpLeft: 0.4, browOuterUpRight: 0.4, browInnerUp: 0.3 },
      },
    },
    ponder: { angles: { head: [-2, 5, 0] }, face: GESTURE_FACES.thoughtful },
  } as const satisfies Record<string, besides.IBody>;

  /**
   * Pull a hat down, tilt it back or press it on with both hands.
   *
   * @param props What is done, the hat, its new seat and the times.
   * @returns The play. The brim is held at `hatTaken` and let go at `hatPlaced`.
   */
  export function adjustHat(props: IHat): IAutoMovieMotionHumanPlay {
    const { type, hat, brim = HAT_BRIM, hand, seat } = props;
    return adjusted("adjustHat", props, {
      name: "hat",
      prop: hat,
      seat,
      on: "crown",
      ...(type === "seatSnug" ? { grip: brim[hand], second: brim[other(hand)] } : { grip: brim.front }),
    });
  }

  function chewed(props: IChewGlasses): IAutoMovieMotionHumanPlay {
    const { glasses, tip, hand, move, hold, withdraw, body, manner } = props;
    return workPlay({
      name: "adjustGlasses",
      decisive: "chewed",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat(
          {
            name: "glasses",
            prop: glasses,
            hand,
            start: { type: "held" },
            back: withdraw,
            stops: [
              {
                name: "chewed",
                seconds: move,
                hold,
                move: {
                  type: "at",
                  site: tip,
                  target: site("mouth"),
                  align: "contact",
                },
              },
            ],
          },
          "start",
          "end",
        ),
        beside({ ...body, reached: "chewed", leave: "chewedLeft" }),
      ],
    });
  }

  function folded(props: IFoldGlasses): IAutoMovieMotionHumanPlay {
    const {
      glasses, parts: { bridge, rims, temples, hinges } = GLASSES, hand, cleared, lowered, foldDegrees, first = "left", pace, body, manner,
    } = props;
    const folder: AutoMovieHumanSide = other(hand);
    const at = (target: IAutoMovieMotionFrameTarget): handledBeat.IAt => ({
      type: "at",
      site: bridge,
      target,
    });
    const fold = (
      side: AutoMovieHumanSide,
      n: number,
      from: string,
      after: string,
    ): readonly IAutoMovieMotionHumanOperand<string>[] => [
      AutoMovieMotionHumanMechanism.drive<string>({
        prop: glasses,
        articulation: hinges[side],
        keys: [
          { time: `temple${n}`, travel: 0, stop: true },
          { time: `folded${n}`, travel: foldDegrees, stop: true },
        ],
      }),
      AutoMovieMotionHumanGrip.on<string>({
        target: { type: "site", entity: glasses, site: temples[side] },
        side: folder,
        start: from,
        time: `temple${n}`,
        release: `folded${n}`,
        take: false,
        ...(after === "end" ? { back: after } : {}),
      }),
    ];
    return workPlay({
      name: "adjustGlasses",
      decisive: "folded2",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat(
          {
            name: "glasses",
            prop: glasses,
            hand,
            start: { type: "taken", grip: rims[hand], reach: pace.reach },
            stops: [
              { name: "cleared", seconds: pace.clear, move: at(cleared) },
              {
                name: "lowered",
                seconds: pace.lower,
                hold: pace.grasp,
                move: at(lowered),
                within: [
                  { name: "temple1", length: pace.fold },
                  { name: "folded1", length: pace.grasp },
                  { name: "temple2", length: pace.fold },
                  { name: "folded2", length: pace.withdraw },
                ],
              },
            ],
          },
          "start",
          "end",
        ),
        {
          phases: [],
          operations: [
            ...fold(first, 1, "lowered", "folded1"),
            ...fold(other(first), 2, "folded1", "end"),
          ],
        },
        beside({ ...body, reached: "glassesTaken", leave: "folded2" }),
      ],
    });
  }

  /** The places of the archetypes' hat where a hand takes its brim: before the face and on each side. */
  export const HAT_BRIM = {
    front: "frontBrim",
    left: "leftBrim",
    right: "hold",
  } as const satisfies IHat["brim"];

  /** The parameters of {@link adjustHat}. */
  export interface IHat extends IAdjusted {
    /** The front of the brim in one hand, pulled down or pushed up, or both sides of it in two. */
    readonly type: "pullBrimDown" | "tiltBack" | "seatSnug";

    /** The worn hat, whose site `wear` lies on the crown of the head. */
    readonly hat: string;

    /** Where a hand takes its brim or its edge; {@link HAT_BRIM} when absent. */
    readonly brim?: Readonly<Record<"front" | AutoMovieHumanSide, string>>;

    /** Where the inside of its crown ends on the head; its turn there tilts the hat. */
    readonly seat: IAutoMovieMotionFrameTarget;
  }

  /**
   * Slide the knot of a tie up, down or to and fro.
   *
   * @param props The tie, the ways of its knot and the times.
   * @returns The play. The knot is held from `knotHeld` to `knotLeft` and ends each way at
   *   `slid1`, `slid2` and so on.
   */
  export function adjustTie(props: ITie): IAutoMovieMotionHumanPlay {
    const { tie, parts: { slide, knot, blade } = NECKTIE, hand, slides, steady, reach, settle, withdraw, body, manner } = props;
    return workPlay({
      name: "adjustTie", decisive: `slid${slides.length}`, ...(manner === undefined ? {} : { manner }),
      beats: [
        drivenBeat({
          name: "knot", prop: tie, articulation: slide, handle: knot, hand, settle, withdraw,
          ...(reach === undefined ? {} : { reach }),
          travels: slides.map(({ metres, seconds }, i) => ({ name: `slid${i + 1}`, travel: metres, seconds })),
        }, "start", "end"),
        ...(steady === undefined ? [] : [{
          phases: [],
          operations: [AutoMovieMotionHumanGrip.on<string>({
            target: { type: "site", entity: tie, site: blade }, side: other(hand),
            start: "start", time: "knotHeld", release: "knotLeft", back: "end", take: false,
          })],
        }]),
        beside({ ...body, reached: "knotHeld", leave: "knotLeft" }),
      ],
    });
  }

  /** The parameters of {@link adjustTie}. */
  export interface ITie extends Omit<IAdjusted, "move" | "after"> {
    /** The worn necktie. */
    readonly tie: string;

    /** Its places and its joint; {@link NECKTIE} when absent. */
    readonly parts?: INecktieParts;

    /**
     * Where the knot is slid, in order, and the seconds there: metres below where it was
     * taken, or `rest` for snug at its top.
     *
     * @minItems 1
     */
    readonly slides: readonly { readonly metres: number | "rest"; readonly seconds: number }[];

    /** The other hand holds the narrow blade meanwhile; it is free when absent. */
    readonly steady?: true;

    /**
     * Seconds the fingers stay on the knot at last.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;
  }

  /** The places and the joint of a worn necktie. */
  export interface INecktieParts {
    /** The slider that takes the knot down from the throat. */
    readonly slide: string;

    /** The knot, which rides it. */
    readonly knot: string;

    /** The narrow end that the other hand holds. */
    readonly blade: string;
  }

  /** The places and the joint of the archetypes' necktie. */
  export const NECKTIE = {
    slide: "knotDrop",
    knot: "knot",
    blade: "narrowBlade",
  } as const satisfies INecktieParts;

  /** Ways of a knot. The numbers are authored choices. */
  export const KNOTS = {
    tighten: {
      slides: [{ metres: "rest", seconds: 0.6 }],
      steady: true,
      settle: 0.2,
      body: { angles: { head: [-6, 0, 0] } },
    },
    loosen: {
      slides: [
        { metres: 0.02, seconds: 0.25 },
        { metres: 0.015, seconds: 0.2 },
        { metres: 0.045, seconds: 0.35 },
      ],
      settle: 0.2,
      body: { angles: { head: [-8, 6, 0] }, face: GESTURE_FACES.exasperated },
    },
    straighten: {
      slides: [
        { metres: 0.006, seconds: 0.2 },
        { metres: 0, seconds: 0.25 },
      ],
      settle: 0.15,
      body: { angles: { head: [-4, 0, 0] } },
    },
  } as const satisfies Record<string, Pick<ITie, "slides" | "steady" | "settle" | "body">>;

  /**
   * Hook a finger in the collar and tug it off the neck.
   *
   * @param props The hand, the collar, the tugs and the times.
   * @returns The play. The finger is in the collar at `stroke` and farthest out at `tug1`,
   *   `tug2` and so on.
   */
  export function tugCollar(props: ITugCollar): IAutoMovieMotionHumanPlay {
    const { side, collar = site(
      "throat",
    ), fingers = FINGERS.hooked, pullMetres, tiltDegrees, repeat, body } = props;
    return handGesture(
      "tugCollar",
      {
        ...props,
        body: {
          ...body,
          angles: {
            ...body?.angles,
            head: [0, toward(other(side), tiltDegrees), 0],
          },
        },
      },
      [
        {
          side,
          surface: "indexPad",
          fingers,
          at: off(collar, 0),
          to: off(collar, pullMetres),
          events: "tug",
        },
      ],
      repeat,
    );
  }

  /** The parameters of {@link tugCollar}. */
  export interface ITugCollar extends Gesture {
    readonly side: AutoMovieHumanSide;

    /** The place in the collar, +Y off the neck; the front of the throat when absent. */
    readonly collar?: IAutoMovieMotionFrameTarget;

    /** How the fingers are bent; `FINGERS.hooked` when absent. */
    readonly fingers?: handDigits.Fingers;

    /**
     * Metres the collar is drawn off the neck.
     *
     * @exclusiveMinimum 0
     */
    readonly pullMetres: number;

    /** Degrees the head bends away from the hand. */
    readonly tiltDegrees: number;

    readonly repeat: IHandPhrase.IRepeat;
  }

  /** A collar that is too warm or too tight. The numbers are authored choices. */
  export const COLLAR_TUG = {
    pullMetres: 0.025,
    tiltDegrees: 8,
    repeat: { count: 2, cycle: 0.5 },
    body: { face: GESTURE_FACES.sheepish },
  } as const satisfies Omit<ITugCollar, "side">;

  /**
   * Take both lapels and settle the jacket with a tug.
   *
   * @param props The lapels, the tug and the times.
   * @returns The play. The hands have the lapels at `open` and have drawn them down at
   *   `stroke`.
   */
  export function adjustLapels(props: ILapels): IAutoMovieMotionHumanPlay {
    const { lapels, downMetres, closer } = props;
    const at = (side: AutoMovieHumanSide): IHandPlace => ({
      from: lapels === undefined ? { side: "chest" } : { frame: lapels[side] },
      ahead: 0.1,
      fingers: { x: -0.7, y: 0.6, z: 0.2 },
      palm: { x: 0, y: -0.2, z: -1 },
    });
    return twoStepGesture(
      "adjustLapels",
      props,
      SIDES.map(
        (side): Hand => ({
          side,
          surface: "grip",
          fingers: PINCHING,
          at: at(side),
        }),
      ),
      SIDES.map(
        (side): Hand => ({
          side,
          surface: "grip",
          at: { ...at(side), upMetres: -downMetres, outMetres: -closer },
        }),
      ),
    );
  }

  /** The parameters of {@link adjustLapels}. */
  export interface ILapels extends twoStepGesture.ITwoStep {
    /** The lapels, where the garment names them; before each side of the chest when absent. */
    readonly lapels?: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

    /** Metres they are drawn down, and in to the middle. */
    readonly downMetres: number;
    readonly closer: number;
  }

  /** Ready to be seen. The numbers are authored choices. */
  export const LAPEL_TUG = {
    downMetres: 0.03,
    closer: 0.015,
    rest: 0.1,
    move: 0.25,
    hold: 0.3,
    body: { angles: { head: [-6, 0, 0] }, face: GESTURE_FACES.determined },
  } as const satisfies ILapels;

  /**
   * Throw the end of a scarf over the other shoulder, or draw its loop down off the neck.
   *
   * A soft scarf named in `leads` is held by its places there and goes with the hands.
   *
   * @param props What is done, where the scarf is taken and the times.
   * @returns The play. The hands have the scarf at `open` and end the move at `stroke`.
   */
  export function adjustScarf(props: IScarf): IAutoMovieMotionHumanPlay {
    if (props.type === "wrapTighter") {
      const { side, tail } = props;
      return twoStepGesture(
        "adjustScarf",
        props,
        [
          {
            side,
            surface: "grip",
            fingers: "fist",
            at: {
              from: tail === undefined ? { side: "chest" } : { frame: tail },
              ahead: 0.25,
              ...GRASPING,
            },
          },
        ],
        [
          {
            side,
            surface: "grip",
            at: {
              from: { region: sided("shoulder", other(side)) },
              up: 0.35,
              ahead: -0.05,
              fingers: { x: -0.8, y: 0.2, z: -0.6 },
              palm: { x: 0, y: -1, z: 0 },
            },
          },
        ],
      );
    }
    const { loop, dropMetres } = props;
    const at: IHandPlace = {
      from: loop === undefined ? { region: "throat" } : { frame: loop },
      out: 0.3,
      ahead: 0.25,
      ...GRASPING,
    };
    return twoStepGesture(
      "adjustScarf",
      props,
      SIDES.map(
        (side): Hand => ({ side, surface: "grip", fingers: PINCHING, at }),
      ),
      SIDES.map(
        (side): Hand => ({
          side,
          surface: "grip",
          at: { ...at, upMetres: -dropMetres },
        }),
      ),
    );
  }

  /** The parameters of {@link adjustScarf}. */
  export type IScarf =
    | (twoStepGesture.ITwoStep & {
        readonly type: "wrapTighter";

        /** The hand, which takes the end on its own side. */
        readonly side: AutoMovieHumanSide;

        /** Where that end hangs; before the chest when absent. */
        readonly tail?: IAutoMovieMotionFrameTarget;
      })
    | (twoStepGesture.ITwoStep & {
        readonly type: "loosen";

        /** The front of the loop; the throat when absent. */
        readonly loop?: IAutoMovieMotionFrameTarget;

        /**
         * Metres it is drawn down.
         *
         * @exclusiveMinimum 0
         */
        readonly dropMetres: number;
      });

  /** Against the cold, or indoors. The numbers are authored choices. */
  export const SCARVES = {
    wrapTighter: {
      type: "wrapTighter",
      rest: 0.1,
      move: 0.55,
      hold: 0.15,
      body: {
        angles: {
          head: [6, 0, 0],
          leftShoulder: [0, 6, 0],
          rightShoulder: [0, 6, 0],
        },
      },
    },
    loosen: {
      type: "loosen",
      dropMetres: 0.08,
      rest: 0.1,
      move: 0.4,
      hold: 0.15,
      body: { angles: { head: [-6, 0, 0] } },
    },
  } as const;

  /**
   * Turn a ring to and fro on its finger before the body.
   *
   * @param props The ring, its turns and the times.
   * @returns The play. The fingers have the ring from `ringHeld` to `ringLeft` and end each
   *   turn at `turned1`, `turned2` and so on.
   */
  export function twistRing(props: ITwistRing): IAutoMovieMotionHumanPlay {
    const { ring, parts: { turn, bands } = RING, wears, turns, degrees, pace, shown, body, manner } = props;
    const hand: AutoMovieHumanSide = other(wears);
    return workPlay({
      name: "twistRing",
      decisive: "turned1",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        drivenBeat(
          {
            name: "ring",
            prop: ring,
            articulation: turn,
            handle: bands[hand],
            hand,
            reach: pace.reach,
            settle: pace.settle,
            withdraw: pace.withdraw,
            travels: Array.from({ length: turns }, (_, i) => ({
              name: `turned${i + 1}`,
              travel: i % 2 === 0 ? degrees : 0,
              seconds: pace.turn,
            })),
          },
          "start",
          "end",
        ),
        shownHand(wears, shown, "ringHeld", "ringLeft"),
        beside({ ...body, reached: "ringHeld", leave: "ringLeft" }),
      ],
    });
  }

  /** The parameters of {@link twistRing}. */
  export interface ITwistRing extends IAutoMovieMotionHumanTemplateParams {
    /** The worn ring. */
    readonly ring: string;

    /** Its places and its joint; {@link RING} when absent. */
    readonly parts?: IRingParts;

    /** The hand that wears it; the other one turns it. */
    readonly wears: AutoMovieHumanSide;

    /**
     * How often it is turned, forth and back by turns.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly turns: number;

    /** Degrees of each turn. */
    readonly degrees: number;

    /** Where the hand that wears it is held meanwhile, such as {@link AT_WAIST}. */
    readonly shown: IHandPlace;

    /** Seconds to the ring, of a turn, of the last rest on it and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "turn" | "settle" | "withdraw", number>>;

    readonly body?: besides.IBody;
  }

  /** The places and the joint of a worn ring. */
  export interface IRingParts {
    /** The joint about the finger. */
    readonly turn: string;

    /** Where the hand of each side pinches the band, which rides that joint. */
    readonly bands: Readonly<Record<AutoMovieHumanSide, string>>;
  }

  /** The places and the joint of the archetypes' finger ring. */
  export const RING = {
    turn: "spin",
    bands: { left: "bandLeft", right: "bandRight" },
  } as const satisfies IRingParts;

  /** A hand before the waist with its back up. The numbers are authored choices. */
  export const AT_WAIST = {
    out: 0.15,
    up: -0.55,
    ahead: 0.85,
    fingers: { x: -0.9, y: 0, z: 0.4 },
    palm: { x: 0, y: -1, z: -0.1 },
  } as const satisfies IHandPlace;

  /**
   * Shift a watch on the wrist, or wind its crown.
   *
   * @param props What is done, the watch and the times.
   * @returns The play. A shifted watch is held at `watchTaken` and let go at `watchPlaced`.
   *   A crown is held from `crownHeld` to `crownLeft` and turns to `wound1`, `wound2` and so
   *   on.
   */
  export function adjustWatch(props: IWatch): IAutoMovieMotionHumanPlay {
    const { wears, shown, body, manner } = props;
    const hand: AutoMovieHumanSide = other(wears);
    const shared = {
      name: "adjustWatch",
      ...(manner === undefined ? {} : { manner }),
    };
    if (props.type === "nudgeCase") {
      const { watch, grip = "hold", seat, pace } = props;
      return workPlay({
        ...shared,
        decisive: "watchPlaced",
        beats: [
          wornBeat(
            {
              name: "watch",
              prop: watch,
              hand,
              grip,
              on: sided("wrist", wears),
              seat,
              reach: pace.reach,
              seconds: pace.move,
              withdraw: pace.withdraw,
            },
            "start",
            "end",
          ),
          shownHand(wears, shown, "watchTaken", "watchPlaced"),
          beside({ ...body, reached: "watchTaken", leave: "watchPlaced" }),
        ],
      });
    }
    const { watch, crown: { turn, pinch } = CROWN, turns, degrees, pace } = props;
    return workPlay({
      ...shared,
      decisive: "wound1",
      beats: [
        drivenBeat(
          {
            name: "crown",
            prop: watch,
            articulation: turn,
            handle: pinch,
            hand,
            reach: pace.reach,
            settle: pace.settle,
            withdraw: pace.withdraw,
            travels: Array.from({ length: turns }, (_, i) => ({
              name: `wound${i + 1}`,
              travel: i % 2 === 0 ? degrees : 0,
              seconds: pace.turn,
            })),
          },
          "start",
          "end",
        ),
        shownHand(wears, shown, "crownHeld", "crownLeft"),
        beside({ ...body, reached: "crownHeld", leave: "crownLeft" }),
      ],
    });
  }

  /** The joint and the place of the crown of the archetypes' watch. */
  export const CROWN = {
    turn: "crown",
    pinch: "crownPinch",
  } as const satisfies IWindWatch["crown"];

  /** The parameters of {@link adjustWatch}. */
  export type IWatch = INudgeWatch | IWindWatch;

  /** The arm that wears the watch, and what the rest of the body does. */
  export interface IWatched extends IAutoMovieMotionHumanTemplateParams {
    /** The wrist that wears it; the other hand works on it. */
    readonly wears: AutoMovieHumanSide;

    /** Where that hand is held meanwhile. */
    readonly shown: IHandPlace;

    readonly body?: besides.IBody;
  }

  /** The case pinched and turned or pushed along the wrist. */
  export interface INudgeWatch extends IWatched {
    readonly type: "nudgeCase";

    /** The worn watch, whose site `wear` lies on the wrist. */
    readonly watch: string;

    /** Where its case is pinched; `hold`, that of the archetypes' watch, when absent. */
    readonly grip?: string;

    /** Where the underside of the case ends on the wrist. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /** Seconds to the watch, of the shift and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "move" | "withdraw", number>>;
  }

  /** The crown rolled between two fingers, forth and back by turns. */
  export interface IWindWatch extends IWatched {
    readonly type: "windCrown";

    readonly watch: string;

    /** The joint of its crown and the place where two fingers pinch it; {@link CROWN} when absent. */
    readonly crown?: { readonly turn: string; readonly pinch: string };

    /**
     * How often it is rolled.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly turns: number;

    /** Degrees of each roll. */
    readonly degrees: number;

    /** Seconds to the crown, of a roll, of the last rest on it and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "turn" | "settle" | "withdraw", number>>;
  }

  /**
   * Run the fingers to and fro along a necklace at its pendant.
   *
   * @param props The hand, the pendant, the slides and the times.
   * @returns The play. The fingers are on the pendant at `stroke` and farthest along the
   *   chain at `slid1`, `slid2` and so on.
   */
  export function fidgetNecklace(
    props: IFidgetNecklace,
  ): IAutoMovieMotionHumanPlay {
    const { side, pendant = site("sternum"), slideMetres, repeat } = props;
    const along: number = side === "left" ? slideMetres : -slideMetres;
    return handGesture(
      "fidgetNecklace",
      props,
      [
        {
          side,
          surface: "indexPad",
          fingers: PINCHING,
          touch: true,
          touchTo: true,
          at: pendant,
          events: "slid",
          to: {
            type: "offset",
            of: pendant,
            transform: {
              position: { x: along, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
      ],
      repeat,
    );
  }

  /** The parameters of {@link fidgetNecklace}. */
  export interface IFidgetNecklace extends Gesture {
    readonly side: AutoMovieHumanSide;

    /** The pendant, +Y off the chest and +X to the performer's left; the breastbone when absent. */
    readonly pendant?: IAutoMovieMotionFrameTarget;

    /** Metres the fingers go to their own side. */
    readonly slideMetres: number;

    readonly repeat: IHandPhrase.IRepeat;
  }

  /** Somewhere else in thought. The numbers are authored choices. */
  export const NECKLACE_FIDGET = {
    slideMetres: 0.03,
    repeat: { count: 3, cycle: 0.8 },
    body: { angles: { head: [6, 4, 0] }, face: GESTURE_FACES.thoughtful },
  } as const satisfies Omit<IFidgetNecklace, "side">;

  // ----------------------------------------------------------------- clothes

  /**
   * Fold the sleeves up, one arm after the other.
   *
   * @param props The arms, the folds and the times.
   * @returns The play. For each arm the cuff is held at `leftHeld` or `rightHeld`, and its
   *   folds end at `leftFold1`, `leftFold2` and so on.
   */
  export function rollUpSleeves(
    props: IRollSleeves,
  ): IAutoMovieMotionHumanPlay {
    const { sides, folds, shown = PLACES.forearmShown, approach, fold, regrip, retract, glance, manner, body } = props;
    const last: string = `${sides[sides.length - 1]!}Fold${folds.length}`;
    const cuff = (
      arm: AutoMovieHumanSide,
      share: number,
    ): IAutoMovieMotionFrameTarget =>
      ({ type: "segment", link: `${arm}LowerArm`, share, face: "front" });
    return gesturePlay("rollUpSleeves", handPhrase({
      beats: sides.flatMap((arm, i): readonly Beat[] => [
        {
          name: `${arm}Held`, approach: i === 0 ? approach : regrip,
          hands: [
            { side: arm, at: shown, fingers: "eased" },
            { side: other(arm), surface: "indexPad", fingers: PINCHING, touch: true, at: cuff(arm, folds[0]!.from) },
          ],
        },
        ...folds.flatMap(({ from, to }, n): readonly Beat[] => [
          ...(n === 0 ? [] : [{
            name: `${arm}Again${n + 1}`, approach: regrip,
            hands: [{ side: other(arm), surface: "indexPad" as const, touch: true as const, at: cuff(arm, from) }],
          }]),
          {
            name: `${arm}Fold${n + 1}`, approach: fold,
            hands: [{ side: other(arm), surface: "indexPad", touch: true, at: cuff(arm, to) }],
          },
        ]),
      ]),
      retract, ...(manner === undefined ? {} : { manner }),
    }), last, [
      ...besides({ ...body, reached: `${sides[0]!}Held`, leave: last }),
      ...(glance === undefined ? [] : besides({ ...glance, start: last, reached: "end", leave: "end" })),
    ]);
  }

  /** The parameters of {@link rollUpSleeves}. */
  export interface IRollSleeves extends Pick<Gesture, "manner" | "body"> {
    /**
     * The arms in their order.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];

    /**
     * Where the edge is before and after each fold: shares along the forearm, 0 at the
     * elbow and 1 at the wrist.
     *
     * @minItems 1
     */
    readonly folds: readonly { readonly from: number; readonly to: number }[];

    /** Where the arm that is worked on is held out; `PLACES.forearmShown` when absent. */
    readonly shown?: IHandPlace;

    /**
     * Seconds to the first cuff.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds of one fold.
     *
     * @exclusiveMinimum 0
     */
    readonly fold: number;

    /**
     * Seconds to take the edge again, and to change arms.
     *
     * @exclusiveMinimum 0
     */
    readonly regrip: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;

    /**
     * The head and the face as the work is ready to begin, kept to the end of the action;
     * they go back when absent. With a face, the action ends the performance.
     */
    readonly glance?: besides.IBody;
  }

  /** Ready to work. The numbers are authored choices. */
  export const SLEEVES = {
    folds: [
      { from: 0.95, to: 0.7 },
      { from: 0.7, to: 0.4 },
    ],
    fold: 0.5,
    regrip: 0.3,
    retract: 0.5,
    body: { angles: { head: [14, 0, 0] } },
    glance: { face: GESTURE_FACES.determined },
  } as const satisfies Omit<IRollSleeves, "sides" | "approach">;

  /**
   * Draw a coat shut before the chest and huddle in it.
   *
   * @param props The front edges, the collar and the times.
   * @returns The play. The collar is up at `popped` where one is asked for. The hands have
   *   the edges at `open` and overlap them at `stroke`.
   */
  export function pullCoatClosed(props: ICoat): IAutoMovieMotionHumanPlay {
    const {
      edges, collar, over = "right", outer = PLACES.coatOver, inner = PLACES.coatUnder, approach, move, hold, retract, stays, manner, body,
    } = props;
    const taken = (side: AutoMovieHumanSide): Hand => ({
      side,
      surface: "grip",
      fingers: "fist",
      at: {
        from: edges === undefined ? { side: "chest" } : { frame: edges[side] },
        up: -0.2,
        ahead: 0.2,
        ...GRASPING,
      },
    });
    return gesturePlay("pullCoatClosed", handPhrase({
      beats: [
        ...(collar === undefined ? [] : [
          {
            name: "collarHeld", approach,
            hands: SIDES.map((side): Hand => ({ side, surface: "grip", fingers: PINCHING, at: collar.down ?? PLACES.collarDown })),
          },
          {
            name: "popped", approach: collar.lift,
            hands: SIDES.map((side): Hand => ({ side, surface: "grip", at: collar.up ?? PLACES.collarUp })),
          },
        ]),
        { name: "open", approach: collar === undefined ? approach : collar.leave, hands: SIDES.map(taken) },
        {
          name: "stroke", approach: move, hold,
          hands: SIDES.map((side): Hand => ({ side, surface: "grip", at: side === over ? outer : inner })),
        },
      ],
      ...(stays === undefined ? { retract } : { stays }), ...(manner === undefined ? {} : { manner }),
    }), "stroke", besides({
      ...body, reached: "stroke", leave: stays === undefined ? "strokeLeave" : "end",
    }));
  }

  /** The parameters of {@link pullCoatClosed}. */
  export interface ICoat extends Pick<Gesture, "manner" | "body"> {
    /** The front edges, where the coat names them; before each side of the chest when absent. */
    readonly edges?: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

    /**
     * Turn the collar up first: seconds up, and from there to the edges; it stays when absent.
     * Each hand has it at `down` and then at `up`, `PLACES.collarDown` and `PLACES.collarUp` when absent.
     */
    readonly collar?: { readonly lift: number; readonly leave: number; readonly down?: IHandPlace; readonly up?: IHandPlace };

    /** The hand whose edge comes to lie outside, `right` when absent. */
    readonly over?: AutoMovieHumanSide;

    /** Where that hand and the other one end, each past the breastbone; `PLACES.coatOver` and `PLACES.coatUnder` when absent. */
    readonly outer?: IHandPlace;
    readonly inner?: IHandPlace;

    /**
     * Seconds to the coat.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds to draw it shut.
     *
     * @exclusiveMinimum 0
     */
    readonly move: number;

    /**
     * Seconds it is held shut.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;

    /**
     * The hands hold it on past the end of the act; they return when absent. With a face in
     * `body`, the act then ends the performance.
     */
    readonly stays?: true;
  }

  /** Cold, in a wind or not. The numbers are authored choices. */
  export const COATS = {
    huddle: {
      move: 0.4,
      hold: 1.2,
      retract: 0.6,
      body: {
        angles: {
          head: [10, 0, 0],
          leftShoulder: [0, 10, 0],
          rightShoulder: [0, 10, 0],
        },
        lean: 5,
        face: GESTURE_FACES.squinting,
      },
    },
    popCollar: {
      collar: { lift: 0.3, leave: 0.35 },
      move: 0.4,
      hold: 1.2,
      retract: 0.6,
      body: {
        angles: {
          head: [8, 0, 0],
          leftShoulder: [0, 10, 0],
          rightShoulder: [0, 10, 0],
        },
        lean: 5,
        face: GESTURE_FACES.squinting,
      },
    },
  } as const satisfies Record<string, Omit<ICoat, "approach">>;

  /**
   * Brush dust off the shoulder, the front or the seat.
   *
   * @param props The places in their order, the strokes and the times.
   * @returns The play. The hands are at a place at the instant of its name and brush until
   *   `<name>End`.
   */
  export function dustOffClothes(props: IDust): IAutoMovieMotionHumanPlay {
    const { side, places, repeat, approach, between, retract, manner, body } = props;
    const last: string = `${places[places.length - 1]!}End`;
    return gesturePlay(
      "dustOffClothes",
      handPhrase({
        beats: places.map(
          (name, i): Beat => ({
            name,
            repeat,
            approach: i === 0 ? approach : between,
            hands: brushed(name, side),
          }),
        ),
        retract,
        ...(manner === undefined ? {} : { manner }),
      }),
      places[0]!,
      besides({ ...body, reached: places[0]!, leave: last }),
    );
  }

  /** The parameters of {@link dustOffClothes}. */
  export interface IDust extends Pick<Gesture, "manner" | "body"> {
    /** The hand that brushes the other shoulder; both brush everything else. */
    readonly side: AutoMovieHumanSide;

    /**
     * What is brushed, in order.
     *
     * @minItems 1
     */
    readonly places: readonly DustPlace[];

    /** The strokes at each place. */
    readonly repeat: IHandPhrase.IRepeat;

    /**
     * Seconds to the first place.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds from one place to the next.
     *
     * @exclusiveMinimum 0
     */
    readonly between: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;
  }

  /** The shoulder across the body, the chest, the front of the thighs, and the seat. */
  export type DustPlace = "shoulder" | "front" | "thighs" | "seat";

  /** Dust and pride. The numbers are authored choices. */
  export const DUSTING = {
    shoulder: {
      places: ["shoulder"],
      repeat: { count: 2, cycle: 0.4 },
      between: 0.3,
      retract: 0.4,
    },
    smugShoulder: {
      places: ["shoulder"],
      repeat: { count: 2, cycle: 0.5 },
      between: 0.3,
      retract: 0.5,
      body: { angles: { head: [-5, 0, 0] }, face: GESTURE_FACES.sly },
    },
    frontAndThighs: {
      places: ["front", "thighs"],
      repeat: { count: 2, cycle: 0.45 },
      between: 0.35,
      retract: 0.4,
      body: { lean: 12, angles: { head: [15, 0, 0] } },
    },
    seat: {
      places: ["seat"],
      repeat: { count: 3, cycle: 0.35 },
      between: 0.3,
      retract: 0.4,
    },
    full: {
      places: ["front", "thighs", "seat"],
      repeat: { count: 2, cycle: 0.45 },
      between: 0.4,
      retract: 0.4,
      body: { lean: 8, angles: { head: [12, 0, 0] } },
    },
  } as const satisfies Record<string, Omit<IDust, "side" | "approach">>;

  /**
   * Put the hands into the pockets.
   *
   * @param props The hands, the pocket, the fingers and the times.
   * @returns The play. The hands are over the slits at `open` and in them at `stroke`. They
   *   stay there past the end where the parameters say so.
   */
  export function handsInPockets(props: IPockets): IAutoMovieMotionHumanPlay {
    const { sides, pocket, fingers, rummage, approach, move, hold, retract, stays, manner, body } = props;
    const place = (at: IHandPlace): readonly Hand[] => sides.map((side) => ({
      side,
      fingers,
      at,
    }));
    return gesturePlay("handsInPockets", handPhrase({
      beats: [
        { name: "open", approach, hands: place(pocket.over) },
        {
          name: "stroke", approach: move, hold,
          hands: rummage === undefined
            ? place(pocket.inside)
            : place(pocket.inside).map((hand) => ({ ...hand, to: { ...pocket.inside, upMetres: rummage.metres } })),
          ...(rummage === undefined ? {} : { repeat: rummage.repeat }),
        },
        // The hand comes out the way it went in.
        ...(stays === undefined ? [{ name: "drawn", approach: move, hands: place(pocket.over) }] : []),
      ],
      ...(stays === undefined ? { retract } : { stays }), ...(manner === undefined ? {} : { manner }),
    }), "stroke", besides({ ...body, reached: "stroke", leave: stays === undefined ? "drawn" : "end" }));
  }

  /** The parameters of {@link handsInPockets}. */
  export interface IPockets extends Pick<Gesture, "manner" | "body"> {
    /**
     * The hands, each in the pocket on its own side.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];

    /** The way into the pocket, such as one of {@link POCKETS} or one from the garment's own frames. */
    readonly pocket: IPocket;

    /** What the fingers do, such as {@link POCKETED}.deep. */
    readonly fingers: handDigits.Fingers;

    /** Fumbling for something: the strokes and the metres the hand rises in each; still when absent. */
    readonly rummage?: { readonly repeat: IHandPhrase.IRepeat; readonly metres: number };

    /**
     * Seconds to over the slits.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds into the pockets, and out of them.
     *
     * @exclusiveMinimum 0
     */
    readonly move: number;

    /**
     * Seconds in them.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;

    /** The hands stay in past the end, until {@link handsOutOfPockets}; they come out when absent. */
    readonly stays?: true;
  }

  /** The palm over a slit and in the pocket. */
  export interface IPocket {
    readonly over: IHandPlace;
    readonly inside: IHandPlace;
  }

  /**
   * Draw the hands out of the pockets they are in.
   *
   * @param props The hands, the pocket and the times.
   * @returns The play. The hands are clear at `stroke`.
   */
  export function handsOutOfPockets(
    props: IOutOfPockets,
  ): IAutoMovieMotionHumanPlay {
    const { sides, pocket, move, retract, manner, body } = props;
    return gesturePlay(
      "handsOutOfPockets",
      handPhrase({
        beats: [
          {
            name: "stroke",
            approach: move,
            hands: sides.map((side) => ({
              side,
              fingers: "eased",
              at: pocket.over,
            })),
          },
        ],
        retract,
        ...(manner === undefined ? {} : { manner }),
      }),
      "stroke",
      besides({ ...body, reached: "stroke", leave: "stroke" }),
    );
  }

  /** The parameters of {@link handsOutOfPockets}. */
  export type IOutOfPockets = Pick<IPockets, "sides" | "pocket" | "move" | "retract" | "manner" | "body">;

  function brushed(
    place: DustPlace,
    side: AutoMovieHumanSide,
  ): readonly Hand[] {
    const both = (
      at: "chest" | "hip" | "thighFront",
      to: "ribs" | "thighFront" | "knee",
    ): readonly Hand[] => SIDES.map((hand) => ({
      side: hand,
      fingers: "eased",
      touch: true,
      at: site(sided(at, hand)),
      touchTo: true,
      to: site(sided(to, hand)),
    }));
    switch (place) {
      case "shoulder":
        return [
          {
            side,
            surface: "middlePad",
            fingers: "eased",
            touch: true,
            at: site(sided("shoulder", other(side))),
            touchTo: true,
            to: site(sided("upperArm", other(side))),
          },
        ];
      case "front":
        return both("chest", "ribs");
      case "thighs":
        return both("hip", "thighFront");
      case "seat":
        return SIDES.map((hand) => ({
          side: hand,
          fingers: "eased",
          at: PLACES.behindSeat,
          to: PLACES.belowSeat,
        }));
    }
  }

  const DOWN_IN = {
    fingers: { x: -0.15, y: -1, z: 0.15 },
    palm: { x: -1, y: 0.1, z: 0 },
  } as const;
  const ACROSS_IN = {
    fingers: { x: -0.9, y: -0.35, z: -0.1 },
    palm: { x: 0, y: 0, z: -1 },
  } as const;

  /** Ways into the usual pockets of the performer's own body. The numbers are authored choices. */
  export const POCKETS = {
    trouserFront: {
      over: { from: { side: "pocketFront" }, out: 0.45, up: 0.35, ...DOWN_IN },
      inside: { from: { side: "pocketFront" }, out: 0.2, up: -0.1, ...DOWN_IN },
    },
    trouserBack: {
      over: {
        from: { region: "seat" },
        out: 0.6,
        up: 0.45,
        ahead: -0.15,
        fingers: { x: -0.1, y: -1, z: 0.1 },
        palm: { x: 0, y: 0, z: 1 },
      },
      inside: {
        from: { region: "seat" },
        out: 0.5,
        up: 0.1,
        ahead: -0.08,
        fingers: { x: -0.1, y: -1, z: 0.1 },
        palm: { x: 0, y: 0, z: 1 },
      },
    },
    coat: {
      over: {
        from: { side: "hip" },
        out: 0.2,
        up: 0.4,
        ahead: 0.35,
        ...DOWN_IN,
      },
      inside: {
        from: { side: "hip" },
        out: 0.15,
        up: 0,
        ahead: 0.3,
        ...DOWN_IN,
      },
    },
    hoodieKangaroo: {
      over: { from: { region: "abdomen" }, out: 0.95, ahead: 0.2, ...ACROSS_IN },
      inside: {
        from: { region: "abdomen" },
        out: 0.45,
        up: -0.05,
        ahead: 0.2,
        ...ACROSS_IN,
      },
    },
  } as const satisfies Record<string, IPocket>;

  /** The fingers in a pocket: all in, or the thumb hooked outside. The numbers are authored choices. */
  export const POCKETED = {
    deep: "eased",
    thumbsOut: [
      { type: "pose", digit: "thumb", flexion: [-10, 0, 0] },
      { type: "pose", digit: "index", flexion: [10, 10, 5] },
      { type: "pose", digit: "middle", flexion: [10, 10, 5] },
      { type: "pose", digit: "ring", flexion: [12, 12, 5] },
      { type: "pose", digit: "little", flexion: [12, 12, 5] },
    ],
  } as const satisfies Record<string, handDigits.Fingers>;

  // ----------------------------------------------------------------- skin

  /** One hand that wipes, bare or with a cloth it holds. */
  export interface IWiped extends IAutoMovieMotionHumanTemplateParams {
    readonly hand: AutoMovieHumanSide;

    /** A tissue or a handkerchief in that hand, and the site of it that touches; the hand is bare when absent. */
    readonly cloth?: { readonly prop: string; readonly site: string };

    /**
     * Seconds to the face.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds of each way over the skin.
     *
     * @exclusiveMinimum 0
     */
    readonly wipe: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;

    readonly body?: besides.IBody;
  }

  /**
   * Wipe the sweat off the forehead, from the far temple to the near one.
   *
   * @param props The hand, the cloth and the times.
   * @returns The play. The hand is at the far temple at `open`, on the forehead at `across`,
   *   at the near temple at `stroke` and has shaken itself off at `flicked`.
   */
  export function wipeSweat(props: IWipeSweat): IAutoMovieMotionHumanPlay {
    const { hand, wipe, flick, flicked = PLACES.flicked } = props;
    return wiped(
      "wipeSweat",
      props,
      "handBack",
      [
        { name: "open", at: site(sided("temple", other(hand))) },
        { name: "across", at: site("forehead"), seconds: wipe },
        { name: "stroke", at: site(sided("temple", hand)), seconds: wipe },
      ],
      flick === undefined
        ? undefined
        : { name: "flicked", at: flicked, seconds: flick },
    );
  }

  /** The parameters of {@link wipeSweat}. */
  export interface IWipeSweat extends IWiped {
    /**
     * Seconds of the flick that shakes a bare hand off; none when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly flick?: number;

    /** Where the flick ends; `PLACES.flicked` when absent. */
    readonly flicked?: IHandPlace;
  }

  /** Hot work. The numbers are authored choices. */
  export const SWEAT = {
    wipe: 0.28,
    flick: 0.2,
    retract: 0.45,
    body: { angles: { head: [-4, 0, 0] }, face: GESTURE_FACES.exasperated },
  } as const satisfies Omit<IWipeSweat, "hand" | "approach">;

  /**
   * Wipe the tears from under the eyes, from the nose out.
   *
   * @param props The hand, the eyes and the times.
   * @returns The play. The hand is beside the nose at `leftTear` or `rightTear` and on that
   *   cheek at `leftWiped` or `rightWiped`.
   */
  export function wipeTears(props: IWipeTears): IAutoMovieMotionHumanPlay {
    const { eyes, between, innerShare, wipe } = props;
    return wiped(
      "wipeTears",
      props,
      "indexPad",
      eyes.flatMap((eye, i): readonly IDab[] => [
        {
          name: `${eye}Tear`,
          ...(i === 0 ? {} : { seconds: between }),
          at: faceFrame("noseBridge", AHEAD, UP, {
            toward: sided("cheek", eye),
            share: innerShare,
          }),
        },
        { name: `${eye}Wiped`, at: site(sided("cheek", eye)), seconds: wipe },
      ]),
    );
  }

  /** The parameters of {@link wipeTears}. */
  export interface IWipeTears extends IWiped {
    /**
     * The eyes in their order.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly eyes: readonly AutoMovieHumanSide[];

    /**
     * Where a wipe begins, as a share of the breadth from the middle of the nose to the cheek.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly innerShare: number;

    /**
     * Seconds from one eye to the other.
     *
     * @exclusiveMinimum 0
     */
    readonly between: number;
  }

  /** Crying. The numbers are authored choices. */
  export const TEARS = {
    innerShare: 0.45,
    wipe: 0.35,
    between: 0.25,
    retract: 0.5,
    body: { angles: { head: [10, 0, 0] }, face: GESTURE_FACES.tearful },
  } as const satisfies Omit<IWipeTears, "hand" | "eyes" | "approach">;

  /**
   * Wipe the mouth with a rough stroke of the back of the hand, or dab at it.
   *
   * @param props The way, the hand and the times.
   * @returns The play. A stroke is on the far corner at `open` and past the near one at
   *   `stroke`. The dabs touch at `dab1`, `dab2` and so on.
   */
  export function wipeMouth(props: IWipeMouth): IAutoMovieMotionHumanPlay {
    const { hand, wipe } = props;
    if (props.type === "stroke") {
      /** A corner of the lips on one side. */
      const corner = (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget =>
        faceFrame("mouth", AHEAD, UP, {
          toward: sided("cheek", side),
          share: props.halfShare,
        });
      return wiped("wipeMouth", props, "handBack", [
        { name: "open", at: corner(other(hand)) },
        { name: "stroke", at: corner(hand), seconds: wipe },
      ]);
    }
    const lips: IAutoMovieMotionFrameTarget = faceFrame("mouth", AHEAD, UP);
    return wiped("wipeMouth", props, "middlePad", Array.from({ length: props.dabs }, (
      _,
      i,
    ): readonly IDab[] => [
      ...(i === 0 ? [] : [{ name: `lifted${i}`, at: lips, liftMetres: props.liftMetres, seconds: wipe }]),
      { name: `dab${i + 1}`, at: lips, ...(i === 0 ? {} : { seconds: wipe }), hold: props.press },
    ]).flat());
  }

  /** The parameters of {@link wipeMouth}. */
  export type IWipeMouth =
    | (IWiped & {
        readonly type: "stroke";

        /**
         * How far from the middle of the lips the stroke begins and ends, as a share of the
         * breadth from there to the cheek.
         *
         * @minimum 0
         * @maximum 1
         */
        readonly halfShare: number;
      })
    | (IWiped & {
        readonly type: "dab";

        /**
         * How often it dabs.
         *
         * @minimum 1
         * @multipleOf 1
         */
        readonly dabs: number;

        /**
         * Seconds of each touch.
         *
         * @exclusiveMinimum 0
         */
        readonly press: number;

        /** Metres it lifts between two touches. */
        readonly liftMetres: number;
      });

  /** At a trough, or at a table. The numbers are authored choices. */
  export const MOUTHS = {
    rough: { type: "stroke", halfShare: 0.75, wipe: 0.25, retract: 0.4 },
    polite: {
      type: "dab",
      dabs: 2,
      press: 0.12,
      liftMetres: 0.015,
      wipe: 0.15,
      retract: 0.5,
    },
  } as const;

  /**
   * Shade the eyes to look far off, or against a glare.
   *
   * @param props The hand, the way and the times.
   * @returns The play. The hand is up from `stroke` to `strokeLeave`.
   */
  export function shieldEyes(props: IShieldEyes): IAutoMovieMotionHumanPlay {
    const { side, place, body } = props;
    if (props.type === "horizonVisor") {
      const { scanDegrees } = props;
      return handGesture(
        "shieldEyes",
        props,
        [
          {
            side,
            fingers: "saluteFlat",
            at: place ?? PLACES.overBrow,
          },
        ],
        undefined,
        scanDegrees === undefined
          ? []
          : [
              AutoMovieMotionHumanPose.add<string>({
                angles: { neck: [0, 0, scanDegrees] },
                start: "stroke",
                end: "strokeLeave",
                repeat: { count: 1, opposite: true },
              }),
            ],
      );
    }
    const { turnDegrees } = props;
    return handGesture("shieldEyes", {
      // The face turns away from the raised hand.
      ...props, body: { ...body, angles: { ...body?.angles, neck: [0, 0, side === "right" ? turnDegrees : -turnDegrees] } },
    }, [{
      side, fingers: "count5",
      at: place ?? PLACES.beforeEyes,
    }]);
  }

  /** The parameters of {@link shieldEyes}. */
  export type IShieldEyes = Gesture & {
    readonly side: AutoMovieHumanSide;
    readonly hold: number;

    /** Where the palm is; `PLACES.overBrow` for a far look and `PLACES.beforeEyes` for a glare when absent. */
    readonly place?: IHandPlace;
  } & (
    | {
        /** The flat hand over the brow. */
        readonly type: "horizonVisor";

        /** Degrees the head turns to the left and then to the right along the horizon; still when absent. */
        readonly scanDegrees?: number;
      }
    | {
        /** The palm out before a blinding light. */
        readonly type: "brightBlinded";

        /** Degrees the face turns away from the hand. */
        readonly turnDegrees: number;
      }
  );

  interface IDab {
    readonly name: string;
    readonly at: IAutoMovieMotionFrameTarget;

    /** Seconds of the way; the `approach` when absent. */
    readonly seconds?: number;
    readonly hold?: number;

    /** Metres it stays off the skin; it touches when absent. */
    readonly liftMetres?: number;
  }

  /** The dabs with the bare hand or with what it holds, and a last move through the air. */
  function wiped(
    name: string,
    { hand, cloth, approach, retract, manner, body }: IWiped,
    surface: NonNullable<Hand["surface"]>,
    dabs: readonly IDab[],
    away?: { readonly name: string; readonly at: IHandPlace; readonly seconds: number },
  ): IAutoMovieMotionHumanPlay {
    const first: string = dabs[0]!.name;
    const last: IDab = dabs[dabs.length - 1]!;
    const shared = manner === undefined ? {} : { manner };
    if (cloth === undefined) return gesturePlay(name, handPhrase({
      beats: [
        ...dabs.map((
          { name: dab, at, seconds = approach, hold, liftMetres },
        ): Beat => ({
          name: dab, approach: seconds, ...(hold === undefined ? {} : { hold }),
          hands: [{
            side: hand, surface, fingers: "eased", ...(liftMetres === undefined ? { at, touch: true } : { at: off(at, liftMetres) }),
          }],
        })),
        ...(away === undefined ? [] : [{ name: away.name, approach: away.seconds, hands: [{ side: hand, surface, at: away.at }] }]),
      ],
      retract, ...shared,
    }), last.name, besides({ ...body, reached: first, leave: last.hold === undefined ? last.name : `${last.name}Leave` }));
    return workPlay({
      name,
      decisive: last.name,
      ...shared,
      beats: [
        handledBeat(
          {
            name: "cloth",
            prop: cloth.prop,
            hand,
            start: { type: "held" },
            back: retract,
            stops: dabs.map(
              ({ name: dab, at, seconds = approach, hold, liftMetres = 0 }) => ({
                name: dab,
                seconds,
                ...(hold === undefined ? {} : { hold }),
                move: {
                  type: "at",
                  site: cloth.site,
                  align: "contact",
                  target: {
                    type: "offset",
                    of: at,
                    transform: {
                      position: { x: 0, y: liftMetres, z: 0 },
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                  },
                },
              }),
            ),
          },
          "start",
          "end",
        ),
        beside({
          ...body,
          reached: first,
          leave: last.hold === undefined ? last.name : `${last.name}Left`,
        }),
      ],
    });
  }

  /** A far horizon and a sudden light. The numbers are authored choices. */
  export const SHADES = {
    horizonVisor: {
      type: "horizonVisor",
      scanDegrees: 20,
      hold: 2.4,
      body: { face: GESTURE_FACES.squinting },
    },
    brightBlinded: {
      type: "brightBlinded",
      turnDegrees: 25,
      hold: 0.9,
      body: { angles: { head: [10, 0, 0] }, face: GESTURE_FACES.wincing },
    },
  } as const;

  /**
   * Press both palms on the ears and duck.
   *
   * @param props The times and what the body does.
   * @returns The play. The ears are covered from `stroke` to `strokeLeave`.
   */
  export function coverEars(props: ICoverEars): IAutoMovieMotionHumanPlay {
    return handGesture(
      "coverEars",
      props,
      SIDES.map(
        (side): Hand => ({
          side,
          fingers: "eased",
          touch: true,
          at: site(sided("ear", side)),
        }),
      ),
    );
  }

  /** The parameters of {@link coverEars}. */
  export interface ICoverEars extends Gesture {
    readonly hold: number;
  }

  /** A sudden noise. The numbers are authored choices. */
  export const LOUD_NOISE = {
    approach: 0.3,
    hold: 1.2,
    retract: 0.6,
    body: {
      angles: {
        head: [12, 0, 0],
        leftShoulder: [0, 12, 0],
        rightShoulder: [0, 12, 0],
      },
      lean: 10,
      face: GESTURE_FACES.wincing,
    },
  } as const satisfies ICoverEars;

  /**
   * Pinch the nose shut against a smell.
   *
   * @param props The hand, the waving of the other one and the times.
   * @returns The play. The nose is pinched from `stroke` on. The other hand is farthest out
   *   at `waft1`, `waft2` and so on.
   */
  export function pinchNose(props: IPinchNose): IAutoMovieMotionHumanPlay {
    const { side, sideShare, waft, wafts = {
      from: PLACES.waftedIn,
      to: PLACES.waftedOut,
    } } = props;
    /** The wing of the nose on one side under one pad. */
    const wing = (digit: "thumbPad" | "indexPad", on: AutoMovieHumanSide) => ({
      type: "contact" as const,
      digit,
      target: faceFrame(
        "nose",
        { x: on === "left" ? 1 : -1, y: 0, z: 0 },
        { x: 0, y: 0.5, z: -0.85 },
        { toward: sided("cheek", on), share: sideShare },
      ),
    });
    return handGesture(
      "pinchNose",
      props,
      [
        {
          side,
          surface: "grip",
          at: {
            from: { region: "nose" },
            ahead: 0.06,
            up: -0.04,
            fingers: { x: -0.35, y: 0.75, z: -0.55 },
            palm: { x: 0, y: -0.55, z: -0.85 },
          },
          fingers: [
            wing("thumbPad", side),
            wing("indexPad", other(side)),
            ...(["middle", "ring", "little"] as const).map((digit) => ({ type: "pose" as const, digit, flexion: [55, 65, 35] as const })),
          ],
        },
        ...(waft === undefined ? [] : [{ side: other(side), fingers: "eased" as const, at: wafts.from, to: wafts.to, events: "waft" }]),
      ],
      waft,
    );
  }

  /** The parameters of {@link pinchNose}. */
  export interface IPinchNose extends Gesture {
    readonly side: AutoMovieHumanSide;

    /**
     * How far from the middle of the nose each pad is, as a share of the breadth from there to
     * the cheek.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly sideShare: number;

    /** The other hand waves the smell away; it is free when absent. */
    readonly waft?: IHandPhrase.IRepeat;

    /** The two ends of that way; `PLACES.waftedIn` and `PLACES.waftedOut` when absent. */
    readonly wafts?: Readonly<Record<"from" | "to", IHandPlace>>;
  }

  /** A bad smell. The numbers are authored choices. */
  export const STENCH = {
    sideShare: 0.3,
    waft: { count: 3, cycle: 0.45 },
    hold: 0.4,
    body: {
      angles: { head: [-8, 0, 0] },
      lean: { degrees: 4, azimuth: 180 },
      face: GESTURE_FACES.disgusted,
    },
  } as const satisfies Omit<IPinchNose, "side">;

  /**
   * Lay one palm or both on the mouth.
   *
   * @param props The hands, the times and what the body does.
   * @returns The play. The mouth is covered from `stroke` to `strokeLeave`.
   */
  export function coverMouth(props: ICoverMouth): IAutoMovieMotionHumanPlay {
    const { side, both, shake } = props;
    return handGesture("coverMouth", props, [
      { side, surface: "middlePad", fingers: "eased", touch: true, at: site("mouth") },
      // The second hand lies on the first.
      ...(both === undefined ? [] : [{
        side: other(side), fingers: "eased" as const, touch: true as const, at: site(sided("handBack", side)),
      }]),
    ], undefined, shake === undefined ? [] : [AutoMovieMotionHumanPose.add<string>({
      angles: { chest: [shake.degrees, 0, 0], leftShoulder: [0, shake.degrees, 0], rightShoulder: [0, shake.degrees, 0] },
      start: "stroke", end: "strokeLeave", repeat: { count: shake.count },
    })]);
  }

  /** The parameters of {@link coverMouth}. */
  export interface ICoverMouth extends Gesture {
    /** The hand on the mouth. */
    readonly side: AutoMovieHumanSide;

    /** The other hand lies on it too; it is free when absent. */
    readonly both?: true;

    readonly hold: number;

    /** A laugh in the chest and the shoulders: how often and how many degrees; none when absent. */
    readonly shake?: { readonly count: number; readonly degrees: number };
  }

  /** Why a mouth is covered. The numbers are authored choices. */
  export const GASPS = {
    shock: {
      both: true,
      approach: 0.35,
      hold: 1.4,
      retract: 0.7,
      body: { lean: { degrees: 5, azimuth: 180 }, face: GESTURE_FACES.shocked },
    },
    horror: {
      approach: 0.3,
      hold: 1.8,
      retract: 0.8,
      body: {
        lean: { degrees: 8, azimuth: 180 },
        angles: { head: [8, 0, 0] },
        face: GESTURE_FACES.shocked,
      },
    },
    giggle: {
      approach: 0.35,
      hold: 1.2,
      retract: 0.5,
      shake: { count: 5, degrees: 3 },
      body: { angles: { head: [8, 0, 0] }, face: GESTURE_FACES.grin },
    },
    disgust: {
      approach: 0.35,
      hold: 1,
      retract: 0.6,
      body: {
        lean: { degrees: 5, azimuth: 180 },
        angles: { head: [0, 0, 20] },
        face: GESTURE_FACES.disgusted,
      },
    },
  } as const satisfies Record<string, Omit<ICoverMouth, "side">>;

  /**
   * Look at one's own nails, or blow on them and buff them on the chest.
   *
   * @param props The hand, the way and the times.
   * @returns The play. The nails are before the eyes at `stroke`. They are blown on until
   *   `strokeLeave`, rubbed on the chest from `buffed` to `buffedEnd` and looked at again at
   *   `admired`.
   */
  export function inspectNails(
    props: IInspectNails,
  ): IAutoMovieMotionHumanPlay {
    const { side, place = PLACES.nailsShown, fingers = FINGERS.nailsShown, approach, hold, retract, manner, body } = props;
    const buff = props.type === "blowAndBuff" ? props.buff : undefined;
    const shown: Hand = { side, surface: "fist", fingers, at: place };
    const last: string = buff === undefined ? "strokeLeave" : "admiredLeave";
    /** The nails lie on the other side of the chest. */
    const chest = site(sided("chest", other(side)));
    return gesturePlay("inspectNails", handPhrase({
      beats: [
        { name: "stroke", hands: [shown], hold, ...(approach === undefined ? {} : { approach }) },
        ...(buff === undefined ? [] : [
          {
            name: "buffed", approach: buff.way, repeat: buff.repeat,
            hands: [{ side, surface: "indexTip" as const, touch: true as const, at: chest, touchTo: true as const, to: site("sternum") }],
          },
          { name: "admired", approach: buff.way, hands: [shown], hold: buff.admire },
        ]),
      ],
      ...(retract === undefined ? {} : { retract }), ...(manner === undefined ? {} : { manner }),
    }), "stroke", [
      ...besides({
        ...body, reached: "stroke", leave: last, gaze: { target: site(sided("middleTip", side)), recruit: "head" },
      }),
      ...(buff === undefined ? [] : [AutoMovieMotionHumanFaceAct.express<string>({
        target: GESTURE_FACES.blowing, intensity: 1, onset: "start", hold: "stroke", offset: "strokeLeave", end: "buffed",
      })]),
    ]);
  }

  /** The parameters of {@link inspectNails}. */
  export type IInspectNails = Gesture & {
    readonly side: AutoMovieHumanSide;
    readonly hold: number;

    /** Where the nails are looked at; `PLACES.nailsShown` when absent. */
    readonly place?: IHandPlace;

    /** How the fingers are bent; `FINGERS.nailsShown` when absent. */
    readonly fingers?: handDigits.Fingers;
  } & (
    | { readonly type: "bored" }
    | {
        readonly type: "blowAndBuff";

        /** Seconds of each way to the chest and back, the rubs, and the seconds of the last look. */
        readonly buff: { readonly way: number; readonly repeat: IHandPhrase.IRepeat; readonly admire: number };
      }
  );

  /** Nothing better to do, or very pleased with oneself. The numbers are authored choices. */
  export const NAILS = {
    bored: { type: "bored", hold: 1.8, body: { face: GESTURE_FACES.bored } },
    blowAndBuff: {
      type: "blowAndBuff",
      hold: 0.6,
      buff: { way: 0.35, repeat: { count: 3, cycle: 0.3 }, admire: 0.8 },
    },
  } as const;

  // ----------------------------------------------------------------- shared

  type Stage = IAutoMovieMotionHumanReach.IStage<string>;

  const UP = { x: 0, y: 1, z: 0 } as const;
  const AHEAD = { x: 0, y: 0, z: 1 } as const;

  function site(
    region: AutoMovieHumanoidRegion,
  ): { type: "site"; site: AutoMovieHumanoidRegion } {
    return { type: "site", site: region };
  }

  function palm(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffector {
    return { type: "hand", side, surface: "palm" };
  }

  /** Degrees that bend the head toward one side; the bend to the right is positive. */
  function toward(side: AutoMovieHumanSide, degrees: number): number {
    return side === "right" ? degrees : -degrees;
  }

  /** The place some metres off a surface, turned to face it as a pad does. */
  function off(
    of: IAutoMovieMotionFrameTarget,
    metres: number,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of,
      transform: {
        position: { x: 0, y: metres, z: 0 },
        rotation: { x: 1, y: 0, z: 0, w: 0 },
      },
    };
  }

  function beside(props: besides.IProps): IWorkBeat {
    return { phases: [], operations: besides(props) };
  }

  /** The hand that is worked on, held before the body. */
  function shownHand(
    side: AutoMovieHumanSide,
    place: IHandPlace,
    start: string,
    end: string,
  ): IWorkBeat {
    return {
      phases: [],
      operations: [
        AutoMovieMotionHumanReach.arm<string>({
          side,
          back: "end",
          stages: [
            {
              type: "goal",
              start,
              end,
              goal: {
                effector: palm(side),
                target: handPlace(side, place),
                align: "frame",
              },
            },
          ],
        }),
      ],
    };
  }

  /** A worn item moved to a new seat, and what the body does with it. */
  function adjusted(
    name: string,
    { hand, reach, move, withdraw, body, after, manner }: IAdjusted,
    item: Pick<wornBeat.IWorn, "name" | "prop" | "grip" | "second" | "on" | "seat">,
  ): IAutoMovieMotionHumanPlay {
    return workPlay({
      name, decisive: `${item.name}Placed`, ...(manner === undefined ? {} : { manner }),
      beats: [
        wornBeat({
          ...item, hand, seconds: move, withdraw, ...(reach === undefined ? {} : { reach }),
        }, "start", after === undefined ? "end" : "handBack"),
        ...(after === undefined ? [] : [{
          phases: [{ name: "handBack", length: after.hold }, { name: "eased", length: after.ease }], operations: [],
        }]),
        beside({ ...body, reached: `${item.name}Taken`, leave: after === undefined ? `${item.name}Placed` : "eased" }),
      ],
    });
  }

  /** The knuckles up and in, the palm to the body. */
  const GRASPING = {
    fingers: { x: -0.8, y: 0.5, z: 0 },
    palm: { x: 0, y: 0, z: -1 },
  } as const;

  /** Where the hands of these acts are in the air about the body. The numbers are authored choices. */
  export const PLACES = {
    /** The fingers over the ear, pointing back. */
    overEar: { from: { side: "ear" }, out: 0.1, up: 0.12, ahead: -0.02, fingers: { x: -0.1, y: 0.4, z: -1 }, palm: { x: -1, y: -0.1, z: 0 } },

    /** One of two hands beside the middle of the crown. */
    besideCrown: { from: { region: "crown" }, out: 0.3, up: 0.04, fingers: { x: -0.3, y: 0.2, z: -1 }, palm: { x: -0.4, y: -1, z: 0 } },

    /** The forearm across before the body with its inside up. */
    forearmShown: { out: 0.35, up: -0.3, ahead: 1.05, fingers: { x: -0.5, y: 0.2, z: 1 }, palm: { x: -0.3, y: 1, z: 0 } },

    /** A palm behind the seat, and the end of its stroke down. */
    behindSeat: { from: { region: "seat" }, out: 0.5, up: 0.1, ahead: -0.06, fingers: { x: -0.1, y: -1, z: 0.1 }, palm: { x: 0, y: 0, z: 1 } },
    belowSeat: { from: { region: "seat" }, out: 0.5, up: -0.35, ahead: -0.06, fingers: { x: -0.1, y: -1, z: 0.1 }, palm: { x: 0, y: 0, z: 1 } },

    /** The back of the hand out to its own side, away from the face. */
    flicked: { from: { side: "temple" }, out: 1.4, up: -0.3, ahead: 0.5, fingers: { x: 0.8, y: -0.4, z: 0.4 }, palm: { x: -0.3, y: -1, z: 0 } },

    /** A flat hand over the brow, and a palm out before the eyes. */
    overBrow: { from: { region: "forehead" }, out: 0.35, up: 0.03, ahead: 0.25, fingers: { x: -1, y: 0.05, z: 0.1 }, palm: { x: 0, y: -1, z: -0.15 } },
    beforeEyes: { from: { region: "forehead" }, out: 0.3, ahead: 1, fingers: { x: -0.4, y: 1, z: 0 }, palm: { x: 0, y: 0.1, z: 1 } },

    /** The two ends of the way of a hand that waves a smell off before the face. */
    waftedIn: { out: 0.3, up: 0.6, ahead: 1, fingers: { x: -0.4, y: 1, z: 0.1 }, palm: { x: 1, y: 0.3, z: 0 } },
    waftedOut: { out: 1.5, up: 0.5, ahead: 1, fingers: { x: 0.5, y: 0.9, z: 0.1 }, palm: { x: 1, y: -0.2, z: 0 } },

    /** Bent fingers before the chest with the nails to the eyes. */
    nailsShown: { out: 0.35, up: 0.35, ahead: 1.15, fingers: { x: -0.4, y: 0.9, z: 0.2 }, palm: { x: 0, y: 0.2, z: -1 } },

    /** Two edges of a coat drawn past each other, the hand on the outer edge and the hand below it. */
    coatOver: { from: { region: "sternum" }, out: -0.25, up: 0.05, ahead: 0.4, ...GRASPING },
    coatUnder: { from: { region: "sternum" }, out: -0.25, up: -0.25, ahead: 0.25, ...GRASPING },

    /** A collar held at the sides of the neck, and turned up. */
    collarDown: { from: { side: "neck" }, out: 0.3, up: -0.15, ...GRASPING },
    collarUp: { from: { side: "neck" }, out: 0.3, up: 0.1, ...GRASPING },
  } as const satisfies Record<string, IHandPlace>;

  function shape(
    ...flexions: readonly [thumb: Flexion, index: Flexion, middle: Flexion, ring: Flexion, little: Flexion]
  ): handDigits.Fingers {
    return (["thumb", "index", "middle", "ring", "little"] as const).map(
      (digit, i) => ({ type: "pose", digit, flexion: flexions[i]! }),
    );
  }

  type Flexion = readonly [number, number, number];

  /** How the fingers are bent in these acts. The degrees are authored choices. */
  export const FINGERS = {
    /** The first two fingers out to draw a lock along. */
    sweeping: shape([10, 15, 10], [15, 20, 10], [20, 25, 10], [45, 50, 25], [50, 55, 30]),

    /** Bent like the teeth of a comb. */
    combing: shape([5, 10, 10], [25, 30, 15], [25, 30, 15], [25, 30, 15], [25, 30, 15]),

    /** Around a tail of hair. */
    gathering: shape([25, 25, 20], [55, 60, 35], [60, 65, 40], [60, 65, 40], [60, 65, 40]),

    /** The index hooked, the others in. */
    hooked: shape([15, 25, 20], [20, 75, 35], [80, 85, 50], [80, 90, 55], [80, 90, 55]),

    /** Half a fist that shows its nails. */
    nailsShown: shape([10, 20, 15], [40, 85, 45], [40, 85, 45], [42, 85, 45], [45, 85, 45]),
  } as const satisfies Record<string, handDigits.Fingers>;
}
