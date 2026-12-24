import type {
  AutoMovieFacialRegion,
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieFacialAsymmetry,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartExpression,
} from "@automovie/interface";

import { GULP_HEAD_DIP } from "../../../../internal/facial-act/GULP_HEAD_DIP";
import { MICRO_AFFECT_RECIPES } from "../../../../internal/facial-act/MICRO_AFFECT_RECIPES";
import { MICRO_MASK_RECIPES } from "../../../../internal/facial-act/MICRO_MASK_RECIPES";
import { ORAL_HABIT_RECIPES } from "../../../../internal/facial-act/ORAL_HABIT_RECIPES";
import type { IFacialSided } from "../../../../internal/facial-expression/IFacialSided";
import { sidedRecipe } from "../../../../internal/facial-expression/sidedRecipe";
import { AutoMovieMotionHumanPose } from "../pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanFaceExpression } from "./AutoMovieMotionHumanFaceExpression";

/**
 * Declares facial acts over the instants of an action.
 *
 * Each function returns the operations of a composition, bound on the instants
 * of the clock it is given. A facial act moves no bone; an expression that rests
 * over the action's own shape gets the priority `base`.
 */
export namespace AutoMovieMotionHumanFaceAct {
  /** The four instants over which an expression rises, holds and leaves. */
  export interface IEnvelope<Instant extends string> {
    /** The instant the expression starts to show. */
    readonly onset: Instant;

    /** The instant it is fully there. */
    readonly hold: Instant;

    /** The instant it starts to go. */
    readonly offset: Instant;

    /** The instant it is gone. */
    readonly end: Instant;
  }

  /** The expression, its share of full weight and the four instants of its envelope. */
  export interface IExpress<Instant extends string> extends IEnvelope<Instant> {
    /** The expression at its fullest. */
    readonly target: IAutoMovieExpressionRecipe;

    /**
     * The share of the expression that shows, from 0 to 1. An authored choice.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** How the two sides depart from the expression's own asymmetry. Absent: they do not. */
    readonly asymmetry?: IAutoMovieFacialAsymmetry;

    /** The tier of the face it belongs to; `beat` when absent. */
    readonly priority?: "base" | "beat" | "micro" | "override";

    /** The regions it may write; the whole face when absent. */
    readonly mask?: readonly AutoMovieFacialRegion[];
  }

  /**
   * Show an expression that rises, holds and leaves over four instants.
   *
   * @param props The expression, its share, its four instants and what of the
   *   face it takes.
   * @returns The expression part.
   */
  export function express<Instant extends string>(
    props: IExpress<Instant>,
  ): IAutoMovieMotionHumanPartExpression<Instant> {
    const { target, intensity, onset, hold, offset, end, asymmetry, priority, mask } = props;
    return AutoMovieMotionHumanFaceExpression.expression({
      face: {
        type: "envelope",
        target: scaled(target, intensity),
        onset,
        hold,
        offset,
        end,
      },
      ...(asymmetry === undefined ? {} : { asymmetry }),
      ...(priority === undefined ? {} : { priority }),
      ...(mask === undefined ? {} : { mask }),
    });
  }

  /** A named affect of a concealed micro-expression. */
  export type MicroAffect =
    | "anger"
    | "contempt"
    | "disgust"
    | "fear"
    | "joy"
    | "sadness"
    | "surprise"
    | "doubt";

  /** The weights of a concealed affect on its leading side, the other side and the middle. */
  export interface IMicroTrace extends IFacialSided {}

  /** A named masking beat that hides a micro-expression. */
  export type MicroMask = "blink" | "lipPress" | "politeSmile";

  /**
   * The diagnostic channels of each concealed affect on its leading side, the
   * other side and the middle of the face. The numbers are authored choices.
   */
  export const MICRO_AFFECTS: Readonly<Record<MicroAffect, IMicroTrace>> =
    MICRO_AFFECT_RECIPES;

  /**
   * The trace of a concealed affect, led by one side of the face.
   *
   * @param affect The affect that leaks.
   * @param side The side that leads, the person's own.
   * @param trace The weights it leaks with; those of {@link MICRO_AFFECTS} when absent.
   * @returns The recipe, to give {@link microExpress} as its target.
   */
  export function microTrace(
    affect: MicroAffect,
    side: AutoMovieHumanSide,
    trace: IMicroTrace = MICRO_AFFECTS[affect],
  ): IAutoMovieExpressionRecipe {
    return sidedRecipe(`micro-${affect}`, side, trace);
  }

