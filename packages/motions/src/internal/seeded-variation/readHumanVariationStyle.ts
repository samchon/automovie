import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { stream as humanSkillStream } from "../striking-timing/human-skill/stream";
import { HUMAN_VARIATION_DRAW_NORMAL } from "./HUMAN_VARIATION_DRAW_NORMAL";

/**
 * A character's truncated normal draw. A bound character seed keeps the draw
 * across shots, including shots that use a different subject id. The original
 * take- and subject-keyed stream still drives callers without a style seed.
 *
 * @param context The action's context.
 * @param key The range's key.
 * @returns The style draw, in units of the range's scatter.
 */
export function readHumanVariationStyle(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
): number {
  return HUMAN_VARIATION_DRAW_NORMAL({
    random:
      context.styleSeed === undefined
        ? humanSkillStream(context.skill, context.subject, "style", 0, key)
        : AutoMovieEngineRandom.createRandom(
            AutoMovieEngineRandom.deriveSeed(context.styleSeed, "style", key),
          ),
    index: 0,
  })[0]!;
}
