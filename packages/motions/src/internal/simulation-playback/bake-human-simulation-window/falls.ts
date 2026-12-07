import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/**
   * Whether a placed action lays the body down inside the span: a lying contact
   * opens there.
   */
export function falls(
  segments: readonly IAutoMovieMotionHumanSegment[],
  start: number,
  end: number,
): boolean {
  return segments.some((segment: IAutoMovieMotionHumanSegment): boolean =>
    segment.motion.contacts.some(
      (
        contact: IAutoMovieMotionHumanSegment["motion"]["contacts"][number],
      ): boolean => {
        const opens: number =
          segment.offset + contact.start * segment.motion.end;
        return (
          contact.kind === "lie" &&
          segment.entryTime <= opens &&
          opens <= segment.end &&
          start <= opens &&
          opens < end
        );
      },
    ),
  );
}