  /**
   * The recipe of each masking beat.
   *
   * The `neutral` mask is the absence of a masking beat and has no recipe; the
   * numbers are authored choices.
   */
  export const MICRO_MASKS: Readonly<Record<MicroMask, IAutoMovieExpressionRecipe>> =
    MICRO_MASK_RECIPES;

  /** The envelope and recipe of the beat that masks a micro-expression. */
  export interface IMicroMasking<
    Instant extends string,
  > extends IEnvelope<Instant> {
    /** The masking expression. */
    readonly target: IAutoMovieExpressionRecipe;
  }

  /** A brief expression that leaks and is hidden again, with its share and four instants. */
  export interface IMicroExpress<
    Instant extends string,
  > extends IEnvelope<Instant> {
    /** The diagnostic part of the concealed affect at its fullest. */
    readonly target: IAutoMovieExpressionRecipe;

    /**
     * The share of the expression that shows, from 0 to 1. An authored choice.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** How the two sides depart from the expression's own asymmetry. Absent: they do not. */
    readonly asymmetry?: IAutoMovieFacialAsymmetry;

    /** The regions it may write; the whole face when absent. */
    readonly mask?: readonly AutoMovieFacialRegion[];

    /**
     * The masking beat shown on the `beat` tier over its own instants. Absent:
     * the trace is not masked.
     */
    readonly masking?: IMicroMasking<Instant>;
  }

  /**
   * Flash a trace of a concealed affect as a `micro` tier over four instants.
   *
   * The trace is brief by its authored instants: a leaked expression comes within
   * 260 ms or is gone within 500 ms (Yan et al. 2013). It joins what the face
   * shows through the performer's mix policy. A masking beat, when given,
   * follows on the `beat` tier.
   *
   * @see https://doi.org/10.1007/s10919-013-0159-8
   *
   * @param props The trace, its share, its four instants, what of the face it
   *   takes and the masking beat.
   * @returns The trace part, followed by the masking part when one is given.
   */
  export function microExpress<Instant extends string>(
    props: IMicroExpress<Instant>,
  ): readonly IAutoMovieMotionHumanPartExpression<Instant>[] {
    const { masking, ...trace } = props;
    const parts: IAutoMovieMotionHumanPartExpression<Instant>[] = [
      express({ ...trace, priority: "micro" }),
    ];
    if (masking !== undefined)
      parts.push(express({ ...masking, intensity: 1, priority: "beat" }));
    return parts;
  }

  /** One side's expression, the share that spills onto the other side and its counter movement. */
  export interface IAsymmetry<
    Instant extends string,
  > extends IEnvelope<Instant> {
    /** The expression at its fullest. */
    readonly target: IAutoMovieExpressionRecipe;

    /**
     * The share of the expression that shows, from 0 to 1. An authored choice.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** The side that leads. */
    readonly side: AutoMovieHumanSide;

    /**
     * How the opposite side departs from the leading side's weight, from -1,
     * which shows nothing there, to 0, which shows as much. An authored choice;
     * at most -0.75 keeps the leading side at four times the opposite.
     *
     * @minimum -1
     * @maximum 0
     */
    readonly opposite: number;

    /**
     * A compensating movement shown over the same instants on the opposite
     * side alone, such as a slight drop of the other brow. Absent: none.
     */
    readonly counter?: IAutoMovieExpressionRecipe;

    /** The tier of the face it belongs to; `beat` when absent. */
    readonly priority?: "base" | "beat" | "micro" | "override";

    /** The regions it may write; the whole face when absent. */
    readonly mask?: readonly AutoMovieFacialRegion[];
  }

  /**
   * Show an expression on one side and an authored part of it on the other.
   *
   * The leading side keeps the expression's weight; the opposite side departs
   * from it by `opposite`. A counter recipe follows on the opposite side alone.
   *
   * @param props The expression, its share, the leading side, the opposite
   *   side's departure, the counter movement and the four instants.
   * @returns The leading part, followed by the counter part when one is given.
   */
  export function asymmetry<Instant extends string>(
    props: IAsymmetry<Instant>,
  ): readonly IAutoMovieMotionHumanPartExpression<Instant>[] {
    const { side, opposite, counter, ...rest } = props;
    const leading: IAutoMovieFacialAsymmetry = side === "left"
      ? { left: 0, right: opposite }
      : { left: opposite, right: 0 };
    const parts: IAutoMovieMotionHumanPartExpression<Instant>[] = [
      express({ ...rest, asymmetry: leading }),
    ];
    if (counter !== undefined) {
      const counterSide: AutoMovieHumanSide = side === "left"
        ? "right"
        : "left";
      const silent: IAutoMovieFacialAsymmetry = counterSide === "left"
        ? { left: 0, right: -1 }
        : { left: -1, right: 0 };
      parts.push(express({ ...rest, target: counter, asymmetry: silent }));
    }
    return parts;
  }

