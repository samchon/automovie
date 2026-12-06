import type { IAutoMovieMotionHumanSelectiveSetDown } from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import type { AutoMovieMotionHumanSelectiveSetDown } from "../../handling/AutoMovieMotionHumanSelectiveSetDown";
import { prepare } from "./prepare";

/**
 * Stage the named episode for its performer. The native motion carries its
 * own template with the chain and leaves the retained item held.
 */
export function selectiveSetDownStage(
  input: IAutoMovieMotionHumanSelectiveSetDown.IStage,
): AutoMovieMotionHumanSelectiveSetDown.IStaged {
  if (input.id.trim().length === 0 || input.performer.trim().length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "selectiveSetDown.id",
      value: input.id,
      reason: "the episode needs an id and a performing subject",
      fix: "give the tabletop episode and its performer distinct names",
    });
  const episode: IAutoMovieMotionHumanSelectiveSetDown.IStage = {
    ...input,
    selected: { ...input.selected },
    retained: { ...input.retained },
    table: { ...input.table, mark: { ...input.table.mark } },
  };
  return {
    chain: AutoMovieMotionHumanChain.subject(episode.performer).play({
      name: `selectiveSetDown/${episode.id}`,
      anchor: episode.id,
      template: prepare,
      params: episode,
    }),
  };
}
