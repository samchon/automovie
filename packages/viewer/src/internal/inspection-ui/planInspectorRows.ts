/**
 * Choose the rows of a long list to draw: those in view and one view before and
 * after.
 *
 * A row not measured yet counts as high as the mean of the measured ones, or as
 * the whole view while none is, so the first drawing is small and measures the
 * next. With an anchor, the row that was at the top of the view stays there,
 * whatever was added before it or measured since.
 *
 * @param props Row heights and what of the list is in view.
 * @returns The rows, the space of the others and where the view starts.
 */
export function planInspectorRows(
  props: IPlanInspectorRowsProps,
): IPlanInspectorRowsResult {
  const { heights, view, anchor } = props;
  const known: number[] = heights.filter(
    (height: number | undefined): height is number => height !== undefined,
  );
  const mean: number =
    known.length === 0
      ? view
      : known.reduce((sum: number, height: number): number => sum + height, 0) /
        known.length;
  // offsets[i] is where row i starts, and the last entry the list's length.
  const offsets: number[] = [0];
  for (const height of heights)
    offsets.push(offsets.at(-1)! + (height ?? mean));
  const top: number =
    anchor === null ? props.top : offsets[anchor.index]! + anchor.within;

  /** The row at a distance from the list's start, within the list. */
  function rowAt(distance: number): number {
    let low: number = 0;
    let high: number = Math.max(0, heights.length - 1);
    while (low < high) {
      const middle: number = (low + high + 1) >>> 1;
      if (offsets[middle]! <= distance) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  if (heights.length === 0)
    return { first: 0, end: 0, before: 0, after: 0, top: 0, anchor: null };
  const first: number = rowAt(top - view);
  const end: number = rowAt(top + 2 * view) + 1;
  const shown: number = rowAt(top);
  return {
    first,
    end,
    before: offsets[first]!,
    after: offsets.at(-1)! - offsets[end]!,
    top,
    anchor: top <= 0 ? null : { index: shown, within: top - offsets[shown]! },
  };
}

/** A row and how far into it the view starts. */
interface IAnchor {
  /** The row's place in the list. */
  readonly index: number;

  /** Distance from the row's start to the view's, CSS pixels. */
  readonly within: number;
}

interface IPlanInspectorRowsProps {
  /** Height of each row in CSS pixels, undefined before it is measured. */
  readonly heights: readonly (number | undefined)[];

  /** Where the view starts in the list, CSS pixels. */
  readonly top: number;

  /** Height of the view, CSS pixels. */
  readonly view: number;

  /** What to keep at the top of the view in place of `top`, or null. */
  readonly anchor: IAnchor | null;
}

interface IPlanInspectorRowsResult {
  /** First row drawn. */
  readonly first: number;

  /** One past the last row drawn. */
  readonly end: number;

  /** Space of the rows before those drawn, CSS pixels. */
  readonly before: number;

  /** Space of the rows after those drawn, CSS pixels. */
  readonly after: number;

  /** Where the view starts in the list planned, CSS pixels. */
  readonly top: number;

  /** The row at the top of the view, or null while the list's start is. */
  readonly anchor: IAnchor | null;
}
