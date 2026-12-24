import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { digitBend } from "../../../internal/gesture/digitBend";
import { faceFrame } from "../../../internal/gesture/faceFrame";
import { handGesture } from "../../../internal/gesture/handGesture";
import { twoStepGesture } from "../../../internal/gesture/twoStepGesture";
import type { handDigits } from "../../../internal/hand/handDigits";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

type Hand = IHandPhrase.IHand;
type Gesture = handGesture.IGesture;

/**
 * Gestures of a hand on the performer's own head, neck or wrist.
 *
 * Each plays with free hands over whatever stand, walk or seat the performer
 * entered on. The hand is there at `stroke`. A hand that touches nothing has a place
 * of its own, which the author changes in part or as a whole. Named manners are
 * exported values spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanGestureTouch.shush({
 *     ...AutoMovieMotionHumanGestureTouch.SHUSHES.gentle, side: "right", approach: 0.4,
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanGestureTouch {
  /** A gesture of one hand. */
  export interface IOneHand extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;
  }

  /** A gesture of one hand that strokes while it is there. */
  export interface IStroked extends IOneHand {
    /** The number and the seconds of the strokes, there and back. */
    readonly repeat: IHandPhrase.IRepeat;
  }

  /**
   * Lay an upright finger on the lips: quiet.
   *
   * @param props The hand, the glances and the times.
   * @returns The play. The finger is on the lips from `stroke` to `strokeLeave`.
   */
  export function shush(props: IShush): IAutoMovieMotionHumanPlay {
    const { side, glanceDegrees } = props;
    return handGesture(
      "shush",
      props,
      [
        {
          side,
          surface: "indexPad",
          fingers: "count1",
          touch: true,
          at: faceFrame("mouth", { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }),
        },
      ],
      undefined,
      glanceDegrees === undefined
        ? []
        : [
            AutoMovieMotionHumanPose.add<string>({
              angles: { head: [0, 0, glanceDegrees] },
              start: "stroke",
              end: "strokeLeave",
              repeat: { count: 1, opposite: true },
            }),
          ],
    );
  }

  /** The parameters of {@link shush}. */
  export interface IShush extends IOneHand {
    readonly hold: number;

    /** Degrees the head turns to the left and then to the right, to see who hears; still when absent. */
    readonly glanceDegrees?: number;
  }

  /** Ways to ask for quiet. The numbers are authored choices. */
  export const SHUSHES = {
    gentle: { hold: 1.2, body: { lean: 5, face: GESTURE_FACES.hush } },
    urgent: { hold: 1.2, body: { lean: 8, face: GESTURE_FACES.hushUrgent } },
    conspiratorial: {
      hold: 1.2,
      glanceDegrees: 18,
      body: { lean: 5, face: GESTURE_FACES.hushConspiratorial },
    },
  } as const satisfies Record<string, Omit<IShush, "side">>;

  /**
   * Cup a hand behind the ear and turn that ear to a sound.
   *
   * @param props The ear, its turn, who is heard and the times.
   * @returns The play. The hand is at the ear from `stroke` to `strokeLeave`.
   */
  export function earCup(props: IEarCup): IAutoMovieMotionHumanPlay {
    const { side, turnDegrees, source, hold } = props;
    return handGesture("earCup", props, [{
      side, fingers: CUPPED,
      at: {
        from: { side: "ear" }, out: 0.15, up: -0.1, ahead: -0.12,
        fingers: { x: 0.1, y: 1, z: 0.1 }, palm: { x: -0.35, y: 0, z: 1 }, ...props.at,
      },
    }], undefined, besides({
      // Turning away from a side brings its ear to the front.
      angles: { head: [0, 0, side === "left" ? -turnDegrees : turnDegrees] },
      ...(source === undefined ? {} : { gaze: { target: source, recruit: "eyes" } }),
      reached: "stroke", leave: hold === undefined ? "stroke" : "strokeLeave",
    }));
  }

  /** The parameters of {@link earCup}. */
  export type IEarCup = IOneHand & {
    /** Degrees the head turns to bring the ear to the front, added to the head's angles in `body`. */
    readonly turnDegrees: number;

    /** What differs from the hand's own place behind the ear; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  } & (
    | {
        /** The eyes go with the head, or where the `gaze` of `body` sends them. */
        readonly source?: undefined;
      }
    | {
        /** Whom or what the eyes alone stay on, such as the speaker's mouth. */
        readonly source: IAutoMovieMotionFrameTarget;
        readonly body?: { readonly gaze?: undefined };
      }
  );

  /** Straining to hear. The numbers are authored choices. */
  export const EAR_CUP = {
    turnDegrees: 28,
    hold: 1.5,
    body: { lean: 8, face: GESTURE_FACES.listening },
  } as const satisfies Omit<IEarCup, "side">;

  /**
   * Hold up the wrist and tap on the watch: it is late.
   *
   * @param props The wrist, the dial, the taps and the times.
   * @returns The play. The finger is on the dial at `tap1`, `tap2` and so on.
   */
  export function watchTap(props: IWatchTap): IAutoMovieMotionHumanPlay {
    const { wrist, liftMetres, repeat } = props;
    const dial: IAutoMovieMotionFrameTarget = props.dial ?? {
      type: "proportional", of: { type: "site", site: sided("handBack", wrist) }, axes: "of",
      z: { from: { type: "site", site: sided("wrist", wrist) } },
    };
    return handGesture(
      "watchTap",
      props,
      [
        {
          side: wrist,
          fingers: "eased",
          at: {
            out: -0.1,
            up: 0.1,
            ahead: 0.85,
            fingers: { x: -1, y: 0.1, z: 0.1 },
            palm: { x: 0, y: -0.7, z: -1 },
            ...props.at,
          },
        },
        {
          side: other(wrist),
          surface: "indexTip",
          fingers: "count1",
          to: dial,
          touchTo: true,
          events: "tap",
          at: {
            type: "offset",
            of: dial,
            transform: {
              position: { x: 0, y: liftMetres, z: 0 },
              rotation: DOWNWARD,
            },
          },
        },
      ],
      repeat,
    );
  }

  /** The parameters of {@link watchTap}. */
  export interface IWatchTap extends Gesture {
    /** The arm that wears the watch. */
    readonly wrist: AutoMovieHumanSide;

    /** What differs from the place before the chest where that arm shows the watch; nothing when absent. */
    readonly at?: Partial<IHandPlace>;

    /** The dial, +Y out of it, such as the `face` of a worn watch; the back of the wrist when absent. */
    readonly dial?: IAutoMovieMotionFrameTarget;

    /**
     * Metres the finger lifts off the dial between the taps.
     *
     * @exclusiveMinimum 0
     */
    readonly liftMetres: number;

    /** The number and the seconds of the taps. */
    readonly repeat: IHandPhrase.IRepeat;
  }

  /** Out of time. The numbers are authored choices. */
  export const WATCH_TAP = {
    liftMetres: 0.03,
    repeat: { count: 2, cycle: 0.22 },
    hold: 0.4,
    body: { face: GESTURE_FACES.impatient },
  } as const satisfies Omit<IWatchTap, "wrist">;

  /** Half a turn about +X: a finger over a surface points into it. */
  const DOWNWARD = { x: 1, y: 0, z: 0, w: 0 } as const;

  /**
   * Kiss the gathered fingertips and throw them open: delicious.
   *
   * @param props The hand, the two faces and the times.
   * @returns The play. The fingertips are on the lips from `open` to `openLeave`
   *   and the hand is open at `stroke`.
   */
  export function chefsKiss(props: IChefsKiss): IAutoMovieMotionHumanPlay {
    const { side, kissing, delighted } = props;
    return twoStepGesture(
      "chefsKiss",
      props,
      [
        {
          side,
          surface: "indexTip",
          fingers: "chefKiss",
          touch: true,
          at: { type: "site", site: "mouth" },
        },
      ],
      [
        {
          side,
          fingers: "count5",
          at: {
            from: { region: "mouth" },
            out: 1.2,
            up: 0.3,
            ahead: 1,
            fingers: { x: 0.35, y: 1, z: 0.2 },
            palm: { x: 0, y: 0.3, z: 1 },
            ...props.to,
          },
        },
      ],
      [
        AutoMovieMotionHumanFaceAct.express<string>({
          target: kissing,
          intensity: 1,
          onset: "start",
          hold: "open",
          offset: "openLeave",
          end: "stroke",
        }),
        AutoMovieMotionHumanFaceAct.express<string>({
          target: delighted,
          intensity: 1,
          onset: "openLeave",
          hold: "stroke",
          offset: "strokeLeave",
          end: "end",
        }),
        AutoMovieMotionHumanPose.add<string>({
          angles: { head: [-props.liftDegrees, 0, 0] },
          start: "openLeave",
          end: "end",
          rise: { start: "openLeave", end: "stroke" },
          fall: { start: "strokeLeave", end: "end" },
        }),
      ],
    );
  }

  /** The parameters of {@link chefsKiss}. */
  export interface IChefsKiss extends Omit<twoStepGesture.ITwoStep, "body"> {
    /** The hand. */
    readonly side: AutoMovieHumanSide;
    readonly rest: number;
    readonly hold: number;

    /** What differs from the place the hand is thrown open to; nothing when absent. */
    readonly to?: Partial<IHandPlace>;

    /** The face over the fingertips. */
    readonly kissing: IAutoMovieExpressionRecipe;

    /** The face as the hand opens, on other channels than the kiss. */
    readonly delighted: IAutoMovieExpressionRecipe;

    /** Degrees the chin comes up as the hand opens. */
    readonly liftDegrees: number;
  }

  /** Delicious. The numbers are authored choices. */
  export const CHEFS_KISS = {
    rest: 0.25,
    move: 0.25,
    hold: 0.6,
    liftDegrees: 6,
    kissing: GESTURE_FACES.kiss,
    delighted: GESTURE_FACES.grin,
  } as const satisfies Omit<IChefsKiss, "side">;

  /**
   * Stroke the chin between the thumb and the bent index finger.
   *
   * @param props The hand, the strokes and the times.
   * @returns The play. The strokes run from `stroke` to `strokeEnd`.
   */
  export function chinStroke(props: IStroked): IAutoMovieMotionHumanPlay {
    return handGesture(
      "chinStroke",
      props,
      [
        {
          side: props.side,
          surface: "indexPad",
          fingers: CRADLING,
          touch: true,
          touchTo: true,
          at: { type: "site", site: sided("jaw", props.side) },
          to: { type: "site", site: "chin" },
        },
      ],
      props.repeat,
    );
  }

  /** Deep in thought, the eyes up. The numbers are authored choices. */
  export const CHIN_STROKE = {
    repeat: { count: 3, cycle: 0.9 },
    body: {
      angles: { head: [-3, 4, 0] },
      face: {
        name: "gesturePondering",
        bases: [],
        channels: {
          ...GESTURE_FACES.thoughtful.channels,
          eyeLookUpLeft: 0.45,
          eyeLookUpRight: 0.45,
        },
      },
    },
  } as const satisfies Omit<IStroked, "side">;

  /**
   * Knead the temples in small circles with two fingers.
   *
   * @param props The hands, the circles and the times.
   * @returns The play. The fingers circle on the skin from `stroke` to
   *   `strokeEnd`.
   */
  export function templeRub(props: ITempleRub): IAutoMovieMotionHumanPlay {
    const { sides, radius, repeat } = props;
    return handGesture(
      "templeRub",
      props,
      sides.map(
        (side): Hand => ({
          side,
          surface: "middlePad",
          fingers: TWO_PADS,
          touch: true,
          at: { type: "site", site: sided("temple", side) },
          trace: {
            path: {
              type: "circle",
              radius,
              start: 0,
              turns: side === "left" ? repeat.count : -repeat.count,
            },
          },
        }),
      ),
      repeat,
    );
  }

  /** The parameters of {@link templeRub}. */
  export interface ITempleRub extends Gesture {
    /**
     * The hands, which circle in mirror image.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];

    /**
     * Metres of the circles' radius.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** The number of circles and the seconds of one. */
    readonly repeat: IHandPhrase.IRepeat;
  }

  /** A headache. The numbers are authored choices. */
  export const TEMPLE_RUB = {
    radius: 0.012,
    repeat: { count: 3, cycle: 0.83 },
    body: { angles: { head: [8, 0, 0] }, face: GESTURE_FACES.aching },
  } as const satisfies Omit<ITempleRub, "sides">;

  /**
   * Rub and squeeze the back of the neck.
   *
   * @param props The hand, the strokes, the squeeze and the times.
   * @returns The play. The strokes run from `stroke` to `strokeEnd`.
   */
  export function neckRub(props: INeckRub): IAutoMovieMotionHumanPlay {
    const { side, repeat, squeeze } = props;
    return handGesture(
      "neckRub",
      props,
      [
        {
          side,
          fingers: "eased",
          touch: true,
          touchTo: true,
          at: { type: "site", site: "nape" },
          to: { type: "site", site: sided("neck", side) },
        },
      ],
      repeat,
      [
        AutoMovieMotionHumanPose.add<string>({
          angles: digitBend(
            [side],
            ["Index", "Middle", "Ring", "Little"],
            squeeze,
          ),
          start: "stroke",
          end: "strokeEnd",
          repeat: { count: repeat.count },
        }),
      ],
    );
  }

  /** The parameters of {@link neckRub}. */
  export interface INeckRub extends IStroked {
    /** Degrees the fingers close with each stroke, from the knuckle to the tip. */
    readonly squeeze: readonly [number, number, number];
  }

  /** Embarrassed, or strained. The numbers are authored choices. */
  export const NECK_RUBS = {
    awkward: {
      repeat: { count: 2, cycle: 0.7 },
      squeeze: [12, 10, 5],
      body: { angles: { head: [8, 6, 0] }, face: GESTURE_FACES.sheepish },
    },
    stress: {
      repeat: { count: 3, cycle: 0.9 },
      squeeze: [18, 15, 8],
      body: { angles: { head: [12, 8, 0] }, face: GESTURE_FACES.aching },
    },
  } as const satisfies Record<string, Omit<INeckRub, "side">>;

  /** Curved, the fingers together. */
  const CUPPED: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [10, 10, 10] },
    { type: "pose", digit: "index", flexion: [20, 20, 10] },
    { type: "pose", digit: "middle", flexion: [22, 22, 10] },
    { type: "pose", digit: "ring", flexion: [24, 24, 10] },
    { type: "pose", digit: "little", flexion: [26, 26, 10] },
  ];

  /**
   * The index bent under the chin with the thumb beside it.
   *
   * @todo Waits for a digit contact that slides over the skin with the stroke of its hand.
   *   Then the pad of the thumb holds the other edge of the chin of every face, and its
   *   three angles go.
   */
  const CRADLING: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [15, 15, 10] },
    { type: "pose", digit: "index", flexion: [35, 55, 25] },
    { type: "pose", digit: "middle", flexion: [65, 75, 40] },
    { type: "pose", digit: "ring", flexion: [70, 80, 45] },
    { type: "pose", digit: "little", flexion: [70, 80, 45] },
  ];

  /** The index and the middle finger side by side, the others folded. */
  const TWO_PADS: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [10, 20, 20] },
    { type: "pose", digit: "index", flexion: [20, 20, 10] },
    { type: "pose", digit: "middle", flexion: [20, 20, 10] },
    { type: "pose", digit: "ring", flexion: [65, 75, 45] },
    { type: "pose", digit: "little", flexion: [70, 80, 45] },
  ];
}
