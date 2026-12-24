import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanKitchen } from "./AutoMovieMotionHumanKitchen";

/** Drinking and eating at a table or on one's feet. What is drunk or bitten off does not leave the vessel or the food. */
export namespace AutoMovieMotionHumanDining {
  const MOUTH: IAutoMovieMotionFrameTarget = { type: "site", site: "mouth" };

  /** The parameters of {@link sipHotDrinkAndBlow}. */
  export interface ISip extends IAutoMovieMotionHumanTemplateParams {
    /** A cup whose `lip` is the rim that is drunk from, on the side of the mouth. */
    readonly cup: IAutoMoviePropRef<"lip">;

    readonly hand: AutoMovieHumanSide;

    /** The place it is taken by; it is in the hand as the act opens when absent. */
    readonly grip?: string;

    /** The other palm against the cup until it goes down; that hand does nothing when absent. */
    readonly cradle?: IAutoMovieMotionFrameTarget;

    /** Metres of the rim below the mouth and before it while the drink cools. */
    readonly near: Readonly<Record<"below" | "before", number>>;

    /** Metres of the rim before the middle of the mouth as it lies on the lower lip. */
    readonly gap: number;

    /** Degrees the cup is tilted toward the mouth. */
    readonly sipDegrees: number;

    /**
     * Seconds of cooling breath, with the face that blows, such as
     * {@link AutoMovieMotionHumanKitchen.BLOW}; the cup goes straight on when absent.
     */
    readonly blow?: { readonly face: IAutoMovieExpressionRecipe; readonly seconds: number };

    /** The share of a gulp that shows once the cup is upright again, from 0 to 1; none when absent. */
    readonly swallow?: number;

    /** Where the cup is set down; the hand keeps it when absent. */
    readonly rest?: IAutoMovieMotionHumanCustody.IDestination;

    /** The trunk, the head and the eyes toward the cup; still when absent. */
    readonly body?: besides.IBody;