  /** The expression, its share and the separate instants of the upper and the lower face. */
  export interface IStagger<Instant extends string> {
    /** The expression at its fullest. */
    readonly target: IAutoMovieExpressionRecipe;

    /**
     * The share of the expression that shows, from 0 to 1. An authored choice.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** The instants of the brows and the eyes, which lead. */
    readonly upper: IEnvelope<Instant>;

    /** The instants of the cheeks, the lips, the jaw and the tongue, which follow. */
    readonly lower: IEnvelope<Instant>;

    /** How the two sides depart from the expression's own asymmetry. Absent: they do not. */
    readonly asymmetry?: IAutoMovieFacialAsymmetry;

    /** The tier of the face the two parts belong to; `beat` when absent. */
    readonly priority?: "base" | "beat" | "micro" | "override";
  }

  /**
   * Show an expression on the upper face and the lower face on separate instants.
   *
   * The brows and the eyes take the `upper` instants and the rest of the face
   * the `lower` ones, so the upper face can lead and the lower face trail.
   *
   * @param props The expression, its share and the instants of each half.
   * @returns The upper-face part followed by the lower-face part.
   */
  export function stagger<Instant extends string>(
    props: IStagger<Instant>,
  ): readonly [
    IAutoMovieMotionHumanPartExpression<Instant>,
    IAutoMovieMotionHumanPartExpression<Instant>,
  ] {
    const { target, intensity, upper, lower, asymmetry, priority } = props;
    const common = {
      target,
      intensity,
      ...(asymmetry === undefined ? {} : { asymmetry }),
      ...(priority === undefined ? {} : { priority }),
    };
    return [
      express({ ...common, ...upper, mask: ["upperFace", "eyes"] }),
      express({
        ...common,
        ...lower,
        mask: ["midFace", "lowerFace", "jaw", "tongue"],
      }),
    ];
  }

  /** The face of one key: its instant, its shape and how much of it shows there. */
  export interface IPassKey<Instant extends string> extends IOralHabitStage {
    /** The instant of the key. */
    readonly time: Instant;
  }

  /** Any number of faces in a row, their share and what of the face they take. */
  export interface IPass<Instant extends string> {
    /** The faces in the order of their instants. */
    readonly keys: readonly IPassKey<Instant>[];

    /**
     * The share of every face that shows, from 0 to 1. An authored choice.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** How the two sides depart from the faces' own asymmetry. Absent: they do not. */
    readonly asymmetry?: IAutoMovieFacialAsymmetry;

    /** The tier of the face it belongs to; `beat` when absent. */
    readonly priority?: "base" | "beat" | "micro" | "override";

    /** The regions it may write; the whole face when absent. */
    readonly mask?: readonly AutoMovieFacialRegion[];
  }

  /**
   * Pass the face through any row of shapes, one at each instant.
   *
   * Use it for what the mouth or the brows do in several steps, such as whistling,
   * chewing or blowing out a candle. {@link oralHabit} plays the named rows of
   * {@link ORAL_HABITS} through it.
   *
   * @param props The faces with their instants, their share and what of the face
   *   they take.
   * @returns The expression part.
   */
  export function pass<Instant extends string>(
    props: IPass<Instant>,
  ): IAutoMovieMotionHumanPartExpression<Instant> {
    const { keys, intensity, asymmetry, priority, mask } = props;
    return AutoMovieMotionHumanFaceExpression.expression({
      face: {
        type: "keys",
        keys: keys.map(({ time, recipe, weight }) => ({
          time,
          target: scaled(recipe, intensity),
          weight,
        })),
      },
      ...(asymmetry === undefined ? {} : { asymmetry }),
      ...(priority === undefined ? {} : { priority }),
      ...(mask === undefined ? {} : { mask }),
    });
  }

  /** A named oral or throat micro-habit. */
  export type OralHabitKind =
    | "lipBite"
    | "lipPurse"
    | "lipLick"
    | "jawClench"
    | "gulp"
    | "cheekPuff";

