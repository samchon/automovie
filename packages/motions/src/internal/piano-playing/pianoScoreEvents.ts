import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPianoScore,
} from "@automovie/interface";

/**
 * A piano score's events (`pianoScore`): each scored key, in score order, is
 * down at its `at` and up at its `to`, `keyDown<n>` and `keyUp<n>` numbered
 * from 1 and sorted by score second.
 * Parameter notes: The scored keys, in score order.
 * Returns: The events in time order.
 */
export function pianoScoreEvents(
  notes: readonly IAutoMovieMotionHumanPianoScore.INote[],
): IAutoMovieMotionEvent[] {
  return notes
    .flatMap(
      (
        score: IAutoMovieMotionHumanPianoScore.INote,
        i: number,
      ): IAutoMovieMotionEvent[] => [
        { name: `keyDown${i + 1}`, time: score.time },
        { name: `keyUp${i + 1}`, time: score.end },
      ],
    )
    .sort(
      (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
        a.time - b.time,
    );
}
