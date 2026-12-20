import type {
  IAutoMoviePlaybackTimeline,
  IAutoMovieSequenceDisplay,
  IAutoMovieSequenceRenderTransitionSpan,
} from "@automovie/interface";

/** The render span of every transition in the sequence's timeline. */
export function transitionSpans(
  sequence: IAutoMovieSequenceDisplay,
  timeline: IAutoMoviePlaybackTimeline,
): IAutoMovieSequenceRenderTransitionSpan[] {
  return timeline.entries.flatMap(
    (
      entry: IAutoMoviePlaybackTimeline["entries"][number],
    ): IAutoMovieSequenceRenderTransitionSpan[] => {
      const transition: IAutoMovieSequenceDisplay["shots"][number]["transition"] =
        sequence.shots[entry.entry]!.transition;
      if (transition === null) return [];
      const outgoing: IAutoMoviePlaybackTimeline["entries"][number] =
        timeline.entries[entry.entry - 1]!;
      return [
        {
          entry: entry.entry,
          from: outgoing.shot,
          to: entry.shot,
          kind: transition.kind,
          start: entry.start,
          end: entry.start + transition.duration,
          duration: transition.duration,
        },
      ];
    },
  );
}
