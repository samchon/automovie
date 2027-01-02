import type {
  AutoMovieBodySide,
  IAutoMovieInstantNamed,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPhasePose,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { labelled } from "../../../internal/statement/labelled";
import { returned } from "../../../internal/statement/returned";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { stood } from "../../../internal/statement/stood";
import { phaseBody } from "../../../internal/templates/phaseBody";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

const own = labelled("Gesture");
const { act, at, borne, leading } = own;

/**
 * Signs that a body gives in the air, with any of its ends.
 *
 * An end that touches somebody, a thing or its own body is an act of `AutoMovieMotionTouch`,
 * and a thing that is shown is one of `AutoMovieMotionFace`.
 */
export namespace AutoMovieMotionGesture {
  /** One stroke: what the body shows at one moment, and how long. */
  export interface IStroke {
    /**
     * When it is there, counted from `left` of the stroke before, the first one from the begin. A
     * moment of the text, such as a stressed word, may give it.
     */
    readonly arrives: AutoMovieMotionWhen;

    /** Where ends are then. Empty, only joints tell it, as in a nod. */
    readonly places: readonly Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">[];

    /** Joints that tell it, such as raised fingers, a tilted head or the channels of a face. */
    readonly shape: readonly IAutoMovieMotionBend[];

    /**
     * What lies over it while it stands, such as the shake of a wave or of a fist. It moves only
     * what `places` and `shape` leave open. Empty, it stands still.
     */
    readonly shakes: readonly Omit<AutoMovieMotionPosture.ILayOver, keyof IAutoMovieMotionStart | "lasts">[];

    /** How long it stands. 0, it is left as it is reached, and then nothing can lie over it. */
    readonly lasts: AutoMovieMotionWhen;

    /**
     * Share of the approach to this stroke that can begin before the previous stroke is reached,
     * from 0 to one half. A positive share lets a joint keep moving through a stroke of zero
     * duration. Holds and reversals still stop it. A place can state its own `approach.overlap`.
     * Absent, 0.
     */
    readonly overlap?: IAutoMovieStagingNumber;
  }

  /** Strokes in turn, and the way back. */
  export interface IGesture extends IAutoMovieMotionStart {
    /**
     * The strokes in order.
     *
     * @minItems 1
     */
    readonly strokes: readonly [IStroke, ...IStroke[]];

    /** What points at something, from its own `arrives` until the last stroke is left, such as eyes and head at the listener. */
    readonly aims: readonly Omit<AutoMovieMotionReach.ILook, keyof IAutoMovieMotionStart | "lasts">[];

    /** Where ends go then, counted from there. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** How the body stands at the first stroke. */
    readonly stance: IAutoMovieMotionStance;
  }

  /**
   * Show strokes in turn: ends, joints and what points reach each one together, stay together
   * and leave it together.
   *
   * A wave, a salute, a beckoning, a raised hand, a shrug, a nod, a thumb up, a V of two
   * fingers, a clenched fist that goes up, a shape drawn in the air, points counted on the
   * fingers, a beat on a stressed word, a round of rock, paper and scissors, the signs of a sign
   * language and hands thrown before the face in a fright are this act with other strokes.
   *
   * @returns The act with the moments `begin` and `end`, and `stroke0` and `left0` and so on for
   *   each stroke.
   */
  export function gesture(props: IGesture): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ strokes, aims, returns, stance }) => {
      const before = (index: number): IAutoMovieInstantNamed => at(index === 0 ? "begin" : `left${index - 1}`);
      const left: IAutoMovieInstantNamed = before(strokes.length);
      const back = returned(location, left, returns, own);
      return {
        moments: [
          ...strokes.flatMap((
            { arrives, lasts }: IStroke,
            index: number,
          ): readonly StatementDraft[] => [
            comes(`stroke${index}`, before(index), arrives),
            comes(`left${index}`, at(`stroke${index}`), lasts),
          ]),
          back.end,
        ],
        lasting: borne(stance, at("end")),
        way: [
          ...strokes.flatMap((
            stroke: IStroke,
            index: number,
          ): readonly StatementDraft[] => shown(props, stroke, index, before(index))),
          ...aims.map((
            aim: IGesture["aims"][number],
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...aim, id: `aims${index}`, location, from: at("begin"), lasts: left })),
          ...stood(leading("stroke0", strokes[0].arrives, at("left0")), at("stroke0"), stance),
          ...back.way,
        ],
      };
    });
  }

  /** Parametric conversational gesture preset identifier. */
  export type ConverseKind =
    | "openPalm"
    | "enumerate"
    | "emphasize"
    | "decline"
    | "indicate"
    | "offer";

  /** A conversational hand gesture composable over standing or walking bases. */
  export interface IConverse extends IAutoMovieMotionStart {
    /** Who gestures. */
    readonly body: IAutoMovieMotionBody;

    /** Authored conversational gesture preset. */
    readonly kind: ConverseKind;

    /** Total duration across all beats and optional recovery in seconds. */
    readonly duration: IAutoMovieStagingNumber;

    /** Hand(s) executing the gesture. Defaults to `"right"` (or `"both"` for `"offer"`). */
    readonly hand?: AutoMovieBodySide | "both";

    /**
     * Number of gesture beats to repeat. Defaults to `1`.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly cycles?: number;

    /** Whether to return arms and head smoothly to rest at the end. Defaults to `true`. */
    readonly returnToRest?: boolean;
  }

  /**
   * Perform a parametric conversational hand gesture (`openPalm`, `enumerate`, `emphasize`,
   * `decline`, `indicate`, or `offer`) using only upper-body channels in
   * {@link AutoMovieMotionPosture.phase}.
   *
   * Leaves root and leg channels untouched so it composes cleanly on top of standing or
   * walking bases on the same clock.
   *
   * @returns The act with `begin`, gesture beat moments, optional `settled`, and `end`.
   */
  export function converse(props: IConverse): IAutoMovieStagingGroup {
    const {
      body,
      kind,
      duration,
      hand = kind === "offer" ? "both" : "right",
      cycles = 1,
      returnToRest = true,
      ...start
    } = props;
    const sides: readonly AutoMovieBodySide[] =
      hand === "both" ? ["left", "right"] : [hand];
    const primary: AutoMovieBodySide = hand === "left" ? "left" : "right";
    const activeArms = (
      shoulderFlex: number,
      shoulderAbd: number,
      shoulderTwist: number,
      elbowFlex: number,
      wristFlex: number,
      wristRoll: number,
    ): readonly IAutoMovieStagingPhasePose.IChannel[] =>
      sides.flatMap((side) =>
        phaseBody.armChannels(
          body,
          side,
          shoulderFlex,
          shoulderAbd,
          shoulderTwist,
          elbowFlex,
          wristFlex,
          wristRoll,
        ));
    const restChannels: readonly IAutoMovieStagingPhasePose.IChannel[] = [
      phaseBody.channel(body, "chest", "flexion", 0),
      phaseBody.channel(body, "chest", "twist", 0),
      phaseBody.channel(body, "head", "nod", 0),
      phaseBody.channel(body, "head", "turn", 0),
      ...activeArms(0, 0, 0, 0, 0, 0),
    ];

    const beat: IAutoMovieStagingPhasePose.IBeat = (() => {
      switch (kind) {
        case "openPalm":
          return {
            weight: 1,
            keys: [
              {
                name: "lift",
                phase: 0.35,
                channels: [
                  phaseBody.channel(body, "head", "nod", 6),
                  ...activeArms(28, 22, -18, 74, -18, -12),
                ],
              },
              {
                name: "open",
                phase: 0.72,
                channels: [
                  phaseBody.channel(body, "head", "nod", 8),
                  ...activeArms(32, 32, -26, 62, -22, -18),
                ],
              },
              {
                name: "hold",
                phase: 1,
                channels: [
                  phaseBody.channel(body, "head", "nod", 4),
                  ...activeArms(26, 26, -20, 68, -16, -12),
                ],
              },
            ],
          };
        case "enumerate":
          return {
            weight: 1,
            keys: [
              {
                name: "countOne",
                phase: 0.33,
                channels: [
                  phaseBody.channel(body, "head", "nod", 4),
                  ...activeArms(34, 14, -8, 86, -10, 0),
                ],
              },
              {
                name: "countTwo",
                phase: 0.66,
                channels: [
                  phaseBody.channel(body, "head", "nod", 8),
                  ...activeArms(40, 20, -14, 76, -18, -8),
                ],
              },
              {
                name: "countThree",
                phase: 1,
                channels: [
                  phaseBody.channel(body, "head", "nod", 6),
                  ...activeArms(46, 26, -18, 66, -22, -12),
                ],
              },
            ],
          };
        case "emphasize":
          return {
            weight: 1,
            keys: [
              {
                name: "raise",
                phase: 0.35,
                channels: [
                  phaseBody.channel(body, "head", "nod", -4),
                  ...activeArms(44, 16, -6, 92, 12, 0),
                ],
              },
              {
                name: "accent",
                phase: 0.68,
                channels: [
                  phaseBody.channel(body, "head", "nod", 12),
                  ...activeArms(32, 14, -4, 68, -20, 0),
                ],
              },
              {
                name: "hold",
                phase: 1,
                channels: [
                  phaseBody.channel(body, "head", "nod", 8),
                  ...activeArms(34, 14, -4, 74, -14, 0),
                ],
              },
            ],
          };
        case "decline":
          return {
            weight: 1,
            keys: [
              {
                name: "guard",
                phase: 0.35,
                channels: [
                  phaseBody.channel(body, "head", "turn", primary === "left" ? -12 : 12),
                  ...activeArms(42, 18, 12, 82, 34, 0),
                ],
              },
              {
                name: "sweep",
                phase: 0.72,
                channels: [
                  phaseBody.channel(body, "head", "turn", primary === "left" ? 12 : -12),
                  ...activeArms(40, 34, 18, 72, 36, 14),
                ],
              },
              {
                name: "hold",
                phase: 1,
                channels: [
                  phaseBody.channel(body, "head", "turn", 0),
                  ...activeArms(36, 24, 12, 76, 28, 6),
                ],
              },
            ],
          };
        case "indicate":
          return {
            weight: 1,
            keys: [
              {
                name: "aim",
                phase: 0.45,
                channels: [
                  phaseBody.channel(body, "chest", "twist", primary === "left" ? 10 : -10),
                  phaseBody.channel(body, "head", "turn", primary === "left" ? 18 : -18),
                  ...activeArms(62, 22, -6, 18, 0, 0),
                ],
              },
              {
                name: "hold",
                phase: 1,
                channels: [
                  phaseBody.channel(body, "chest", "twist", primary === "left" ? 10 : -10),
                  phaseBody.channel(body, "head", "turn", primary === "left" ? 18 : -18),
                  ...activeArms(62, 22, -6, 18, 0, 0),
                ],
              },
            ],
          };
        case "offer":
          return {
            weight: 1,
            keys: [
              {
                name: "present",
                phase: 0.5,
                channels: [
                  phaseBody.channel(body, "chest", "flexion", 10),
                  phaseBody.channel(body, "head", "nod", 8),
                  ...activeArms(46, 16, -16, 48, -18, -10),
                ],
              },
              {
                name: "hold",
                phase: 1,
                channels: [
                  phaseBody.channel(body, "chest", "flexion", 10),
                  phaseBody.channel(body, "head", "nod", 8),
                  ...activeArms(46, 16, -16, 48, -18, -10),
                ],
              },
            ],
          };
      }
    })();

    return AutoMovieMotionPosture.phase({
      ...start,
      body: bodyOf.id(body),
      duration,
      repeat: { count: cycles, cycle: [beat] },
      ...(returnToRest
        ? {
            settle: {
              weight: 0.35,
              keys: [{ name: "settled", phase: 1, channels: restChannels }],
            },
          }
        : {}),
    });
  }

  /** What one stroke states. */
  function shown(
    { location }: IAutoMovieMotionStart,
    { places, shape, shakes, lasts, overlap }: IStroke,
    index: number,
    from: IAutoMovieInstantNamed,
  ): readonly StatementDraft[] {
    const early = overlap === undefined ? {} : {
      overlap: sharedNumber(`@Gesture/overlap${index}`, overlap),
    };
    const arrives: IAutoMovieInstantNamed = at(`stroke${index}`);
    // An interval has a length, so what only passes is asked for at its moment.
    const stays: AutoMovieMotionWhen = lasts === 0 ? 0 : at(`left${index}`);
    const [first, ...others] = shape;
    return [
      ...places.map((
        place: IStroke["places"][number],
        order: number,
      ): StatementDraft => brought(`places${index}x${order}`, location, from, { ...place, arrives, approach: { ...early, ...place.approach } }, stays)),
      ...(first === undefined ? [] : [AutoMovieMotionPosture.show({ id: `shape${index}`, location, from, bends: [first, ...others], arrives, lasts: stays, approach: early })]),
      ...shakes.map((
        shake: IStroke["shakes"][number],
        order: number,
      ): StatementDraft =>
        AutoMovieMotionPosture.layOver({ ...shake, id: `shakes${index}x${order}`, location, from: arrives, lasts: at(`left${index}`) })),
    ];
  }
}
