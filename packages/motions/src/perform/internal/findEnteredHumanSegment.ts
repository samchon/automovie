import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/*
 * The last placed segment entered by a film second, in placement order, with
 * the existing endpoint allowance; none before any entry. State construction
 * and placement own the dense segment list.
 * Parameter segments: The unchanged placement-order array, initialized empty
 * and populated by placement pushes.
 * Parameter seconds: Film seconds.
 * Returns: The last matching segment reference, or none before any entry.
 */
export function findEnteredHumanSegment<
  Segment extends Pick<IAutoMovieMotionHumanSegment, "entryTime">,
>(segments: readonly Segment[], seconds: number): Segment | undefined {
  const limit: number = seconds + 1e-12;
  for (let index: number = segments.length - 1; index >= 0; --index) {
    const segment: Segment = segments[index]!;
    if (segment.entryTime <= limit) return segment;
  }
  return undefined;
}
