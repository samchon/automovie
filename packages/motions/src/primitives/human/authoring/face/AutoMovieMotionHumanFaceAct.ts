import type {
  AutoMovieFacialRegion,
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieFacialAsymmetry,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartExpression,
} from "@automovie/interface";

import { MICRO_AFFECT_RECIPES } from "../../../../internal/facial-act/MICRO_AFFECT_RECIPES";
import { MICRO_MASK_RECIPES } from "../../../../internal/facial-act/MICRO_MASK_RECIPES";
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

  /** A named masking beat that hides a micro-expression. */
  export type MicroMask = "blink" | "lipPress" | "politeSmile";

  /**
   * The diagnostic recipe of each concealed affect.
   *
   * Each recipe carries only two or three diagnostic channels and an authored
   * side bias; the numbers are authored choices.
   */
  export const MICRO_AFFECTS: Readonly<Record<MicroAffect, IAutoMovieExpressionRecipe>> =
    MICRO_AFFECT_RECIPES;

  /**
   * The recipe of each masking beat.
   *
   * The `neutral` mask is the absence of a masking beat and has no recipe; the
   * numbers are authored choices.
   */
  export const MICRO_MASKS: Readonly<Record<MicroMask, IAutoMovieExpressionRecipe>> =
    MICRO_MASK_RECIPES;

  /** The envelope and recipe of the beat that masks a micro-expression. */
  export interface IMicroMasking<Instant extends string> extends IEnvelope<Instant> {
    /** The masking expression. */
    readonly target: IAutoMovieExpressionRecipe;
  }

  /** A brief expression that leaks and is hidden again, with its share and four instants. */
  export interface IMicroExpress<Instant extends string> extends IEnvelope<Instant> {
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
   * The trace is brief by its authored instants; it joins what the face shows
   * through the performer's mix policy. A masking beat, when given, follows on
   * the `beat` tier.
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
  export interface IAsymmetry<Instant extends string> extends IEnvelope<Instant> {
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
     * The share of the dominant side's weight that shows on the opposite side,
     * from 0 to 1. An authored choice; at most 0.25 keeps the dominant side at
     * four times the opposite.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly spillover: number;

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
   * Show an expression on one side with an authored share spilling to the other.
   *
   * The dominant side keeps the expression's weight; the opposite side is
   * scaled to `spillover` of it through the part's asymmetry. A counter recipe
   * follows on the opposite side alone.
   *
   * @param props The expression, its share, the leading side, the spillover, the
   *   counter movement and the four instants.
   * @returns The leading part, followed by the counter part when one is given.
   */
  export function asymmetry<Instant extends string>(
    props: IAsymmetry<Instant>,
  ): readonly IAutoMovieMotionHumanPartExpression<Instant>[] {
    const { side, spillover, counter, ...rest } = props;
    const leading: IAutoMovieFacialAsymmetry = side === "left"
      ? { left: 0, right: spillover - 1 }
      : { left: spillover - 1, right: 0 };
    const parts: IAutoMovieMotionHumanPartExpression<Instant>[] = [
      express({ ...rest, asymmetry: leading }),
    ];
    if (counter !== undefined) {
      const counterSide: AutoMovieHumanSide = side === "left" ? "right" : "left";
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
      express({ ...common, ...lower, mask: ["midFace", "lowerFace", "jaw", "tongue"] }),
    ];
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
