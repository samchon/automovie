import type {
  IAutoMovieMotionHumanResolve,
  IAutoMovieMotionHumanResolveBendPreset,
} from "@automovie/interface";

/**
 * The tagged bend of an authored preset. A preset name is the named shorthand
 * and flat shares predate the tag; shares declare no tag, so the tag's
 * presence tells the tagged forms from them.
 */
export function readBendPreset(
  input: IAutoMovieMotionHumanResolve.BendPresetInput,
): IAutoMovieMotionHumanResolveBendPreset {
  if (typeof input === "string") return { type: "preset", name: input };
  return "type" in input ? input : { type: "shares", shares: input };
}
