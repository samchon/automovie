import type { IAutoMovieMotionHumanRange } from "@automovie/interface";

/**
 * The tagged source of an amount. A level name is the shorthand of the level
 * form, and untagged scaled and explicit amounts predate the tag; the type
 * gives each the other's fields as `never`, so its `level` tells them apart.
 */
export function humanRangeAdmitAmount(
  input: IAutoMovieMotionHumanRange.Amount,
): IAutoMovieMotionHumanRange.IAmountSource {
  if (typeof input === "string") return { type: "level", level: input };
  if (input.type !== undefined) return input;
  return input.level === undefined
    ? { type: "explicit", degrees: input.degrees, source: input.source }
    : { type: "scaled", level: input.level, scale: input.scale };
}
