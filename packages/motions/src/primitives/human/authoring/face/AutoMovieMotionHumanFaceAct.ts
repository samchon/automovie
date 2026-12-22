import type {
  AutoMovieFacialRegion,
  IAutoMovieExpressionRecipe,
  IAutoMovieFacialAsymmetry,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartExpression,
} from "@automovie/interface";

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
        target: {
          name: target.name,
          bases: [{ type: "recipe", recipe: target, weight: intensity }],
          channels: {},
        },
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
}
