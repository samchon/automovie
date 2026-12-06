import type { IGiven } from "../../performance-state/human-performance-entities/IGiven";
import { cued } from "../../performance-state/human-performance-entities/cued";
import { sameTrack } from "../../performance-state/human-performance-entities/sameTrack";
import type { ITracks } from "../../performance-state/human-performance-entities/track/ITracks";

/** Whether two cue deliveries name the same cued subjects and identical sorted tracks. */
export function sameTracks(
  firstCues: readonly IGiven[],
  firstTracks: ITracks,
  secondCues: readonly IGiven[],
  secondTracks: ITracks,
): boolean {
  const subjects: readonly string[] = cued(firstCues);
  const againSubjects: readonly string[] = cued(secondCues);
  return (
    againSubjects.length === subjects.length &&
    subjects.every(
      (subject: string, i: number): boolean =>
        subject === againSubjects[i] &&
        sameTrack(secondTracks.read(subject), firstTracks.read(subject)),
    )
  );
}
