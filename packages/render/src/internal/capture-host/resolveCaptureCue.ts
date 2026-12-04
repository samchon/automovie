import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSubject,
  IAutoMoviePlaybackEvent,
} from "@automovie/interface";

/**
 * Resolve a played source event on both the shot and output clocks. The
 * subject supplies admitted occurrences from its sequence. Select an entry
 * when the same source event plays several times. Missing, ambiguous or
 * out-of-range occurrences throw with the subject and cue in the message.
 *
 * @param subject Named source and its played occurrences, ending at its
 *   duration.
 * @param cue Exact source identifier with an optional zero-based sequence
 *   entry.
 * @returns A copy of the selected occurrence, including actor and action
 *   identity.
 */
export function resolveCaptureCue(
  subject: Pick<
    IAutoMovieCaptureSubject,
    "name" | "durationSeconds" | "playedCues"
  >,
  cue: IAutoMovieCapturePlanRequest.ICue,
): Readonly<IAutoMoviePlaybackEvent> {
  const matching: readonly IAutoMoviePlaybackEvent[] = (
    subject.playedCues ?? []
  ).filter((event: IAutoMoviePlaybackEvent): boolean => event.id === cue.id);
  const candidates: readonly IAutoMoviePlaybackEvent[] =
    cue.entry === undefined
      ? matching
      : matching.filter(
          (event: IAutoMoviePlaybackEvent): boolean =>
            event.entry === cue.entry,
        );
  if (candidates.length !== 1) {
    const listed: string = matching
      .map(
        (event: IAutoMoviePlaybackEvent): string =>
          `entry ${event.entry} at ${event.globalTime} s`,
      )
      .join(", ");
    if (candidates.length === 0)
      throw new Error(
        `Subject ${subject.name} has no played cue "${cue.id}"${cue.entry === undefined ? "" : ` at entry ${cue.entry}`}.${listed.length === 0 ? "" : ` Available: ${listed}.`}`,
      );
    throw new Error(
      `Subject ${subject.name} plays cue "${cue.id}" more than once: ${listed}. Supply entry to choose one occurrence.`,
    );
  }
  const selected: IAutoMoviePlaybackEvent = candidates[0]!;
  // The played clock must land on the subject, and the copied source time
  // must be the event the shot authored.
  if (
    selected.time !== selected.shotTime ||
    selected.globalTime < 0 ||
    selected.globalTime > subject.durationSeconds
  )
    throw new Error(
      `Subject ${subject.name} has invalid source timing for played cue "${cue.id}".`,
    );
  return structuredClone(selected);
}
