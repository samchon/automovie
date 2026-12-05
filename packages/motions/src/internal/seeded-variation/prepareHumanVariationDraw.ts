import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";
import { HUMAN_VARIATION_STYLE as STYLE } from "./HUMAN_VARIATION_STYLE";
import { prepareHumanVariationInstance as prepareInstance } from "./prepareHumanVariationInstance";
import { stream as humanSkillStream } from "../striking-timing/human-skill/stream";

/**
 * A range's combined draw in units of its scatter: the performer's style draw,
 * keyed by the range, and the repeat's instance draw, keyed by `key` (the
 * range's own unless a reader names a stimulus), weighed by the range's style
 * share so the sum has unit variance before truncation.
 */
export function prepareHumanVariationDraw(
  context: IAutoMovieMotionHumanActionContext,
  range: IAutoMovieMotionHumanVariation.IRange,
  key: string = range.key,
): (repeat: number) => number {
  const share: number = range.style ?? STYLE;
  const instance: (repeat: number) => number = prepareInstance(context, key);
  if (share === 0) return instance;
  const own: number = style(context, range.key);
  if (share === 1) return (): number => own;
  const styled: number = Math.sqrt(share) * own;
  const scattered: number = Math.sqrt(1 - share);
  return (repeat: number): number => styled + scattered * instance(repeat);
}

/**
 * A character's truncated normal draw. A bound character seed keeps the draw
 * across shots, including shots that use a different subject id. The original
 * take- and subject-keyed stream still drives callers without a style seed.
 */
function style(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
): number {
  return prepareHumanVariationDrawNormals(1)({
    random:
      context.styleSeed === undefined
        ? humanSkillStream(context.skill, context.subject, "style", 0, key)
        : AutoMovieEngineRandom.createRandom(
            AutoMovieEngineRandom.deriveSeed(context.styleSeed, "style", key),
          ),
    index: 0,
  })[0]!;
}