  /**
   * The recipe stages of each oral habit.
   *
   * Each habit is a sequence of recipe stages in order, including a leading and
   * a trailing key of weight 0; the weights and channels are authored choices.
   */
  export const ORAL_HABITS: Readonly<
    Record<OralHabitKind, readonly IOralHabitStage[]>
  > = ORAL_HABIT_RECIPES;

  /**
   * Forward bend of the head during a gulp, in clinical degrees.
   *
   * An authored choice inside the two to four degrees a gulp dips the chin.
   */
  export const ORAL_HABIT_GULP_HEAD_DIP: number = GULP_HEAD_DIP;

  /** The face of one key of a habit and how much of it shows there. */
  export interface IOralHabitStage {
    /** The whole face at the key. */
    readonly recipe: IAutoMovieExpressionRecipe;

    /**
     * The share of the face that shows at the key, from 0 to 1. It is 0 at the first
     * and the last key, unless the key is at an edge of the performance: a face that
     * is still there steps off, and the compiler refuses the step.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly weight: number;
  }

  /** Fields every oral habit shares. */
  export interface IOralHabitCommon<Stages extends readonly IOralHabitStage[]> {
    /**
     * The face at each key instant, in order. {@link ORAL_HABITS} of the same
     * kind when absent.
     */
    readonly stages?: Stages;

    /**
     * The share of the habit that shows, from 0 to 1. An authored choice.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly intensity: number;

    /** The tier of the face it belongs to; `beat` when absent. */
    readonly priority?: "base" | "beat" | "micro" | "override";

    /** The regions it may write; the whole face when absent. */
    readonly mask?: readonly AutoMovieFacialRegion[];
  }

  /** A bite on the lower lip. */
  export interface IOralHabitLipBite<
    Instant extends string,
  > extends IOralHabitCommon<Six<IOralHabitStage>> {
    /** The habit. */
    readonly kind: "lipBite";

    /** The six key instants of the drop, two tucks, the release and the rest. */
    readonly times: Six<Instant>;

    /**
     * The side on which the lips press together; absent, both sides press.
     *
     * @todo Waits for a channel that tucks the lower lip on one side. The face
     *   has one tuck of the whole lip, `lipBiteLower`. Then this names the side
     *   that bites.
     */
    readonly side?: AutoMovieHumanSide;
  }
  /** A pursed mouth. */
  export interface IOralHabitLipPurse<
    Instant extends string,
  > extends IOralHabitCommon<Four<IOralHabitStage>> {
    /** The habit. */
    readonly kind: "lipPurse";

    /** The four key instants of the rise, two holds and the rest. */
    readonly times: Four<Instant>;
  }
  /** A tongue passed across the lips. */
  export interface IOralHabitLipLick<
    Instant extends string,
  > extends IOralHabitCommon<Seven<IOralHabitStage>> {
    /** The habit. */
    readonly kind: "lipLick";

    /** The seven key instants of the open, two sides, retract, press and rest. */
    readonly times: Seven<Instant>;

    /**
     * The direction of the sweep, by the person's own sides. `rightToLeft`
     * exchanges the third and the fourth stage.
     */
    readonly direction: "leftToRight" | "rightToLeft";
  }
  /** A clenched jaw with two pulses. */
  export interface IOralHabitJawClench<
    Instant extends string,
  > extends IOralHabitCommon<Five<IOralHabitStage>> {
    /** The habit. */
    readonly kind: "jawClench";

    /** The five key instants of the two peaks, the between and the rest. */
    readonly times: Five<Instant>;
  }

  /** A swallow with a micro-dip of the head. */
  export interface IOralHabitGulp<
    Instant extends string,
  > extends IOralHabitCommon<Five<IOralHabitStage>> {
    /** The habit. */
    readonly kind: "gulp";

    /** The five key instants of the press, the throat wave, the settle and the rest. */
    readonly times: Five<Instant>;

    /**
     * How far the head nods with the swallow at full intensity, in degrees from
     * 0. {@link ORAL_HABIT_GULP_HEAD_DIP} when absent.
     *
     * @minimum 0
     */
    readonly dip?: number;
  }

  /** Puffed cheeks with an optional release. */
  export interface IOralHabitCheekPuff<
    Instant extends string,
  > extends IOralHabitCommon<Five<IOralHabitStage>> {
    /** The habit. */
    readonly kind: "cheekPuff";

    /** The five key instants of the inflation, the release and the rest. */
    readonly times: Five<Instant>;
  }