    /** Seconds to the cup, up, to the lips, of the tilt, of the sip, of the pause after it, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "raise" | "near" | "tilt" | "sip" | "pause" | "lower" | "withdraw", number>>;
  }

  /**
   * Take a hot drink up, blow on it, sip and set it down.
   *
   * The cup is before the mouth at `cooling`, at the lips at `atLips`, tilted at `sipped`
   * and upright again at `righted`. It is taken at `cupTaken` and back at `cupPlaced`.
   *
   * @param props The cup, its places, the sip and the paces.
   * @returns The play.
   */
  export function sipHotDrinkAndBlow(props: ISip): IAutoMovieMotionHumanPlay {
    const { cup, hand, grip, cradle, near, gap, sipDegrees, blow, swallow, rest, body, pace, manner } = props;
    /** The rim this far from the mouth, the cup as upright as it stood. */
    const rim = (
      below: number,
      before: number,
    ): IAutoMovieMotionFrameTargetProportional => ({
      type: "proportional",
      of: { type: "site", entity: cup, site: "lip" },
      axes: "heading",
      x: { from: MOUTH },
      y: { from: MOUTH, metres: -below },
      z: { from: MOUTH, metres: before },
    });
    const stop = (
      name: string,
      seconds: number,
      target: IAutoMovieMotionFrameTarget,
      hold?: number,
    ): handledBeat.IStop => ({
      name,
      seconds,
      move: { type: "at", site: "lip", target },
      ...(hold === undefined ? {} : { hold }),
    });
    const lips = rim(0, gap);
    const free: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return workPlay({
      name: "sipHotDrinkAndBlow", decisive: "sipped", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "cup", prop: cup, hand,
          start: grip === undefined ? { type: "held" } : { type: "taken", grip, reach: pace.reach },
          stops: [
            stop("cooling", pace.raise, rim(near.below, near.before), blow?.seconds), stop("atLips", pace.near, lips),
            // The lip faces the performer, so that a positive pitch takes the top of the cup to the mouth.
            stop("sipped", pace.tilt, { ...lips, pitch: sipDegrees }, pace.sip),
            {
              ...stop("righted", pace.tilt, rim(near.below, near.before), pace.pause),
              within: ["swallowed", "swallowing", "cleared"].map((name) => ({ name, length: pace.pause })),
            },
          ],
          ...(rest === undefined ? { back: pace.lower } : { place: { target: rest, seconds: pace.lower, withdraw: pace.withdraw } }),
        }, "start", "end"),
        {
          phases: [],
          operations: [
            ...(cradle === undefined ? [] : [AutoMovieMotionHumanReach.arm<string>({
              side: free, back: "end",
              stages: [{
                type: "goal", start: "cooling", end: "rightedLeft", touch: true,
                goal: { effector: { type: "hand", side: free, surface: "palm" }, target: cradle, align: "contact" },
              }],
            })]),
            ...(blow === undefined ? [] : besides({
              start: grip === undefined ? "start" : "cupTaken", reached: "cooling", leave: "coolingLeft", end: "atLips", face: blow.face,
            })),
            ...(swallow === undefined ? [] : AutoMovieMotionHumanFaceAct.oralHabit<string>({
              kind: "gulp", intensity: swallow, times: ["righted", "swallowed", "swallowing", "cleared", "rightedLeft"],
            })),
            ...besides({ ...body, reached: "cooling", leave: "rightedLeft" }),
          ],
        },
      ],
    });
  }

  /** An open mouth that takes a bite, and the jaw at its widest in one chew. The weights are authored choices. */
  export const BITE = {
    open: { name: "openToBite", bases: [], channels: { jawOpen: 0.45 } },
    chew: {
      name: "chewing",
      bases: [],
      channels: {
        jawOpen: 0.16,
        mouthPressLeft: 0.25,
        mouthPressRight: 0.25,
        cheekPuff: 0.1,
      },
    },
  } as const satisfies Record<string, IAutoMovieExpressionRecipe>;

  /** How food is chewed. */
  export interface IChew {
    /** The face with the jaw at its widest. */
    readonly face: IAutoMovieExpressionRecipe;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Seconds the jaw opens and closes in one chew. Each is longer than 0. */
    readonly pace: Readonly<Record<"open" | "close", number>>;
  }

  /** A cloth drawn over the lips. */
  export interface IDab {
    readonly napkin: string;

    /** The place the free hand takes it by, and the place that touches the lips, +Y out of it. */
    readonly grip: string;
    readonly face: string;

    /** The two ends of the way over the lips, +Y out of the skin. */
    readonly from: IAutoMovieMotionFrameTarget;
    readonly to: IAutoMovieMotionFrameTarget;

    /**
     * Strokes there and back.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /** Seconds to the napkin, up to the lips, of all strokes, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "raise" | "dab" | "lower" | "withdraw", number>>;
  }

  /** The parameters of {@link eatAndChewBite}. */
  export interface IEat extends IAutoMovieMotionHumanTemplateParams {
    /** Food, or a fork, a spoon or chopsticks that carry it, in the hand as the act opens. */
    readonly foodOrUtensil: string;

    readonly hand: AutoMovieHumanSide;

    /** The place of it that goes to the mouth. */
    readonly biteSite: string;

    /** Where that place is before the mouth and in it, and where it is while the food is chewed. */
    readonly places: Readonly<Record<"near" | "atMouth" | "lowered", IAutoMovieMotionFrameTarget>>;

    /** The mouth open to the bite, such as `open` of {@link BITE}. */
    readonly mouth: IAutoMovieExpressionRecipe;

    readonly chew: IChew;

    readonly dab?: IDab;

    /** The trunk, the head and the eyes that go to meet the food; still when absent. */
    readonly body?: besides.IBody;

    /** Seconds before the mouth, into it, of the bite, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"raise" | "near" | "bite" | "lower" | "withdraw", number>>;
  }

  /**
   * Bring a bite to the mouth, chew it and dab the lips.
   *
   * The food is before the open mouth at `offered`, in it at `bitten` and away at
   * `lowered`. The jaw is at its widest at `opened1` and closed at `chewed1`, and so on. A
   * napkin is on the lips from `dabbing`.
   *
   * @param props The food, its places, the face, the chewing and the paces.
   * @returns The play. The food or the utensil stays in the hand.
   * @todo Waits for a change of matter. Then what is bitten off leaves the food at `bitten`.
   */
  export function eatAndChewBite(props: IEat): IAutoMovieMotionHumanPlay {
    const { foodOrUtensil, hand, biteSite, places, mouth, chew, dab, body, pace, manner } = props;
    const stop = (
      name: string,
      seconds: number,
      target: IAutoMovieMotionFrameTarget,
      hold?: number,
    ): handledBeat.IStop => ({
      name,
      seconds,
      move: { type: "at", site: biteSite, target },
      ...(hold === undefined ? {} : { hold }),
    });
    const { count } = chew;
    /** The jaw is closed after each chew; the last one ends as the hand goes back. */
    const closed = (round: number): string => round === 0
      ? "lowered"
      : round === count
        ? "loweredLeft"
        : `chewed${round}`;
    const rounds: readonly number[] = Array.from(
      { length: count },
      (_, i) => i + 1,
    );
    const eaten: string = dab === undefined ? "end" : "eaten";
    return workPlay({
      name: "eatAndChewBite", decisive: "bitten", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "food", prop: foodOrUtensil, hand, start: { type: "held" }, back: pace.withdraw,
          stops: [
            stop("offered", pace.raise, places.near), stop("bitten", pace.near, places.atMouth, pace.bite),
            {
              ...stop("lowered", pace.lower, places.lowered, chew.pace.open),
              within: rounds.flatMap((round) => [
                { name: `opened${round}`, length: chew.pace.close },
                ...(round === count ? [] : [{ name: closed(round), length: chew.pace.open }]),
              ]),
            },
          ],
        }, "start", eaten),
        {
          phases: [],
          operations: [
            ...besides({ start: "start", reached: "offered", leave: "bitten", end: "bittenLeft", face: mouth }),
            ...rounds.flatMap((
              round,
            ): readonly IAutoMovieMotionHumanOperand<string>[] => besides({
              start: closed(round - 1), reached: `opened${round}`, leave: `opened${round}`, end: closed(round), face: chew.face,
            })),
            ...besides({ ...body, reached: "offered", leave: "bittenLeft", end: "lowered" }),
          ],
        },
        ...(dab === undefined ? [] : [handledBeat({
          name: "napkin", prop: dab.napkin, hand: AutoMovieMotionHumanSide.other(hand),
          start: { type: "taken", grip: dab.grip, reach: dab.pace.reach },
          stops: [{
            name: "dabbing", seconds: dab.pace.raise, hold: dab.pace.dab,
            move: { type: "strokes", site: dab.face, from: dab.from, to: dab.to, count: dab.count, align: "contact" },
          }],
          place: { target: dab.rest, seconds: dab.pace.lower, withdraw: dab.pace.withdraw },
        }, eaten, "end")]),
      ],
    });
  }
}
