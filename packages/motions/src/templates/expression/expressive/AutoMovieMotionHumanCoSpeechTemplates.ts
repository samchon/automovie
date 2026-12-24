import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanTrace,
} from "@automovie/interface";

import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { digitBend } from "../../../internal/gesture/digitBend";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handGesture } from "../../../internal/gesture/handGesture";
import { pointedPlace } from "../../../internal/gesture/pointedPlace";
import type { speechBeats } from "../../../internal/gesture/speechBeats";
import { twoStepGesture } from "../../../internal/gesture/twoStepGesture";
import { FOLDED_FINGER } from "../../../internal/hand/FOLDED_FINGER";
import type { handDigits } from "../../../internal/hand/handDigits";
import { AutoMovieMotionHumanCoSpeech as CoSpeech } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanCoSpeech";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

type Hand = IHandPhrase.IHand;
type Timing = handGesture.ITiming;
type Gesture = handGesture.IGesture;

const BOTH: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Gestures of the hands that go with speech.
 *
 * Each plays over whatever stand, walk or seat the performer entered on, with
 * free hands. The instants of a gesture carry the stresses: pin `stroke`, or a
 * beat such as `item2`, to a syllable with `AutoMovieMotionHumanChain.sync`.
 * Times, counts and degrees are parameters. A hand has a place of its own, which
 * the author changes in part or as a whole, and a named style is an exported value
 * spread into the parameters. `body` states what the head, the trunk, the face and
 * the eyes do besides.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanCoSpeechTemplates.airQuotes({
 *     ...AutoMovieMotionHumanCoSpeechTemplates.AIR_QUOTES, approach: 0.35,
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanCoSpeechTemplates {
  /** The times of a gesture and what the rest of the body does. */
  export type IGesture = handGesture.IGesture;

  /** A palm's place, stated for the hand that acts. */
  export type IPlace = IHandPlace;

  /**
   * Beat time to the speech with the hands. The stresses are `beat1`, `beat2` and
   * so on, each after its lift.
   *
   * @param props The hands, the style, such as one of `CoSpeech.BEATS`, the
   *   number of beats, their times and the nod at the last one.
   * @returns The play.
   */
  export function beatTime(props: IBeatTime): IAutoMovieMotionHumanPlay {
    const { sides, style, body, ...run } = props;
    const last: string = `beat${props.count}`;
    return gesturePlay(
      "beatTime",
      CoSpeech.beat({
        ...run,
        hands: sides.map((side) => ({ side, ...style })),
      }),
      "beat1",
      besides({
        ...body,
        reached: "beat1",
        leave: props.hold === undefined ? last : `${last}Leave`,
      }),
    );
  }

  /** The parameters of {@link beatTime}. */
  export interface IBeatTime extends Omit<speechBeats.IProps, "hands"> {
    /**
     * The hands that beat, together when both do.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];

    /** The two ends of a beat. */
    readonly style: speechBeats.IStyle;

    /** The rest of the body; still when absent. */
    readonly body?: besides.IBody;
  }

  /**
   * Point something out: a thing with the finger or the open hand, what lies
   * behind with the thumb, or oneself.
   *
   * @param props What points, at what, and the times.
   * @returns The play. The hand is on its line from `stroke` to `strokeLeave`.
   */
  export function deictic(props: IDeictic): IAutoMovieMotionHumanPlay {
    return handGesture("deictic", props, [pointing(props)]);
  }

  /** The parameters of {@link deictic}. */
  export type IDeictic = Gesture & {
    /** The hand. */
    readonly side: AutoMovieHumanSide;
  } & (
    | {
        /** `index` points with the finger, `openPalm` shows with the hand turned up. */
        readonly form: "index" | "openPalm";

        /** What is pointed at; a place of the air stands for someone absent. */
        readonly target: IAutoMovieMotionFrameTarget;

        /**
         * The distance from the shoulder to the wrist, a share of the arm's length: 1 is
         * a straight elbow.
         *
         * @exclusiveMinimum 0
         * @maximum 1
         */
        readonly stretch: number;
      }
    | {
        /** The thumb points over the shoulder. */
        readonly form: "thumbBack";

        /** What differs from the fist's own place; nothing when absent. */
        readonly at?: Partial<IPlace>;
      }
    | {
        /** The palm lies on the own body: me. */
        readonly form: "self";

        /** The skin it lies on; `sternum` when absent. */
        readonly site?: AutoMovieHumanoidRegion;
      }
  );

  function pointing(props: IDeictic): Hand {
    const { side } = props;
    switch (props.form) {
      case "index":
        return {
          side,
          surface: "indexTip",
          fingers: "count1",
          at: pointedPlace(side, props.target, props.stretch).finger,
        };
      case "openPalm":
        return {
          side,
          surface: "wrist",
          fingers: "count5",
          at: pointedPlace(side, props.target, props.stretch).palm,
        };
      case "thumbBack":
        return { side, fingers: "thumbUp", at: { ...THUMB_BACK, ...props.at } };
      case "self":
        return {
          side,
          fingers: "eased",
          touch: true,
          at: { type: "site", site: props.site ?? "sternum" },
        };
    }
  }

  /** The fist beside the shoulder with the thumb to the back. */
  const THUMB_BACK: IHandPlace = {
    from: { side: "shoulder" },
    out: 0.35,
    up: 0.15,
    ahead: 0.35,
    fingers: { x: 0, y: 1, z: 0 },
    palm: { x: -1, y: 0, z: 0 },
  };

  /**
   * Show a size, a height or a shape in the air.
   *
   * @param props What is shown and how large it is, and the times.
   * @returns The play. The shape stands from `stroke` to `strokeLeave`.
   */
  export function iconic(props: IIconic): IAutoMovieMotionHumanPlay {
    switch (props.shape) {
      case "span":
        return handGesture(
          "iconic",
          props,
          BOTH.map(
            (side): Hand => ({
              side,
              fingers: "saluteFlat",
              at: {
                ...SHOWN,
                ...FACING_IN,
                ...props.at,
                outMetres: props.metres / 2,
              },
            }),
          ),
        );
      case "sphere":
        return handGesture(
          "iconic",
          props,
          BOTH.map(
            (side): Hand => ({
              side,
              fingers: props.fingers ?? CUPPED,
              at: {
                ...SHOWN,
                ...FACING_IN,
                ...props.at,
                outMetres: props.metres / 2,
              },
            }),
          ),
        );
      case "height":
        return handGesture("iconic", props, [
          {
            side: props.side,
            fingers: "saluteFlat",
            at: {
              type: "proportional",
              of: { type: "root" },
              axes: "heading",
              x: {
                shares: {
                  shoulderHalfWidth: (props.side === "left" ? 1 : -1) * (props.beside?.out ?? 1.3),
                },
              },
              y: { metres: props.metres },
              z: { shares: { forearm: props.beside?.ahead ?? 1 } },
              facing: { z: { x: 0, y: 0, z: 1 }, y: { x: 0, y: -1, z: 0 } },
            },
          },
        ]);
      case "tiny":
        return handGesture("iconic", props, [
          {
            side: props.side,
            fingers: PINCHED,
            at: { ...TINY, ...props.at },
          },
        ]);
      case "path":
        return handGesture(
          "iconic",
          props,
          [
            {
              side: props.side,
              surface: "indexTip",
              fingers: "count1",
              at: props.frame,
              trace: { path: props.path },
            },
          ],
          { count: 1, cycle: props.seconds },
        );
    }
  }

  /** The parameters of {@link iconic}. */
  export type IIconic = Gesture & (
    | {
        /** Two flat palms held apart. */
        readonly shape: "span";

        /**
         * Metres between the palms.
         *
         * @exclusiveMinimum 0
         */
        readonly metres: number;

        /** What differs from the height, the distance and the turn of both hands; nothing when absent. */
        readonly at?: Partial<Omit<IPlace, "outMetres">>;
      }
    | {
        /** Two cupped hands around a ball. */
        readonly shape: "sphere";

        /**
         * Metres between the palms: the ball's diameter.
         *
         * @exclusiveMinimum 0
         */
        readonly metres: number;

        /**
         * The digits round the ball. State them for a ball much smaller or larger than
         * 0.2 m, for which the hand's own are bent; those when absent.
         */
        readonly fingers?: handDigits.Fingers;

        /** What differs from the height, the distance and the turn of both hands; nothing when absent. */
        readonly at?: Partial<Omit<IPlace, "outMetres">>;
      }
    | {
        /** The flat hand, palm down, at a height above the floor. */
        readonly shape: "height";
        readonly side: AutoMovieHumanSide;

        /**
         * Metres above the floor.
         *
         * @exclusiveMinimum 0
         */
        readonly metres: number;

        /** Shoulder half-widths out to the hand's side and forearm lengths ahead; 1.3 and 1 when absent. */
        readonly beside?: Pick<IPlace, "out" | "ahead">;
      }
    | {
        /** The thumb and the index almost closed: this small. */
        readonly shape: "tiny";
        readonly side: AutoMovieHumanSide;

        /** What differs from the hand's own place; nothing when absent. */
        readonly at?: Partial<IPlace>;
      }
    | {
        /** The fingertip draws a path. */
        readonly shape: "path";
        readonly side: AutoMovieHumanSide;

        /** The frame of the path, the fingertip along its +Y. */
        readonly frame: IAutoMovieMotionFrameTarget;
        readonly path: IAutoMovieMotionHumanTrace.IPath;

        /**
         * Seconds the path takes.
         *
         * @exclusiveMinimum 0
         */
        readonly seconds: number;

        /** A drawn path is not held. */
        readonly hold?: never;
      }
  );

  /** Where a size is shown, ahead of the lower chest. */
  const SHOWN = { up: -0.2, ahead: 1.1 } as const;
  const FACING_IN = {
    fingers: { x: 0, y: 0.25, z: 1 },
    palm: { x: -1, y: 0, z: 0 },
  } as const;

  const TINY: IHandPlace = {
    out: 0.6,
    up: 0.35,
    ahead: 1.1,
    fingers: { x: -0.3, y: 1, z: 0.4 },
    palm: { x: -1, y: 0, z: 0.4 },
  };

  /**
   * A hand round a ball of about 0.2 m.
   *
   * @todo Waits for a digit of `Hand.sequence` that keeps to a round surface wherever it
   *   reaches it: a contact with the freedom `sphere` and its `round`, which the hand
   *   refuses. Then each fingertip meets the shown ball and these angles go.
   */
  export const CUPPED: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [10, 15, 15] },
    { type: "pose", digit: "index", flexion: [20, 30, 20], spread: 8 },
    { type: "pose", digit: "middle", flexion: [22, 32, 20] },
    { type: "pose", digit: "ring", flexion: [22, 32, 20], spread: -5 },
    { type: "pose", digit: "little", flexion: [20, 30, 20], spread: -10 },
  ];

  /** The thumb and the index a finger's breadth apart. */
  const PINCHED: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [20, 25, 25] },
    { type: "pose", digit: "index", flexion: [40, 50, 30] },
    { type: "pose", digit: "middle", flexion: [75, 85, 45] },
    { type: "pose", digit: "ring", flexion: [80, 90, 50] },
    { type: "pose", digit: "little", flexion: [80, 90, 50] },
  ];

  /**
   * Treat a thought as a thing: offer it, weigh two, sweep one away, gather many
   * or go through steps.
   *
   * @param props What is done with it and the times.
   * @returns The play. Its instants are `stroke` for `present` and `weigh`,
   *   `open` and `stroke` for `sweep` and `gather`, and `step1`, `step2` and so
   *   on for `steps`.
   */
  export function metaphoric(props: IMetaphoric): IAutoMovieMotionHumanPlay {
    switch (props.image) {
      case "present":
        return handGesture(
          "metaphoric",
          props,
          props.sides.map(
            (side): Hand => ({
              side,
              fingers: "count5",
              at: { ...OFFERED, ...props.at },
            }),
          ),
        );
      case "weigh": {
        const up: IPlace = { ...SCALE_UP, ...props.up };
        const down: IPlace = { ...SCALE_DOWN, ...props.down };
        return handGesture(
          "metaphoric",
          props,
          [
            { side: "left", fingers: "count5", at: up, to: down },
            { side: "right", fingers: "count5", at: down, to: up },
          ],
          props.repeat,
          [
            AutoMovieMotionHumanPose.add<string>({
              angles: { head: [0, props.rollDegrees, 0] },
              start: "stroke",
              end: "strokeEnd",
              repeat: { count: props.repeat.count, opposite: true },
            }),
          ],
        );
      }
      case "sweep":
        return twoStepGesture(
          "metaphoric",
          props,
          [
            {
              side: props.side,
              fingers: "saluteFlat",
              at: { ...SWEPT_FROM, ...props.from },
            },
          ],
          [{ side: props.side, at: { ...SWEPT_TO, ...props.to } }],
        );
      case "gather":
        return twoStepGesture(
          "metaphoric",
          props,
          BOTH.map(
            (side): Hand => ({
              side,
              fingers: "count5",
              at: { ...GATHERED_FROM, ...props.from },
            }),
          ),
          BOTH.map(
            (side): Hand => ({
              side,
              fingers: CUPPED,
              at: { ...GATHERED_TO, ...props.to },
            }),
          ),
        );
      case "steps":
        return stepping(props);
    }
  }

  /** The parameters of {@link metaphoric}. */
  export type IMetaphoric =
    | (Gesture & {
        /** The palm turned up offers the thought. */
        readonly image: "present";

        /**
         * The hands that offer.
         *
         * @minItems 1
         * @maxItems 2
         */
        readonly sides: readonly AutoMovieHumanSide[];

        /** What differs from the palm's own place; nothing when absent. */
        readonly at?: Partial<IPlace>;
      })
    | (Gesture & {
        /** The two palms turned up rise and sink against each other. */
        readonly image: "weigh";

        /** The number and the seconds of the weighings. */
        readonly repeat: IHandPhrase.IRepeat;

        /** Degrees the head rolls with them, to either side. */
        readonly rollDegrees: number;

        /** What differs from the place of the risen palm; nothing when absent. */
        readonly up?: Partial<IPlace>;

        /** What differs from the place of the sunken palm; nothing when absent. */
        readonly down?: Partial<IPlace>;
      })
    | (ITwoStep & IWay & {
        /** The flat hand sweeps the thought out of the way. */
        readonly image: "sweep";
        readonly side: AutoMovieHumanSide;
      })
    | (ITwoStep & IWay & {
        /** The hands come together around the parts. */
        readonly image: "gather";
      })
    | (ISteps & {
        /** The edge of the hand sets one step after the other, outward. */
        readonly image: "steps";
      });

  /** The times of a gesture with a place to come from. */
  export type ITwoStep = twoStepGesture.ITwoStep;

  /** What differs from the two places of a way; nothing when absent. */
  export interface IWay {
    /** At the place the hands come from. */
    readonly from?: Partial<IPlace>;

    /** At the place they go to. */
    readonly to?: Partial<IPlace>;
  }

  /** The steps of a thought. */
  export interface ISteps extends Gesture {
    readonly side: AutoMovieHumanSide;

    /**
     * The number of steps.
     *
     * @minimum 2
     * @multipleOf 1
     */
    readonly count: number;

    /** What differs from the place of the first step; nothing when absent. */
    readonly at?: Partial<IPlace>;

    /**
     * Shoulder half-widths from one step out to the next; 0.65 when absent, at which the
     * arm reaches four steps.
     */
    readonly apart?: number;

    /** Seconds or steady pace from one step to the next. */
    readonly move: IAutoMovieMotionHumanReachTiming;

    /**
     * Seconds the hand rests on each step.
     *
     * @exclusiveMinimum 0
     */
    readonly rest: number;
  }

  function stepping(props: ISteps): IAutoMovieMotionHumanPlay {
    const { side, count, move, rest, apart = 0.65, body } = props;
    const first: IPlace = { ...FIRST_STEP, ...props.at };
    return gesturePlay(
      "metaphoric",
      CoSpeech.phrase({
        beats: Array.from({ length: count }, (_, i): IHandPhrase.IBeat => {
          const approach = i === 0 ? props.approach : move;
          const at: IPlace = { ...first, out: (first.out ?? 0) + i * apart };
          return {
            name: `step${i + 1}`,
            hold: i + 1 === count && props.hold !== undefined
              ? props.hold
              : rest,
            hands: [
              {
                side,
                at,
                ...(i === 0 ? { fingers: "saluteFlat" as const } : {}),
              },
            ],
            ...(approach === undefined ? {} : { approach }),
          };
        }),
        ...ending(props),
      }),
      "step1",
      besides({ ...body, reached: "step1", leave: `step${count}Leave` }),
    );
  }

  function ending({ retract, manner }: Timing) {
    return {
      ...(retract === undefined ? {} : { retract }),
      ...(manner === undefined ? {} : { manner }),
    };
  }

  const OFFERED: IHandPlace = {
    out: 0.9,
    up: -0.35,
    ahead: 1.15,
    fingers: { x: 0.1, y: 0.1, z: 1 },
    palm: { x: -0.2, y: 1, z: 0 },
  };
  const SCALE_UP: IHandPlace = {
    out: 1.2,
    up: 0.1,
    ahead: 1,
    fingers: { x: 0.2, y: 0.1, z: 1 },
    palm: { x: 0, y: 1, z: 0 },
  };
  const SCALE_DOWN: IHandPlace = {
    out: 1.2,
    up: -0.45,
    ahead: 1,
    fingers: { x: 0.2, y: 0.1, z: 1 },
    palm: { x: 0, y: 1, z: 0 },
  };
  const SWEPT_FROM: IHandPlace = {
    out: 0.1,
    up: -0.2,
    ahead: 1,
    fingers: { x: -0.5, y: 0.2, z: 1 },
    palm: { x: 1, y: 0, z: 0.4 },
  };
  const SWEPT_TO: IHandPlace = {
    out: 1.7,
    up: -0.25,
    ahead: 0.9,
    fingers: { x: 0.6, y: 0, z: 1 },
    palm: { x: 1, y: -0.3, z: 0 },
  };
  const GATHERED_FROM: IHandPlace = {
    out: 1.7,
    up: -0.1,
    ahead: 0.95,
    fingers: { x: 0.3, y: 0.2, z: 1 },
    palm: { x: -1, y: 0.2, z: 0.2 },
  };
  const GATHERED_TO: IHandPlace = {
    out: 0.4,
    up: -0.2,
    ahead: 1.05,
    fingers: { x: 0, y: 0.2, z: 1 },
    palm: { x: -1, y: 0.2, z: 0 },
  };
  /** The hand's edge set down across the body; the next ones go outward. */
  const FIRST_STEP: IHandPlace = {
    out: -0.2,
    up: -0.35,
    ahead: 1.05,
    fingers: { x: 0, y: 0.15, z: 1 },
    palm: { x: -1, y: 0, z: 0 },
  };

  /**
   * Count points off on the fingers, one instant each: `item1`, `item2` and so on.
   *
   * After the last finger of one hand the other hand goes on. An open hand of five stays up
   * beside it, and closes when the first hand begins its next five.
   *
   * @param props How it is counted, how far, and the times.
   * @returns The play.
   */
  export function enumerate(props: IEnumerate): IAutoMovieMotionHumanPlay {
    const { side, count, form, order, move, rest, body } = props;
    const row: readonly ICounted[] = COUNTS[order];
    const beats = Array.from({ length: count }, (_, i): IHandPhrase.IBeat => {
      const { fingers, digit } = row[i % row.length]!;
      const begins: boolean = i % row.length === 0;
      const turn: number = Math.floor(i / row.length);
      const counted: AutoMovieHumanSide = turn % 2 === 0 ? side : other(side);
      const approach = i === 0 ? props.approach : move;
      return {
        name: `item${i + 1}`,
        hold: i + 1 === count && props.hold !== undefined ? props.hold : rest,
        ...(approach === undefined ? {} : { approach }),
        hands: form === "extend"
          ? [
              { side: counted, at: { ...COUNTING, ...props.at }, fingers },
              ...(begins && turn > 0 && turn % 2 === 0
                ? [{ side: other(counted), at: { ...COUNTING, ...props.at }, fingers: "fist" as const }] : []),
            ]
          : [
              ...(begins ? [{ side: counted, at: { ...COUNTED, ...props.at }, fingers: "count5" as const }] : []),
              {
                side: other(counted), surface: "indexTip", touch: true, fingers: "count1",
                at: { type: "site", site: counted === "left" ? `${digit}TipLeft` : `${digit}TipRight` },
              },
            ],
      };
    });
    return gesturePlay(
      "enumerate",
      CoSpeech.phrase({ beats, ...ending(props) }),
      "item1",
      besides({ ...body, reached: "item1", leave: `item${count}Leave` }),
    );
  }

  /** The parameters of {@link enumerate}. */
  export interface IEnumerate extends Gesture {
    /** The hand whose fingers are counted first. */
    readonly side: AutoMovieHumanSide;

    /** `extend` opens one more finger each, `tap` touches each with the other index. */
    readonly form: "extend" | "tap";

    /** The first finger counted. */
    readonly order: keyof typeof COUNTS;

    /** What differs from the place of the counted hand; nothing when absent. */
    readonly at?: Partial<IPlace>;

    /**
     * The number of points.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /**
     * Seconds from one point to the next.
     *
     * @exclusiveMinimum 0
     */
    readonly move: number;

    /**
     * Seconds each point is shown.
     *
     * @exclusiveMinimum 0
     */
    readonly rest: number;
  }

  /** What the counting hand shows at one point, and the finger that is tapped for it. */
  interface ICounted {
    readonly fingers: handDigits.Fingers;
    readonly digit: "thumb" | "index" | "middle" | "ring" | "little";
  }

  /** The hand and the finger of each point, from the first. */
  const COUNTS = {
    indexFirst: [
      { fingers: "count1", digit: "index" },
      { fingers: "count2", digit: "middle" },
      { fingers: "count3", digit: "ring" },
      { fingers: "count4", digit: "little" },
      { fingers: "count5", digit: "thumb" },
    ],
    thumbFirst: [
      { fingers: "thumbUp", digit: "thumb" },
      { fingers: "fingerGun", digit: "index" },
      {
        fingers: [
          { type: "pose", digit: "thumb", flexion: [0, 0, 0] },
          { type: "pose", digit: "index", flexion: [0, 0, 0], spread: 6 },
          { type: "pose", digit: "middle", flexion: [0, 0, 0], spread: -6 },
          { type: "pose", digit: "ring", flexion: FOLDED_FINGER },
          { type: "pose", digit: "little", flexion: FOLDED_FINGER },
        ],
        digit: "middle",
      },
      {
        fingers: [
          { type: "pose", digit: "thumb", flexion: [0, 0, 0] },
          { type: "pose", digit: "index", flexion: [0, 0, 0], spread: 6 },
          { type: "pose", digit: "middle", flexion: [0, 0, 0] },
          { type: "pose", digit: "ring", flexion: [0, 0, 0], spread: -6 },
          { type: "pose", digit: "little", flexion: FOLDED_FINGER },
        ],
        digit: "ring",
      },
      { fingers: "count5", digit: "little" },
    ],
  } as const satisfies Record<string, readonly ICounted[]>;

  const COUNTING: IHandPlace = {
    out: 0.9,
    up: 0.35,
    ahead: 0.95,
    fingers: { x: 0, y: 1, z: 0.2 },
    palm: { x: -0.6, y: 0, z: -1 },
  };
  const COUNTED: IHandPlace = {
    out: 0.35,
    up: -0.1,
    ahead: 1,
    fingers: { x: -0.8, y: 0.5, z: 0.6 },
    palm: { x: -0.2, y: 0.6, z: -1 },
  };

  /**
   * Put a word in quotation marks: two fingers of each raised hand bend together.
   *
   * @param props The marks, how far the fingers bend and the times.
   * @returns The play. The fingers bend from `stroke` to `strokeEnd`.
   */
  export function airQuotes(props: IAirQuotes): IAutoMovieMotionHumanPlay {
    const { repeat, bend } = props;
    return handGesture(
      "airQuotes",
      props,
      BOTH.map(
        (side): Hand => ({
          side,
          fingers: "count2",
          at: { ...QUOTED, ...props.at },
        }),
      ),
      repeat,
      [
        AutoMovieMotionHumanPose.add<string>({
          angles: digitBend(BOTH, ["Index", "Middle"], bend),
          start: "stroke",
          end: "strokeEnd",
          repeat: { count: repeat.count },
        }),
      ],
    );
  }

  /** The parameters of {@link airQuotes}. */
  export interface IAirQuotes extends Gesture {
    /** The number and the seconds of the bends, down and up. */
    readonly repeat: IHandPhrase.IRepeat;

    /** Degrees the two fingers bend, from the knuckle to the tip. */
    readonly bend: readonly [number, number, number];

    /** What differs from the place beside the head; nothing when absent. */
    readonly at?: Partial<IPlace>;
  }

  /** Two quick bends. An authored choice. */
  export const AIR_QUOTES = {
    repeat: { count: 2, cycle: 0.36 },
    bend: [40, 75, 40],
    hold: 0.15,
  } as const satisfies IAirQuotes;

  const QUOTED: IHandPlace = {
    out: 1.1,
    up: 0.75,
    ahead: 0.7,
    fingers: { x: 0, y: 1, z: 0 },
    palm: { x: 0, y: 0, z: 1 },
  };

  /**
   * Wave something off: the hand flicks down and out while the head turns away.
   *
   * @param props The hand, the flicks, how far the head turns and the times.
   * @returns The play. The flicks run from `stroke` to `strokeEnd`.
   */
  export function dismissiveWave(
    props: IDismissiveWave,
  ): IAutoMovieMotionHumanPlay {
    const { side, repeat, turnDegrees, hold } = props;
    return handGesture("dismissiveWave", props,
      [{ side, fingers: "eased", at: { ...FLICK_FROM, ...props.from }, to: { ...FLICK_TO, ...props.to } }], repeat,
      besides({
        // The head turns off to the side away from the hand; a positive twist is left.
        angles: { head: [0, 0, side === "right" ? turnDegrees : -turnDegrees] },
        reached: "stroke", leave: hold === undefined ? "strokeEnd" : "strokeLeave",
      }));
  }

  /** The parameters of {@link dismissiveWave}. */
  export interface IDismissiveWave extends Gesture, IWay {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** The number and the seconds of the flicks. */
    readonly repeat: IHandPhrase.IRepeat;

    /** Degrees the head turns away from the hand, added to the head's angles in `body`. */
    readonly turnDegrees: number;
  }

  /** Dismissals. The numbers are authored choices. */
  export const DISMISSALS = {
    /** Never mind. */
    once: { repeat: { count: 1, cycle: 0.45 }, turnDegrees: 10 },

    /** Get away with that. */
    twice: { repeat: { count: 2, cycle: 0.35 }, turnDegrees: 15 },
  } as const satisfies Record<string, Omit<IDismissiveWave, "side">>;

  const FLICK_FROM: IHandPlace = {
    out: 0.8,
    up: 0.35,
    ahead: 0.8,
    fingers: { x: -0.2, y: 0.9, z: 0.6 },
    palm: { x: -0.3, y: -0.4, z: -1 },
  };
  const FLICK_TO: IHandPlace = {
    out: 1.25,
    up: 0,
    ahead: 1.15,
    fingers: { x: 0.3, y: -0.7, z: 1 },
    palm: { x: 0, y: -1, z: -0.7 },
  };

  /**
   * Appeal with both palms open and turned up, leaning toward the listener.
   *
   * @param props The lean, the face and the times.
   * @returns The play. The appeal stands from `stroke` to `strokeLeave`.
   */
  export function openPalmAppeal(
    props: IOpenPalmAppeal,
  ): IAutoMovieMotionHumanPlay {
    const { leanDegrees, body } = props;
    return handGesture(
      "openPalmAppeal",
      { ...props, body: { ...body, lean: leanDegrees } },
      BOTH.map(
        (side): Hand => ({
          side,
          fingers: "count5",
          at: { ...APPEALING, ...props.at },
        }),
      ),
    );
  }

  /** The parameters of {@link openPalmAppeal}. */
  export interface IOpenPalmAppeal extends Omit<Gesture, "body"> {
    /** The head, the face and the gaze; still when absent. The lean is `leanDegrees`. */
    readonly body?: Omit<besides.IBody, "lean">;

    /**
     * Degrees the trunk leans ahead.
     *
     * @minimum 0
     */
    readonly leanDegrees: number;

    /** What differs from the place of both palms; nothing when absent. */
    readonly at?: Partial<IPlace>;
  }

  /** The inner brows raised in appeal. The weight is an authored choice. */
  export const APPEALING_FACE = {
    name: "appealing",
    bases: [],
    channels: { browInnerUp: 0.4 },
  } as const satisfies IAutoMovieExpressionRecipe;

  /** An earnest appeal. The numbers are authored choices. */
  export const OPEN_PALM_APPEAL = {
    leanDegrees: 8,
    hold: 0.8,
    body: { face: APPEALING_FACE },
  } as const satisfies IOpenPalmAppeal;

  const APPEALING: IHandPlace = {
    out: 1.2,
    up: -0.35,
    ahead: 1.15,
    fingers: { x: 0.15, y: 0.1, z: 1 },
    palm: { x: -0.15, y: 1, z: 0 },
  };

  /**
   * Drive a point home: the hand chops down and stops short at one level.
   *
   * @param props The hand, its shape, the chops and the times.
   * @returns The play. The chops stop at `beat1`, `beat2` and so on.
   */
  export function emphasizingChop(
    props: IEmphasizingChop,
  ): IAutoMovieMotionHumanPlay {
    const { side, form, nodDegrees, raised, struck, body, ...run } = props;
    const last: string = `beat${props.count}`;
    const chop = CHOPS[form];
    const play = beatTime({
      ...run,
      sides: [side],
      style: {
        raised: { ...chop.raised, at: { ...chop.raised.at, ...raised } },
        struck: { ...chop.struck, at: { ...chop.struck.at, ...struck } },
      },
      ...(body === undefined ? {} : { body }),
    });
    return {
      ...play,
      name: "emphasizingChop",
      binding: {
        ...play.binding,
        groups: {
          stroke: [
            ...play.binding!.groups!.stroke!,
            AutoMovieMotionHumanPose.add<string>({
              angles: { head: [nodDegrees, 0, 0] },
              start: "raised1",
              end: "end",
              rise: { start: "raised1", end: "beat1" },
              fall: { start: last, end: "end" },
            }),
          ],
        },
      },
    };
  }

  /** The parameters of {@link emphasizingChop}. */
  export interface IEmphasizingChop extends Omit<IBeatTime, "sides" | "style"> {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** `knife` leads with the edge of the hand, `ring` with the thumb on the index. */
    readonly form: keyof typeof CHOPS;

    /**
     * Degrees the head bends into the first chop and stays bent through the last.
     *
     * @minimum 0
     */
    readonly nodDegrees: number;

    /** What differs from the place of the raised hand; nothing when absent. */
    readonly raised?: Partial<IPlace>;

    /** What differs from the place at which the chop stops; nothing when absent. */
    readonly struck?: Partial<IPlace>;
  }

  /** The two ends of each chop. */
  const CHOPS = {
    knife: {
      raised: {
        at: {
          out: 0.5,
          up: 0.15,
          ahead: 0.95,
          fingers: { x: 0, y: 0.7, z: 1 },
          palm: { x: -1, y: 0, z: 0 },
        },
        fingers: "saluteFlat",
      },
      struck: {
        at: {
          out: 0.5,
          up: -0.45,
          ahead: 1.1,
          fingers: { x: 0, y: 0, z: 1 },
          palm: { x: -1, y: 0, z: 0 },
        },
      },
    },
    ring: {
      raised: {
        at: {
          out: 0.5,
          up: 0.25,
          ahead: 0.95,
          fingers: { x: -0.2, y: 0.8, z: 1 },
          palm: { x: -0.6, y: 0, z: 1 },
        },
        fingers: "ok",
      },
      struck: {
        at: {
          out: 0.5,
          up: -0.25,
          ahead: 1.15,
          fingers: { x: -0.2, y: 0.2, z: 1 },
          palm: { x: -0.6, y: -1, z: 0.6 },
        },
      },
    },
  } as const satisfies Record<string, speechBeats.IStyle>;

  /**
   * Set a frame around a thought with two parallel hands.
   *
   * @param props The frame, its widths and the times.
   * @returns The play. The frame stands from `stroke` to `strokeLeave`; one that
   *   changes its width has its first width at `open`.
   */
  export function framing(props: IFraming): IAutoMovieMotionHumanPlay {
    const pair = (metres: number): Hand[] => BOTH.map(
      (side): Hand => ({
        side,
        fingers: "saluteFlat",
        at: { ...SHOWN, ...FACING_IN, ...props.at, outMetres: metres / 2 },
      }),
    );
    switch (props.form) {
      case "bracket":
        return handGesture("framing", props, pair(props.metres));
      case "resize":
        return twoStepGesture(
          "framing",
          props,
          pair(props.from),
          pair(props.to),
        );
      case "partition": {
        const at: IPlace = { ...PARTED, ...props.at };
        return twoStepGesture(
          "framing",
          props,
          [{ side: props.first, fingers: "saluteFlat", at }],
          [{ side: other(props.first), fingers: "saluteFlat", at }],
        );
      }
    }
  }

  /** The parameters of {@link framing}. */
  export type IFraming = {
    /** What differs from the place of both hands beside the stated width; nothing when absent. */
    readonly at?: Partial<Omit<IPlace, "outMetres">>;
  } & (
    | (Gesture & {
        /** Hold the two sides of the frame. */
        readonly form: "bracket";

        /**
         * Metres between the palms.
         *
         * @exclusiveMinimum 0
         */
        readonly metres: number;
      })
    | (ITwoStep & {
        /** Narrow or widen the frame. */
        readonly form: "resize";

        /**
         * Metres between the palms at `open`.
         *
         * @exclusiveMinimum 0
         */
        readonly from: number;

        /**
         * Metres between the palms at `stroke`.
         *
         * @exclusiveMinimum 0
         */
        readonly to: number;
      })
    | (ITwoStep & {
        /** Set one side apart, then the other. */
        readonly form: "partition";

        /** The hand that sets the first side. */
        readonly first: AutoMovieHumanSide;
      })
  );

  const PARTED: IHandPlace = {
    out: 1.2,
    up: -0.35,
    ahead: 1.1,
    fingers: { x: 0, y: 0.1, z: 1 },
    palm: { x: -1, y: 0, z: 0 },
  };

  /** Frames of a thought. The numbers are authored choices. */
  export const FRAMES = {
    bracket: { form: "bracket", metres: 0.3, hold: 0.4 },
    narrow: { form: "resize", from: 0.45, to: 0.12, move: 0.4, hold: 0.4 },
    expand: { form: "resize", from: 0.12, to: 0.45, move: 0.4, hold: 0.4 },
  } as const satisfies Record<string, IFraming>;

  /**
   * Ask for a pause: a soft palm, or one finger for a moment.
   *
   * @param props The hand, its form and the times.
   * @returns The play. The hand stands from `stroke` to `strokeLeave`.
   */
  export function pausingHand(props: IPausingHand): IAutoMovieMotionHumanPlay {
    const { side, form } = props;
    const { fingers, at } = PAUSES[form];
    return handGesture("pausingHand", props, [
      { side, fingers, at: { ...at, ...props.at } },
    ]);
  }

  /** The parameters of {@link pausingHand}. */
  export interface IPausingHand extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** `palm` shows the open hand, `finger` the raised index. */
    readonly form: keyof typeof PAUSES;

    /** What differs from the form's own place; nothing when absent. */
    readonly at?: Partial<IPlace>;
  }

  const PAUSES = {
    palm: {
      fingers: "eased",
      at: {
        out: 0.8,
        up: 0,
        ahead: 1.15,
        fingers: { x: -0.1, y: 1, z: 0.4 },
        palm: { x: 0, y: -0.3, z: 1 },
      },
    },
    finger: {
      fingers: "count1",
      at: {
        out: 0.9,
        up: 0.5,
        ahead: 0.9,
        fingers: { x: 0, y: 1, z: 0.1 },
        palm: { x: -0.4, y: 0, z: 1 },
      },
    },
  } as const satisfies Record<string, Pick<Hand, "fingers"> & { readonly at: IPlace }>;
}
