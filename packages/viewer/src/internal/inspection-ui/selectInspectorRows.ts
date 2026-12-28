/**
 * Select the visible window of rows from a prepared cumulative offset table
 * in O(log N) binary searches per scroll event.
 */
export function selectInspectorRows(
  offsets: Float64Array,
  top: number,
  view: number,
  anchor: { readonly index: number; readonly within: number } | null,
): {
  readonly first: number;
  readonly end: number;
  readonly before: number;
  readonly after: number;
  readonly top: number;
  readonly anchor: { readonly index: number; readonly within: number } | null;
} {
  const count: number = offsets.length - 1;
  if (count <= 0)
    return { first: 0, end: 0, before: 0, after: 0, top: 0, anchor: null };
  const resolvedTop: number =
    anchor === null ? top : offsets[anchor.index]! + anchor.within;

  function rowAt(distance: number): number {
    let low: number = 0;
    let high: number = count - 1;
    while (low < high) {
      const middle: number = (low + high + 1) >>> 1;
      if (offsets[middle]! <= distance) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  const first: number = rowAt(resolvedTop - view);
  const end: number = rowAt(resolvedTop + 2 * view) + 1;
  const shown: number = rowAt(resolvedTop);
  return {
    first,
    end,
    before: offsets[first]!,
    after: offsets[count]! - offsets[end]!,
    top: resolvedTop,
    anchor:
      resolvedTop <= 0
        ? null
        : { index: shown, within: resolvedTop - offsets[shown]! },
  };
}
