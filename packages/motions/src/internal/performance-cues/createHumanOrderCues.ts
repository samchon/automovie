import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import type { IIndexedHumanCue } from "./IIndexedHumanCue";
import { sortIndexedHumanCues } from "./sortIndexedHumanCues";

/** Write preparatory and execution words in film order, refusing overlapping commands. */
export function createHumanOrderCues(
  orders: readonly IAutoMovieMotionHumanCue.IOrder[],
): IAutoMovieScheduleCue[] {
  const track: IIndexedHumanCue[] = [];
  const sorted: IAutoMovieMotionHumanCue.IOrder[] = [...orders].sort(
    (
      a: IAutoMovieMotionHumanCue.IOrder,
      b: IAutoMovieMotionHumanCue.IOrder,
    ): number => a.time - b.time,
  );
  sorted.forEach(
    (order: IAutoMovieMotionHumanCue.IOrder, i: number): void => {
      if (order.caution !== undefined) {
        if (order.caution <= 0)
          throw new Error(
            `The command ${order.word}'s preparatory word comes ${order.caution} s before it; a positive time is expected`,
          );
        const caution: number = order.time - order.caution;
        if (caution < 0)
          throw new Error(
            `The command ${order.word}'s preparatory word would fall at ${caution.toFixed(3)} s, before the film begins`,
          );
        const before: IAutoMovieMotionHumanCue.IOrder | undefined =
          sorted[i - 1];
        if (before !== undefined && caution <= before.time)
          throw new Error(
            `The command ${order.word}'s preparatory word at ${caution.toFixed(3)} s falls at or before the word of execution of ${before.word} at ${before.time.toFixed(3)} s`,
          );
        track.push({
          cue: { name: `${order.word}Caution`, time: caution },
          order: 2 * i,
        });
      }
      track.push({
        cue: { name: order.word, time: order.time },
        order: 2 * i + 1,
      });
    },
  );
  return sortIndexedHumanCues(track);
}
