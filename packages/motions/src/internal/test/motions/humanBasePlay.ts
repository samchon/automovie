import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPartEnteredStanding,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

/**
 * A play whose whole body follows one operation, with others over it.
 *
 * `playHumanOperand` lays operations over the entered body. A flight, an answer to a
 * force or a support carries the body itself and is its base here.
 *
 * @param base The operation that carries the body, or the entered body itself.
 * @param phases The clock.
 * @param layers The operations over it; none when absent.
 * @returns The play, named after the operation.
 */
export function humanBasePlay(
  base: humanBasePlay.Base,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[],
  layers: readonly IAutoMovieMotionHumanOperand<string>[] = [],
): IAutoMovieMotionHumanPlay {
  return {
    name: base.type,
    law: {
      type: "human",
      timing: { type: "input" },
      base: isEntered(base) ? base : { type: "input", operation: base.type, name: "body" },
      parts: layers.length === 0 ? [] : [{ type: "inputs", name: "layers", over: ["base"] }],
      policy: {},
    },
    binding: {
      timing: { phases },
      ...(isEntered(base) ? {} : { operands: { body: base } }),
      ...(layers.length === 0 ? {} : { groups: { layers } }),
    },
  };
}

export namespace humanBasePlay {
  /** What carries the body: an operation, or the body as it entered. */
  export type Base =
    | IAutoMovieMotionHumanOperand<string>
    | IAutoMovieMotionHumanPartEntered
    | IAutoMovieMotionHumanPartEnteredStanding;
}

function isEntered(
  base: humanBasePlay.Base,
): base is IAutoMovieMotionHumanPartEntered | IAutoMovieMotionHumanPartEnteredStanding {
  return base.type === "entered" || base.type === "enteredStanding";
}