  /** An oral or throat micro-habit, its share and the instants of its keys. */
  export type IOralHabit<Instant extends string> =
    | IOralHabitLipBite<Instant>
    | IOralHabitLipPurse<Instant>
    | IOralHabitLipLick<Instant>
    | IOralHabitJawClench<Instant>
    | IOralHabitGulp<Instant>
    | IOralHabitCheekPuff<Instant>;

  /**
   * Show an oral or throat micro-habit over its authored instants.
   *
   * The habit is a {@link pass} through its recipe sequence, where a key states
   * the whole face of its moment. A habit without a name here, or with another
   * number of keys, is given to {@link pass} itself. A gulp also adds its head dip as
   * a posture part, scaled by the same share as the face. No facial channel
   * shows the bulge of the jaw muscle or the back of the tongue, so those parts
   * of a clench and a gulp are left out.
   *
   * @param props The habit, its key instants, its stages, its share, the
   *   pressed side of a bite, the direction of a lick or the dip of a gulp.
   * @returns The expression part, followed by the head dip for a gulp.
   */
  export function oralHabit<Instant extends string>(
    props: IOralHabit<Instant>,
  ): readonly IAutoMovieMotionHumanOperand<Instant>[] {
    const authored: readonly IOralHabitStage[] = props.stages ??
      ORAL_HABITS[props.kind];
    const stages: readonly IOralHabitStage[] =
      props.kind === "lipLick" && props.direction === "rightToLeft"
        ? swapLickSides(authored)
        : authored;
    const asymmetry: IAutoMovieFacialAsymmetry | undefined =
      props.kind === "lipBite" && props.side !== undefined
        ? props.side === "left"
          ? { left: 0, right: -1 }
          : { left: -1, right: 0 }
        : undefined;
    const face: IAutoMovieMotionHumanPartExpression<Instant> = pass({
      keys: stages.map((stage, index) => ({
        ...stage,
        time: props.times[index],
      })),
      intensity: props.intensity,
      ...(asymmetry === undefined ? {} : { asymmetry }),
      ...(props.priority === undefined ? {} : { priority: props.priority }),
      ...(props.mask === undefined ? {} : { mask: props.mask }),
    });
    const parts: IAutoMovieMotionHumanOperand<Instant>[] = [face];
    if (props.kind === "gulp") {
      const [first, second, peak, beforeLast, last] = props.times;
      parts.push(
        AutoMovieMotionHumanPose.add<Instant>({
          angles: { head: [props.dip ?? ORAL_HABIT_GULP_HEAD_DIP, 0, 0] },
          peak: props.intensity,
          start: first,
          end: last,
          rise: { start: second, end: peak },
          fall: { start: beforeLast, end: last },
        }),
      );
    }
    return parts;
  }

  /** A body operation and the expression shown over the same instants. */
  export interface ISyncBeat<Instant extends string> extends IExpress<Instant> {
    /** The body operation of the beat. */
    readonly body: IAutoMovieMotionHumanOperand<Instant>;
  }

  /**
   * Pair a body operation with the expression shown on the same instants of the act.
   *
   * @param props The body operation, the expression, its share, its four instants
   *   and what of the face it takes.
   * @returns The body operation followed by the expression part.
   */
  export function syncBeat<Instant extends string>(
    props: ISyncBeat<Instant>,
  ): readonly IAutoMovieMotionHumanOperand<Instant>[] {
    const { body, ...face } = props;
    return [body, express(face)];
  }

  type Four<T> = readonly [T, T, T, T];

  type Five<T> = readonly [T, T, T, T, T];

  type Six<T> = readonly [T, T, T, T, T, T];

  type Seven<T> = readonly [T, T, T, T, T, T, T];

  /** Exchange the left and right stages of a lip lick. */
  function swapLickSides(
    stages: readonly IOralHabitStage[],
  ): readonly IOralHabitStage[] {
    const result: IOralHabitStage[] = [...stages];
    const left = result[2];
    const right = result[3];
    result[2] = right;
    result[3] = left;
    return result;
  }

  /** Wrap a recipe so that only the authored share of its channels shows. */
  function scaled(
    recipe: IAutoMovieExpressionRecipe,
    intensity: number,
  ): IAutoMovieExpressionRecipe {
    return {
      name: recipe.name,
      bases: [{ type: "recipe", recipe, weight: intensity }],
      channels: {},
    };
  }
}
