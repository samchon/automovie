import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/*
 * The last placed segment entered by a film second, in placement order, a
 * segment entered at its entry second; none before any entry. State construction
 * and placement own the dense segment list.
 * Parameter segments: The unchanged placement-order array, initialized empty
 * and populated by placement pushes.
 * Returns: Of a film second, the last matching segment reference, or none
 * before any entry.
 */
export function prepareFindEnteredHumanSegment<
  Segment extends Pick<IAutoMovieMotionHumanSegment, "entryTime">,
>(segments: readonly Segment[]): (t: number) => Segment | undefined {
  return (t: number): Segment | undefined => {
    for (let index: number = segments.length - 1; index >= 0; --index) {
      const segment: Segment = segments[index]!;
      if (segment.entryTime <= t) return segment;
    }
    return undefined;
  };
}

/* Select the same action after the placement-order list is complete. */
export function prepareFindSettledHumanSegment<
  Segment extends Pick<IAutoMovieMotionHumanSegment, "entryTime">,
>(segments: readonly Segment[]): (t: number) => Segment | undefined {
  const entries: Segment[] = [];
  for (let i: number = segments.length - 1; i >= 0; --i) {
    const segment: Segment = segments[i]!;
    const later: Segment | undefined = entries.at(-1);
    // A later placement starting at or before this one wins its whole span.
    if (later === undefined || segment.entryTime < later.entryTime)
      entries.push(segment);
  }
  entries.reverse();
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      entries.length,
      (i: number): number => entries[i]!.entryTime,
    );
  return (t: number): Segment | undefined => entries[after(t) - 1];
}
